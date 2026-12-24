'use strict';

/* The list of blocks on the left. */

const TABS = {
  all: tr('All#blocks'),
  on: tr('Selected'),
  off: tr('Unselected'),
  miss: tr('No image'),
  dead: tr('Dimmed'),
  skip: tr('Skipped'),
  kblock: 'Block',
  kmodule: 'Module',
};

let nameHints = new Map(); // suggested name for each unnamed block
let shownBlocks = []; // what the list shows now, for the "select all" buttons

// Blocks that have no screenshot yet, with the sections they are on.
function blocksWithoutShot() {
  const byKey = new Map();
  for (const entry of allSections()) {
    const key = entry.section.key;
    if (key && key !== 'footer' && !shots.has(key)) pushTo(byKey, key, entry);
  }
  return byKey;
}

// The section a block is shown and exported from: the desktop page when there is one.
const preferred = (entries) => entries.find((entry) => entry.page.w > 1000) || entries[0];

// One suggested name per unnamed block, no name twice. Skipped blocks choose last.
function suggestNames() {
  const used = new Set();
  const result = new Map();
  const byKey = blocksWithoutShot();
  for (const skippedTurn of [false, true]) {
    for (const [key, entries] of byKey) {
      if (isSkipped(entries[0].section) !== skippedTurn) continue;
      const unnamed = UNNAMED.test(key);
      const name = unnamed
        ? suggestions(preferred(entries).section).find((n) => !used.has(n)) || ''
        : key;
      used.add(name);
      if (unnamed) result.set(key, name);
    }
  }
  return result;
}

// Only the checkboxes change: dimmed and skipped blocks stay that way.
function checkShown(checked) {
  const list = shownBlocks.filter((block) => !!state.checked[block] !== checked);
  if (!list.length) return;
  change(() => {
    for (const block of list) {
      if (checked) {
        state.checked[block] = true;
        assignColor(block);
      } else {
        delete state.checked[block];
      }
    }
  });
  toast(
    checked
      ? tr`Selected: ${list.length}. Cmd+Z to undo.`
      : tr`Deselected: ${list.length}. Cmd+Z to undo.`,
  );
}

const checkedToDim = (dim) =>
  shownBlocks.filter(
    (block) => state.checked[block] && !state.skip[block] && blockDimmed(block) !== dim,
  );

// The checkboxes stay, so the same blocks can be undimmed again.
function dimChecked(dim) {
  const list = checkedToDim(dim);
  if (!list.length) return;
  change(() => {
    for (const block of list) {
      if (dim) {
        state.off[block] = true;
        delete state.lit[block];
      } else {
        undim(block);
      }
    }
  });
  toast(
    dim ? tr`Dimmed: ${list.length}. Cmd+Z to undo.` : tr`Undimmed: ${list.length}. Cmd+Z to undo.`,
  );
}

function inTab(group, dimmed) {
  const name = group.name;
  switch (listFilter) {
    case 'all':
      return true;
    case 'on':
      return state.checked[name];
    case 'off':
      return !state.checked[name] && !dimmed.has(name) && !state.skip[name];
    case 'miss':
      return group.missing.size && !state.skip[name];
    case 'dead':
      return dimmed.has(name);
    case 'skip':
      return state.skip[name];
    case 'kblock':
      return group.type === 'block' && kindOf(name) === 'block';
    case 'kmodule':
      return group.type === 'block' && kindOf(name) === 'module';
  }
  return false;
}

