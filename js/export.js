'use strict';

/* Preview of a section and export of one block as a PNG. */

// Exactly what goes into the PNG: the section cut from the full page image.
async function cutout({ page, section }) {
  const image = await loadImage(`${imageBase}/pages/${page.id}.png`);
  const k = image.naturalWidth / page.w;
  const canvas = document.createElement('canvas');
  canvas.width = section.w;
  canvas.height = section.h;
  canvas
    .getContext('2d')
    .drawImage(
      image,
      section.x * k,
      section.y * k,
      section.w * k,
      section.h * k,
      0,
      0,
      section.w,
      section.h,
    );
  return canvas;
}

/* Preview */

let preview = null;

// A clean cutout without lines and colors, with arrows to the same block on other pages.
// With onPick the dialog is used to choose which page a block is exported from.
async function openPreview(id, onPick) {
  const entry = findSection(id);
  const { page, section } = entry;
  const block = section.key && baseName(section.key);
  const dialog = $('#pre');

  let ids = [id];
  if (block) {
    ids = allSections()
      .filter((other) =>
        onPick ? other.section.key === section.key : inBlock(other.section, block),
      )
      .map((other) => other.section.id);
  }
  const index = ids.indexOf(id);
  const current = (preview = { id, ids, index, onPick });

  const parts = [
    `<strong>${esc(blockLabel(section.key) || tr('New section'))}</strong>`,
    `<span class="note">${esc(page.name)} · ${section.w} × ${section.h} px</span>`,
  ];
  if (ids.length > 1) {
    parts.push(
      `<button data-step="-1" aria-label="${tr('Previous')}">‹</button>`,
      `<span class="note">${tr`${index + 1} of ${ids.length}`}</span>`,
      `<button data-step="1" aria-label="${tr('Next')}">›</button>`,
    );
  }
  if (onPick) {
    parts.push(`<button class="pri" data-a="pick">${tr('Use this image')}</button>`);
  } else if (isSkipped(section)) {
    parts.push(`<span class="note">${tr('Skipped#one')}</span>`);
  } else {
    parts.push(`<button class="pri" data-a="export">${tr('Export')}</button>`);
  }
  parts.push(`<button data-a="x">${tr('Close')}</button>`);
  dialog.innerHTML = `<header>${parts.join('')}</header><div class="shot">${tr('Loading…')}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.focus();

  let content;
  try {
    content = await cutout(entry);
  } catch {
    content = tr('The page image did not load');
  }
  if (preview === current) dialog.querySelector('.shot').replaceChildren(content);
}

// A screenshot from the folder, as it was saved.
function openShotFile(name, shot) {
  const dialog = $('#pre');
  preview = { id: null, ids: [], index: 0 };
  dialog.innerHTML = `<header>
      <strong>${esc(name)}</strong>
      <span class="note">${esc(shot.folder)}/${esc(name)}.png</span>
      <button data-a="x">${tr('Close')}</button>
    </header>
    <div class="shot"><img src="${shotUrl(shot)}" alt="${esc(name)}"></div>`;
  dialog.showModal();
  dialog.focus();
}

function stepPreview(step) {
  const { ids, index, onPick } = preview;
  if (ids.length > 1) openPreview(ids[(index + step + ids.length) % ids.length], onPick);
}

$('#pre').addEventListener('click', (e) => {
  const dialog = $('#pre');
  const target = e.target;
  const action = target.dataset.a;
  if (target.dataset.step) return stepPreview(+target.dataset.step);
  if (target === dialog || action) dialog.close();
  if (action === 'pick') preview.onPick(preview.id);
  if (action === 'export') {
    // through the panel button, so that a name typed there is not lost
    if (preview.id === selectedId) panel.querySelector('[data-a=export]').click();
    else openExport(preview.id);
  }
});

$('#pre').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    stepPreview(e.key === 'ArrowLeft' ? -1 : 1);
  }
  if (e.key === ' ' && e.target === $('#pre')) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) $('#pre').close();
  }
});

/* Export of one block */

let exporting = null; // { id, key, folder, canvas }

function openExport(id) {
  const { section } = findSection(id);
  const block = section.key && baseName(section.key);
  const sources = block
    ? allSections().filter((entry) => inBlock(entry.section, block))
    : [findSection(id)];
  const isWidget = blockGroups().find((g) => g.name === block)?.type === 'widget';
  exporting = { id, key: section.key, folder: isWidget ? 'Widgets' : 'Blocks' };

  const options = sources.map((entry) => {
    const key = entry.section.key;
    const selected = entry.section.id === id ? 'selected' : '';
    return `<option value="${entry.section.id}" ${selected}>${esc(entry.page.name)}${key ? ' – ' + esc(blockLabel(key)) : ''}</option>`;
  });
  const parts = [
    `<label>${tr('From page')}<select id="exfrom">${options.join('')}</select></label>`,
    `<label>${tr('File name')}<input type="text" id="exname" spellcheck="false" autocomplete="off" value="${esc(UNNAMED.test(section.key) ? '' : section.key)}" placeholder="${tr('block-name')}"></label>`,
    `<div class="sug" id="exsug">${suggestionButtons(section, 'exagain')}</div>`,
    '<p id="exinfo"></p>',
  ];
  if (block) {
    parts.push(
      `<label class="ck"><input type="checkbox" id="exoff"> ${tr('Dim the block after export')}</label>`,
    );
  }
  if (blocksFolder) {
    parts.push(
      `<button class="pri" data-a="save">${tr('Save to folder')}</button>`,
      `<button data-a="dl">${tr('Download PNG')}</button>`,
    );
  } else {
    parts.push(
      `<button class="pri" data-a="dl">${tr('Download PNG')}</button>`,
      `<p class="note">${tr('To save directly to a folder, choose one in Settings.')}</p>`,
    );
  }

  $('#exp').innerHTML = `<header>
      <strong>${tr('Export block')}</strong>
      <button data-a="x">${tr('Close')}</button>
    </header>
    <div class="exb">
      <div class="shot"></div>
      <div class="exs">${parts.join('')}</div>
    </div>`;
  $('#exp').showModal();
  drawExportImage();
}

async function drawExportImage() {
  const current = exporting;
  const { page, section } = findSection($('#exfrom').value);
  const box = $('#exp .shot');
  current.id = section.id;
  current.key = section.key;
  current.canvas = null;
  box.textContent = tr('Loading…');
  checkExportName();
  try {
    const canvas = await cutout({ page, section });
    if (exporting !== current || current.id !== section.id) return;
    current.canvas = canvas;
    box.replaceChildren(canvas);
    checkExportName();
  } catch {
    box.textContent = tr('The page image did not load');
  }
}

const fileExists = (name) => [...shotFiles].some((file) => file.key === name);

// The name of another block, or a variant number that already has its own screenshot.
function nameBelongsElsewhere(name) {
  if (baseName(name) === baseName(exporting.key || '')) return false;
  return name === baseName(name) ? takenNames().has(name) : shots.has(exporting.key);
}

function checkExportName() {
  const name = $('#exname').value.trim();
  const info = $('#exinfo');
  const canvas = exporting.canvas;
  const invalid = !VALID_NAME.test(name);
  const exists = !invalid && fileExists(name);
  const elsewhere = !invalid && !exists && nameBelongsElsewhere(name);

  info.className = (invalid && name) || exists || elsewhere ? 'warn' : 'note';
  if (!name) {
    info.innerHTML = tr('Choose a suggestion or enter a name.');
  } else if (elsewhere) {
    info.innerHTML = tr(
      'Another block already has this name, or the number at the end is reserved for variants.',
    );
  } else if (invalid) {
    info.innerHTML = tr('Name: only lowercase letters, numbers and hyphens.');
  } else if (exists) {
    const block = esc(baseName(name));
    let n = 2;
    while (fileExists(`${baseName(name)}-${n}`)) n++;
    info.innerHTML = `${tr`${esc(name) + '.png'} already exists and will not be overwritten.`} <button data-free="${block}-${n}">${tr`Use ${block + '-' + n}`}</button>`;
  } else {
    info.innerHTML = canvas ? `${canvas.width} × ${canvas.height} px` : '';
  }

  const saveButton = $('#exp [data-a=save]');
  if (saveButton) saveButton.disabled = invalid || exists || elsewhere || !canvas;
  $('#exp [data-a=dl]').disabled = invalid || elsewhere || !canvas;
}

// The block takes the name it was exported under.
function adoptExportName(name, savedToFolder) {
  const { section } = findSection(exporting.id);
  const oldKey = section.key;
  const newBlock = baseName(name);

  if (!oldKey) {
    section.key = name;
    delete section.guess;
  } else if (!shots.has(oldKey)) {
    if (newBlock !== name || newBlock === baseName(oldKey)) {
      for (const other of everySection()) {
        if (other.key !== oldKey) continue;
        other.key = name;
        delete other.guess;
      }
      state.origin[newBlock] ||= state.origin[oldKey] || baseName(oldKey);
    } else {
      applyName(oldKey, name, oldKey !== baseName(oldKey));
    }
  } else if (newBlock !== baseName(oldKey)) {
    applyName(oldKey, name, oldKey !== baseName(oldKey));
  } else if (savedToFolder) {
    section.key = name; // a new variant of the same block
  }

  const block = baseName(section.key);
  if (!state.off[block]) {
    state.checked[block] = true;
    assignColor(block);
  }
  if (selectedId === section.id) activeBlock = block;
  if ($('#exoff')?.checked) state.off[block] = true;
}

function finishExport(name, savedToFolder, message) {
  const dim = $('#exoff')?.checked;
  change(() => adoptExportName(name, savedToFolder));
  $('#exp').close();
  revealActive();
  toast(dim ? tr`${message}. The block is dimmed.` : message);
}

function downloadExport() {
  const name = $('#exname').value.trim();
  exporting.canvas.toBlob((blob) => {
    download(blob, name + '.png', 2000);
    finishExport(name, false, tr`Downloaded: ${name + '.png'}`);
  });
}

async function saveExport(button) {
  const name = $('#exname').value.trim();
  button.disabled = true;
  try {
    const response = await fetch('api/shot?k=' + encodeURIComponent(stateKey), {
      method: 'POST',
      body: JSON.stringify({
        name,
        folder: exporting.folder,
        png: exporting.canvas.toDataURL('image/png'),
      }),
    });
    const data = await response.json();
    if (!response.ok) throw Error(trMsg(data.error));
    shotFiles = data.shots;
    delete state.alias[name];
    finishExport(name, true, tr`Saved: ${name + '.png'}`);
  } catch (err) {
    button.disabled = false;
    $('#exinfo').className = 'warn';
    $('#exinfo').textContent = err.message || tr('Saving failed');
  }
}

function setExportName(name) {
  $('#exname').value = name;
  checkExportName();
}

$('#exp').addEventListener('input', (e) => {
  if (e.target.id === 'exname') checkExportName();
  if (e.target.id === 'exfrom') {
    // the name follows the chosen page, unless the user typed their own
    if ($('#exname').value === exporting.key) {
      $('#exname').value = findSection(e.target.value).section.key;
    }
    drawExportImage();
  }
});

$('#exp').addEventListener('click', (e) => {
  const target = e.target;
  const action = target.dataset.a;
  if (target === $('#exp') || action === 'x') return $('#exp').close();
  if (target.dataset.name) setExportName(target.dataset.name);
  if (target.dataset.free) setExportName(target.dataset.free);
  if (action === 'exagain') {
    suggested.at += 3;
    $('#exsug').innerHTML = suggestionButtons(findSection(exporting.id).section, 'exagain');
  }
  if (action === 'dl') downloadExport();
  if (action === 'save') saveExport(target);
});
