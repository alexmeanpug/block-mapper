'use strict';

/* Block names: what is allowed, what to suggest, and renaming on all pages at once. */

const VALID_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SYNONYMS = {
  heading: ['title', 'headline'],
  content: ['text', 'copy'],
  image: ['media', 'photo'],
  images: ['gallery', 'photos'],
  cta: ['button', 'action'],
  grid: ['cards', 'columns'],
  list: ['items', 'checklist'],
  form: ['contact-form', 'inquiry'],
  hero: ['banner', 'header'],
  slider: ['carousel', 'gallery'],
  text: ['content', 'copy'],
};

// Fields of the state that are kept per block name.
const BLOCK_FIELDS = ['colors', 'kind', 'checked', 'off', 'lit', 'skip'];

const slug = (text) =>
  text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const takenNames = () =>
  new Set(
    [...shots.keys(), ...everySection().map((section) => section.key)]
      .filter(Boolean)
      .map(baseName),
  );

function freeVariant(block) {
  const used = new Set([...shots.keys(), ...everySection().map((section) => section.key)]);
  let n = 2;
  while (used.has(`${block}-${n}`)) n++;
  return `${block}-${n}`;
}

// Prepared names for the kind of section first, then the same names with synonyms swapped in.
function suggestions(section) {
  const key = section.key;
  const block = key && baseName(key);
  const sources = key
    ? [state.origin[key] || key, state.origin[block] || block]
    : similarBlocks(section)
        .slice(0, 3)
        .map((match) => baseName(match.key))
        .map((name) => state.origin[name] || name);

  const names = [
    ...(UNNAMED.test(key) ? sources : []),
    ...sources.flatMap((source) => nameIdeas[source] || []),
  ].filter((name) => name && !UNNAMED.test(name));

  const seeds = [...sources.filter((source) => !UNNAMED.test(source)).map(baseName), ...names];
  for (const seed of seeds) {
    const words = seed.split('-');
    words.forEach((word, i) => {
      for (const synonym of SYNONYMS[word] || []) {
        names.push([...words.slice(0, i), synonym, ...words.slice(i + 1)].join('-'));
      }
    });
  }

  const taken = takenNames();
  return [...new Set(names)].filter((name) => !taken.has(baseName(name)) && VALID_NAME.test(name));
}

let suggested = { id: null, at: 0 }; // which three suggestions are shown for which section

function suggestionButtons(section, againAction = 'again') {
  const id = section.id + section.key;
  if (suggested.id !== id) suggested = { id, at: 0 };
  const list = suggestions(section);
  if (!list.length) return '';

  const shown = Array.from(
    { length: Math.min(3, list.length) },
    (_, i) => list[(suggested.at + i) % list.length],
  );
  const buttons = shown.map((name) => `<button data-name="${esc(name)}">${esc(name)}</button>`);
  if (list.length > 3) {
    buttons.push(`<button class="re" data-a="${againAction}">${tr('Suggest again')}</button>`);
  }
  return buttons.join('');
}

// A new name applies to all sections of the block on all pages, and to its screenshots.
// With onlyVariant just that one variant becomes a block of its own.
function applyName(oldKey, name, onlyVariant) {
  const oldBlock = baseName(oldKey);
  const affected = (key) => (onlyVariant ? key === oldKey : baseName(key) === oldBlock);
  const renamed = (key) => (onlyVariant ? name : name + key.slice(oldBlock.length));

  for (const section of everySection()) {
    if (!section.key || !affected(section.key)) continue;
    section.key = renamed(section.key);
    delete section.guess;
  }
  for (const file of shotFiles) {
    const key = state.alias[file.key] || file.key;
    if (affected(key)) state.alias[file.key] = renamed(key);
  }

  const source = onlyVariant ? oldKey : oldBlock;
  state.origin[name] = state.origin[source] || source;
  for (const field of BLOCK_FIELDS) {
    if (state[field][oldBlock] === undefined) continue;
    state[field][name] = state[field][oldBlock];
    if (!onlyVariant) delete state[field][oldBlock];
  }
  if (onlyVariant) {
    delete state.colors[name];
    assignColor(name);
  }
}

// Renames the block of the selected section. Returns true when the name is accepted.
function rename(text, onlyVariant) {
  const { section } = findSection(selectedId);
  const name = slug(text);
  const oldKey = section.key;

  if (!name) return toast(tr('Enter a block name'));
  if (oldKey && name === (onlyVariant ? oldKey : baseName(oldKey))) return true;

  if (!oldKey) {
    activeBlock = baseName(name);
    change(() => {
      section.key = name;
      delete section.guess;
      state.checked[activeBlock] = true;
      assignColor(activeBlock);
    });
    revealActive();
    return true;
  }

  if (/-\d+$/.test(name)) {
    return toast(tr('A number at the end is reserved for variants, enter a name without it'));
  }
  if (takenNames().has(name)) {
    if (!UNNAMED.test(oldKey)) {
      return toast(tr`${name} already exists. Choose it under “Which block is this”.`);
    }
    // an unnamed block joins the existing one
    const existing =
      [...shots.keys()].find((key) => key === name) ||
      allSections()
        .map((entry) => entry.section.key)
        .find((key) => key && baseName(key) === name);
    assignKey(existing);
    toast(tr`Added to ${name}`);
    return true;
  }

  activeBlock = name;
  change(() => applyName(oldKey, name, onlyVariant));
  revealActive();
  toast(tr`New name: ${name}. Cmd+Z restores the old one.`);
  return true;
}