function drawSide() {
  nameHints = suggestNames();
  const groups = blockGroups();
  const blocks = groups.filter((g) => g.type !== 'global');
  const dimmed = new Set(groups.filter((g) => blockDimmed(g.name)).map((g) => g.name));
  const skipCount = Object.keys(state.skip).length;

  $('#count').textContent =
    tr`${blocks.filter((g) => state.checked[g.name]).length} of ${blocks.length} selected` +
    (dimmed.size ? ', ' + tr`${dimmed.size} dimmed` : '') +
    (skipCount ? ', ' + tr`${skipCount} skipped` : '');
  $('#autol').hidden = !blocksFolder;
  $('#auto').checked = state.autoOff;
  $('#tabs').innerHTML = Object.entries(TABS)
    .map(([key, title]) => {
      const on = listFilter === key;
      return `<button role="tab" data-f="${key}" class="${on ? 'on' : ''}" aria-selected="${on}">${title}</button>`;
    })
    .join('');

  const query = $('#q').value.trim().toLowerCase();
  const slugQuery = query.replace(/\s+/g, '-');
  const matches = (g) => {
    if (!query) return true;
    const names = [g.name, nameHints.get(g.name) || '', ...g.shots.map((s) => s.key), ...g.missing];
    return (
      names.some((name) => name.includes(slugQuery)) ||
      blockLabel(g.name).toLowerCase().includes(query)
    );
  };
  const list = groups.filter((g) => matches(g) && inTab(g, dimmed));
  shownBlocks = list.filter((g) => g.type !== 'global').map((g) => g.name);

  const checked = shownBlocks.filter((block) => state.checked[block]).length;
  const unchecked = shownBlocks.length - checked;
  const filtered = query || listFilter !== 'all';
  $('#allon').textContent = filtered
    ? tr`Select shown (${unchecked})`
    : tr`Select all (${unchecked})`;
  $('#allon').disabled = checked === shownBlocks.length;
  $('#alloff').textContent = filtered
    ? tr`Deselect shown (${checked})`
    : tr`Deselect all (${checked})`;
  $('#alloff').disabled = !checked;
  for (const [id, dim, title] of [
    ['#dimon', true, tr('Dim selected')],
    ['#dimoff', false, tr('Undim selected')],
  ]) {
    const n = checkedToDim(dim).length;
    $(id).textContent = `${title} (${n})`;
    $(id).disabled = !n;
  }

  const section = (title, items) =>
    items.length ? `<h3>${title} (${items.length})</h3>` + items.map(listItem).join('') : '';
  const ofType = (type) => list.filter((g) => g.type === type);
  const html =
    section(
      tr('Blocks from the folder'),
      ofType('block').filter((g) => g.shots.length),
    ) +
    section(tr('Widgets'), ofType('widget')) +
    section(
      tr('No screenshot'),
      ofType('block').filter((g) => !g.shots.length),
    ) +
    section(tr('Global'), ofType('global'));
  const empty =
    query && groups.some(matches) ? tr('Not in this tab, check the All tab') : tr('No results');

  const scrollTop = $('#list').scrollTop;
  $('#list').innerHTML = html || `<h3>${empty}</h3>`;
  $('#list').scrollTop = scrollTop;

  drawPageSelect();
}

function drawPageSelect() {
  const option = (page) =>
    `<option value="${page.id}">${state.done[page.id] ? '✓ ' : ''}${esc(page.name)}</option>`;
  const hidden = pages.filter((page) => state.hidden[page.id]);
  const hiddenGroup = hidden.length
    ? `<optgroup label="${tr('Hidden (choose to bring back)')}">${hidden.map(option).join('')}</optgroup>`
    : '';
  $('#pages').innerHTML = visiblePages().map(option).join('') + hiddenGroup;
  $('#unhide').hidden = !hidden.length;
  $('#unhide').textContent = tr`Show hidden (${hidden.length})`;
  $('#pages').value = pageAtCenter().id;
}

