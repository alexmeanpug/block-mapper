'use strict';

/* The "List" dialog: every block with its images, kind and pages, and the CSV download. */

// Whether a block has its screenshots: 'yes', 'no' or 'missing name-2, name-3'.
function listRows() {
  return blockGroups()
    .filter((group) => group.type !== 'global')
    .map((group) => {
      let screenshot = 'yes';
      if (!group.shots.length) screenshot = 'no';
      else if (group.missing.size) screenshot = 'missing ' + [...group.missing].join(', ');
      return { group, screenshot };
    });
}

const screenshotText = (value) =>
  value.startsWith('missing ') ? tr`missing ${value.slice(8)}` : tr(value);

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

const listSource = () => state.list || (shots.size ? 'folder' : 'figma');

function listImages(group, source) {
  if (source === 'folder') {
    return group.shots
      .map(
        (shot) =>
          `<button class="lp" data-shot="${esc(shot.key)}" title="${esc(shot.file)}.png"><img loading="lazy" src="${shotUrl(shot)}" alt="${esc(shot.file)}"></button>`,
      )
      .join('');
  }

  // from Figma: one image for each variant, from the desktop page when there is one
  const byVariant = new Map();
  for (const entry of allSections()) {
    const key = entry.section.key;
    if (!inBlock(entry.section, group.name)) continue;
    const current = byVariant.get(key);
    if (!current || (current.page.w <= 1000 && entry.page.w > 1000)) byVariant.set(key, entry);
  }
  return [...byVariant]
    .sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))
    .map(([key, entry]) => {
      const label = esc(blockLabel(key));
      const title = tr`${label}, from page ${esc(entry.page.name)}`;
      const caption = byVariant.size > 1 ? `<span class="n">${label}</span>` : '';
      return `<button class="lp" data-sec="${entry.section.id}" title="${title}">${cropHtml(entry)}${caption}</button>`;
    })
    .join('');
}

function listRowHtml({ group, screenshot }, source) {
  const name = group.name;
  const hint = nameHints.get(name);
  const note = (text) => `<br><span class="n">${text}</span>`;

  let blockCell = `<b>${esc(blockLabel(name))}</b>`;
  if (hint) blockCell += note(tr`Suggestion: ${esc(hint)}`);
  if (state.skip[name]) blockCell += note(tr('skipped#one'));
  else if (blockDimmed(name)) blockCell += note(tr('dimmed'));

  let images = listImages(group, source);
  if (!images && source === 'figma') images = `<span class="n">${tr('Not on any page')}</span>`;
  let imageCell = `<div class="lps">${images}</div>`;
  if (source === 'folder' && screenshot !== 'yes') {
    const status =
      screenshot === 'no'
        ? tr('No screenshot in the folder')
        : capitalize(screenshotText(screenshot));
    imageCell += `<span class="warn">${esc(status)}</span>`;
  }

  const kindCell = group.type === 'widget' ? 'Widget' : kindChooser(name);
  const pagesCell =
    [...group.pages.keys()].map((page) => esc(pageTitle(page))).join(', ') || tr('none');
  return `<tr><td>${blockCell}</td><td>${imageCell}</td><td>${kindCell}</td><td>${pagesCell}</td></tr>`;
}

function drawBlockList() {
  const source = listSource();
  const sourceButton = (value, label) =>
    `<button data-from="${value}" aria-pressed="${source === value}">${label}</button>`;

  let folderNote = '';
  if (source === 'folder' && !shots.size) {
    const text = blocksFolder
      ? tr('The chosen folder has no screenshots for this project yet.')
      : tr('No screenshot folder is chosen.');
    const action = blocksFolder ? tr('Change folder') : tr('Choose folder');
    folderNote = `<p class="note lnote">${text} <button data-a="folder">${action}</button></p>`;
  }
  const imageColumn = source === 'folder' ? tr('Screenshot from folder') : tr('Image from Figma');

  $('#dlg').innerHTML = `<header>
      <strong>${tr('Block list')}</strong>
      <span class="n">${tr('Images:')}</span>
      ${sourceButton('folder', tr('From folder'))}
      ${sourceButton('figma', tr('From Figma'))}
      <button data-a="csv">${tr('Download CSV')}</button>
      <button data-a="x">${tr('Close')}</button>
    </header>
    ${folderNote}
    <table>
      <thead>
        <tr>
          <th>${tr('Block')}</th>
          <th>${imageColumn}</th>
          <th>Block / Module</th>
          <th>${tr('Pages#column')}</th>
        </tr>
      </thead>
      <tbody>${listRows()
        .map((row) => listRowHtml(row, source))
        .join('')}</tbody>
    </table>`;
}

// Redraws the list without losing the scroll position.
function refreshBlockList() {
  const scrollTop = $('#dlg').scrollTop;
  drawBlockList();
  $('#dlg').scrollTop = scrollTop;
}

function downloadCsv() {
  const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
  const header = ['Block', 'Screenshot', 'Type', 'Status', 'Page count', 'Pages#column'].map(
    (title) => tr(title),
  );
  const rows = listRows().map(({ group, screenshot }) => {
    const name = group.name;
    const status = state.skip[name] ? 'skipped#one' : blockDimmed(name) ? 'dimmed' : 'visible';
    return [
      name,
      screenshotText(screenshot),
      group.type === 'widget' ? 'widget' : kindOf(name),
      tr(status),
      group.pages.size,
      [...group.pages.keys()].map(pageTitle).join('; '),
    ];
  });
  const csv = [header, ...rows].map((row) => row.map(quote).join(',')).join('\r\n');
  // the BOM makes Excel read the file as UTF-8
  download(new Blob(['\ufeff' + csv], { type: 'text/csv' }), 'blocks.csv', 1000);
}

$('#report').onclick = () => {
  drawBlockList();
  $('#dlg').showModal();
};

$('#dlg').onclick = (e) => {
  if (handleKindClick(e)) return refreshBlockList();

  const data = e.target.closest('button')?.dataset;
  if (data?.from) {
    state.list = data.from;
    save();
    return refreshBlockList();
  }
  if (data?.sec) return openPreview(data.sec);
  if (data?.shot) {
    const shot = shots.get(data.shot);
    return openShotFile(shot.file, shot);
  }
  if (data?.a === 'folder') {
    $('#dlg').close();
    return openSettings();
  }

  const action = e.target.dataset.a;
  if (e.target === $('#dlg') || action === 'x') $('#dlg').close();
  if (action === 'csv') downloadCsv();
};
