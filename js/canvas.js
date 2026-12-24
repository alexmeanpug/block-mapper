'use strict';

/* The canvas: pages side by side, sections over them, zoom and mouse. */

const MAX_ZOOM = 3;

const classes = (...names) => names.filter(Boolean).join(' ');
const freeWidth = () => view.clientWidth - (panel.hidden ? 0 : PANEL_WIDTH);

// In the "Sliced" view sections are pushed apart. Returns how many gaps go above each one.
function cutOffsets(sections) {
  const offsets = new Map();
  for (const section of [...sections].sort((a, b) => a.y - b.y)) {
    let n = 0;
    for (const [above, k] of offsets) {
      const isAbove = above.y + above.h <= section.y + 40;
      const overlaps = above.x < section.x + section.w && section.x < above.x + above.w;
      if (isAbove && overlaps) n = Math.max(n, k + 1);
    }
    offsets.set(section, n);
  }
  return offsets;
}

function build() {
  linkShots();
  autoKinds = detectKinds();
  drawTypeBar();
  world.classList.toggle('cutmode', state.cut);
  world.textContent = '';
  sectionEls.clear();
  pageEls.clear();
  $('#cut').setAttribute('aria-pressed', state.cut);

  const grid = brush && markingGrid();
  let x = 0;
  for (const [i, page] of visiblePages().entries()) {
    if (grid) {
      page.left = (i % grid.columns) * grid.cellWidth;
      page.top = Math.floor(i / grid.columns) * grid.cellHeight;
    } else {
      page.left = x;
      page.top = 0;
      x += page.w + PAGE_GAP;
    }
    const el = pageElement(page, grid);
    world.append(el);
    pageEls.set(page, el);
  }
  world.style.setProperty('--al', state.alpha + '%');
  applyCamera();
}

function pageElement(page, grid) {
  const type = state.ptype[page.id];
  const el = document.createElement('div');
  el.className = classes(
    'page',
    state.done[page.id] && 'done',
    type && 't-' + type,
    typeFilter && pageType(page) !== typeFilter && 'fade',
  );
  const clip = grid
    ? `clip-path:inset(-${grid.cellHeight}px -60px ${Math.max(0, page.h - MARKING_HEIGHT)}px -60px);`
    : '';
  el.style.cssText = `left:${page.left}px;top:${page.top}px;${clip}width:${page.w}px;height:${page.h}px;--w:${page.w}px`;

  el.innerHTML = `<div class="ttl">${esc(page.name)}</div>`;
  const title = el.firstChild;
  title.title = pageTitle(page);
  title.onclick = () => (brush ? togglePageType(page) : fitPage(page));

  if (!state.cut) el.append(picture(page, 0, 0, page.h));
  const offsets = state.cut && cutOffsets(state.sections[page.id]);
  for (const section of state.sections[page.id]) {
    const sectionEl = sectionElement(page, section, offsets);
    el.append(sectionEl);
    sectionEls.set(section.id, sectionEl);
  }
  el.insertAdjacentHTML('beforeend', `<div class="ty"><b>${PAGE_TYPES[type] || ''}</b></div>`);
  return el;
}

function sectionElement(page, section, offsets) {
  const block = section.key ? baseName(section.key) : '';
  const skipped = isSkipped(section);
  const dimmed = isDimmed(section) && !skipped;
  const checked = block && state.checked[block] && !dimmed && !skipped;

  const el = document.createElement('div');
  el.className = classes(
    'sec',
    checked && 'on',
    dimmed && 'off',
    skipped && 'skip',
    section.id === selectedId && 'sel',
    section.key !== 'footer' && !shots.has(section.key) && 'miss',
  );
  el.dataset.id = section.id;
  const top = section.y + (offsets ? offsets.get(section) * CUT_GAP : 0);
  const color = block ? blockColor(block) : '#ff5c5c';
  el.style.cssText = `left:${section.x}px;top:${top}px;width:${section.w}px;height:${section.h}px;--c:${color}`;

  if (state.cut) el.append(picture(page, section.x, section.y, section.h));
  const label = esc(blockLabel(section.key || '')) + (skipped ? '<br>' + tr('skipped') : '');
  el.insertAdjacentHTML(
    'beforeend',
    `<div class="ov"></div><div class="lb">${label}</div><div class="h t"></div><div class="h b"></div>`,
  );
  return el;
}

// A window onto the page image. The small image is always there,
// sharp tiles are added only for the part that is on screen.
function picture(page, x, y, height) {
  const el = document.createElement('div');
  el.className = 'pic';
  const inner = document.createElement('div');
  inner.style.cssText = `position:absolute;left:${-x}px;top:${-y}px;width:${page.w}px;height:${page.h}px`;
  inner.innerHTML = `<img src="${imageBase}/low/${page.id}.jpg" alt="" style="height:100%">`;
  inner.page = page;
  inner.from = y;
  inner.to = y + height;
  inner.tiles = new Map();
  el.append(inner);
  return el;
}

