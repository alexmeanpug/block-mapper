'use strict';

/* Block or Module. Decided from the pages a block is on, unless the user chooses by hand. */

let autoKinds = new Map();

// The mobile version of a page counts as the same page.
const pageFamily = (page) =>
  page.name
    .toLowerCase()
    .replace(/[\s–-]*\(?\b(mobile|tablet|desktop)\b.*$/, '')
    .trim();

function detectKinds() {
  const result = new Map();
  if (!pages.some((page) => state.ptype[page.id])) return result;

  const widgets = new Set(
    [...shots.values()]
      .filter((shot) => shot.folder === 'Widgets')
      .map((shot) => baseName(shot.key)),
  );
  const places = new Map();
  for (const { page, section } of allSections()) {
    const block = section.key && baseName(section.key);
    if (!block || block === 'footer' || widgets.has(block) || block.startsWith('widget-')) continue;
    if (!places.has(block)) {
      places.set(block, { page: new Set(), template: new Set(), body: new Set(), side: new Set() });
    }
    // on an archive or single, a narrower section is content or sidebar, not the template
    let place = 'side';
    if (pageType(page) === 'page') place = 'page';
    else if (section.w >= 0.95 * page.w) place = 'template';
    else if (section.w >= 0.4 * page.w) place = 'body';
    places.get(block)[place].add(pageFamily(page));
  }

  for (const [block, on] of places) {
    const fullWidth = new Set([...on.page, ...on.template]);
    if (on.template.size && fullWidth.size > 1) {
      const why = on.page.size
        ? 'on a regular page and on an archive or single'
        : 'on several archive or single pages';
      result.set(block, { kind: 'module', why });
    } else if (on.page.size) {
      result.set(block, { kind: 'block', why: 'only on regular pages' });
    } else if (on.template.size) {
      const why = 'only on one archive or single, probably part of the template';
      result.set(block, { kind: '', why });
    } else if (!on.body.size) {
      result.set(block, { kind: '', why: 'in the sidebar, probably a widget' });
    } else {
      result.set(block, { kind: 'block', why: 'in the content next to the sidebar' });
    }
  }
  return result;
}

const kindOf = (block) => state.kind[block] || autoKinds.get(block)?.kind || '';
const kindName = (kind) => (kind === 'module' ? 'Module' : 'Block');

function kindNote(block) {
  const auto = autoKinds.get(block);
  const manual = state.kind[block];
  if (!auto) return '';
  if (manual) {
    return auto.kind && auto.kind !== manual
      ? tr`Manual: ${kindName(manual)}. By its pages it would be ${kindName(auto.kind)}.`
      : tr`Manual: ${kindName(manual)}`;
  }
  return auto.kind
    ? tr`${kindName(auto.kind)}, automatic: ${tr(auto.why)}`
    : tr`Not decided: ${tr(auto.why)}`;
}

function kindButtons(block) {
  const button = (kind) => {
    const on = kindOf(block) === kind;
    return `<button data-k="${kind}" class="${on ? 'on' : ''}" aria-pressed="${on}">${kindName(kind)}</button>`;
  };
  return `<div class="kind" data-kind="${esc(block)}">${button('block')}${button('module')}</div>`;
}

function kindChooser(block) {
  const note = kindNote(block);
  return kindButtons(block) + (note ? `<div class="kn">${esc(note)}</div>` : '');
}

// Handles a click on the Block / Module buttons wherever they are drawn.
function handleKindClick(e) {
  const button = e.target.closest('[data-k]');
  if (!button) return false;
  const block = button.closest('[data-kind]').dataset.kind;
  const kind = button.dataset.k;
  change(() => {
    if (state.kind[block] === kind) delete state.kind[block];
    else state.kind[block] = kind;
  });
  return true;
}
