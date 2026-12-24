'use strict';

/* A page is a regular page, an archive or a single. The type is marked by clicking pages. */

const PAGE_TYPES = { archive: tr('Archive'), single: 'Single' };
const MARKING_HEIGHT = 2200; // while marking, only the top of each page is shown
const TITLE_HEIGHT = 46;

let brush = ''; // the type that a click gives to a page, '' when not marking
let typeFilter = '';
let typeStep = -1;

const pageType = (page) => state.ptype[page.id] || 'page';
const topBarHeight = () => $('#types').offsetHeight;

function pageTitle(page) {
  const type = state.ptype[page.id];
  return page.name + (type ? ` (${PAGE_TYPES[type].toLowerCase()})` : '');
}

// Pages in rows, as large as the window allows.
function markingGrid() {
  const list = visiblePages();
  const cellWidth = Math.max(...list.map((page) => page.w)) + PAGE_GAP;
  const W = view.clientWidth - 30;
  const H = view.clientHeight - topBarHeight() - 20;
  let grid;
  for (let columns = 1; columns <= list.length; columns++) {
    const rows = Math.ceil(list.length / columns);
    let zoom = W / (columns * cellWidth);
    // the title keeps its size on screen, so the row height depends on the zoom
    for (let i = 0; i < 3; i++) {
      zoom = Math.min(
        W / (columns * cellWidth),
        H / (rows * (MARKING_HEIGHT + TITLE_HEIGHT / zoom)),
      );
    }
    if (!grid || zoom > grid.zoom) {
      grid = { columns, cellWidth, cellHeight: MARKING_HEIGHT + TITLE_HEIGHT / zoom, zoom };
    }
  }
  return grid;
}

function fitGrid() {
  const grid = markingGrid();
  const columns = Math.min(grid.columns, visiblePages().length);
  const width = (columns * grid.cellWidth - PAGE_GAP) * grid.zoom;
  camera = { z: grid.zoom, x: (view.clientWidth - width) / 2, y: topBarHeight() + 42 };
  applyCamera();
}

function setBrush(type) {
  const wasMarking = !!brush;
  brush = type;
  if (type) {
    typeFilter = '';
    setDrawing(false);
    if (selectedId) deselect();
  }
  view.classList.toggle('typing', !!type);
  drawTypeBar();
  if (wasMarking !== !!type) {
    build();
    type ? fitGrid() : fitAll();
  } else {
    drawTypeBar();
    fadeOtherTypes();
  }
}

function togglePageType(page) {
  change(() => {
    if (state.ptype[page.id] === brush) delete state.ptype[page.id];
    else state.ptype[page.id] = brush;
  });
}

function fadeOtherTypes() {
  for (const [page, el] of pageEls) {
    el.classList.toggle('fade', !!typeFilter && pageType(page) !== typeFilter);
  }
}

// Shows only pages of one type. Clicking the same type again goes to its next page.
function showOnlyType(type) {
  if (brush) setBrush('');
  const list = visiblePages().filter((page) => !type || pageType(page) === type);
  typeStep = type && typeFilter === type ? (typeStep + 1) % list.length : -1;
  typeFilter = type;
  drawTypeBar();
  fadeOtherTypes();

  if (typeStep >= 0) return fitPage(list[typeStep]);
  if (!type) return fitAll();
  if (!list.length) return;
  if (list.length === 1) return fitPage(list[0]);
  const first = list[0];
  const last = list[list.length - 1];
  const height = Math.max(...list.map((page) => page.h)) + 300;
  fit(first.left, -300, last.left + last.w - first.left, height, 0.5);
}

function drawTypeBar() {
  const count = (type) => visiblePages().filter((page) => pageType(page) === type).length;

  const filterButton = (type, label, n) => {
    const title = type
      ? tr('Other pages fade out. Click again for the next one.')
      : tr('Show all pages');
    const pressed = !brush && typeFilter === type;
    return `<button data-only="${type}" aria-pressed="${pressed}" title="${title}" ${n ? '' : 'disabled'}>${label} ${n}</button>`;
  };
  const brushButton = ([type, label]) =>
    `<button data-brush="${type}" class="t-${type}" aria-pressed="${brush === type}">${label} ${count(type)}</button>`;

  const bar = $('#types');
  if (brush) {
    bar.innerHTML =
      `<span>${tr('Click the pages that are:')}</span>` +
      Object.entries(PAGE_TYPES).map(brushButton).join('') +
      `<button data-brush="" class="pri">${tr('Done')}</button>`;
  } else {
    bar.innerHTML =
      filterButton('', tr('All'), visiblePages().length) +
      filterButton('page', tr('Pages'), count('page')) +
      filterButton('archive', tr('Archives'), count('archive')) +
      filterButton('single', 'Single', count('single')) +
      '<span class="sep"></span>' +
      `<button data-brush="archive">${tr('Mark archives and singles')}</button>`;
  }
  view.style.setProperty('--tb', bar.offsetHeight + 'px');
}

$('#types').onclick = (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.only !== undefined) return showOnlyType(button.dataset.only);
  setBrush(button.dataset.brush);
};