function loadTiles() {
  const viewRect = view.getBoundingClientRect();
  const sharp = camera.z * devicePixelRatio > 0.34;

  for (const el of world.querySelectorAll('.pic')) {
    const inner = el.firstChild;
    const rect = inner.getBoundingClientRect();
    const page = inner.page;
    const wanted = new Set();
    if (sharp && rect.right > viewRect.left && rect.left < viewRect.right) {
      const from = Math.max(inner.from, (viewRect.top - 300 - rect.top) / camera.z);
      const to = Math.min(inner.to, (viewRect.bottom + 300 - rect.top) / camera.z);
      for (let i = Math.floor(from / TILE_HEIGHT); from < to && i * TILE_HEIGHT < to; i++) {
        wanted.add(i);
      }
    }

    for (const [i, image] of inner.tiles) {
      if (wanted.has(i)) continue;
      image.remove();
      inner.tiles.delete(i);
    }
    for (const i of wanted) {
      if (inner.tiles.has(i)) continue;
      const image = new Image();
      image.alt = '';
      image.src = `${imageBase}/tiles/${page.id}/${i}.jpg`;
      const height = Math.min(TILE_HEIGHT, page.h - i * TILE_HEIGHT);
      image.style.cssText = `top:${i * TILE_HEIGHT}px;height:${height}px`;
      image.onerror = () => {
        // no tiles (ffmpeg is not installed): fall back to the whole PNG
        image.remove();
        if (inner.full) return;
        inner.full = new Image();
        inner.full.alt = '';
        inner.full.src = `${imageBase}/pages/${page.id}.png`;
        inner.full.style.cssText = `top:0;height:${page.h}px`;
        inner.append(inner.full);
      };
      inner.append(image);
      inner.tiles.set(i, image);
    }
  }
}

/* Camera */

let tileTimer;

function applyCamera() {
  world.style.transform = `translate(${camera.x}px,${camera.y}px) scale(${camera.z})`;
  world.style.setProperty('--iz', 1 / camera.z);
  $('#zoom').textContent = Math.round(camera.z * 100) + '%';
  sizeLabels();
  clearTimeout(tileTimer);
  tileTimer = setTimeout(loadTiles, 80);
  const page = pageAtCenter();
  if (page) $('#pages').value = page.id;
}

// The name over a section stays readable when the canvas is zoomed out,
// as long as it fits into the section.
function sizeLabels() {
  for (const { section } of allSections()) {
    const el = sectionEls.get(section.id);
    if (!el) continue;
    const labelled =
      el.classList.contains('on') || el.classList.contains('off') || el.classList.contains('skip');
    if (!labelled) continue;

    const longestWord = Math.max(...section.key.split('-').map((word) => word.length + 1));
    const length = section.key.length;
    let size = Math.max(110, 15 / camera.z);
    size = Math.min(size, (section.w * 0.92) / (longestWord * 0.62));
    const lines = Math.ceil((length * size * 0.62) / (section.w * 0.92));
    if (lines * size * 1.05 > section.h * 0.92) {
      size = Math.max(
        (section.h * 0.92) / (lines * 1.05),
        Math.min(section.h * 0.8, (section.w * 0.92) / (length * 0.62)),
      );
    }
    el.querySelector('.lb').style.fontSize = size + 'px';
  }
}

function pageAtCenter() {
  const center = (freeWidth() / 2 - camera.x) / camera.z;
  const offset = (page) => Math.abs(page.left + page.w / 2 - center);
  const list = visiblePages();
  return list.reduce((best, page) => (offset(page) < offset(best) ? page : best), list[0]);
}

// The whole site can always fit on screen.
function minZoom() {
  const last = visiblePages().at(-1);
  const fitsAll = last ? (view.clientWidth * 0.6) / (last.left + last.w) : 1;
  return Math.min(0.015, camera.z, fitsAll);
}

function zoomAt(x, y, factor) {
  const z = Math.min(MAX_ZOOM, Math.max(minZoom(), camera.z * factor));
  const k = z / camera.z;
  camera = { x: x - (x - camera.x) * k, y: y - (y - camera.y) * k, z };
  applyCamera();
}

// Wheel events are collected here and played back smoothly.
// `left` is the zoom still to be done, as a logarithm.
const glide = { left: 0, x: 0, y: 0, frame: 0, time: 0, camera: null };

