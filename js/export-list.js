'use strict';

/* Export list: one image for each block and variant, saved to the folder or as a ZIP. */

// Rows are either new blocks { key, id, name, unnamed, count } or screenshots that are
// already in the folder { shot, key, name }. All have { on, error, failure, done }.
let exportList = null;
const exportChoices = new Map(); // which rows are ticked, remembered while the app is open

function openExportList() {
  const hints = suggestNames();
  const newRows = [];
  for (const [key, entries] of blocksWithoutShot()) {
    if (isSkipped(entries[0].section)) continue;
    const unnamed = UNNAMED.test(key);
    newRows.push({
      key,
      id: preferred(entries).section.id,
      name: unnamed ? hints.get(key) || '' : key,
      unnamed,
      count: entries.length,
      on: exportChoices.get(key) ?? true,
      error: '',
    });
  }

  const folderRows = shotFiles
    .filter((file) => !state.skip[baseName(state.alias[file.key] || file.key)])
    .map((file) => {
      const key = 'f:' + file.folder + '/' + file.key;
      return {
        shot: { ...file, file: file.key },
        key,
        name: file.key,
        on: exportChoices.get(key) ?? false,
        error: '',
      };
    });

  exportList = { running: false, rows: [...newRows, ...folderRows] };
  drawExportList();
  $('#bulk').showModal();
  $('#bulk').scrollTop = 0;
}

const pendingRows = () => exportList.rows.filter((row) => !row.shot && !row.done);
const folderRows = () => exportList.rows.filter((row) => row.shot);

function nameError(row, counts, taken) {
  const name = row.name;
  if (!name) return tr('Enter a name.');
  if (!VALID_NAME.test(name)) return tr('Only lowercase letters, numbers and hyphens.');
  if (counts.get(name) > 1) return tr('The same name is entered twice.');
  if (row.unnamed && name !== baseName(name)) {
    return tr('A number at the end is reserved for variants.');
  }
  if (row.unnamed && taken.has(name)) return tr('Another block already has this name.');
  if (fileExists(name)) return tr('A file with this name already exists.');
  return '';
}

// Checks the names of the ticked new blocks and returns those rows.
function validateRows() {
  const taken = takenNames();
  const ticked = pendingRows().filter((row) => row.on);
  const counts = new Map();
  for (const row of ticked) counts.set(row.name, (counts.get(row.name) || 0) + 1);
  for (const row of ticked) row.error = nameError(row, counts, taken);
  return ticked;
}

function updateExportControls() {
  const ticked = validateRows();
  const invalid = ticked.some((row) => row.error);
  const total = exportList.rows.filter((row) => row.on).length;

  exportList.rows.forEach((row, i) => {
    let text = '';
    if (row.on) text = row.error && !row.done ? row.error : row.failure || '';
    $(`#bulk [data-r="${i}"] .warn`).textContent = text;
  });

  for (const [name, rows] of [
    ['new', pendingRows()],
    ['have', folderRows()],
  ]) {
    const box = $(`#bulk [data-all="${name}"]`);
    if (!box) continue;
    const n = rows.filter((row) => row.on).length;
    box.checked = n > 0 && n === rows.length;
    box.indeterminate = n > 0 && n < rows.length;
  }

  const saveButton = $('#bulk [data-a=go]');
  const zipButton = $('#bulk [data-a=zip]');
  if (saveButton) {
    saveButton.disabled = exportList.running || !ticked.length || invalid;
    saveButton.textContent = tr`Save ${ticked.length} to folder`;
  }
  zipButton.disabled = exportList.running || !total || invalid;
  zipButton.textContent = tr`Download ${total} as ZIP`;
}

function rowThumbnail({ page, section }) {
  const k = Math.min(150 / section.w, 84 / section.h, 0.4);
  const px = (value) => Math.round(value * k) + 'px';
  return `width:${px(section.w)};height:${px(section.h)};background:url(${imageBase}/low/${page.id}.jpg) -${px(section.x)} -${px(section.y)}/${px(page.w)} ${px(page.h)}`;
}

