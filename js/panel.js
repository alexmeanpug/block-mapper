'use strict';

/* The panel on the right, for the selected section. */

function drawPanel() {
  const entry = selectedId && findSection(selectedId);
  if (!entry) {
    panel.hidden = true;
    return;
  }
  const { page, section } = entry;
  const key = section.key;
  const block = key ? baseName(key) : '';
  const group = block && blockGroups().find((g) => g.name === block);
  const isFooter = key === 'footer';
  const skipped = isSkipped(section);

  const parts = [
    `<div class="row">
      <h2>${esc(blockLabel(key) || tr('New section'))}</h2>
      <button data-a="close" aria-label="${tr('Close')}">×</button>
    </div>`,
    guessHtml(section, group, block),
  ];

  if (!key && lowImages.size) {
    const similar = similarBlocks(section)
      .slice(0, 3)
      .map((match) => `<button data-key="${esc(match.key)}">${esc(match.key)}</button>`);
    parts.push(`<h4>${tr('Most similar blocks')}</h4><div class="sug">${similar.join('')}</div>`);
  }

  if (!isFooter) {
    parts.push(
      `<h4>${key ? tr('Name') : tr('Or a new name')}</h4>
      <form class="nmf">
        <input type="text" value="${esc(UNNAMED.test(block) ? '' : block)}" placeholder="${tr('block-name')}" aria-label="${tr('Block name')}" spellcheck="false" autocomplete="off">
        <button>${tr('Save')}</button>
      </form>`,
    );
    if (block && key !== block) {
      parts.push(
        `<label class="ck"><input type="checkbox" id="onlyv"> ${tr`Only variant ${esc(key)}`}</label>`,
      );
    }
    parts.push(`<div class="sug">${suggestionButtons(section)}</div>`);
  }

  if (block) parts.push(paletteHtml(blockColor(block)));
  if (group && group.type === 'block') {
    parts.push(`<h4>${tr('For WordPress')}</h4>${kindChooser(block)}`);
  }
  if (!shots.has(key) && !isFooter) {
    parts.push(`<p class="warn">${tr('No screenshot in the folder.')}</p>`);
  }

  parts.push(
    `<div class="acts">
      <button data-a="preview" title="${tr('Space bar')}">${tr('Preview')}</button>
      <button class="pri" data-a="export" ${skipped ? 'disabled' : ''}>${tr('Export')}</button>
    </div>`,
  );
  const toggles = [];
  if (block && !isFooter) {
    toggles.push(
      `<button data-a="skip" aria-pressed="${skipped}">${skipped ? tr('Include in export') : tr('Skip export')}</button>`,
    );
  }
  if (block) {
    const dimmed = blockDimmed(block);
    toggles.push(
      `<button data-a="off" aria-pressed="${dimmed}">${dimmed ? tr('Undim block') : tr('Dim block')}</button>`,
    );
  }
  parts.push(`<div class="acts">${toggles.join('')}</div>`);

  parts.push(blockSelectHtml(key));
  if (group) {
    const links = [...group.pages].map(
      ([other, n]) =>
        `<button class="go${other === page ? ' here' : ''}" data-go="${other.id}">${esc(other.name)}<span>${n > 1 ? n + '×' : ''}</span></button>`,
    );
    parts.push(`<h4>${tr`On pages (${group.pages.size})`}</h4>${links.join('')}`);
  }
  parts.push(`<div class="acts"><button data-a="del">${tr('Delete section')}</button></div>`);

  panel.innerHTML = parts.join('');
}

// Shown when the block was recognized by its look and the user should check it.
function guessHtml(section, group, block) {
  if (section.guess !== 'variant') {
    return section.guess
      ? `<p class="note">${tr('Recognized by its look. If it is wrong, choose another block below.')}</p>`
      : '';
  }
  const variants = (group?.shots || []).map(
    (shot) =>
      `<button data-key="${esc(shot.key)}" class="${shot.key === section.key ? 'on' : ''}"><img src="${shotUrl(shot)}" alt="">${esc(shot.key)}</button>`,
  );
  const fresh = esc(freeVariant(block));
  return `<p class="warn">${tr('Not sure which variant this is. Choose:')}</p>
    <div class="vars">
      ${variants.join('')}
      <button data-key="${fresh}">${tr`None of these, new variant ${fresh}`}</button>
    </div>`;
}

