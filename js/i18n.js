'use strict';

/* The app is written in English. tr() looks the text up in TRANSLATIONS (translations.js). */

const LANGUAGES = { sr: 'Srpski', en: 'English', ru: 'Русский', uk: 'Українська' };
const LANG_KEY = 'block-mapper-lang';

// The saved choice first, then the browser languages. Croatian and Bosnian get Serbian.
const LANG =
  [
    localStorage.getItem(LANG_KEY),
    ...navigator.languages.map((lang) =>
      lang
        .slice(0, 2)
        .toLowerCase()
        .replace(/^(hr|bs)$/, 'sr'),
    ),
  ].find((lang) => LANGUAGES[lang]) || 'en';

// Position of the language in each TRANSLATIONS entry, -1 for English.
const LANG_INDEX = ['sr', 'ru', 'uk'].indexOf(LANG);

const fillPlaceholders = (text, values) => text.replace(/\{(\d)\}/g, (_, i) => values[i]);

// Use as tr('Text') or as a template tag: tr`Text ${count}`.
function tr(text, ...values) {
  const key =
    typeof text === 'string' ? text : text.reduce((all, part, i) => all + `{${i - 1}}` + part);
  const translated = TRANSLATIONS[key]?.[LANG_INDEX] ?? key.replace(/#\w+$/, '');
  return fillPlaceholders(translated, values);
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MESSAGE_PATTERNS = Object.keys(TRANSLATIONS)
  .filter((key) => key.includes('{'))
  .map((key) => {
    const pattern = key
      .split(/\{\d\}/)
      .map(escapeRegExp)
      .join('([\\s\\S]+?)');
    return [key, new RegExp('^' + pattern + '$')];
  });

// A key that starts with a placeholder would match almost any message,
// so only these two endings are accepted for such keys.
const SAFE_OPEN_PATTERN = /(exists in the folder|is already in the app)\.$/;

// Translates a message from the server, which always answers in English.
function trMsg(message) {
  if (LANG_INDEX < 0 || !message) return message || '';
  if (TRANSLATIONS[message]) return tr(message);

  if (message.startsWith('Skipped: ')) {
    const skipped = message
      .slice(9)
      .split('; ')
      .map((page) => page.replace(/ \((.+)\)$/, (_, reason) => ` (${trMsg(reason)})`));
    return tr`Skipped: ${skipped.join('; ')}`;
  }

  for (const [key, pattern] of MESSAGE_PATTERNS) {
    if (key.startsWith('{0}') && !SAFE_OPEN_PATTERN.test(key)) continue;
    const found = pattern.exec(message);
    if (found) return fillPlaceholders(TRANSLATIONS[key][LANG_INDEX], found.slice(1));
  }
  return message;
}

function langSelect() {
  const options = Object.entries(LANGUAGES).map(
    ([code, name]) =>
      `<option value="${code}" lang="${code}" ${code === LANG ? 'selected' : ''}>${name}</option>`,
  );
  return `<select class="lang" aria-label="${tr('Language')}">${options.join('')}</select>`;
}

// Translates the texts that are written directly in index.html.
function localize(root) {
  document.documentElement.lang = LANG === 'sr' ? 'sr-Latn' : LANG;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.data.trim();
    if (TRANSLATIONS[text]) node.data = node.data.replace(text, () => tr(text));
  }
  for (const attribute of ['title', 'aria-label', 'placeholder']) {
    for (const el of root.querySelectorAll(`[${attribute}]`)) {
      el.setAttribute(attribute, tr(el.getAttribute(attribute)));
    }
  }
}