function exportRowHtml(row) {
  const index = exportList.rows.indexOf(row);
  const entry = !row.shot && findSection(row.id);
  const label = esc(row.name || blockLabel(row.key));
  const disabled = exportList.running ? 'disabled' : '';

  const image = row.shot
    ? `<img loading="lazy" src="${shotUrl(row.shot)}" alt="">`
    : `<span style="${rowThumbnail(entry)}"></span>`;
  const name =
    row.unnamed && !row.done
      ? `<input type="text" value="${esc(row.name)}" placeholder="${tr('block-name')}" aria-label="${tr('Block name')}" spellcheck="false" autocomplete="off" ${disabled}>`
      : `<b>${esc(row.name)}</b>`;
  let details;
  if (row.shot) {
    details = tr`In folder ${row.shot.folder}`;
  } else if (row.done) {
    details = tr('Saved to folder');
  } else {
    const { page, section } = entry;
    details = `${esc(page.name)} · ${section.w} × ${section.h} px${row.count > 1 ? ` · ${row.count}×` : ''}`;
  }

  return `<div class="br${row.done ? ' done' : ''}" data-r="${index}">
      <input type="checkbox" ${row.on ? 'checked' : ''} ${disabled} aria-label="${tr`Export ${label}`}">
      <button class="bt" data-a="see" aria-label="${tr`Show ${label}`}">${image}</button>
      <div class="bn">
        ${name}
        <span class="n">${details}</span>
        <div class="warn"></div>
      </div>
    </div>`;
}

function drawExportList() {
  const dialog = $('#bulk');
  const scrollTop = dialog.scrollTop;
  const disabled = exportList.running ? 'disabled' : '';

  const section = (name, title, rows) => {
    if (!rows.length) return '';
    return `<label class="bh">
        <input type="checkbox" data-all="${name}" ${disabled}>
        <b>${title} (${rows.length})</b>
      </label>
      ${rows.map(exportRowHtml).join('')}`;
  };
  const rows =
    section(
      'new',
      tr('No screenshot'),
      exportList.rows.filter((row) => !row.shot),
    ) + section('have', tr('Your screenshots'), folderRows());
  const note = blocksFolder
    ? tr(
        'Only new blocks go to the folder, existing files are not overwritten. The ZIP contains everything selected.',
      )
    : tr('To save directly to a folder, choose one in Settings.');

  dialog.innerHTML = `<header>
      <strong>${tr('Export blocks')}</strong>
      ${blocksFolder ? '<button class="pri" data-a="go"></button>' : ''}
      <button class="${blocksFolder ? '' : 'pri'}" data-a="zip"></button>
      <button data-a="x">${tr('Close')}</button>
    </header>
    <p class="note" id="bmsg" role="status">${note} ${tr('Click an image to open it.')}</p>
    ${rows || `<p class="note">${tr('No blocks to export.')}</p>`}`;
  updateExportControls();
  dialog.scrollTop = scrollTop;
}

function targetFolder(row) {
  const hasWidgets = shotFiles.some((file) => file.folder === 'Widgets');
  const isWidget =
    (hasWidgets && row.name.startsWith('widget-')) ||
    blockGroups().some((g) => g.name === baseName(row.name) && g.type === 'widget');
  return isWidget ? 'Widgets' : 'Blocks';
}

// The block takes the name of its file, on all pages.
function adoptRowName(row) {
  if (row.unnamed) {
    for (const section of everySection()) {
      if (section.key !== row.key) continue;
      section.key = row.name;
      delete section.guess;
    }
    state.origin[row.name] = state.origin[row.key] || row.name;
    for (const field of ['colors', 'kind', 'checked', 'off']) {
      if (state[field][row.key] === undefined) continue;
      state[field][row.name] = state[field][row.key];
      delete state[field][row.key];
    }
    row.key = row.name;
    row.unnamed = false;
  }
  state.checked[baseName(row.name)] = true;
  assignColor(baseName(row.name));
}

const canvasBytes = async (canvas) =>
  new Uint8Array(await (await fetch(canvas.toDataURL('image/png'))).arrayBuffer());

