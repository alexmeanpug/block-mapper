'use strict';

/* Recognizes the same block on different pages, and in the screenshots from the folder, by its look. */

const MATCH_LIMIT = 0.16; // below this distance two images show the same block
const VARIANT_LIMIT = 0.25; // above it the app asks which variant it is
const EXACT_LIMIT = 0.03;
const GRID = 20;

const lowImages = new Map();
const signatureCache = new Map();

async function loadLowImages() {
  await Promise.allSettled(
    pages.map(async (page) => {
      lowImages.set(page.id, await loadImage(`${imageBase}/low/${page.id}.jpg`));
    }),
  );
}

function signature(page, section) {
  const image = lowImages.get(page.id);
  if (!image) return null;
  const id = [page.id, section.x, section.y, section.w, section.h].join();
  if (!signatureCache.has(id)) {
    const k = image.naturalWidth / page.w;
    const sig = trimmedSignature(
      image,
      section.x * k,
      section.y * k,
      section.w * k,
      section.h * k,
      page.w / 1440,
    );
    signatureCache.set(id, sig);
  }
  return signatureCache.get(id);
}

// Empty edges are cut off first, so the space around the content has no effect.
function trimmedSignature(image, x, y, w, h, scale) {
  const canvas = document.createElement('canvas');
  const W = (canvas.width = Math.max(8, Math.round(w * scale)));
  const H = (canvas.height = Math.max(8, Math.round(h * scale)));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, x, y, w, h, 0, 0, W, H);

  const data = ctx.getImageData(0, 0, W, H).data;
  const bg = 4 * (W * 2 + 2);
  let left = W;
  let right = 0;
  let top = H;
  let bottom = 0;
  for (let j = 1; j < H - 1; j++) {
    for (let i = 1; i < W - 1; i++) {
      const px = (j * W + i) * 4;
      const diff =
        Math.abs(data[px] - data[bg]) +
        Math.abs(data[px + 1] - data[bg + 1]) +
        Math.abs(data[px + 2] - data[bg + 2]);
      if (diff > 40) {
        if (i < left) left = i;
        if (i > right) right = i;
        if (j < top) top = j;
        if (j > bottom) bottom = j;
      }
    }
  }
  if (right - left < 10 || bottom - top < 6) {
    left = top = 0;
    right = W - 1;
    bottom = H - 1;
  }
  const width = right - left + 1;
  return features(canvas, left, top, width, bottom - top + 1, width / 480);
}

// A blurred GRID × GRID layout of the content: three color channels and the amount of detail.
// A white background counts as nothing.
function features(source, x0, y0, w0, h0, size) {
  const W = GRID * 4;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = W;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, x0, y0, w0, h0, 0, 0, W, W);

  const data = ctx.getImageData(0, 0, W, W).data;
  const raw = new Float32Array(GRID * GRID * 4);
  const values = new Float32Array(GRID * GRID * 4);
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const cell = ((y >> 2) * GRID + (x >> 2)) * 4;
      const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
      const lightBefore = x ? (data[i - 4] + data[i - 3] + data[i - 2]) / 3 : light;
      for (let ch = 0; ch < 3; ch++) raw[cell + ch] += (255 - data[i + ch]) / 16;
      raw[cell + 3] += Math.abs(light - lightBefore) / 4;
    }
  }

  let ink = 0;
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      for (let ch = 0; ch < 4; ch++) {
        let total = 0;
        let weight = 0;
        for (let dy = -1; dy < 2; dy++) {
          for (let dx = -1; dx < 2; dx++) {
            const Y = y + dy;
            const X = x + dx;
            if (Y < 0 || X < 0 || Y >= GRID || X >= GRID) continue;
            const m = (dy ? 1 : 2) * (dx ? 1 : 2);
            total += m * raw[(Y * GRID + X) * 4 + ch];
            weight += m;
          }
        }
        ink += values[(y * GRID + x) * 4 + ch] = total / weight;
      }
    }
  }
  return { values, ink, ratio: Math.log(h0 / w0), size };
}

