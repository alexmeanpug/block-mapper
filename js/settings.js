'use strict';

/* Settings: project, Figma link and token, folder with screenshots, language. */

let settings = null; // what the server last sent
let pollTimer;

async function openSettings() {
  settings = await (await fetch('api/settings')).json();
  drawSettings();
  if (!$('#set').open) $('#set').showModal();
  if (settings.request || settings.job.on) pollSettings();
}

function drawSettings(error = '', offerAgain = false) {
  const project = settings.projects.find((p) => p.id === settings.active) || {
    figma: '',
    folder: '',
  };
  const job = settings.job;
  const url = $('#furl')?.value ?? (settings.request || project.figma);
  const sections = [];

  if (settings.projects.length > 1) {
    const options = settings.projects.map(
      (p) =>
        `<option value="${p.id}" ${p.id === settings.active ? 'selected' : ''}>${esc(p.name)}</option>`,
    );
    sections.push(
      `<h4>${tr('Project')}</h4>
      <select id="proj" aria-label="${tr('Project')}">${options.join('')}</select>`,
    );
  }

  const figma = [
    `<h4>${tr('Figma link')}</h4>
    <form id="ff" class="line">
      <input id="furl" type="text" value="${esc(url)}" aria-label="${tr('Figma link')}" spellcheck="false" autocomplete="off">
      <button class="pri" ${job.on ? 'disabled' : ''}>${tr('Load')}</button>
    </form>`,
  ];
  if (job.on) {
    const count = job.total ? ` (${tr`${job.done} of ${job.total}`})` : '';
    const progress = job.total ? `value="${job.done}" max="${job.total}"` : '';
    figma.push(
      `<p class="note">${esc(trMsg(job.text))}${count}</p><progress ${progress}></progress>`,
    );
  }
  if (error) figma.push(`<p class="warn" role="alert">${esc(trMsg(error))}</p>`);
  if (offerAgain && settings.hasToken) {
    figma.push(
      `<div class="acts"><button data-a="again">${tr('Load again as a new project')}</button></div>`,
    );
  }
  if (settings.request && !settings.hasToken) {
    figma.push(
      `<p class="note">${tr('The link is saved. Paste a Figma token below, then click Load.')}</p>`,
    );
  }
  sections.push(figma.join(''));

  if (settings.hasToken) {
    sections.push(
      `<h4>${tr('Figma token')}</h4>
      <p class="note">${tr('The token is saved on this computer.')} <button data-a="untoken">${tr('Delete token')}</button></p>`,
    );
  } else {
    sections.push(
      `<h4>${tr('Figma token')}</h4>
      <form id="tf" class="line">
        <input id="ftok" type="password" placeholder="${tr('Paste token')}" aria-label="${tr('Figma token')}" autocomplete="off">
        <button>${tr('Save token')}</button>
      </form>
      <p class="note">${tr('With a token the app loads the link by itself. Create one in Figma: Settings → Security → Personal access tokens, with the file_content:read permission. It is stored only on this computer.')}</p>`,
    );
  }

  if (settings.active) {
    const hasFolder = !!project.folder;
    const note = hasFolder
      ? tr(
          'If you remove it, you start over. Your work so far is kept and comes back when you choose the same folder again.',
        )
      : tr(
          'Exported blocks are not checked. When you choose a folder, you continue with the names you already gave.',
        );
    sections.push(
      `<h4>${tr('Folder with blocks')}</h4>
      <div class="path">${hasFolder ? esc(project.folder) : tr('No folder chosen')}</div>
      ${settings.folderOk ? '' : `<p class="warn">${tr('The folder is no longer at that location.')}</p>`}
      <div class="acts">
        <button data-a="pick">${tr('Choose folder')}</button>
        ${hasFolder ? `<button data-a="nofolder">${tr('Remove folder')}</button>` : ''}
      </div>
      <p class="note">${note}</p>`,
    );
  }

  sections.push(`<h4>${tr('Language')}</h4>${langSelect()}`);

  $('#set').innerHTML = `<header>
      <strong>${tr('Settings')}</strong>
      <button data-a="x">${tr('Close')}</button>
    </header>
    <div class="setb">${sections.map((html) => `<section>${html}</section>`).join('')}</div>`;
}

async function saveAndReload() {
  clearTimeout(saveTimer);
  if (state) await sendState();
  location.reload();
}

// While an import runs, or a link waits for a token, asks the server how it is going.
// When the new project is ready the page reloads into it.
function pollSettings() {
  clearTimeout(pollTimer);
  pollTimer = setTimeout(
    async () => {
      const latest = await fetch('api/settings')
        .then((response) => response.json())
        .catch(() => null);
      if (latest && latest.active !== settings.active) return saveAndReload();
      if (latest) {
        const wasRunning = settings.job.on;
        settings = latest;
        if (wasRunning && $('#set').open) drawSettings(latest.job.on ? '' : latest.job.error);
      }
      if (!latest || latest.request || latest.job.on) pollSettings();
    },
    settings.job.on ? 1000 : 3000,
  );
}

async function loadFigmaLink() {
  const activeBefore = settings.active;
  await flush();
  settings = await post('api/figma', { url: $('#furl').value });
  if (settings.opened) {
    if (settings.active !== activeBefore) return saveAndReload();
    return drawSettings(tr('This link is already loaded.'), true);
  }
  drawSettings();
  pollSettings();
}

async function chooseFolder(button) {
  button.disabled = true;
  button.textContent = tr('Choose in the window…');
  const { folder } = await post('api/pick', { lang: LANG });
  if (!folder) return drawSettings();
  await setFolder(folder);
}

async function setFolder(folder) {
  await flush();
  await post('api/folder', { folder });
  location.reload();
}

$('#settings').onclick = openSettings;

$('#set').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    if (e.target.id === 'tf') {
      settings = await post('api/token', { token: $('#ftok').value });
      return drawSettings();
    }
    await loadFigmaLink();
  } catch (err) {
    drawSettings(err.message);
  }
});

$('#set').addEventListener('change', async (e) => {
  if (e.target.id !== 'proj') return;
  await flush();
  await post('api/project', { id: e.target.value });
  location.reload();
});

$('#set').addEventListener('click', async (e) => {
  const action = e.target.dataset.a;
  if (e.target === $('#set') || action === 'x') return $('#set').close();
  try {
    switch (action) {
      case 'untoken':
        settings = await post('api/token');
        drawSettings();
        break;
      case 'again':
        await flush();
        settings = await post('api/figma', { url: $('#furl').value, again: true });
        drawSettings();
        pollSettings();
        break;
      case 'pick':
        await chooseFolder(e.target);
        break;
      case 'nofolder':
        await setFolder('');
        break;
    }
  } catch (err) {
    drawSettings(err.message);
  }
});