function paletteHtml(current) {
  const swatches = COLORS.map(
    (color) =>
      `<button data-c="${color}" style="--k:${color}" class="${color === current ? 'on' : ''}" aria-label="${tr`Color ${color}`}"></button>`,
  );
  return `<h4>${tr('Color')}</h4>
    <div class="pal">
      ${swatches.join('')}
      <input type="color" value="${current}" aria-label="${tr('Another color')}">
    </div>`;
}

function blockSelectHtml(currentKey) {
  const keys = [
    ...new Set([
      ...shots.keys(),
      ...allSections()
        .map((entry) => entry.section.key)
        .filter(Boolean),
    ]),
  ].sort();
  const options = keys.map((key) => {
    const hasImage = shots.has(key) || key === 'footer' || UNNAMED.test(key);
    const label = esc(blockLabel(key));
    return `<option ${key === currentKey ? 'selected' : ''} value="${esc(key)}">${hasImage ? label : tr`${label} (no image)`}</option>`;
  });
  return `<h4>${tr('Which block is this')}</h4>
    <select data-a="key">
      <option value="">${tr('Choose a block')}</option>
      ${options.join('')}
    </select>`;
}

// Says which block the selected section is. An unnamed group moves to the new block as a whole.
function assignKey(key) {
  activeBlock = key ? baseName(key) : null;
  change(() => {
    const section = findSection(selectedId).section;
    const oldKey = section.key;
    const targets = UNNAMED.test(oldKey)
      ? everySection().filter((other) => other.key === oldKey)
      : [section];
    for (const target of targets) {
      target.key = key;
      delete target.guess;
    }
    if (key && !state.off[activeBlock]) {
      state.checked[activeBlock] = true;
      assignColor(activeBlock);
    }
  });
  revealActive();
}

function setColor(color) {
  change(() => {
    state.colors[activeBlock] = color;
    state.checked[activeBlock] = true;
  });
}

function deleteSelected() {
  const { page, section } = findSection(selectedId);
  selectedId = activeBlock = null;
  panel.hidden = true;
  change(() => {
    state.sections[page.id] = state.sections[page.id].filter((other) => other.id !== section.id);
  });
  toast(tr('Section deleted, Cmd+Z to undo'));
}

const renameFromPanel = (text) => rename(text, !!$('#onlyv')?.checked);

// A name that is typed in counts even without a click on Save.
function exportSelected() {
  const typed = slug(panel.querySelector('.nmf input')?.value || '');
  const key = findSection(selectedId).section.key;
  if (typed && typed !== baseName(key) && !renameFromPanel(typed)) return;
  openExport(selectedId);
}

panel.addEventListener('submit', (e) => {
  e.preventDefault();
  renameFromPanel(e.target.querySelector('input').value);
});

panel.addEventListener('click', (e) => {
  if (handleKindClick(e)) return;
  const button = e.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.key) return assignKey(data.key);
  if (data.name) return renameFromPanel(data.name);
  if (data.c) return setColor(data.c);
  if (data.go) {
    const target = state.sections[data.go].find((section) => inBlock(section, activeBlock));
    select(target.id);
    return fitSection(target.id);
  }

  switch (data.a) {
    case 'again':
      suggested.at += 3;
      panel.querySelector('.sug').innerHTML = suggestionButtons(findSection(selectedId).section);
      break;
    case 'off':
      toggleDim(activeBlock);
      break;
    case 'skip':
      toggleSkip(activeBlock);
      break;
    case 'preview':
      openPreview(selectedId);
      break;
    case 'export':
      exportSelected();
      break;
    case 'close':
      deselect();
      break;
    case 'del':
      deleteSelected();
      break;
  }
});

panel.addEventListener('change', (e) => {
  if (e.target.type === 'color') return setColor(e.target.value);
  if (e.target.dataset.a === 'key') assignKey(e.target.value);
});