function distance(a, b) {
  let total = 0;
  for (let i = 0; i < a.values.length; i++) total += Math.abs(a.values[i] - b.values[i]);
  return (
    total / (a.ink + b.ink || 1) + 0.3 * Math.abs(a.ratio - b.ratio) + Math.abs(a.size - b.size)
  );
}

function closest(sig, candidates) {
  return candidates
    .map((candidate) => ({ key: candidate.key, d: distance(sig, candidate.sig) }))
    .sort((a, b) => a.d - b.d)[0];
}

// The nearest variant of each block, the most similar block first.
function similarBlocks(section) {
  const me = allSections().find((entry) => entry.section.id === section.id);
  const sig = me && signature(me.page, me.section);
  if (!sig) return [];

  const best = new Map();
  for (const entry of allSections()) {
    const key = entry.section.key;
    if (!key || key === 'footer' || entry.section.id === section.id) continue;
    const other = signature(entry.page, entry.section);
    const d = other ? distance(sig, other) : 1e9;
    const block = baseName(key);
    if (!best.has(block) || best.get(block).d > d) best.set(block, { key, d });
  }
  return [...best.values()].sort((a, b) => a.d - b.d);
}

const clearWinner = (matches) =>
  matches.length > 0 &&
  matches[0].d < 0.2 &&
  (matches.length < 2 || matches[0].d < 0.8 * matches[1].d);

async function shotSignatures(list) {
  const loaded = await Promise.all(
    list.map(async (shot) => {
      try {
        const image = await loadImage(shotUrl(shot));
        const sig = trimmedSignature(image, 0, 0, image.naturalWidth, image.naturalHeight, 1 / 3);
        return { key: shot.key, sig };
      } catch {}
    }),
  );
  return loaded.filter(Boolean);
}

function markGuess(section, d) {
  if (d > EXACT_LIMIT) section.guess = true;
  else delete section.guess;
}

// With several screenshots of one block (-2, -3…) takes the most similar one,
// and asks the user to confirm when it is not sure.
function pickVariant(entry, pics) {
  const variants = pics.filter((pic) => baseName(pic.key) === baseName(entry.section.key));
  const sig = variants.length > 1 && signature(entry.page, entry.section);
  if (!sig) return;
  const nearest = closest(sig, variants);
  entry.section.key = nearest.key;
  if (nearest.d >= VARIANT_LIMIT) entry.section.guess = 'variant';
  else markGuess(entry.section, nearest.d);
}

// Runs once for a new project, and again when a folder with screenshots is added later.
async function identify(isNew) {
  linkShots();
  const all = pages.flatMap((page) =>
    state.sections[page.id].map((section) => ({ page, section })),
  );

  const groups = new Map();
  if (!isNew) {
    for (const entry of all) {
      if (UNNAMED.test(entry.section.key)) pushTo(groups, entry.section.key, entry);
    }
  } else if (all.some((entry) => entry.section.key)) {
    for (const entry of all) pushTo(groups, entry.section.key, entry);
  } else {
    cluster(all).forEach((list, i) => list.forEach((entry) => pushTo(groups, '#' + i, entry)));
  }

  const pics = await shotSignatures([...shots.values()]);
  const numbers = new Map();

  for (const [key, list] of groups) {
    const setName = (name) => list.forEach((entry) => (entry.section.key = name));

    if (key === 'footer' || (isNew && list[0].section.hint === 'footer')) {
      setName('footer');
      continue;
    }

    let best = null;
    for (const { page, section } of list.slice(0, 12)) {
      const sig = signature(page, section);
      if (!sig) continue;
      for (const pic of pics) {
        const d = distance(sig, pic.sig);
        if (!best || d < best.d) best = { d, key: pic.key };
      }
    }
    if (best && best.d < MATCH_LIMIT) {
      for (const entry of list) {
        entry.section.key = best.key;
        if (best.d > EXACT_LIMIT) entry.section.guess = true;
        pickVariant(entry, pics);
      }
      continue;
    }
    if (!isNew) continue;

    // No screenshot matches: the group gets a number, and remembers where it came from
    // so that a name can be suggested later.
    const fromCluster = key[0] === '#';
    const block = baseName(key);
    if (!numbers.has(block)) {
      numbers.set(block, 'section' + String(numbers.size + 1).padStart(2, '0'));
    }
    const number = numbers.get(block);
    const name = fromCluster ? number : number + key.slice(block.length);
    setName(name);
    state.origin[name] = fromCluster
      ? list.map((entry) => entry.section.hint).find(Boolean) || ''
      : key;
    state.origin[number] ||= fromCluster ? state.origin[name] : block;
  }

  if (!isNew) {
    // Blocks the user named before the folder was added: only the variant is still unknown.
    for (const block of new Set(pics.map((pic) => baseName(pic.key)))) {
      const list = all.filter((entry) => inBlock(entry.section, block));
      const untouched =
        !list.some((entry) => entry.section.guess) &&
        list.every((entry) => entry.section.key === block);
      if (untouched) list.forEach((entry) => pickVariant(entry, pics));
    }
  }

  state.matched = stateKey;
  state.seen = shotFiles.map((file) => file.key);
  save();
}