function listItem(group) {
  const name = group.name;
  const active = name === activeBlock;
  const dimmed = blockDimmed(name);
  const skipped = state.skip[name];
  const noShot = !group.shots.length && group.type === 'block';
  const label = esc(blockLabel(name));
  const hint = nameHints.get(name);
  const renamed = group.shots.filter((shot) => shot.file !== shot.key);
  const kind = kindOf(name);

  const parts = [
    `<div class="top">
      <input type="checkbox" ${state.checked[name] ? 'checked' : ''} aria-label="${tr`Select ${label} on all pages`}">
      <span class="nm">${label}</span>
      <span class="n">${tr`${group.pages.size} pg.`}</span>
      <span class="sw"></span>
    </div>`,
  ];
  if (hint) parts.push(`<div class="n">${tr`Suggestion: ${esc(hint)}`}</div>`);
  if (!group.shots.length && group.type !== 'global') parts.push(blockCrop(name));
  if (group.shots.length) {
    const images = group.shots.map(
      (shot) =>
        `<img loading="lazy" src="${shotUrl(shot)}" alt="${esc(shot.key)}" title="${esc(shot.file)}.png">`,
    );
    parts.push(`<div class="thumbs">${images.join('')}</div>`);
  }
  if (renamed.length) {
    const files = renamed.map((shot) => esc(shot.file)).join(', ') + '.png';
    parts.push(`<div class="n">${tr`File: ${files}`}</div>`);
  }
  if (!noShot && group.missing.size) {
    const variants = [...group.missing].map(esc).join(', ');
    parts.push(`<div class="none">${tr`Variant without an image: ${variants}`}</div>`);
  }
  if (group.unsure) {
    parts.push(`<div class="none">${tr`Check the variant: ${group.unsure}×`}</div>`);
  }
  if (group.type === 'block') {
    if (active) {
      parts.push(kindChooser(name));
    } else if (kind) {
      parts.push(`<div class="kp ${kind}" title="${esc(kindNote(name))}">${kindName(kind)}</div>`);
    }
  }
  if (active || dimmed) {
    parts.push(
      `<button class="pw" data-off>${dimmed ? tr('Undim block') : tr('Dim block')}</button>`,
    );
  }
  if (group.type !== 'global' && (active || skipped)) {
    parts.push(
      `<button class="pw" data-skip>${skipped ? tr('Include in export') : tr('Skip export')}</button>`,
    );
  }

  const className = classes(
    'item',
    active && 'active',
    noShot && 'miss',
    (dimmed || skipped) && 'dead',
  );
  return `<div class="${className}" data-b="${esc(name)}" style="--c:${blockColor(name)}">${parts.join('')}</div>`;
}

// A thumbnail cut from the page image, used while a block has no screenshot.
function cropHtml({ page, section }) {
  const k = Math.min(200 / section.w, 90 / section.h, 0.3);
  const px = (value) => Math.round(value * k) + 'px';
  const background = `url(${imageBase}/low/${page.id}.jpg) -${px(section.x)} -${px(section.y)}/${px(page.w)} ${px(page.h)}`;
  return `<div class="crop" style="width:${px(section.w)};height:${px(section.h)};background:${background}"></div>`;
}

function blockCrop(block) {
  const entry = allSections().find((e) => inBlock(e.section, block));
  return entry ? cropHtml(entry) : '';
}

function pickBlock(block) {
  const first = allSections().find((entry) => inBlock(entry.section, block));
  if (!first) {
    activeBlock = block;
    selectedId = null;
    panel.hidden = true;
    drawSide();
    return toast(tr`${block} is not on any page`);
  }
  select(first.section.id);
  fitSection(first.section.id);
}

$('#list').addEventListener('click', (e) => {
  const item = e.target.closest('.item');
  if (!item || handleKindClick(e)) return;
  const block = item.dataset.b;
  if (e.target.matches('[data-off]')) return toggleDim(block);
  if (e.target.matches('[data-skip]')) return toggleSkip(block);
  if (e.target.matches('input')) {
    const checked = e.target.checked;
    return change(() => {
      state.checked[block] = checked;
      if (checked && blockDimmed(block)) undim(block);
      assignColor(block);
    });
  }
  pickBlock(block);
});

$('#tabs').onclick = (e) => {
  const filter = e.target.dataset.f;
  if (!filter) return;
  listFilter = filter;
  drawSide();
};
$('#q').oninput = drawSide;
$('#allon').onclick = () => checkShown(true);
$('#alloff').onclick = () => checkShown(false);
$('#dimon').onclick = () => dimChecked(true);
$('#dimoff').onclick = () => dimChecked(false);

$('#auto').onchange = (e) => {
  const on = e.target.checked;
  change(() => {
    state.autoOff = on;
    state.lit = {};
  });
  toast(
    on
      ? tr('Everything with a screenshot in the folder is dimmed')
      : tr('Blocks with a screenshot are undimmed again'),
  );
};