function zoomBy(x, y, amount) {
  if (glide.left * amount < 0) glide.left = 0; // a change of direction applies at once
  const limit = (z) => Math.log(z / camera.z);
  glide.x = x;
  glide.y = y;
  glide.left = Math.min(limit(MAX_ZOOM), Math.max(limit(minZoom()), glide.left + amount));
  if (!glide.frame) {
    glide.camera = camera;
    glide.time = performance.now();
    glide.frame = requestAnimationFrame(glideStep);
  }
}

function glideStep(now) {
  glide.frame = 0;
  if (glide.camera !== camera) glide.left = 0; // the view was moved elsewhere in the meantime
  if (!glide.left) return;
  const dt = Math.min(50, Math.max(8, now - glide.time));
  const step = Math.abs(glide.left) < 0.002 ? glide.left : glide.left * (1 - Math.exp(-dt / 55));
  glide.left -= step;
  glide.time = now;
  zoomAt(glide.x, glide.y, Math.exp(step));
  glide.camera = camera;
  if (glide.left) glide.frame = requestAnimationFrame(glideStep);
}

const zoomFromCenter = (factor) =>
  zoomBy(view.clientWidth / 2, view.clientHeight / 2, Math.log(factor));

function wheelZoom(e, unit) {
  const dy = e.deltaY * unit;
  const size = Math.abs(dy);
  const wheelDelta = Math.abs(e.wheelDeltaY || 0);
  // a mouse wheel with notches, not a trackpad
  const notch =
    e.deltaMode || (wheelDelta && wheelDelta % 120 === 0 && Math.abs(wheelDelta - 3 * size) > 1);
  // Mouse: one notch is a small step even when macOS accelerates it.
  // Trackpad: the zoom follows the fingers.
  const step = notch
    ? Math.min(0.2, 0.035 * size ** 0.35)
    : Math.min(0.2, size * (e.metaKey ? 0.005 : 0.01));
  return { notch, amount: -Math.sign(dy) * step };
}

function fit(x, y, w, h, maxZoom = 1) {
  const W = freeWidth();
  const H = view.clientHeight - topBarHeight() - 100;
  const z = Math.min(maxZoom, (W * 0.92) / w, (H * 0.86) / h);
  camera = {
    z,
    x: (W - w * z) / 2 - x * z,
    y: (H - h * z) / 2 - y * z + topBarHeight() + 10,
  };
  applyCamera();
}

function fitPage(page) {
  const z = Math.min(0.5, (view.clientWidth * 0.5) / page.w);
  camera = { z, x: (freeWidth() - page.w * z) / 2 - page.left * z, y: topBarHeight() + 46 };
  applyCamera();
}

function fitAll() {
  const list = visiblePages();
  const last = list[list.length - 1];
  fit(0, -300, last.left + last.w, Math.max(...list.map((page) => page.h)) + 300);
}

function fitSection(id) {
  const { page, section } = findSection(id);
  fit(page.left + section.x, sectionEls.get(id).offsetTop, section.w, section.h, 0.7);
}

/* Mouse */

let lastZoomEvent = 0;

view.addEventListener(
  'wheel',
  (e) => {
    if (e.target.closest('#panel,#bar,#types,#lang')) return;
    e.preventDefault();
    const rect = view.getBoundingClientRect();
    const unit = e.deltaMode ? 16 : 1;
    const zoom = wheelZoom(e, unit);
    const now = performance.now();

    if (e.ctrlKey || e.metaKey) {
      lastZoomEvent = now;
      if (zoom.amount) zoomBy(e.clientX - rect.left, e.clientY - rect.top, zoom.amount);
    } else if (!zoom.notch && now - lastZoomEvent < 120) {
      // Cmd was released while the trackpad still glides: do not move the canvas
      lastZoomEvent = now;
    } else {
      const sideways = e.shiftKey && !e.deltaX;
      glide.left = 0;
      camera.x -= (sideways ? e.deltaY : e.deltaX) * unit;
      camera.y -= (sideways ? 0 : e.deltaY) * unit;
      applyCamera();
    }
  },
  { passive: false },
);

function toWorld(e) {
  const rect = view.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left - camera.x) / camera.z,
    y: (e.clientY - rect.top - camera.y) / camera.z,
  };
}

const clamp = (value, min, max) => Math.round(Math.min(max, Math.max(min, value)));

