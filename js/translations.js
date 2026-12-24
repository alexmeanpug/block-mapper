'use strict';

/*
 * Translations. The key is the English text used in the scripts, in index.html or in a
 * message from the server. The value is [Serbian, Russian, Ukrainian].
 *
 * {0}, {1}… stand for names and numbers.
 * '#…' at the end of a key tells apart two uses of the same English text and is never shown.
 * A missing translation falls back to English. Do not use " in the texts.
 */
const TRANSLATIONS = {
  /* block list on the left */
  Blocks: ['Blokovi', 'Блоки', 'Блоки'],
  'Search blocks': ['Traži blok', 'Найти блок', 'Знайти блок'],
  'Select all': ['Označi sve', 'Отметить все', 'Позначити всі'],
  'Deselect all': ['Poništi sve', 'Снять все', 'Зняти всі'],
  'Select all ({0})': ['Označi sve ({0})', 'Отметить все ({0})', 'Позначити всі ({0})'],
  'Deselect all ({0})': ['Poništi sve ({0})', 'Снять все ({0})', 'Зняти всі ({0})'],
  'Select shown ({0})': [
    'Označi prikazane ({0})',
    'Отметить показанные ({0})',
    'Позначити показані ({0})',
  ],
  'Deselect shown ({0})': [
    'Poništi prikazane ({0})',
    'Снять показанные ({0})',
    'Зняти показані ({0})',
  ],
  'Dim selected': ['Ugasi označene', 'Приглушить отмеченные', 'Приглушити позначені'],
  'Undim selected': ['Upali označene', 'Вернуть отмеченные', 'Повернути позначені'],
  'Covers the selected blocks in the list with a white layer, the name stays visible': [
    'Označeni blokovi iz liste dobijaju beli sloj, ime ostaje vidljivo',
    'Отмеченные блоки из списка закрываются белым слоем, имя остаётся видимым',
    'Позначені блоки зі списку закриваються білим шаром, назва лишається видимою',
  ],
  'Removes the white layer from the selected blocks in the list': [
    'Skida beli sloj sa označenih blokova iz liste',
    'Убирает белый слой с отмеченных блоков из списка',
    'Прибирає білий шар із позначених блоків зі списку',
  ],
  'Dim blocks that have a screenshot': [
    'Ugasi blokove koji imaju screenshot',
    'Приглушить блоки, у которых есть скриншот',
    'Приглушити блоки, які мають скриншот',
  ],
  '{0} of {1} selected': ['{0} od {1} označeno', 'отмечено {0} из {1}', 'позначено {0} з {1}'],
  '{0} dimmed': ['{0} ugašeno', 'приглушено {0}', 'приглушено {0}'],
  '{0} skipped': ['{0} preskočeno', 'пропущено {0}', 'пропущено {0}'],
  'All#blocks': ['Svi', 'Все', 'Усі'],
  Selected: ['Označeni', 'Отмеченные', 'Позначені'],
  Unselected: ['Neoznačeni', 'Не отмечены', 'Не позначені'],
  'No image': ['Bez slike', 'Без снимка', 'Без знімка'],
  Dimmed: ['Ugašeni', 'Приглушены', 'Приглушені'],
  Skipped: ['Preskočeni', 'Пропущены', 'Пропущені'],
  'Blocks from the folder': ['Blokovi iz foldera', 'Блоки из папки', 'Блоки з папки'],
  Widgets: ['Widgeti', 'Виджеты', 'Віджети'],
  'No screenshot': ['Nema screenshot', 'Нет скриншота', 'Немає скриншота'],
  Global: ['Globalno', 'Общие', 'Спільні'],
  'Not in this tab, check the All tab': [
    'Nema u ovom tabu, pogledaj tab Svi',
    'В этой вкладке нет, посмотрите вкладку «Все»',
    'У цій вкладці немає, перегляньте вкладку «Усі»',
  ],
  'No results': ['Nema rezultata', 'Ничего не найдено', 'Нічого не знайдено'],
  'Untitled {0}': ['Bez imena {0}', 'Без имени {0}', 'Без назви {0}'],
  'Select {0} on all pages': [
    'Označi {0} na svim stranicama',
    'Отметить {0} на всех страницах',
    'Позначити {0} на всіх сторінках',
  ],
  '{0} pg.': ['{0} str.', '{0} стр.', '{0} стор.'],
  'Suggestion: {0}': ['Predlog: {0}', 'Вариант имени: {0}', 'Варіант назви: {0}'],
  'File: {0}': ['Fajl: {0}', 'Файл: {0}', 'Файл: {0}'],
  'Variant without an image: {0}': [
    'Varijanta bez slike: {0}',
    'Вариант без снимка: {0}',
    'Варіант без знімка: {0}',
  ],
  'Check the variant: {0}×': [
    'Proveri varijantu: {0}×',
    'Проверьте вариант: {0}×',
    'Перевірте варіант: {0}×',
  ],
  'Dim block': ['Ugasi blok', 'Приглушить блок', 'Приглушити блок'],
  'Undim block': ['Upali blok', 'Вернуть блок', 'Повернути блок'],
  'Skip export': ['Preskoči export', 'Не экспортировать', 'Не експортувати'],
  'Include in export': ['Vrati u export', 'Вернуть в экспорт', 'Повернути в експорт'],

  /* page type, Block and Module */
  'Page type': ['Tip stranice', 'Тип страницы', 'Тип сторінки'],
  Archive: ['Arhiva', 'Архив', 'Архів'],
  Archives: ['Arhive', 'Архивы', 'Архіви'],
  Pages: ['Pages', 'Страницы', 'Сторінки'],
  All: ['Sve', 'Все', 'Усі'],
  Done: ['Gotovo', 'Готово', 'Готово'],
  'Click the pages that are:': [
    'Klikni na stranice koje su:',
    'Нажмите на страницы типа:',
    'Натисніть на сторінки типу:',
  ],
  'Mark archives and singles': [
    'Označi arhive i single',
    'Указать архивы и single',
    'Вказати архіви та single',
  ],
  'Other pages fade out. Click again for the next one.': [
    'Ostale stranice izblede. Klikni ponovo za sledeću.',
    'Остальные страницы бледнеют. Нажмите ещё раз для следующей.',
    'Інші сторінки бліднуть. Натисніть ще раз для наступної.',
  ],
  'Show all pages': ['Prikaži sve stranice', 'Показать все страницы', 'Показати всі сторінки'],
  'on a regular page and on an archive or single': [
    'na običnoj stranici i na arhivi ili single',
    'на обычной странице и на архиве или single',
    'на звичайній сторінці та на архіві або single',
  ],
  'on several archive or single pages': [
    'na više arhiva ili single stranica',
    'на нескольких архивах или страницах single',
    'на кількох архівах або сторінках single',
  ],
  'only on regular pages': [
    'samo na običnim stranicama',
    'только на обычных страницах',
    'лише на звичайних сторінках',
  ],
  'only on one archive or single, probably part of the template': [
    'samo na jednoj arhivi ili single, verovatno deo šablona',
    'только на одном архиве или single, вероятно часть шаблона',
    'лише на одному архіві або single, ймовірно частина шаблону',
  ],
  'in the sidebar, probably a widget': [
    'u sidebaru, verovatno widget',
    'в сайдбаре, вероятно виджет',
    'у сайдбарі, ймовірно віджет',
  ],
  'in the content next to the sidebar': [
    'u sadržaju pored sidebara',
    'в контенте рядом с сайдбаром',
    'у контенті поруч із сайдбаром',
  ],
  '{0}, automatic: {1}': [
    '{0}, automatski: {1}',
    '{0}, автоматически: {1}',
    '{0}, автоматично: {1}',
  ],
  'Not decided: {0}': ['Nije određeno: {0}', 'Не определено: {0}', 'Не визначено: {0}'],
  'Manual: {0}': ['Ručno: {0}', 'Вручную: {0}', 'Вручну: {0}'],
  'Manual: {0}. By its pages it would be {1}.': [
    'Ručno: {0}. Po stranicama bi bio {1}.',
    'Вручную: {0}. Судя по страницам, это {1}.',
    'Вручну: {0}. Судячи зі сторінок, це {1}.',
  ],

  /* canvas and toolbar */
  'Go to page': ['Idi na stranicu', 'Перейти к странице', 'Перейти до сторінки'],
  'Reviewed, next →': ['Pregledano, sledeća →', 'Проверено, дальше →', 'Перевірено, далі →'],
  'Mark the page as reviewed and go to the next one': [
    'Označi stranicu kao pregledanu i pređi na sledeću',
    'Отметить страницу как проверенную и перейти к следующей',
    'Позначити сторінку як перевірену та перейти до наступної',
  ],
  Hide: ['Sakrij', 'Скрыть', 'Приховати'],
  'Hide this page and do not count its sections': [
    'Sakrij ovu stranicu i ne broji njene sekcije',
    'Скрыть эту страницу и не считать её секции',
    'Приховати цю сторінку й не рахувати її секції',
  ],
  'Show hidden': ['Vrati sakrivene', 'Вернуть скрытые', 'Повернути приховані'],
  'Show hidden ({0})': [
    'Vrati sakrivene ({0})',
    'Вернуть скрытые ({0})',
    'Повернути приховані ({0})',
  ],
  'Bring all hidden pages back to the canvas': [
    'Vrati sve sakrivene stranice na platno',
    'Вернуть все скрытые страницы на холст',
    'Повернути всі приховані сторінки на полотно',
  ],
  'Hidden (choose to bring back)': [
    'Sakrivene (izaberi da vratiš)',
    'Скрытые (выберите, чтобы вернуть)',
    'Приховані (виберіть, щоб повернути)',
  ],
  Sliced: ['Isečeno', 'Нарезка', 'Нарізка'],
  'Split pages into sliced sections': [
    'Razdvoji stranice na isečene sekcije',
    'Разделить страницы на нарезанные секции',
    'Розділити сторінки на нарізані секції',
  ],
  '+ Section': ['+ Sekcija', '+ Секция', '+ Секція'],
  'Draw a section with the mouse': [
    'Nacrtaj sekciju mišem',
    'Нарисовать секцию мышью',
    'Намалювати секцію мишею',
  ],
  Color: ['Boja', 'Цвет', 'Колір'],
  'Color strength over sections': [
    'Jačina boje preko sekcija',
    'Насыщенность цвета на секциях',
    'Насиченість кольору на секціях',
  ],
  'Zoom out': ['Umanji', 'Уменьшить', 'Зменшити'],
  'Zoom in': ['Uvećaj', 'Увеличить', 'Збільшити'],
  'Show all (Shift+1)': [
    'Prikaži sve (Shift+1)',
    'Показать всё (Shift+1)',
    'Показати все (Shift+1)',
  ],
  List: ['Lista', 'Список', 'Список'],
  'Export list': ['Export lista', 'Экспорт', 'Експорт'],
  'List of blocks: choose what to export': [
    'Spisak blokova: izaberi šta se exportuje',
    'Список блоков: выберите, что экспортировать',
    'Список блоків: виберіть, що експортувати',
  ],
  Settings: ['Settings', 'Настройки', 'Налаштування'],
  Language: ['Jezik', 'Язык', 'Мова'],
  skipped: ['preskočeno', 'пропущено', 'пропущено'],
  'No designs loaded yet': [
    'Još nema učitanih dizajna',
    'Дизайнов пока нет',
    'Дизайнів поки немає',
  ],
  'Add a link to a Figma page and the app will slice it into sections.': [
    'Ubaci link ka Figma stranici, a aplikacija će je sama iseći na sekcije.',
    'Добавьте ссылку на страницу Figma, и приложение само нарежет её на секции.',
    'Додайте посилання на сторінку Figma, і застосунок сам наріже її на секції.',
  ],
  'Add a Figma link': ['Ubaci Figma link', 'Добавить ссылку Figma', 'Додати посилання Figma'],

  /* short messages */
  '{0}: skipped, it will not be exported': [
    '{0}: preskočen, neće se exportovati',
    '{0}: пропущен, экспортироваться не будет',
    '{0}: пропущено, експортуватися не буде',
  ],
  '{0}: included in the export again': [
    '{0}: ponovo ide u export',
    '{0}: снова в экспорте',
    '{0}: знову в експорті',
  ],
  'The project was changed in another window. Loading the latest version…': [
    'Projekat je menjan u drugom prozoru. Učitavam najnovije stanje…',
    'Проект изменён в другом окне. Загружаю последнюю версию…',
    'Проєкт змінено в іншому вікні. Завантажую останню версію…',
  ],
  'Not saved. Is the server running?': [
    'Nije sačuvano. Da li server radi?',
    'Не сохранено. Сервер запущен?',
    'Не збережено. Сервер запущено?',
  ],
  'Loading error: {0}': [
    'Greška pri učitavanju: {0}',
    'Ошибка загрузки: {0}',
    'Помилка завантаження: {0}',
  ],
  'Recognizing sections…': ['Prepoznajem sekcije…', 'Распознаю секции…', 'Розпізнаю секції…'],
  'Recognized from the folder: {0}. Cmd+Z to undo.': [
    'Prepoznato iz foldera: {0}. Cmd+Z vraća.',
    'Распознано из папки: {0}. Cmd+Z отменяет.',
    'Розпізнано з папки: {0}. Cmd+Z скасовує.',
  ],
  '{0} and {1} more': ['{0} i još {1}', '{0} и ещё {1}', '{0} і ще {1}'],
  'Recognized: {0}': ['Prepoznato: {0}', 'Распознано: {0}', 'Розпізнано: {0}'],
  '{0} is not on any page': [
    '{0} nije ni na jednoj stranici',
    '{0} нет ни на одной странице',
    '{0} немає на жодній сторінці',
  ],
  'Selected: {0}. Cmd+Z to undo.': [
    'Označeno: {0}. Cmd+Z vraća.',
    'Отмечено: {0}. Cmd+Z отменяет.',
    'Позначено: {0}. Cmd+Z скасовує.',
  ],
  'Deselected: {0}. Cmd+Z to undo.': [
    'Poništeno: {0}. Cmd+Z vraća.',
    'Снято: {0}. Cmd+Z отменяет.',
    'Знято: {0}. Cmd+Z скасовує.',
  ],
  'Dimmed: {0}. Cmd+Z to undo.': [
    'Ugašeno: {0}. Cmd+Z vraća.',
    'Приглушено: {0}. Cmd+Z отменяет.',
    'Приглушено: {0}. Cmd+Z скасовує.',
  ],
  'Undimmed: {0}. Cmd+Z to undo.': [
    'Upaljeno: {0}. Cmd+Z vraća.',
    'Возвращено: {0}. Cmd+Z отменяет.',
    'Повернено: {0}. Cmd+Z скасовує.',
  ],
  'Everything with a screenshot in the folder is dimmed': [
    'Ugašeno je sve što ima screenshot u folderu',
    'Приглушено всё, у чего есть скриншот в папке',
    'Приглушено все, що має скриншот у папці',
  ],
  'Blocks with a screenshot are undimmed again': [
    'Blokovi sa screenshotom su ponovo upaljeni',
    'Блоки со скриншотами снова видны',
    'Блоки зі скриншотами знову видно',
  ],
  '{0} is dimmed on all pages': [
    '{0} je ugašen na svim stranicama',
    '{0} приглушён на всех страницах',
    '{0} приглушено на всіх сторінках',
  ],
  '{0} is undimmed again': ['{0} je ponovo upaljen', '{0} снова виден', '{0} знову видно'],
  'Section deleted, Cmd+Z to undo': [
    'Sekcija obrisana, Cmd+Z vraća',
    'Секция удалена, Cmd+Z отменяет',
    'Секцію видалено, Cmd+Z скасовує',
  ],
  'Drag the mouse over a section on the page': [
    'Prevuci mišem preko sekcije na stranici',
    'Проведите мышью по секции на странице',
    'Проведіть мишею по секції на сторінці',
  ],
  'At least one page has to stay': [
    'Bar jedna stranica mora da ostane',
    'Хотя бы одна страница должна остаться',
    'Принаймні одна сторінка має лишитися',
  ],
  'Hidden: {0}. The “Show hidden” button brings it back.': [
    'Sakriveno: {0}. Vraća je dugme „Vrati sakrivene“.',
    'Скрыто: {0}. Вернуть можно кнопкой «Вернуть скрытые».',
    'Приховано: {0}. Повернути можна кнопкою «Повернути приховані».',
  ],
  'Pages brought back: {0}. Cmd+Z hides them again.': [
    'Vraćeno stranica: {0}. Cmd+Z ih ponovo sakriva.',
    'Возвращено страниц: {0}. Cmd+Z снова скроет их.',
    'Повернено сторінок: {0}. Cmd+Z знову приховає їх.',
  ],
  'All pages are reviewed': [
    'Sve stranice su pregledane',
    'Все страницы проверены',
    'Усі сторінки перевірено',
  ],

  /* names */
  'Enter a block name': ['Upiši ime bloka', 'Введите имя блока', 'Введіть назву блока'],
  'A number at the end is reserved for variants, enter a name without it': [
    'Broj na kraju je rezervisan za varijante, upiši ime bez njega',
    'Число в конце зарезервировано для вариантов, введите имя без него',
    'Число в кінці зарезервовано для варіантів, введіть назву без нього',
  ],
  'Added to {0}': ['Dodato u {0}', 'Добавлено в {0}', 'Додано до {0}'],
  '{0} already exists. Choose it under “Which block is this”.': [
    '{0} već postoji. Izaberi ga u „Koji je ovo blok“.',
    '{0} уже существует. Выберите его в «Какой это блок».',
    '{0} уже існує. Виберіть його в «Який це блок».',
  ],
  'New name: {0}. Cmd+Z restores the old one.': [
    'Novo ime: {0}. Cmd+Z vraća staro.',
    'Новое имя: {0}. Cmd+Z вернёт старое.',
    'Нова назва: {0}. Cmd+Z поверне стару.',
  ],
  'Suggest again': ['Predloži ponovo', 'Другие варианты', 'Інші варіанти'],

  /* section panel */
  'New section': ['Nova sekcija', 'Новая секция', 'Нова секція'],
  Close: ['Zatvori', 'Закрыть', 'Закрити'],
  'Not sure which variant this is. Choose:': [
    'Nisam siguran koja je ovo varijanta. Izaberi:',
    'Не удалось точно определить вариант. Выберите:',
    'Не вдалося точно визначити варіант. Виберіть:',
  ],
  'None of these, new variant {0}': [
    'Nijedna od ovih, nova varijanta {0}',
    'Ни один из них, новый вариант {0}',
    'Жоден із них, новий варіант {0}',
  ],
  'Recognized by its look. If it is wrong, choose another block below.': [
    'Prepoznato po izgledu. Ako nije tačno, izaberi drugi blok ispod.',
    'Распознано по внешнему виду. Если неверно, выберите другой блок ниже.',
    'Розпізнано за виглядом. Якщо неправильно, виберіть інший блок нижче.',
  ],
  'Most similar blocks': ['Najsličniji blokovi', 'Самые похожие блоки', 'Найбільш схожі блоки'],
  Name: ['Ime', 'Имя', 'Назва'],
  'Or a new name': ['Ili novo ime', 'Или новое имя', 'Або нова назва'],
  'block-name': ['ime-bloka', 'block-name', 'block-name'],
  'Block name': ['Ime bloka', 'Имя блока', 'Назва блока'],
  Save: ['Sačuvaj', 'Сохранить', 'Зберегти'],
  'Only variant {0}': ['Samo varijanta {0}', 'Только вариант {0}', 'Лише варіант {0}'],
  'Color {0}': ['Boja {0}', 'Цвет {0}', 'Колір {0}'],
  'Another color': ['Druga boja', 'Другой цвет', 'Інший колір'],
  'For WordPress': ['Za WordPress', 'Для WordPress', 'Для WordPress'],
  'No screenshot in the folder.': [
    'Nema screenshot u folderu.',
    'В папке нет скриншота.',
    'У папці немає скриншота.',
  ],
  'Space bar': ['Razmaknica', 'Пробел', 'Пробіл'],
  Preview: ['Preview', 'Просмотр', 'Перегляд'],
  Export: ['Export', 'Экспорт', 'Експорт'],
  'Which block is this': ['Koji je ovo blok', 'Какой это блок', 'Який це блок'],
  'Choose a block': ['Izaberi blok', 'Выберите блок', 'Виберіть блок'],
  '{0} (no image)': ['{0} (nema sliku)', '{0} (нет снимка)', '{0} (немає знімка)'],
  'On pages ({0})': ['Na stranicama ({0})', 'На страницах ({0})', 'На сторінках ({0})'],
  'Delete section': ['Obriši sekciju', 'Удалить секцию', 'Видалити секцію'],

  /* preview and export */
  Previous: ['Prethodna', 'Предыдущая', 'Попередня'],
  Next: ['Sledeća', 'Следующая', 'Наступна'],
  '{0} of {1}': ['{0} od {1}', '{0} из {1}', '{0} з {1}'],
  'Use this image': ['Koristi ovu sliku', 'Использовать этот снимок', 'Використати цей знімок'],
  'Skipped#one': ['Preskočen', 'Пропущен', 'Пропущено'],
  'Loading…': ['Učitavam…', 'Загрузка…', 'Завантаження…'],
  'The page image did not load': [
    'Slika stranice nije učitana',
    'Изображение страницы не загрузилось',
    'Зображення сторінки не завантажилося',
  ],
  'Export block': ['Export bloka', 'Экспорт блока', 'Експорт блока'],
  'From page': ['Sa stranice', 'Со страницы', 'Зі сторінки'],
  'File name': ['Ime fajla', 'Имя файла', 'Назва файлу'],
  'Dim the block after export': [
    'Ugasi blok posle exporta',
    'Приглушить блок после экспорта',
    'Приглушити блок після експорту',
  ],
  'Save to folder': ['Sačuvaj u folder', 'Сохранить в папку', 'Зберегти в папку'],
  'Download PNG': ['Preuzmi PNG', 'Скачать PNG', 'Завантажити PNG'],
  'To save directly to a folder, choose one in Settings.': [
    'Za čuvanje direktno u folder, izaberi ga u Settings.',
    'Чтобы сохранять сразу в папку, выберите её в настройках.',
    'Щоб зберігати одразу в папку, виберіть її в налаштуваннях.',
  ],
  'Choose a suggestion or enter a name.': [
    'Izaberi predlog ili upiši ime.',
    'Выберите вариант или введите имя.',
    'Виберіть варіант або введіть назву.',
  ],
  'Another block already has this name, or the number at the end is reserved for variants.': [
    'To ime već ima drugi blok ili je broj na kraju rezervisan za varijante.',
    'Это имя занято другим блоком, или число в конце зарезервировано для вариантов.',
    'Цю назву має інший блок, або число в кінці зарезервовано для варіантів.',
  ],
  'Name: only lowercase letters, numbers and hyphens.': [
    'Ime: samo mala slova, brojevi i crtice.',
    'Имя: только строчные латинские буквы, цифры и дефисы.',
    'Назва: лише малі латинські літери, цифри та дефіси.',
  ],
  '{0} already exists and will not be overwritten.': [
    '{0} već postoji i neće biti prepisan.',
    '{0} уже существует и не будет перезаписан.',
    '{0} уже існує й не буде перезаписаний.',
  ],
  'Use {0}': ['Koristi {0}', 'Использовать {0}', 'Використати {0}'],
  'Downloaded: {0}': ['Preuzeto: {0}', 'Скачано: {0}', 'Завантажено: {0}'],
  'Saved: {0}': ['Sačuvano: {0}', 'Сохранено: {0}', 'Збережено: {0}'],
  '{0}. The block is dimmed.': [
    '{0}. Blok je ugašen.',
    '{0}. Блок приглушён.',
    '{0}. Блок приглушено.',
  ],
  'Saving failed': ['Čuvanje nije uspelo', 'Не удалось сохранить', 'Не вдалося зберегти'],
  'Export blocks': ['Export blokova', 'Экспорт блоков', 'Експорт блоків'],
  'Enter a name.': ['Upiši ime.', 'Введите имя.', 'Введіть назву.'],
  'Only lowercase letters, numbers and hyphens.': [
    'Samo mala slova, brojevi i crtice.',
    'Только строчные латинские буквы, цифры и дефисы.',
    'Лише малі латинські літери, цифри та дефіси.',
  ],
  'The same name is entered twice.': [
    'Isto ime je upisano dva puta.',
    'Это имя введено дважды.',
    'Цю назву введено двічі.',
  ],
  'A number at the end is reserved for variants.': [
    'Broj na kraju je rezervisan za varijante.',
    'Число в конце зарезервировано для вариантов.',
    'Число в кінці зарезервовано для варіантів.',
  ],
  'Another block already has this name.': [
    'To ime već ima drugi blok.',
    'Это имя уже у другого блока.',
    'Цю назву вже має інший блок.',
  ],
  'A file with this name already exists.': [
    'Fajl sa tim imenom već postoji.',
    'Файл с таким именем уже существует.',
    'Файл із такою назвою вже існує.',
  ],
  'Save {0} to folder': ['Sačuvaj {0} u folder', 'Сохранить {0} в папку', 'Зберегти {0} в папку'],
  'Download {0} as ZIP': ['Preuzmi {0} kao ZIP', 'Скачать {0} в ZIP', 'Завантажити {0} у ZIP'],
  'Export {0}': ['Exportuj {0}', 'Экспортировать {0}', 'Експортувати {0}'],
  'Show {0}': ['Prikaži {0}', 'Показать {0}', 'Показати {0}'],
  'In folder {0}': ['U folderu {0}', 'В папке {0}', 'У папці {0}'],
  'Saved to folder': ['Sačuvano u folder', 'Сохранено в папку', 'Збережено в папку'],
  'Only new blocks go to the folder, existing files are not overwritten. The ZIP contains everything selected.':
    [
      'U folder idu samo novi blokovi, postojeći fajlovi se ne prepisuju. U ZIP ide sve što je izabrano.',
      'В папку попадают только новые блоки, существующие файлы не перезаписываются. В ZIP попадает всё выбранное.',
      'У папку потрапляють лише нові блоки, наявні файли не перезаписуються. У ZIP потрапляє все вибране.',
    ],
  'Click an image to open it.': [
    'Klik na sliku otvara prikaz.',
    'Нажмите на снимок, чтобы открыть его.',
    'Натисніть на знімок, щоб відкрити його.',
  ],
  'Your screenshots': ['Tvoji screenshotovi', 'Ваши скриншоты', 'Ваші скриншоти'],
  'No blocks to export.': [
    'Nema blokova za export.',
    'Нет блоков для экспорта.',
    'Немає блоків для експорту.',
  ],
  'Preparing {0} of {1}: {2}': [
    'Pripremam {0} od {1}: {2}',
    'Подготовка {0} из {1}: {2}',
    'Підготовка {0} з {1}: {2}',
  ],
  'Saving {0} of {1}: {2}': [
    'Čuvam {0} od {1}: {2}',
    'Сохранение {0} из {1}: {2}',
    'Збереження {0} з {1}: {2}',
  ],
  'The file could not be read.': [
    'Fajl nije pročitan.',
    'Не удалось прочитать файл.',
    'Не вдалося прочитати файл.',
  ],
  'Failed.': ['Nije uspelo.', 'Не удалось.', 'Не вдалося.'],
  'In the ZIP: {0}.': ['U ZIP-u: {0}.', 'В ZIP: {0}.', 'У ZIP: {0}.'],
  'Saved to folder: {0}.': [
    'Sačuvano u folder: {0}.',
    'Сохранено в папку: {0}.',
    'Збережено в папку: {0}.',
  ],
  'Failed: {0}, the reason is under each name.': [
    'Nije uspelo: {0}, razlog piše ispod imena.',
    'Не удалось: {0}, причина указана под именем.',
    'Не вдалося: {0}, причину вказано під назвою.',
  ],

  /* block list */
  'Block list': ['Lista blokova', 'Список блоков', 'Список блоків'],
  'Images:': ['Slike:', 'Снимки:', 'Знімки:'],
  'From folder': ['Iz foldera', 'Из папки', 'З папки'],
  'From Figma': ['Iz Figme', 'Из Figma', 'З Figma'],
  'Download CSV': ['Preuzmi CSV', 'Скачать CSV', 'Завантажити CSV'],
  'The chosen folder has no screenshots for this project yet.': [
    'U izabranom folderu još nema screenshotova za ovaj projekat.',
    'В выбранной папке пока нет скриншотов для этого проекта.',
    'У вибраній папці поки немає скриншотів для цього проєкту.',
  ],
  'No screenshot folder is chosen.': [
    'Folder sa screenshotovima nije izabran.',
    'Папка со скриншотами не выбрана.',
    'Папку зі скриншотами не вибрано.',
  ],
  'Change folder': ['Promeni folder', 'Сменить папку', 'Змінити папку'],
  'Choose folder': ['Izaberi folder', 'Выбрать папку', 'Вибрати папку'],
  Block: ['Blok', 'Блок', 'Блок'],
  Screenshot: ['Screenshot', 'Скриншот', 'Скриншот'],
  'Screenshot from folder': ['Screenshot iz foldera', 'Скриншот из папки', 'Скриншот із папки'],
  'Image from Figma': ['Slika iz Figme', 'Снимок из Figma', 'Знімок із Figma'],
  'Pages#column': ['Stranice', 'Страницы', 'Сторінки'],
  'Page count': ['Broj stranica', 'Количество страниц', 'Кількість сторінок'],
  Type: ['Tip', 'Тип', 'Тип'],
  Status: ['Status', 'Статус', 'Статус'],
  'No screenshot in the folder': [
    'Nema screenshot u folderu',
    'В папке нет скриншота',
    'У папці немає скриншота',
  ],
  'Not on any page': [
    'Nije ni na jednoj stranici',
    'Нет ни на одной странице',
    'Немає на жодній сторінці',
  ],
  '{0}, from page {1}': ['{0}, sa stranice {1}', '{0}, со страницы {1}', '{0}, зі сторінки {1}'],
  none: ['nijedna', 'нет', 'немає'],
  yes: ['ima', 'есть', 'є'],
  no: ['nema', 'нет', 'немає'],
  'missing {0}': ['fali {0}', 'не хватает {0}', 'бракує {0}'],
  'skipped#one': ['preskočen', 'пропущен', 'пропущено'],
  dimmed: ['ugašen', 'приглушён', 'приглушено'],
  visible: ['upaljen', 'виден', 'видно'],

  /* settings */
  Project: ['Projekat', 'Проект', 'Проєкт'],
  'Figma link': ['Figma link', 'Ссылка Figma', 'Посилання Figma'],
  Load: ['Učitaj', 'Загрузить', 'Завантажити'],
  'Load again as a new project': [
    'Učitaj ponovo kao novi projekat',
    'Загрузить заново как новый проект',
    'Завантажити знову як новий проєкт',
  ],
  'The link is saved. Paste a Figma token below, then click Load.': [
    'Link je sačuvan. Nalepi Figma token ispod, pa klikni Učitaj.',
    'Ссылка сохранена. Вставьте токен Figma ниже и нажмите «Загрузить».',
    'Посилання збережено. Вставте токен Figma нижче та натисніть «Завантажити».',
  ],
  'The token is saved on this computer.': [
    'Token je sačuvan na ovom računaru.',
    'Токен сохранён на этом компьютере.',
    'Токен збережено на цьому комп’ютері.',
  ],
  'Delete token': ['Obriši token', 'Удалить токен', 'Видалити токен'],
  'Paste token': ['Nalepi token', 'Вставьте токен', 'Вставте токен'],
  'Figma token': ['Figma token', 'Токен Figma', 'Токен Figma'],
  'Save token': ['Sačuvaj token', 'Сохранить токен', 'Зберегти токен'],
  'With a token the app loads the link by itself. Create one in Figma: Settings → Security → Personal access tokens, with the file_content:read permission. It is stored only on this computer.':
    [
      'Sa tokenom aplikacija sama učitava link. Napravi ga u Figmi: Settings → Security → Personal access tokens, sa dozvolom file_content:read. Čuva se samo na ovom računaru.',
      'С токеном приложение само загружает ссылку. Создайте его в Figma: Settings → Security → Personal access tokens, с разрешением file_content:read. Он хранится только на этом компьютере.',
      'З токеном застосунок сам завантажує посилання. Створіть його у Figma: Settings → Security → Personal access tokens, з дозволом file_content:read. Він зберігається лише на цьому комп’ютері.',
    ],
  'Folder with blocks': ['Folder sa blokovima', 'Папка с блоками', 'Папка з блоками'],
  'No folder chosen': ['Folder nije izabran', 'Папка не выбрана', 'Папку не вибрано'],
  'The folder is no longer at that location.': [
    'Folder više ne postoji na toj lokaciji.',
    'Папки больше нет по этому пути.',
    'Папки більше немає за цим шляхом.',
  ],
  'Remove folder': ['Ukloni folder', 'Убрать папку', 'Прибрати папку'],
  'If you remove it, you start over. Your work so far is kept and comes back when you choose the same folder again.':
    [
      'Kad ga ukloniš, krećeš iz početka. Dosadašnji rad se čuva i vraća se kad ponovo izabereš isti folder.',
      'Если убрать папку, вы начнёте заново. Текущая работа сохранится и вернётся, когда вы снова выберете эту папку.',
      'Якщо прибрати папку, ви почнете спочатку. Поточна робота збережеться й повернеться, коли ви знову виберете цю папку.',
    ],
  'Exported blocks are not checked. When you choose a folder, you continue with the names you already gave.':
    [
      'Eksportovani blokovi se ne gledaju. Kad izabereš folder, nastavljaš sa imenima koja si već dao.',
      'Экспортированные блоки не проверяются. Когда вы выберете папку, уже заданные имена сохранятся.',
      'Експортовані блоки не перевіряються. Коли ви виберете папку, уже задані назви збережуться.',
    ],
  'This link is already loaded.': [
    'Taj link je već učitan.',
    'Эта ссылка уже загружена.',
    'Це посилання вже завантажено.',
  ],
  'Choose in the window…': ['Izaberi u prozoru…', 'Выберите в окне…', 'Виберіть у вікні…'],

  /* messages from the server */
  'This is not a link to a Figma design file.': [
    'Ovo nije link ka Figma design fajlu.',
    'Это не ссылка на файл Figma Design.',
    'Це не посилання на файл Figma Design.',
  ],
  'Figma asked for a pause, continuing in {0} s': [
    'Figma traži pauzu, nastavljam za {0} s',
    'Figma просит паузу, продолжу через {0} с',
    'Figma просить паузу, продовжу за {0} с',
  ],
  'The token is invalid or expired. Delete it and paste a new one.': [
    'Token nije ispravan ili je istekao. Obriši ga i nalepi nov.',
    'Токен неверный или истёк. Удалите его и вставьте новый.',
    'Токен неправильний або прострочений. Видаліть його та вставте новий.',
  ],
  'Figma rejected the token. Check that it has not expired and has the file_content:read permission.':
    [
      'Figma je odbila token. Proveri da nije istekao i da ima dozvolu file_content:read.',
      'Figma отклонила токен. Проверьте, что он не истёк и имеет разрешение file_content:read.',
      'Figma відхилила токен. Перевірте, що він не прострочений і має дозвіл file_content:read.',
    ],
  'Figma cannot find the file. Check the link and whether the token’s account has access.': [
    'Figma ne nalazi fajl. Proveri link i da li nalog sa kog je token ima pristup.',
    'Figma не находит файл. Проверьте ссылку и есть ли доступ у аккаунта, которому принадлежит токен.',
    'Figma не знаходить файл. Перевірте посилання та чи має доступ акаунт, якому належить токен.',
  ],
  'The Figma request limit is used up. Try again in about {0} h. What was downloaded so far is saved.':
    [
      'Potrošen je Figma limit poziva. Probaj ponovo za oko {0} h. Preuzeto do sada je sačuvano.',
      'Лимит запросов Figma исчерпан. Попробуйте снова примерно через {0} ч. Уже скачанное сохранено.',
      'Ліміт запитів Figma вичерпано. Спробуйте знову приблизно за {0} год. Уже завантажене збережено.',
    ],
  'Figma error {0}.': ['Figma greška {0}.', 'Ошибка Figma {0}.', 'Помилка Figma {0}.'],
  'The connection to Figma was lost. Click Load again, what was downloaded so far is saved.': [
    'Veza sa Figmom je prekinuta. Klikni Učitaj ponovo, preuzeto do sada je sačuvano.',
    'Связь с Figma прервалась. Нажмите «Загрузить» ещё раз, уже скачанное сохранено.',
    'Зв’язок із Figma перервався. Натисніть «Завантажити» ще раз, уже завантажене збережено.',
  ],
  'Reading the Figma file': ['Čitam Figma fajl', 'Читаю файл Figma', 'Читаю файл Figma'],
  'That part of the Figma file does not exist. Copy the link again.': [
    'Taj deo Figma fajla ne postoji. Kopiraj link ponovo.',
    'Такой части файла Figma нет. Скопируйте ссылку заново.',
    'Такої частини файлу Figma немає. Скопіюйте посилання знову.',
  ],
  'Figma is preparing the images': [
    'Figma priprema slike',
    'Figma готовит изображения',
    'Figma готує зображення',
  ],
  'Downloading: {0}': ['Preuzimam: {0}', 'Скачиваю: {0}', 'Завантажую: {0}'],
  'Figma did not return any valid page image.': [
    'Figma nije vratila nijednu ispravnu sliku stranice.',
    'Figma не вернула ни одного корректного изображения страницы.',
    'Figma не повернула жодного коректного зображення сторінки.',
  ],
  'Skipped: {0}': ['Preskočeno: {0}', 'Пропущено: {0}', 'Пропущено: {0}'],
  'Preparing the view': ['Pripremam prikaz', 'Готовлю отображение', 'Готую відображення'],
  'The import failed ({0}).': [
    'Uvoz nije uspeo ({0}).',
    'Импорт не удался ({0}).',
    'Імпорт не вдався ({0}).',
  ],
  'The request is too large': ['Prevelik zahtev', 'Слишком большой запрос', 'Завеликий запит'],
  'The file was not saved: {0}': [
    'Fajl nije sačuvan: {0}',
    'Файл не сохранён: {0}',
    'Файл не збережено: {0}',
  ],
  'Unknown project, refresh the page.': [
    'Nepoznat projekat, osveži stranicu.',
    'Неизвестный проект, обновите страницу.',
    'Невідомий проєкт, оновіть сторінку.',
  ],
  'Unknown project.': ['Nepoznat projekat.', 'Неизвестный проект.', 'Невідомий проєкт.'],
  'The settings were changed in another window, refresh the page.': [
    'Podešavanja su promenjena u drugom prozoru, osveži stranicu.',
    'Настройки изменены в другом окне, обновите страницу.',
    'Налаштування змінено в іншому вікні, оновіть сторінку.',
  ],
  'The name can contain only lowercase letters, numbers and hyphens.': [
    'Ime sme da ima samo mala slova, brojeve i crtice.',
    'В имени допустимы только строчные латинские буквы, цифры и дефисы.',
    'У назві дозволені лише малі латинські літери, цифри та дефіси.',
  ],
  'Choose a folder in Settings.': [
    'Izaberi folder u Settings.',
    'Выберите папку в настройках.',
    'Виберіть папку в налаштуваннях.',
  ],
  'Not a PNG': ['Nije PNG', 'Это не PNG', 'Це не PNG'],
  '{0} already exists in the folder.': [
    '{0} već postoji u folderu.',
    '{0} уже есть в папке.',
    '{0} уже є в папці.',
  ],
  'Load a Figma link first.': [
    'Prvo učitaj Figma link.',
    'Сначала загрузите ссылку Figma.',
    'Спочатку завантажте посилання Figma.',
  ],
  'That folder does not exist.': [
    'Taj folder ne postoji.',
    'Такой папки нет.',
    'Такої папки немає.',
  ],
  'That does not look like a Figma token.': [
    'To ne liči na Figma token.',
    'Это не похоже на токен Figma.',
    'Це не схоже на токен Figma.',
  ],
  'An import is already running.': ['Uvoz već traje.', 'Импорт уже идёт.', 'Імпорт уже триває.'],
  'This link was already loaded again, choose it in the project list.': [
    'Taj link je već ponovo učitan, izaberi ga u listi projekata.',
    'Эта ссылка уже загружена повторно, выберите её в списке проектов.',
    'Це посилання вже завантажено повторно, виберіть його у списку проєктів.',
  ],
  'Connecting to Figma': ['Povezujem se sa Figmom', 'Подключаюсь к Figma', 'Підключаюся до Figma'],
  'No pages found. The link should lead to the Figma page with all the designs.': [
    'nema stranica. Link treba da vodi na Figma stranicu sa svim dizajnima.',
    'Страницы не найдены. Ссылка должна вести на страницу Figma со всеми дизайнами.',
    'Сторінок не знайдено. Посилання має вести на сторінку Figma з усіма дизайнами.',
  ],
  'Not published:\n{0}': [
    'nije objavljeno:\n{0}',
    'Не опубликовано:\n{0}',
    'Не опубліковано:\n{0}',
  ],
  'The project already exists.': [
    'projekat već postoji.',
    'Проект уже существует.',
    'Проєкт уже існує.',
  ],
  '{0} is already in the app.': [
    '{0} je već u aplikaciji.',
    '{0} уже есть в приложении.',
    '{0} уже є в застосунку.',
  ],
  'no image': ['nema slike', 'нет изображения', 'немає зображення'],
  'the downloaded file is not a PNG': [
    'preuzeti fajl nije PNG',
    'скачанный файл не PNG',
    'завантажений файл не PNG',
  ],
  'image {0} does not match page {1}': [
    'slika {0} ne odgovara stranici {1}',
    'изображение {0} не соответствует странице {1}',
    'зображення {0} не відповідає сторінці {1}',
  ],
  'the image is scaled down ({0} instead of {1} px)': [
    'slika je umanjena ({0} umesto {1} px)',
    'изображение уменьшено ({0} вместо {1} px)',
    'зображення зменшено ({0} замість {1} px)',
  ],
};
