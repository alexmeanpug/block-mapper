'use strict';

/* Toolbar, keyboard and loading of the project. */

function setDrawing(on) {
  drawing = on;
  if (on && state.cut) {
    state.cut = false;
    build();
  }
  view.classList.toggle('drawing', on);
  $('#draw').setAttribute('aria-pressed', on);
  if (on) toast(tr('Drag the mouse over a section on the page'));
}

$('#draw').onclick = () => setDrawing(!drawing);

$('#cut').onclick = () => {
  state.cut = !state.cut;
  save();
  build();
};

$('#alpha').oninput = (e) => {
  state.alpha = +e.target.value;
  world.style.setProperty('--al', state.alpha + '%');
  save();
};

$('#plus').onclick = () => zoomFromCenter(1.3);
$('#minus').onclick = () => zoomFromCenter(1 / 1.3);
$('#zoom').onclick = fitAll;

$('#pages').onchange = (e) => {
  const page = pages.find((p) => p.id === e.target.value);
  if (state.hidden[page.id]) change(() => delete state.hidden[page.id]);
  fitPage(page);
};

$('#hide').onclick = () => {
  const list = visiblePages();
  const page = pageAtCenter();
  const i = list.indexOf(page);
  if (list.length < 2) return toast(tr('At least one page has to stay'));
  selectedId = activeBlock = null;
  panel.hidden = true;
  change(() => (state.hidden[page.id] = true));
  fitPage(list[i + 1] || list[i - 1]);
  toast(tr`Hidden: ${page.name}. The “Show hidden” button brings it back.`);
};

$('#unhide').onclick = () => {
  const page = pageAtCenter();
  const leftBefore = page.left;
  const count = pages.filter((p) => state.hidden[p.id]).length;
  change(() => (state.hidden = {}));
  // the pages that came back push this one to the right: keep it where it was on screen
  camera.x -= (page.left - leftBefore) * camera.z;
  applyCamera();
  toast(tr`Pages brought back: ${count}. Cmd+Z hides them again.`);
};

$('#next').onclick = () => {
  const list = visiblePages();
  const page = pageAtCenter();
  const i = list.indexOf(page);
  change(() => (state.done[page.id] = true));
  const next = [...list.slice(i + 1), ...list.slice(0, i)].find((p) => !state.done[p.id]);
  if (next) {
    fitPage(next);
  } else {
    fitAll();
    toast(tr('All pages are reviewed'));
  }
};

addEventListener('keydown', (e) => {
  const typingText = e.target.matches('input:not([type=checkbox]):not([type=range]),select');
  if (typingText || document.querySelector('dialog[open]')) return;
  const withCmd = e.metaKey || e.ctrlKey;

  if (withCmd && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
  } else if (e.key === ' ' && selectedId && !e.target.matches('button,a')) {
    e.preventDefault();
    if (!e.repeat) openPreview(selectedId);
  } else if (e.key === 'Escape') {
    if (brush) setBrush('');
    else if (drawing) setDrawing(false);
    else deselect();
  } else if (e.shiftKey && e.code === 'Digit1') {
    fitAll();
  } else if (e.key === '+' || e.key === '=') {
    if (!withCmd) zoomFromCenter(1.3);
  } else if (e.key === '-') {
    if (!withCmd) zoomFromCenter(1 / 1.3);
  }
});

addEventListener('resize', () => {
  if (brush) {
    build();
    fitGrid();
  } else {
    applyCamera();
  }
});

// When the window gets focus again: pick up screenshots added to the folder in the meantime,
// and reload if the project was changed in another window.
addEventListener('focus', async () => {
  if (!state) return;
  try {
    const data = await (await fetch('api/data')).json();
    if (data.key !== stateKey) return;

    if (!saveTimer && !stale && (data.state?.rev || 0) > revision) {
      await saving;
      if ((data.state.rev || 0) > revision) return location.reload();
    }
    if (JSON.stringify(data.shots) !== JSON.stringify(shotFiles)) {
      shotFiles = data.shots;
      build();
      drawSide();
      drawPanel();
      await matchNew();
    }
  } catch {}
});

// A new language: save the work, then draw everything again.
document.addEventListener('change', async (e) => {
  if (!e.target.matches('select.lang')) return;
  localStorage.setItem(LANG_KEY, e.target.value);
  if (state) await flush();
  location.reload();
});

function showFirstRun() {
  $('#side').inert = $('#bar').inert = true;
  $('#start').hidden = false;
  $('#start button').onclick = openSettings;
  return openSettings();
}

async function boot() {
  const data = await (await fetch('api/data')).json();
  nameIdeas = await (await fetch('names.json')).json();
  pages = data.pages;
  shotFiles = data.shots;
  stateKey = data.key;
  imageBase = 'img/' + data.id;
  blocksFolder = data.folder;
  $('#pname').textContent = data.name;
  document.title = data.id ? `Block Mapper – ${data.name}` : 'Block Mapper';
  if (!pages.length) return showFirstRun();

  state = Object.assign(defaultState(), data.state);
  revision = state.rev || 0;
  delete state.rev;
  for (const page of pages) {
    if (!state.sections[page.id]) state.sections[page.id] = page.sections;
  }
  pages.sort((a, b) => a.x - b.x);
  $('#alpha').value = state.alpha;

  // A project the app has not seen yet, or one that just got a folder with screenshots,
  // needs its sections recognized before the user can work.
  const isNew = !data.state && !data.known;
  const folderAdded = data.state && !data.known && shotFiles.length && state.matched !== stateKey;
  const lowImagesLoaded = loadLowImages();
  build();
  drawSide();
  fitPage(visiblePages()[0]);

  if (isNew || folderAdded) {
    $('#side').inert = view.inert = true;
    toast(tr('Recognizing sections…'), 60000);
    try {
      await lowImagesLoaded.catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 50));
      await identify(isNew);
    } finally {
      $('#side').inert = view.inert = false;
    }
    build();
    drawSide();
    if (data.note) toast(trMsg(data.note), 15000);
    else toast(tr('Done'));
  }

  lowImagesLoaded.then(
    async () => {
      if (selectedId) drawPanel();
      if (state.matched || data.known) await matchNew();
    },
    () => {},
  );
}

localize(document.body);
$('#lang').innerHTML = langSelect();

if (location.protocol === 'file:') {
  document.body.innerHTML =
    '<p style="margin:auto;padding:24px;font-size:16px">Start the app by double-clicking Start.command, then open <a href="http://localhost:4848" style="color:var(--acc)">localhost:4848</a>.</p>';
} else {
  boot().catch((err) => toast(tr`Loading error: ${err.message}`));
}