// Starts from the groups made from the Figma layers and merges those whose images are
// practically the same too.
function cluster(entries) {
  const groups = new Map();
  for (const entry of entries) {
    entry.sig = signature(entry.page, entry.section);
    pushTo(groups, entry.section.grp || entry.section.id, entry);
  }
  if (entries.every((entry) => entry.page.checked)) return [...groups.values()];

  const alike = (a, b) =>
    a.sig &&
    a.section.hint !== 'footer' &&
    b[0].section.hint !== 'footer' &&
    b.slice(0, 5).some((entry) => entry.sig && distance(entry.sig, a.sig) < 0.12);

  const merged = [];
  for (const group of groups.values()) {
    const target = merged.find((list) => list.slice(0, 5).some((entry) => alike(entry, group)));
    if (target) target.push(...group);
    else merged.push(group);
  }
  return merged;
}

// Screenshots added to the folder after the first recognition.
async function matchNew() {
  const used = new Set(everySection().map((section) => section.key));
  const seen = new Set(state.seen || []);
  const added = [...shots.values()].filter((shot) => !seen.has(shot.file) && !used.has(shot.key));
  if (state.seen && shotFiles.every((file) => seen.has(file.key))) return;

  const keyAtStart = stateKey;
  const pics = added.length ? await shotSignatures([...shots.values()]) : [];
  if (stateKey !== keyAtStart) return;

  const isAdded = new Set(added.map((shot) => shot.key));
  const matches = [];
  for (const entry of allSections()) {
    const key = entry.section.key;
    if (!key || key === 'footer') continue;
    const sig = pics.length && signature(entry.page, entry.section);
    if (!sig) continue;

    const unnamed = UNNAMED.test(key);
    const candidates = pics.filter(
      (pic) => isAdded.has(pic.key) && (unnamed || baseName(pic.key) === baseName(key)),
    );
    const nearest = closest(sig, candidates);
    const current = pics.find((pic) => pic.key === key);
    if (
      nearest &&
      nearest.d < MATCH_LIMIT &&
      (!current || nearest.d < distance(sig, current.sig))
    ) {
      matches.push({ entry, nearest, was: key, unnamed });
    }
  }

  const apply = () => {
    state.seen = shotFiles.map((file) => file.key);
    for (const { entry, nearest, was, unnamed } of matches) {
      if (unnamed) {
        // the whole group gets the name
        for (const other of allSections()) {
          if (other.section.key !== was) continue;
          other.section.key = nearest.key;
          other.section.guess = true;
          pickVariant(other, pics);
        }
        for (const field of ['colors', 'kind', 'checked', 'off', 'skip']) {
          if (state[field][was] === undefined) continue;
          state[field][baseName(nearest.key)] ??= state[field][was];
          delete state[field][was];
        }
      }
      entry.section.key = nearest.key;
      markGuess(entry.section, nearest.d);
    }
  };

  if (!matches.length) {
    apply();
    return save();
  }
  change(apply);
  const names = [...new Set(matches.map((match) => match.nearest.key))];
  const few = names.slice(0, 4).join(', ');
  const list = names.length > 4 ? tr`${few} and ${names.length - 4} more` : few;
  toast(tr`Recognized from the folder: ${list}. Cmd+Z to undo.`, 8000);
}
