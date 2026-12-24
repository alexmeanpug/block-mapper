'use strict';

const $ = (selector) => document.querySelector(selector);
const view = $('#view');
const world = $('#world');
const panel = $('#panel');

const COLORS = [
  '#ff3b6b',
  '#0d99ff',
  '#14ae5c',
  '#9747ff',
  '#ff8a00',
  '#00b8c4',
  '#e4b400',
  '#d63bd6',
  '#5b6cff',
  '#7a9a01',
];
const TILE_HEIGHT = 1500;
const PAGE_GAP = 260;
const CUT_GAP = 90;
const PANEL_WIDTH = 300;
const UNDO_LIMIT = 60;

// A block that has no real name yet is saved as section01, section02-2…
const UNNAMED = /^section\d+(-\d+)?$/;

let stateKey = '';
let imageBase = '';
let blocksFolder = '';
let pages = [];
let nameIdeas = {};
let shotFiles = []; // screenshots as the server lists them
let shots = new Map(); // the same screenshots under the name used in the app
let state;
let selectedId = null;
let activeBlock = null;
let listFilter = 'all';
let camera = { x: 0, y: 0, z: 0.05 };
let drawing = false;
let undoStack = [];
const sectionEls = new Map();
const pageEls = new Map();

function defaultState() {
  return {
    v: 1,
    sections: {},
    colors: {},
    checked: {},
    kind: {},
    ptype: {},
    done: {},
    hidden: {},
    off: {},
    autoOff: false,
    lit: {},
    skip: {},
    alias: {},
    origin: {},
    alpha: 16,
    cut: false,
  };
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// "-2", "-3" at the end of a name are variants of the same block.
const baseName = (key) => key.replace(/-\d+$/, '');
const blockLabel = (key) => (UNNAMED.test(key) ? tr`Untitled ${key.slice(7)}` : key);
const inBlock = (section, block) => section.key && baseName(section.key) === block;

function pushTo(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(Error('The image did not load'));
    image.src = url;
  });
}

function download(blob, fileName, keepFor) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), keepFor);
}

async function post(url, body = {}) {
  const response = await fetch(url, { method: 'POST', body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw Error(trMsg(data.error));
  return data;
}

/* Pages and sections */

const visiblePages = () => pages.filter((page) => !state.hidden[page.id]);
const everySection = () => Object.values(state.sections).flat();
const allSections = () =>
  visiblePages().flatMap((page) => state.sections[page.id].map((section) => ({ page, section })));
const findSection = (id) => allSections().find((entry) => entry.section.id === id);

/* Screenshots from the chosen folder */

// The name in the app can differ from the file name.
function linkShots() {
  shots = new Map();
  for (const file of shotFiles) {
    const key = state.alias[file.key] || file.key;
    const existing = shots.get(key);
    if (!existing || file.key === key) shots.set(key, { ...file, file: file.key, key });
  }
}

const shotUrl = (shot) => `shot/${shot.folder}/${encodeURIComponent(shot.file)}.png?v=${shot.v}`;

/* Dimmed and skipped blocks. Dimming is only visual, a skipped block is not exported. */

const autoDimmed = (section) =>
  state.autoOff &&
  section.guess !== 'variant' &&
  !state.lit[baseName(section.key)] &&
  shots.has(section.key);

const isDimmed = (section) =>
  !!section.key && (!!state.off[baseName(section.key)] || autoDimmed(section));

const isSkipped = (section) => !!section.key && !!state.skip[baseName(section.key)];

function blockDimmed(block) {
  if (state.off[block]) return true;
  if (!state.autoOff) return false;
  const list = allSections().filter((entry) => inBlock(entry.section, block));
  return list.length > 0 && list.every((entry) => autoDimmed(entry.section));
}

function undim(block) {
  delete state.off[block];
  if (state.autoOff) state.lit[block] = true;
}

function toggleDim(block) {
  const wasDimmed = blockDimmed(block);
  change(() => {
    if (wasDimmed) {
      undim(block);
    } else {
      state.off[block] = true;
      delete state.lit[block];
    }
  });
  toast(
    !wasDimmed
      ? tr`${blockLabel(block)} is dimmed on all pages`
      : tr`${blockLabel(block)} is undimmed again`,
  );
}

function toggleSkip(block) {
  change(() => {
    if (state.skip[block]) delete state.skip[block];
    else state.skip[block] = true;
  });
  toast(
    state.skip[block]
      ? tr`${blockLabel(block)}: skipped, it will not be exported`
      : tr`${blockLabel(block)}: included in the export again`,
  );
}

/* Colors */

function blockColor(block) {
  if (state.colors[block]) return state.colors[block];
  const hash = [...block].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return COLORS[hash % COLORS.length];
}

// Gives the block the color that is used the least so far.
function assignColor(block) {
  if (state.colors[block]) return;
  const used = Object.values(state.colors);
  const count = (color) => used.filter((c) => c === color).length;
  state.colors[block] = COLORS.reduce((best, color) => (count(color) < count(best) ? color : best));
}

/* Blocks: every name with its screenshots and the pages it is on */

function blockGroups() {
  const groups = new Map();
  const group = (name) => {
    if (!groups.has(name)) {
      groups.set(name, { name, shots: [], missing: new Set(), pages: new Map(), unsure: 0 });
    }
    return groups.get(name);
  };

  for (const shot of shots.values()) group(baseName(shot.key)).shots.push(shot);

  for (const { page, section } of allSections()) {
    if (!section.key) continue;
    const g = group(baseName(section.key));
    g.pages.set(page, (g.pages.get(page) || 0) + 1);
    if (!shots.has(section.key) && section.key !== 'footer') g.missing.add(section.key);
    if (section.guess === 'variant') g.unsure++;
  }

  for (const g of groups.values()) {
    if (g.name === 'footer') g.type = 'global';
    else if (g.shots.some((shot) => shot.folder === 'Widgets')) g.type = 'widget';
    else g.type = 'block';
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

/* Saving and undo */

let saveTimer;
let saving = Promise.resolve();
let revision = 0; // the server counts saves, so an old window cannot overwrite newer work
let stale = false;

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(sendState, 250);
}

function sendState() {
  saveTimer = 0;
  const snapshot = JSON.stringify(state);
  saving = saving
    .then(async () => {
      if (stale) return;
      const response = await fetch('api/state?k=' + encodeURIComponent(stateKey), {
        method: 'POST',
        body: JSON.stringify({ ...JSON.parse(snapshot), rev: revision }),
      });
      if (response.status === 409) {
        stale = true;
        toast(tr('The project was changed in another window. Loading the latest version…'), 60000);
        setTimeout(() => location.reload(), 2500);
        return;
      }
      if (!response.ok) throw 0;
      revision = (await response.json()).rev;
    })
    .catch(() => toast(tr('Not saved. Is the server running?'), 6000));
  return saving;
}

function flush() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    sendState();
  }
  return saving;
}

function rememberUndo() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
}

// Every change of the state goes through here: it can be undone, it is saved and drawn.
function change(apply) {
  rememberUndo();
  apply();
  save();
  build();
  drawSide();
  drawPanel();
}

function undo() {
  if (!undoStack.length) return;
  state = JSON.parse(undoStack.pop());
  if (selectedId && !findSection(selectedId)) selectedId = null;
  const key = selectedId && findSection(selectedId).section.key;
  activeBlock = key ? baseName(key) : null;
  save();
  build();
  drawSide();
  drawPanel();
}

function toast(text, ms = 3000) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.remove('on'), ms);
}