// Exports one row. For a ZIP the file is returned, otherwise it is saved to the folder.
async function exportRow(row, asZip) {
  if (row.shot || row.done) {
    // an image from the folder goes in as it is
    const file = row.shot || shotFiles.find((f) => f.key === row.name);
    const response = await fetch(shotUrl({ ...file, file: file.key }));
    if (!response.ok) throw Error(tr('The file could not be read.'));
    return [`${file.folder}/${file.key}.png`, new Uint8Array(await response.arrayBuffer())];
  }

  const canvas = await cutout(findSection(row.id));
  const folder = targetFolder(row);
  let zipEntry;
  if (asZip) {
    zipEntry = [`${folder}/${row.name}.png`, await canvasBytes(canvas)];
  } else {
    const data = await post('api/shot?k=' + encodeURIComponent(stateKey), {
      name: row.name,
      folder,
      png: canvas.toDataURL('image/png'),
    });
    shotFiles = data.shots;
    delete state.alias[row.name];
    row.done = true;
    row.on = false;
  }
  adoptRowName(row);
  save();
  return zipEntry;
}

async function runExport(asZip) {
  const ticked = validateRows();
  const rows = asZip ? exportList.rows.filter((row) => row.on) : ticked;
  if (!rows.length || ticked.some((row) => row.error) || exportList.running) return;

  const say = (text) => ($('#bmsg').textContent = text);
  const files = [];
  let done = 0;
  let failed = 0;
  rememberUndo();
  exportList.running = true;
  drawExportList();

  for (const row of rows) {
    const n = done + failed + 1;
    say(
      asZip
        ? tr`Preparing ${n} of ${rows.length}: ${row.name}`
        : tr`Saving ${n} of ${rows.length}: ${row.name}`,
    );
    row.failure = '';
    try {
      const file = await exportRow(row, asZip);
      if (file) files.push(file);
      done++;
    } catch (err) {
      row.failure = err.message || tr('Failed.');
      failed++;
    }
  }

  if (files.length) {
    const project = slug($('#pname').textContent) || 'block-mapper';
    download(makeZip(files), `${project}-blocks.zip`, 60000);
  }
  await flush();
  exportList.running = false;
  build();
  drawSide();
  if (selectedId) {
    activeBlock = baseName(findSection(selectedId).section.key || '') || null;
    drawPanel();
  }
  drawExportList();
  say(
    (asZip ? tr`In the ZIP: ${done}.` : tr`Saved to folder: ${done}.`) +
      (failed ? ' ' + tr`Failed: ${failed}, the reason is under each name.` : ''),
  );
}

function tickRow(row, on) {
  row.on = on;
  exportChoices.set(row.key, on);
}

$('#all').onclick = openExportList;

$('#bulk').addEventListener('cancel', (e) => {
  if (exportList.running) e.preventDefault();
});

$('#bulk').addEventListener('input', (e) => {
  const target = e.target;
  const group = target.dataset.all;
  if (group) {
    const rows = group === 'have' ? folderRows() : pendingRows();
    for (const row of rows) tickRow(row, target.checked);
    return drawExportList();
  }

  const row = exportList.rows[target.closest('[data-r]')?.dataset.r];
  if (!row) return;
  if (target.type === 'checkbox') {
    tickRow(row, target.checked);
  } else {
    row.name = target.value.trim();
    row.failure = '';
  }
  updateExportControls();
});

$('#bulk').addEventListener('click', (e) => {
  if (exportList.running) return;
  const button = e.target.closest('button');
  const action = button?.dataset.a;
  if (action === 'x' || e.target === $('#bulk')) $('#bulk').close();
  if (action === 'go' || action === 'zip') runExport(action === 'zip');
  if (action === 'see') {
    const row = exportList.rows[button.closest('[data-r]').dataset.r];
    if (row.shot) return openShotFile(row.name, row.shot);
    // the preview can change which page the block is exported from
    const onPick = row.done
      ? () => {}
      : (id) => {
          row.id = id;
          drawExportList();
        };
    openPreview(row.id, onPick);
  }
});