// One handler for everything that starts with a press on the canvas: panning, selecting,
// drawing a new section, resizing a section and marking page types.
view.addEventListener('pointerdown', (e) => {
  if (e.button > 1 || e.target.closest('#panel,#bar,#types,#start,#lang,.ttl')) return;
  document.activeElement?.blur();
  glide.left = 0;

  const handle = !brush && e.target.closest('.h');
  const sectionEl = !brush && e.target.closest('.sec');
  const start = toWorld(e);
  const startCamera = { ...camera };
  const startPointer = { x: e.clientX, y: e.clientY };
  view.setPointerCapture(e.pointerId);

  const drawPage =
    drawing &&
    visiblePages().find(
      (page) =>
        start.x >= page.left && start.x <= page.left + page.w && start.y >= 0 && start.y <= page.h,
    );
  const resized = handle && findSection(sectionEl.dataset.id);
  const original = resized && { y: resized.section.y, h: resized.section.h };
  let moved = false;
  let rubberBand;
  let box;

  const onMove = (ev) => {
    if (Math.hypot(ev.clientX - startPointer.x, ev.clientY - startPointer.y) > 4) moved = true;
    if (!moved) return;
    const now = toWorld(ev);

    if (drawPage) {
      const x0 = clamp(Math.min(start.x, now.x) - drawPage.left, 0, drawPage.w);
      const x1 = clamp(Math.max(start.x, now.x) - drawPage.left, 0, drawPage.w);
      const y0 = clamp(Math.min(start.y, now.y), 0, drawPage.h);
      const y1 = clamp(Math.max(start.y, now.y), 0, drawPage.h);
      box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      if (!rubberBand) {
        rubberBand = document.createElement('div');
        rubberBand.id = 'rub';
        pageEls.get(drawPage).append(rubberBand);
      }
      rubberBand.style.cssText = `left:${x0}px;top:${y0}px;width:${box.w}px;height:${box.h}px`;
    } else if (handle) {
      const bottom = original.y + original.h;
      const dy = now.y - start.y;
      if (handle.classList.contains('t')) {
        const y = clamp(original.y + dy, 0, bottom - 40);
        box = { y, h: bottom - y };
      } else {
        box = { y: original.y, h: clamp(original.h + dy, 40, resized.page.h - original.y) };
      }
      sectionEl.style.top = box.y + 'px';
      sectionEl.style.height = box.h + 'px';
    } else if (!drawing) {
      view.classList.add('pan');
      camera.x = startCamera.x + ev.clientX - startPointer.x;
      camera.y = startCamera.y + ev.clientY - startPointer.y;
      applyCamera();
    }
  };

  const onUp = (ev) => {
    view.removeEventListener('pointermove', onMove);
    view.classList.remove('pan');
    rubberBand?.remove();
    if (ev.type === 'pointercancel') return build();

    const clicked = !moved && e.button === 0;
    if (drawPage && box && box.w > 40 && box.h > 40) {
      addSection(drawPage, box);
    } else if (handle && box) {
      change(() => Object.assign(findSection(resized.section.id).section, box));
    } else if (brush) {
      const page =
        clicked &&
        visiblePages().find(
          (p) =>
            start.x >= p.left &&
            start.x <= p.left + p.w &&
            start.y >= p.top &&
            start.y <= p.top + Math.min(MARKING_HEIGHT, p.h),
        );
      if (page) togglePageType(page);
    } else if (clicked && !drawing) {
      sectionEl ? select(sectionEl.dataset.id) : deselect();
    }
  };

  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp, { once: true });
  view.addEventListener('pointercancel', onUp, { once: true });
});

// A section drawn by hand. If it clearly looks like a known block, it gets that name at once.
function addSection(page, box) {
  const id = `${page.id}-n${Date.now()}`;
  setDrawing(false);
  selectedId = id;
  activeBlock = null;
  panel.hidden = false;

  const section = { id, ...box, key: '' };
  state.sections[page.id].push(section);
  const matches = similarBlocks(section);
  state.sections[page.id].pop();
  if (clearWinner(matches)) {
    section.key = matches[0].key;
    section.guess = true;
    activeBlock = baseName(section.key);
  }

  change(() => {
    state.sections[page.id].push(section);
    if (activeBlock && !state.off[activeBlock]) {
      state.checked[activeBlock] = true;
      assignColor(activeBlock);
    }
  });
  if (activeBlock) {
    revealActive();
    toast(tr`Recognized: ${section.key}`);
  }
}

/* Selection */

function select(id) {
  const { section } = findSection(id);
  const block = section.key ? baseName(section.key) : null;
  selectedId = id;
  activeBlock = block;
  panel.hidden = false;
  if (block && !state.checked[block] && !isDimmed(section) && !isSkipped(section)) {
    change(() => {
      state.checked[block] = true;
      assignColor(block);
    });
  } else {
    build();
    drawSide();
    drawPanel();
  }
  revealActive();
}

function deselect() {
  selectedId = null;
  activeBlock = null;
  panel.hidden = true;
  build();
  drawSide();
}

// Makes sure the active block is visible in the list on the left.
function revealActive() {
  if (activeBlock && !$('#list .item.active')) {
    listFilter = 'all';
    $('#q').value = '';
    drawSide();
  }
  $('#list .item.active')?.scrollIntoView({ block: 'nearest' });
}
