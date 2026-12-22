/* ============================================================
   Филворд PRO — ачивки за слова, мемы и музыка во время игры.
   Отдельный файл: чтобы отключить, удалите его и строку
   <script src="fun.js"></script> в конце index.html.
   ============================================================ */
(function () {
  "use strict";
  if (window.__fun) return;
  var $ = function (id) { return document.getElementById(id); };
  var LS_A = "filword-ach", LS_M = "filword-music";
  var ach = {}, tracks = [];
  try { ach = JSON.parse(localStorage.getItem(LS_A) || "{}") || {}; } catch (e) {}
  try { tracks = JSON.parse(localStorage.getItem(LS_M) || "[]") || []; } catch (e) {}
  function saveA() { try { localStorage.setItem(LS_A, JSON.stringify(ach)); } catch (e) {} }
  function saveT() { try { localStorage.setItem(LS_M, JSON.stringify(tracks.slice(0, 30))); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- стили ----------
  var st = document.createElement("style");
  st.textContent = "\n" +
    "#achPops{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:125;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(460px,94vw)}\n" +
    ".ach-card{display:flex;align-items:center;gap:12px;width:100%;padding:10px 16px;border-radius:14px;background:linear-gradient(135deg,#422006,#1e1b4b);border:2px solid #facc15;color:#fff;box-shadow:0 12px 34px rgba(0,0,0,.6);animation:achin .35s cubic-bezier(.2,1.4,.4,1)}\n" +
    ".ach-card.out{animation:achout .4s forwards}.ach-ico{font-size:38px;line-height:1}\n" +
    ".ach-t{font-size:11px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#fde68a}.ach-n{font-size:16px;font-weight:900}.ach-m{font-size:13px;color:#e9d5ff}.ach-r{font-size:12px;color:#86efac;font-weight:800}\n" +
    "@keyframes achin{from{transform:translateY(30px) scale(.85);opacity:0}to{transform:none;opacity:1}}@keyframes achout{to{transform:translateY(20px);opacity:0}}\n" +
    ".ach-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}\n" +
    ".ach-tile{border:1px solid #1e293b;border-radius:10px;padding:6px 8px;background:#0b1220;font-size:12px;line-height:1.3}.ach-tile b{display:block;font-size:12.5px}.ach-tile span{color:#94a3b8;font-size:11px}\n" +
    ".ach-tile.on{border-color:#facc15;background:#2a2108}.ach-tile.off{opacity:.45}.ach-tile i{font-style:normal;font-size:18px;margin-right:4px}\n" +
    "#funLeft{position:fixed;left:12px;bottom:12px;z-index:118;display:flex;flex-direction:column;gap:8px;width:290px;max-width:92vw}\n" +
    ".mu-card,.mu-dock{background:#111a2e;border:2px solid #a855f7;border-radius:14px;padding:10px 12px;box-shadow:0 12px 30px rgba(0,0,0,.55);font-size:13px;color:#e2e8f0}\n" +
    ".mu-card h5{margin:0 0 4px;font-size:14px;color:#d8b4fe}.mu-card p{margin:0 0 8px;color:#cbd5e1;line-height:1.4}.mu-card input{width:100%;margin-bottom:6px}\n" +
    ".mu-row{display:flex;gap:6px;flex-wrap:wrap}.mu-row button{flex:1}\n" +
    ".mu-dock{border-color:#38bdf8;padding:8px}.mu-dock .mh{display:flex;align-items:center;gap:6px;margin-bottom:6px;font-weight:700}.mu-dock .mh span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mu-dock .mh button{padding:1px 8px}\n" +
    ".mu-dock iframe{width:100%;border:0;border-radius:8px;display:block}.mu-dock.mini iframe{height:0!important}.mu-dock audio{width:100%}\n" +
    ".mu-item{display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:1px dashed #1e293b;font-size:13px}.mu-item span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mu-item button{padding:2px 8px}\n";
  st.textContent += ".meme-pop{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,.55);animation:mpin .25s;cursor:pointer}\n" +
    ".meme-pop .mp{text-align:center;padding:22px 30px;border-radius:22px;background:linear-gradient(145deg,#312e81,#6d28d9 60%,#be185d);border:3px solid #fde68a;box-shadow:0 20px 70px rgba(0,0,0,.7);max-width:min(440px,92vw);color:#fff;animation:mppop .5s cubic-bezier(.2,1.6,.4,1)}\n" +
    ".mp .mi{font-size:96px;line-height:1.05;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}.mp .mw{font-size:12px;font-weight:800;letter-spacing:2px;color:#fde68a;margin-top:6px}.mp .mt{font-size:24px;font-weight:900;margin:4px 0}.mp .mc{font-size:15px;opacity:.92}.mp .mq{margin:10px 0 2px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.35);border-left:4px solid #fde68a;text-align:left;font-size:15px;font-weight:700}.mp .mq i{display:block;font-style:normal;font-size:10px;letter-spacing:1px;color:#fde68a;margin-bottom:2px}.mp .mq small{display:block;font-weight:400;opacity:.75;font-size:12px;margin-top:2px}"+
    ".mp .mr{margin-top:8px;color:#facc15;font-weight:800}.mp img{max-width:100%;max-height:260px;border-radius:12px;display:block;margin:0 auto 6px}\n" +
    ".meme-pop.out{animation:mpout .35s forwards}.mrain{position:fixed;top:-60px;z-index:301;pointer-events:none;animation:mrain linear forwards}\n" +
    "@keyframes mpin{from{opacity:0}}@keyframes mpout{to{opacity:0}}@keyframes mppop{from{transform:scale(.3) rotate(-8deg);opacity:0}}@keyframes mrain{to{transform:translateY(110vh) rotate(360deg)}}\n" +
    "#defTip{position:fixed;z-index:420;display:none;max-width:320px;padding:10px 12px;border-radius:12px;background:#0b1220;border:2px solid #38bdf8;color:#e2e8f0;font-size:13px;line-height:1.4;box-shadow:0 12px 30px rgba(0,0,0,.6);pointer-events:none}\n" +
    "#defTip b{display:block;color:#7dd3fc;margin-bottom:3px;font-size:14px}#defTip small{display:block;margin-top:5px;color:#94a3b8}\n" +
    ".cm-item{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px dashed #1e293b;font-size:12px}.cm-item span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n";
  document.head.appendChild(st);

  // ---------- мемы и ачивки ----------
  var MEMES = {
    "ПИЦЦА": ["🍕", "Ананас на пицце", "Спор тысячелетия: оставить или убрать?"], "ШАУРМА": ["🌯", "Шаурма у метро", "С чесночным соусом, конечно"],
    "ПЕЛЬМЕНИ": ["🥟", "Холостяцкий ужин", "Сметана или уксус — выбор свободный"], "ОЛИВЬЕ": ["🥗", "Новый год уже тут", "Миска на весь стол — классика"],
    "ВИНЕГРЕТ": ["🥗", "Свёкла победила", "Покрасила всё вокруг — и поле тоже"], "ШАШЛЫК": ["🍢", "Майские!", "Дым, мангал и сосед с гитарой"],
    "ТЕТРИС": ["🧱", "Падают блоки", "Только бы длинная палка прилетела"], "РУЛЕТКА": ["🎰", "Всё или ничего", "Красное или чёрное? Мы за слово"],
    "КОСТИ": ["🎲", "Кубик брошен", "Выпало ровно столько, сколько надо"], "ДРАКОН": ["🐉", "Дракарис!", "Сжигаем лишние буквы"],
    "ГИТАРА": ["🎸", "Три аккорда и душа", "Гриф, медиатор и вперёд", "music"], "КАРАОКЕ": ["🎤", "Не стесняйся, пой", "Микрофон передают по кругу", "music"],
    "РЕГГИ": ["🌴", "Don't worry, be happy", "Расслабься, всё под контролем", "music"], "БАЛАЛАЙКА": ["🪕", "Три струны — и хватит", "Медведь уже в зале", "music"],
    "ФУТБОЛ": ["⚽", "Мяч круглый", "А поле — квадратное, как наше"], "ХОККЕЙ": ["🏒", "Шайбу! Шайбу!", "Эмоции — в раздевалку"],
    "ТЕННИС": ["🎾", "Подача принята", "Гейм, сет, слово"], "ОЛИМПИАДА": ["🏅", "Главное — победа", "Ну или участие, если не вышло"],
    "ВУЛКАН": ["🌋", "Извержение идей", "Лава слов хлынула на поле"], "ПИНГВИН": ["🐧", "Фрак надет", "Скользим к победе на животе"],
    "АКУЛА": ["🦈", "Нужна лодка побольше", "Знакомая мелодия уже играет"], "ЭВЕРЕСТ": ["🏔", "Вершина взята", "Флаг на экране установлен"],
    "БАЙКАЛ": ["🌊", "Священное море", "Самое глубокое озеро — и слово тоже"], "МАГНИТ": ["🧲", "Притягиваешь удачу", "И холодильник заодно"],
    "ГРАВИТАЦИЯ": ["🍎", "Яблоко Ньютона", "Всё падает. Кроме твоих очков"], "ВСЕЛЕННАЯ": ["🌌", "Мы малы, слова велики", "Расширяется, как и твой словарный запас"],
    "КОСМОНАВТ": ["🚀", "Поехали!", "Гагарин одобряет"], "ГАЛАКТИКА": ["🌠", "Автостопом по ней", "Полотенце не забыл?"],
    "КЛАВИАТУРА": ["⌨️", "Нажимаем что-то важное", "Где тут Any Key?"]
  };
  // ---- цитата/факт для мем-окна: слово → [текст, источник, "q" цитата | "f" факт] ----
  var MEMEQ = {
    "ТЕРМИНАТОР": ["Я вернусь.", "Терминатор, 1984", "q"], "МАТРИЦА": ["Нет никакой ложки.", "Матрица, 1999", "q"],
    "ШРЕК": ["Огры как лук: у них есть слои.", "Шрек, 2001", "q"], "ТИТАНИК": ["Я король мира!", "Титаник, 1997", "q"],
    "ДЖОКЕР": ["Почему такой серьёзный?", "Тёмный рыцарь, 2008", "q"], "ХОББИТ": ["Моя прелесть.", "Голлум, «Властелин колец»", "q"],
    "ПОТТЕР": ["Ты волшебник, Гарри.", "Хагрид, «Гарри Поттер»", "q"], "АВАТАР": ["Я вижу тебя.", "Аватар, 2009", "q"],
    "ШЕРЛОК": ["Элементарно, Ватсон!", "крылатая фраза о Холмсе", "q"], "ДРАКУЛА": ["Роман Брэма Стокера вышел в 1897 году.", "факт", "f"],
    "МАРИО": ["Это я, Марио!", "серия Super Mario", "q"], "ПОКЕМОН": ["Поймай их всех!", "слоган Pokémon", "q"],
    "ПИКАЧУ": ["Пика-пика!", "мультсериал Pokémon", "q"], "МАЙНКРАФТ": ["Игру придумал Маркус Перссон, а крипер родился из ошибки в коде.", "факт", "f"],
    "СТАЛКЕР": ["Игра S.T.A.L.K.E.R. вдохновлена повестью «Пикник на обочине».", "факт", "f"], "ЗЕЛЬДА": ["Одному идти опасно — возьми это!", "The Legend of Zelda, 1986", "q"],
    "СОНИК": ["Ты слишком медленный!", "Sonic the Hedgehog", "q"], "БИТЛЗ": ["Альбом «Abbey Road» вышел в 1969 году.", "факт", "f"],
    "МОЦАРТ": ["Первые сочинения он написал в пять лет.", "факт", "f"], "ТЕСЛА": ["Единица магнитной индукции названа в честь Николы Теслы.", "факт", "f"],
    "ЭЙНШТЕЙН": ["Воображение важнее знания.", "приписывается Эйнштейну", "q"], "НЬЮТОН": ["Закон всемирного тяготения опубликован в 1687 году.", "факт", "f"],
    "ДАРВИН": ["«Происхождение видов» вышло в 1859 году.", "факт", "f"], "МЕССИ": ["Рекордсмен по числу «Золотых мячей».", "факт", "f"],
    "РОНАЛДУ": ["Знаменит прыжком и ударом головой.", "факт", "f"], "ПАНДА": ["Бамбук занимает большую часть их рациона и дня.", "факт", "f"],
    "МАТРЕШКА": ["Первую выточили в 1890-х годах.", "факт", "f"], "ПУШКИН": ["Я помню чудное мгновенье…", "А. С. Пушкин, 1825", "q"],
    "БУРАТИНО": ["Золотой ключик открывает потайную дверь.", "А. Н. Толстой", "q"],
    "КОСМОНАВТ": ["Поехали!", "Ю. Гагарин, 1961", "q"], "АКУЛА": ["Нам нужна лодка побольше.", "Челюсти, 1975", "q"],
    "ДРАКОН": ["Дракарис!", "Игра престолов", "q"], "ТЕТРИС": ["Придумал Алексей Пажитнов в 1984 году.", "факт", "f"],
    "ЭВЕРЕСТ": ["Высота — 8849 метров над уровнем моря.", "факт", "f"], "БАЙКАЛ": ["Содержит около пятой части мировых запасов пресной воды озёр.", "факт", "f"],
    "ПИЦЦА": ["«Маргарита» по легенде названа в честь королевы.", "факт", "f"], "ГРАВИТАЦИЯ": ["На Луне вес тела примерно в шесть раз меньше.", "факт", "f"],
    "ВСЕЛЕННАЯ": ["Возраст — около 13,8 миллиарда лет.", "факт", "f"], "ПИНГВИН": ["Императорский пингвин выводит птенцов зимой.", "факт", "f"],
    "ГИТАРА": ["Классическая гитара — шесть струн.", "факт", "f"], "ХОККЕЙ": ["Шайбу! Шайбу!", "кричалка болельщиков", "q"],
    "ШАУРМА": ["Название пришло из турецкого «чевирме» — «вращать».", "факт", "f"], "ПЕЛЬМЕНИ": ["Слово происходит от коми-пермяцкого «пельнянь» — «хлебное ушко».", "факт", "f"],
    "ОЛИВЬЕ": ["Салат назван в честь повара Люсьена Оливье.", "факт", "f"], "ВИНЕГРЕТ": ["Название взято от французского соуса из уксуса.", "факт", "f"],
    "ШАШЛЫК": ["Слово пришло из крымскотатарского «шишлик» — «на вертеле».", "факт", "f"], "РУЛЕТКА": ["Слово по-французски означает «колёсико».", "факт", "f"],
    "КОСТИ": ["Игральные кости известны уже несколько тысяч лет.", "факт", "f"], "КАРАОКЕ": ["С японского: «пустой оркестр».", "факт", "f"],
    "РЕГГИ": ["Родина жанра — Ямайка, а символ — Боб Марли.", "факт", "f"], "БАЛАЛАЙКА": ["Классическая балалайка — трёхструнная.", "факт", "f"],
    "ФУТБОЛ": ["Мяч круглый, а поле — прямоугольное.", "крылатая фраза", "q"], "ТЕННИС": ["Счёт в гейме: 15, 30, 40.", "факт", "f"],
    "ОЛИМПИАДА": ["Главное не победа, а участие.", "девиз Пьера де Кубертена", "q"], "ВУЛКАН": ["Слово происходит от имени римского бога огня Вулкана.", "факт", "f"],
    "МАГНИТ": ["У каждого магнита всегда два полюса.", "факт", "f"], "ГАЛАКТИКА": ["Наша галактика называется Млечный Путь.", "факт", "f"],
    "КЛАВИАТУРА": ["Раскладка QWERTY появилась в 1870-х годах.", "факт", "f"]
  };
  // ---- новые мем-слова по категориям (короткие пересказы известных фраз) ----
  // слово: [иконка, заголовок, подпись, метка("music"), категория, дождь из эмодзи]
  var NEWM = {
    "ШРЕК": ["🧅", "У огров есть слои", "Как у лука. И как у этого уровня", "", "cinema", "🧅🟢🐴🏰"],
    "ТИТАНИК": ["🚢", "Место на двери было", "Спорный вопрос: хватило бы двоим?", "", "cinema", "🚢🧊🌊🎻"],
    "МАТРИЦА": ["🕶", "Красная или синяя?", "Таблетку выбирай, а слова ищи", "", "cinema", "💊🕶🟩🔴"],
    "АВАТАР": ["🔵", "Я вижу тебя", "Синие, высокие и очень светящиеся", "", "cinema", "🔵🌿🐉✨"],
    "ДЖОКЕР": ["🃏", "Почему такой серьёзный?", "Лестница, пляска и один уровень", "", "cinema", "🃏🎭🪜♠️"],
    "ТЕРМИНАТОР": ["🤖", "Я вернусь", "Железный голос обещает продолжение", "", "cinema", "🤖🔫🕶🔥"],
    "ХОББИТ": ["💍", "Одно кольцо", "Долгое путешествие туда и обратно", "", "cinema", "💍🌋🧙🏔"],
    "ПОТТЕР": ["🪄", "Письмо из Хогвартса", "Сова уже в пути", "", "cinema", "🪄⚡🦉🧹"],
    "ШЕРЛОК": ["🔎", "Элементарно", "Дедукция говорит: слово найдено", "", "cinema", "🔎🎻🧥🕵️"],
    "ДРАКУЛА": ["🧛", "Чеснок убери", "Граф ждёт гостей на закате", "", "cinema", "🧛🦇🧄🏰"],
    "МАРИО": ["🍄", "Принцесса в другом замке", "Грибочек съеден — рост увеличен", "", "games", "🍄⭐🪙🐢"],
    "ПОКЕМОН": ["⚡", "Поймать всех!", "Покебол полетел в слово", "", "games", "⚡🔴⚪🐭"],
    "ПИКАЧУ": ["⚡", "Пика-пика!", "Желтая молния ударила в поле", "", "games", "⚡🐭🟡💥"],
    "МАЙНКРАФТ": ["⛏", "Тсссс... бум", "Крипер подкрался и взорвал тишину", "", "games", "⛏🟩💣🧱"],
    "СТАЛКЕР": ["☢", "Хабар найден", "Анекдот у костра и тихий счётчик", "", "games", "☢🔦🔥🥫"],
    "ЗЕЛЬДА": ["🗡", "Возьми это с собой", "Идти одному опасно — меч уже в руке", "", "games", "🗡🛡🧝🔺"],
    "СОНИК": ["💨", "Быстрее, ещё быстрее", "Кольца собраны, ёжик удовлетворён", "", "games", "💨🦔💍🌀"],
    "БИТЛЗ": ["🪲", "Жёлтая подводная лодка", "Все вместе на пешеходном переходе", "music", "music", "🪲🎸🥁🎶"],
    "МОЦАРТ": ["🎹", "Маленькая ночная серенада", "Пара тысяч нот — и ни одной лишней", "music", "music", "🎹🎼🎻🎶"],
    "ТЕСЛА": ["⚡", "Молнии по заказу", "Катушка гудит, лампочка горит без проводов", "", "science", "⚡🔌💡🌩"],
    "ЭЙНШТЕЙН": ["🧠", "Всё относительно", "Даже время на этом уровне", "", "science", "🧠⏳🌌📐"],
    "НЬЮТОН": ["🍎", "Яблоко упало", "Закон открыт, слово найдено", "", "science", "🍎🌳📖⚖️"],
    "ДАРВИН": ["🐒", "Выживает сильнейший", "Особенно тот, кто знает слова", "", "science", "🐒🦎🐢🌿"],
    "МЕССИ": ["⚽", "Золотая левая", "Мяч был тут, а теперь уже в сетке", "", "sport", "⚽🥅🐐🏆"],
    "РОНАЛДУ": ["🏆", "Прыжок и удар головой", "Вот это высота!", "", "sport", "🏆⚽🔥🦘"],
    "ПАНДА": ["🐼", "Бамбук и покой", "Кунг-фу вырабатывается за обедом", "", "nature", "🐼🎋🥋🍃"],
    "МАТРЕШКА": ["🪆", "Внутри ещё одна", "А в ней ещё слово, и ещё", "", "culture", "🪆🪆🌸🪆"],
    "ПУШКИН": ["📜", "Наше всё", "Мороз и солнце — день чудесный", "", "culture", "📜🪶❄️☀️"],
    "БУРАТИНО": ["🔑", "Золотой ключик", "Нос растёт, а уровень проходится", "", "culture", "🔑🎭👃🪵"]
  };
  var RAIN = {};
  Object.keys(NEWM).forEach(function (w) { var m = NEWM[w]; MEMES[w] = [m[0], m[1], m[2], m[3] || undefined]; RAIN[w] = m[5]; });
  try { // добавляем новые слова в словари категорий (если ещё нет)
    Object.keys(NEWM).forEach(function (w) { var c = NEWM[w][4], d = typeof CATEGORY_DICTS !== "undefined" && CATEGORY_DICTS[c]; if (d && d.indexOf(w) < 0) d.push(w); });
  } catch (e) {}
  var CATMEME = {
    music: ["🎸", "Сайд-проект", "Три слова из музыки — пора собирать группу"], cinema: ["🍿", "Попкорн готов", "Три слова о кино — начинаем сеанс"],
    food: ["🍕", "Пора обедать", "Три вкусных слова подряд"], games: ["🎮", "Ещё один уровень", "Говорят, последний... нет"],
    sport: ["🏆", "Золото ваше", "Три слова спорта — допинг-тест пройден"], science: ["🔬", "Эксперимент удался", "Нобелевка уже в пути"],
    nature: ["🌿", "Ботаник", "Мхи, лишайники и вы"], tech: ["🤖", "Всё по инструкции", "Выключали и включали? Работает"],
    culture: ["🎭", "Браво!", "Занавес, овации, вы поклонились"], geography: ["🧭", "Где мы?", "Три слова — три точки на карте"]
  };
  var DEFS = [
    { id: "first", ico: "🌱", t: "Первый шаг", d: "Найдите своё первое слово", m: "Путь в тысячу слов начинается с одного", pts: 20 },
    { id: "long10", ico: "🐍", t: "Длинная змея", d: "Слово от 10 букв", m: "Змейка одобряет", pts: 40 },
    { id: "long13", ico: "🦕", t: "Динозавр словаря", d: "Слово от 13 букв", m: "Это вообще законно?", pts: 80 },
    { id: "fast3", ico: "⚡", t: "Звуковой барьер", d: "3 слова за 15 секунд", m: "Пальцы дымятся", pts: 50 },
    { id: "wave5", ico: "🔥", t: "На волне", d: "5 слов за 40 секунд", m: "Остановите его кто-нибудь", pts: 70 },
    { id: "erudite", ico: "🌈", t: "Эрудит", d: "Слова из 5 разных категорий за раунд", m: "Знает всё. Ну почти", pts: 60 },
    { id: "clean", ico: "🧹", t: "Чистая работа", d: "Закройте все слова поля", m: "Ни одного слова не осталось", pts: 80 },
    { id: "lvl5", ico: "🥉", t: "Пятый уровень", d: "Дойдите до 5-го уровня забега", m: "Разминка закончена", pts: 50 },
    { id: "lvl10", ico: "🥈", t: "Десятый уровень", d: "Дойдите до 10-го уровня забега", m: "Теперь серьёзно", pts: 100 },
    { id: "lvl20", ico: "🥇", t: "Двадцатый уровень", d: "Дойдите до 20-го уровня забега", m: "Легенда филворда", pts: 200 },
    { id: "dj", ico: "🎧", t: "Диджей", d: "Добавьте первый трек в плейлист", m: "Музыку заказывали?", pts: 50 }
  ];
  Object.keys(CATMEME).forEach(function (c) { var m = CATMEME[c]; DEFS.push({ id: "cat_" + c, ico: m[0], t: m[1], d: "3 слова категории «" + c + "» за раунд", m: m[2], pts: 40, cat: c }); });
  Object.keys(MEMES).forEach(function (w) { var m = MEMES[w]; DEFS.push({ id: "meme_" + w, ico: m[0], t: m[1], d: "Мемное слово «" + w + "»", m: m[2], pts: 30, meme: w }); });
  var DEF = {}; DEFS.forEach(function (d) { DEF[d.id] = d; });
  var CAT_RU = { music: "музыка", cinema: "кино", food: "еда", games: "игры", sport: "спорт", science: "наука", nature: "природа", tech: "техника", culture: "культура", geography: "география" };

  function popBox() { var b = $("achPops"); if (!b) { b = document.createElement("div"); b.id = "achPops"; document.body.appendChild(b); } return b; }
  function toast(d, reward) {
    var b = popBox(), el = document.createElement("div"); el.className = "ach-card";
    el.innerHTML = '<div class="ach-ico">' + d.ico + '</div><div><div class="ach-t">' + (d.meme ? "🃏 Мем" : "🏆 Достижение") + '</div><div class="ach-n">' + esc(d.t) + '</div><div class="ach-m">' + esc(d.m) + '</div>' + (reward ? '<div class="ach-r">+' + reward + ' 💎</div>' : "") + '</div>';
    b.appendChild(el); while (b.children.length > 2) b.firstChild.remove();
    setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 400); }, 4200);
  }
  var seenMeme = {};
  function unlock(id) {
    var d = DEF[id]; if (!d) return;
    var first = !ach[id];
    if (!first && !(d.meme && !seenMeme[id])) return;
    seenMeme[id] = 1;
    var reward = 0;
    if (first) {
      ach[id] = Date.now(); saveA();
      if (typeof run !== "undefined" && run.on) { reward = d.pts; addPts(reward, d.ico + " " + d.t); }
    }
    if (d.meme) popMeme(d.meme, reward); else toast(d, reward); renderAch();
    try { tone(880, 0.12, 0, "triangle", 0.06); tone(1175, 0.18, 0.1, "triangle", 0.06); } catch (e) {}
  }

  // ---------- состояние раунда ----------
  var RS = { sig: "", cats: {}, seen: {}, times: [] }, muWords = 0;
  function wordHook(word) {
    try {
      var sig = state.grid.join("").slice(0, 60) + state.words.length;
      if (sig !== RS.sig) RS = { sig: sig, cats: {}, seen: {}, times: [] };
      var cat = state.wordCategories[word] || "other", now = Date.now();
      RS.cats[cat] = (RS.cats[cat] || 0) + 1; RS.seen[cat] = 1; RS.times.push(now);
      unlock("first");
      if (word.length >= 10) unlock("long10");
      if (word.length >= 13) unlock("long13");
      if (RS.times.filter(function (t) { return now - t <= 15000; }).length >= 3) unlock("fast3");
      if (RS.times.filter(function (t) { return now - t <= 40000; }).length >= 5) unlock("wave5");
      if (CATMEME[cat] && RS.cats[cat] === 3) unlock("cat_" + cat);
      if (Object.keys(RS.seen).length >= 5) unlock("erudite");
      var cu = opts.memes ? custom.filter(function (c) { return c.w === word; })[0] : null;
      if (cu) showPop({ ico: "🃏", img: cu.img, word: word, title: cu.cap, cap: "Ваш мем", rain: "🃏✨🎉" });
      else if (MEMES[word]) unlock("meme_" + word);
      if (Object.keys(state.found).length === state.words.length && state.words.length) unlock("clean");
      var isMusic = cat === "music" || (MEMES[word] && MEMES[word][3] === "music");
      if (isMusic) { muWords++; if (muWords === 1 || (tracks.length === 0 ? muWords % 3 === 1 : muWords % 5 === 0)) setTimeout(function () { musicBonus(word); }, 1400); }
    } catch (e) { console.error(e); }
  }
  function levelHook(n) { if (n >= 5) unlock("lvl5"); if (n >= 10) unlock("lvl10"); if (n >= 20) unlock("lvl20"); }


  // ---------- мем-окно при угадывании слова ----------
  var popTimer = null;
  function rain(str) {
    var em = Array.from(str || "🎉✨"); var n = 18;
    for (var i = 0; i < n; i++) (function (i) {
      var d = document.createElement("div"); d.className = "mrain"; d.textContent = em[i % em.length];
      d.style.cssText = "left:" + (Math.random() * 96) + "vw;font-size:" + (22 + Math.random() * 28) + "px;animation-duration:" + (2.2 + Math.random() * 2) + "s;animation-delay:" + (Math.random() * 0.9) + "s";
      document.body.appendChild(d); setTimeout(function () { d.remove(); }, 5200);
    })(i);
  }
  function closePop() { var p = document.querySelector(".meme-pop"); if (!p) return; clearTimeout(popTimer); p.classList.add("out"); setTimeout(function () { p.remove(); }, 360); }
  function showPop(o) { // o: {ico,img,word,title,cap,reward,rain}
    var old = document.querySelector(".meme-pop"); if (old) old.remove(); clearTimeout(popTimer);
    var p = document.createElement("div"); p.className = "meme-pop";
    p.innerHTML = '<div class="mp">' + (o.img ? '<img referrerpolicy="no-referrer" alt="" src="' + esc(o.img) + '">' : '<div class="mi">' + o.ico + '</div>') +
      '<div class="mw">🃏 МЕМ · ' + esc(o.word) + '</div><div class="mt">' + esc(o.title) + '</div><div class="mc">' + esc(o.cap) + '</div>' + (o.q ? '<div class="mq"><i>' + (o.q[2] === "q" ? "🎬 Цитата" : "💡 Факт") + '</i>' + (o.q[2] === "q" ? "«" + esc(o.q[0].replace(/[«»]/g, "")) + "»" : esc(o.q[0])) + '<small>— ' + esc(o.q[1]) + '</small></div>' : '') + (o.reward ? '<div class="mr">+' + o.reward + ' 💎 за мемное слово</div>' : '') + '</div>';
    p.onclick = closePop; document.body.appendChild(p);
    rain(o.rain || o.ico);
    try { tone(660, 0.1, 0, "square", 0.05); tone(880, 0.1, 0.1, "square", 0.05); tone(1320, 0.22, 0.2, "triangle", 0.06); } catch (e) {}
    popTimer = setTimeout(closePop, 4800);
  }
  function popMeme(word, reward) {
    var m = MEMES[word]; if (!m) return;
    var q = MEMEQ[word];
    showPop({ ico: m[0], word: word, title: m[1], cap: m[2], reward: reward, rain: RAIN[word] || m[0] + "✨", q: q });
  }

  // ---------- свои мемы: слово + картинка + подпись ----------
  // ---------- необязательные функции: плеер и свои картинки-мемы (по умолчанию выключены) ----------
  var LS_O = "filword-opts", opts = { music: false, memes: false };
  try { opts = Object.assign(opts, JSON.parse(localStorage.getItem(LS_O) || "{}")); } catch (e) {}
  function secOf(id) { var el = $(id); return el && el.closest ? el.closest(".sd-sec") : null; }
  function applyOpts() {
    var m = secOf("muName"), c = secOf("cmList");
    if (m) m.style.display = opts.music ? "" : "none";
    if (c) c.style.display = opts.memes ? "" : "none";
    if (opts.memes) addCustomWords();
    if (!opts.music) { var d = $("muDock"); if (d) d.remove(); var k = $("muCard"); if (k) k.remove(); }
    var a = $("optMusic"), b = $("optMemes"); if (a) a.checked = opts.music; if (b) b.checked = opts.memes;
  }
  function buildOpts() {
    var m = secOf("muName"); if (!m || $("optSec")) return;
    var sec = document.createElement("section"); sec.className = "sd-sec"; sec.id = "optSec";
    sec.innerHTML = '<h4>🧩 Дополнительные функции</h4><label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer;margin-bottom:6px"><input type="checkbox" id="optMusic"> 🎵 Музыкальный плеер и музыкальные бонусы</label><label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer"><input type="checkbox" id="optMemes"> 🖼 Свои мемы с картинками</label><div style="font-size:11px;color:#94a3b8;margin-top:4px">Выключено по умолчанию. Включите — в настройках появятся соответствующие разделы.</div>';
    m.parentNode.insertBefore(sec, m);
    function chg() { opts.music = $("optMusic").checked; opts.memes = $("optMemes").checked; try { localStorage.setItem(LS_O, JSON.stringify(opts)); } catch (e) {} applyOpts(); }
    $("optMusic").onchange = chg; $("optMemes").onchange = chg;
  }
  var LS_C = "filword-memes", custom = [];
  try { custom = JSON.parse(localStorage.getItem(LS_C) || "[]") || []; } catch (e) {}
  function saveC() { try { localStorage.setItem(LS_C, JSON.stringify(custom.slice(0, 40))); } catch (e) {} }
  function addCustomWords() {
    if (!opts.memes) return;
    custom.forEach(function (c) { try { var d = CATEGORY_DICTS.culture; if (d && c.w.length >= 4 && d.indexOf(c.w) < 0) d.push(c.w); } catch (e) {} });
  }
  function addCustom(w, img, cap) {
    w = String(w || "").trim().toUpperCase().replace(/Ё/g, "Е"); img = String(img || "").trim(); cap = String(cap || "").trim() || "Мем из вашей коллекции";
    if (!/^[А-Я]{4,16}$/.test(w)) { if (typeof showToast === "function") showToast("Слово: 4–16 русских букв"); return false; }
    if (img && !/^https:\/\/[^\s"'<>]+$/i.test(img)) { if (typeof showToast === "function") showToast("Картинка — ссылка https://…"); return false; }
    custom = custom.filter(function (c) { return c.w !== w; }); custom.unshift({ w: w, img: img, cap: cap }); saveC(); addCustomWords(); renderCustom(); return true;
  }
  function renderCustom() {
    var box = $("cmList"); if (!box) return;
    box.innerHTML = custom.length ? custom.map(function (c, i) { return '<div class="cm-item"><span>' + (c.img ? "🖼 " : "🃏 ") + esc(c.w) + " — " + esc(c.cap) + '</span><button data-cm="' + i + '">✕</button></div>'; }).join("") : '<div style="color:#64748b;font-size:12px">Пока пусто</div>';
    box.querySelectorAll("[data-cm]").forEach(function (b) { b.onclick = function () { custom.splice(Number(b.dataset.cm), 1); saveC(); renderCustom(); }; });
  }
  function buildCustomUI() {
    var ach = $("achList"); if (!ach || $("cmList")) return;
    var sec = document.createElement("section"); sec.className = "sd-sec";
    sec.innerHTML = '<h4>🃏 Мои мемы</h4><div class="mu-add"><input id="cmWord" maxlength="16" placeholder="Слово (например ШРЕК)"><input id="cmImg" placeholder="Картинка https://… (необязательно)"><input id="cmCap" maxlength="80" placeholder="Подпись"><button id="cmAdd">Добавить</button></div><div id="cmList"></div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:4px">Когда слово будет найдено на поле — появится ваш мем. Слово добавится в словарь, чтобы выпадать в играх.</div>';
    var host = ach.closest ? ach.closest(".sd-sec") : null; if (host && host.parentNode) host.parentNode.insertBefore(sec, host); else ach.parentNode.insertBefore(sec, ach);
    $("cmAdd").onclick = function () { if (addCustom($("cmWord").value, $("cmImg").value, $("cmCap").value)) { $("cmWord").value = ""; $("cmImg").value = ""; $("cmCap").value = ""; } };
    renderCustom();
  }
  addCustomWords();

  // ---------- значение слова при наведении на найденные ----------
  var LS_D = "filword-defs", defs = {}, defTip = null, defFor = "";
  try { defs = JSON.parse(localStorage.getItem(LS_D) || "{}") || {}; } catch (e) {}
  function saveD() { try { var k = Object.keys(defs); if (k.length > 300) k.slice(0, 100).forEach(function (x) { delete defs[x]; }); localStorage.setItem(LS_D, JSON.stringify(defs)); } catch (e) {} }
  function clean(t) { return String(t || "").replace(/[\u0300-\u036f]/g, "").replace(/\[\d+\]/g, "").replace(/\s*\([^()]*\)/g, function (m) { return /[а-яА-Я]{3}/.test(m) ? m : ""; }).replace(/\s+/g, " ").trim(); }
  function firstSent(t) { t = clean(t); var m = t.match(/^(.{20,}?[.!?])(\s|$)/); t = m ? m[1] : t; return t.length > 260 ? t.slice(0, 257) + "…" : t; }
  function getJSON(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function fromWiktionary(low) {
    return getJSON("https://ru.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&origin=*&titles=" + encodeURIComponent(low)).then(function (j) {
      var pg = j && j.query && j.query.pages; if (!pg) return null; var p = pg[Object.keys(pg)[0]]; var tx = p && p.extract; if (!tx) return null;
      var m = tx.match(/Значение[ \t]*=*[ \t]*\n+([\s\S]*?)(?:\n\s*\n|\n=+ |\n[А-ЯЁ][а-яё ]+\n)/); var body = m ? m[1] : "";
      var lines = body.split("\n").map(function (x) { return x.replace(/^\s*\d+\.\s*/, "").replace(/◆.*$/, "").trim(); }).filter(function (x) { return x.length > 6; });
      return lines.length ? lines.slice(0, 2).join("; ") : null;
    });
  }
  function fromWikipedia(cap) {
    return getJSON("https://ru.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(cap)).then(function (j) {
      if (!j || j.type === "disambiguation" || !j.extract) return null; return firstSent(j.extract);
    });
  }
  function define(word) {
    if (defs[word]) return Promise.resolve(defs[word]);
    var low = word.toLowerCase(), cap = low.charAt(0).toUpperCase() + low.slice(1);
    return fromWiktionary(low).catch(function () { return null; }).then(function (a) { return a || fromWikipedia(cap).catch(function () { return null; }); }).then(function (t) {
      t = t ? firstSent(t) : ""; if (t) { defs[word] = t; saveD(); } return t;
    });
  }
  function ensureTip() { if (!defTip) { defTip = document.createElement("div"); defTip.id = "defTip"; document.body.appendChild(defTip); } return defTip; }
  function placeTip(el) {
    var r = el.getBoundingClientRect(), t = ensureTip(), w = t.offsetWidth, h = t.offsetHeight;
    var x = Math.max(8, Math.min(innerWidth - w - 8, r.left - w - 10)); if (r.left - w - 10 < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left));
    var y = Math.max(8, Math.min(innerHeight - h - 8, r.top)); if (x + w > r.left && x < r.right && r.left - w - 10 < 8) y = Math.min(innerHeight - h - 8, r.bottom + 6);
    t.style.left = x + "px"; t.style.top = y + "px";
  }
  function showDef(el) {
    var word = el.dataset.word; if (!word) return; defFor = word;
    var t = ensureTip(), meme = MEMES[word], pre = '<b>📖 ' + esc(word.charAt(0) + word.slice(1).toLowerCase()) + '</b>';
    t.innerHTML = pre + "Ищу значение…"; t.style.display = "block"; placeTip(el);
    define(word).then(function (txt) {
      if (defFor !== word) return;
      var body = txt ? esc(txt) : (meme ? esc(meme[2]) : "Определение не нашлось (нужен интернет).");
      var link = '<small>Подробнее: <u>ru.wiktionary.org</u> — откройте в браузере по слову</small>';
      t.innerHTML = pre + body + (txt ? '<small>по данным Викисловаря / Википедии</small>' : link); placeTip(el);
    });
  }
  function hideDef() { defFor = ""; if (defTip) defTip.style.display = "none"; }
  document.addEventListener("mouseover", function (e) { var b = e.target.closest && e.target.closest(".wblock[data-word]"); if (b) showDef(b); });
  document.addEventListener("mouseout", function (e) { var b = e.target.closest && e.target.closest(".wblock[data-word]"); if (b) hideDef(); });
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".wblock[data-word]"); if (b) showDef(b); else hideDef(); });

  // ---------- список достижений в настройках ----------
  function renderAch() {
    var box = $("achList"); if (!box) return;
    var got = DEFS.filter(function (d) { return ach[d.id]; }).length;
    if ($("achCount")) $("achCount").textContent = got + " из " + DEFS.length;
    var base = DEFS.filter(function (d) { return !d.meme; }), memes = DEFS.filter(function (d) { return d.meme; });
    var tile = function (d) { return ach[d.id] ? '<div class="ach-tile on"><b><i>' + d.ico + '</i>' + esc(d.t) + '</b><span>' + esc(d.m) + '</span></div>' : '<div class="ach-tile off"><b><i>🔒</i>' + esc(d.t) + '</b><span>' + esc(d.d) + '</span></div>'; };
    var gm = memes.filter(function (d) { return ach[d.id]; }), left = memes.length - gm.length;
    box.innerHTML = base.map(tile).join("") + gm.map(tile).join("") + (left ? '<div class="ach-tile off" style="grid-column:1/-1"><b><i>🃏</i>Мемные слова</b><span>Ещё ' + left + ' скрыто — ищите необычные слова: еда, игры, космос, спорт...</span></div>' : "");
  }

  // ---------- музыка ----------
  function parseMedia(u) {
    u = (u || "").trim(); if (!/^https?:\/\//i.test(u)) return null; var m;
    if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|music\.youtube\.com\/watch\?(?:[^#]*&)?v=)([\w-]{11})/))) return { kind: "yt", src: "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&rel=0" };
    if (/youtube\.com|youtu\.be/.test(u) && (m = u.match(/[?&]list=([\w-]+)/))) return { kind: "yt", src: "https://www.youtube-nocookie.com/embed/videoseries?list=" + m[1] + "&autoplay=1" };
    if ((m = u.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|artist|episode)\/([A-Za-z0-9]+)/))) return { kind: "sp", src: "https://open.spotify.com/embed/" + m[1] + "/" + m[2] };
    if (/\.(mp3|ogg|wav|m4a|aac)(\?|$)/i.test(u)) return { kind: "audio", src: u };
    return null;
  }
  function leftBox() { var b = $("funLeft"); if (!b) { b = document.createElement("div"); b.id = "funLeft"; document.body.appendChild(b); } return b; }
  function searchUrl(name) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(name); }
  function play(i) {
    var t = tracks[i]; if (!t) return;
    var media = parseMedia(t.url);
    if (!media) { window.open(searchUrl(t.name), "_blank", "noopener"); return; }
    var old = $("muDock"); if (old) old.remove();
    var d = document.createElement("div"); d.className = "mu-dock"; d.id = "muDock";
    var body = media.kind === "audio" ? '<audio controls autoplay src="' + esc(media.src) + '"></audio>' : '<iframe src="' + esc(media.src) + '" allow="autoplay; encrypted-media" style="height:' + (media.kind === "sp" ? 152 : 146) + 'px"></iframe>';
    d.innerHTML = '<div class="mh"><span>🎵 ' + esc(t.name) + '</span><button data-a="mini" title="Свернуть видео, звук продолжится">▁</button><button data-a="x" title="Остановить">✕</button></div>' + body;
    d.onclick = function (e) { var a = e.target.getAttribute && e.target.getAttribute("data-a"); if (a === "x") d.remove(); else if (a === "mini") d.classList.toggle("mini"); };
    leftBox().appendChild(d);
  }
  function renderTracks() {
    var box = $("muList"); if (!box) return;
    box.innerHTML = tracks.length ? tracks.map(function (t, i) { return '<div class="mu-item"><span title="' + esc(t.name) + '">🎵 ' + esc(t.name) + '</span><button data-p="' + i + '" title="' + (parseMedia(t.url) ? "Играть" : "Найти на YouTube") + '">' + (parseMedia(t.url) ? "▶" : "🔎") + '</button><button data-d="' + i + '" title="Убрать">✕</button></div>'; }).join("") : '<div class="sd-note">Плейлист пуст.</div>';
    box.onclick = function (e) { var p = e.target.getAttribute("data-p"), x = e.target.getAttribute("data-d"); if (p != null) play(+p); else if (x != null) { tracks.splice(+x, 1); saveT(); renderTracks(); } };
  }
  function addTrack(name, url) {
    name = (name || "").trim(); url = (url || "").trim(); if (!name && !url) return false;
    if (!name) name = "Трек";
    if (url && !/^https?:\/\//i.test(url)) url = "";
    var first = tracks.length === 0;
    tracks.unshift({ name: name.slice(0, 60), url: url }); saveT(); renderTracks();
    unlock("dj");
    if (typeof run !== "undefined" && run.on && first) addPts(50, "🎵 музыкальный бонус");
    play(0);
    return true;
  }
  function musicBonus(word) {
    if (!opts.music || $("muCard")) return;
    var c = document.createElement("div"); c.className = "mu-card"; c.id = "muCard";
    c.innerHTML = '<h5>🎵 Музыкальный бонус!</h5><p>Вы угадали «' + esc(word) + '». Добавьте любимого артиста или трек — он будет играть во время игры' + ((typeof run !== "undefined" && run.on && tracks.length === 0) ? ' (+50 💎)' : '') + '.</p><input id="mcName" maxlength="60" placeholder="Артист или трек"><input id="mcUrl" placeholder="Ссылка YouTube / Spotify / mp3 (по желанию)"><div class="mu-row"><button class="primary" id="mcAdd">＋ Добавить</button><button id="mcNo">Позже</button></div>';
    leftBox().insertBefore(c, leftBox().firstChild);
    var close = function () { c.remove(); };
    $("mcNo").onclick = close;
    $("mcAdd").onclick = function () { if (addTrack($("mcName").value, $("mcUrl").value)) close(); else $("mcName").focus(); };
    setTimeout(function () { if ($("muCard") === c && !c.contains(document.activeElement)) close(); }, 30000);
  }
  document.addEventListener("keydown", function (e) { if (e.target && (e.target.id === "mcName" || e.target.id === "mcUrl") && e.key === "Enter") $("mcAdd").click(); }, true);
  var addBtn = $("muAdd");
  if (addBtn) addBtn.onclick = function () { if (addTrack($("muName").value, $("muUrl").value)) { $("muName").value = ""; $("muUrl").value = ""; } };

  renderAch(); renderTracks(); buildCustomUI(); buildOpts(); applyOpts();
  window.__fun = {
    word: wordHook, level: levelHook, refresh: function () { renderAch(); renderTracks(); },
    MEMEQ: MEMEQ, unlock: unlock, opts: function () { return opts; }, applyOpts: applyOpts, musicBonus: musicBonus, DEFS: DEFS, MEMES: MEMES, pop: popMeme, define: define, addCustom: addCustom, custom: function () { return custom; },
    test: function () { var ws = Object.keys(MEMES); var w = ws[Math.floor(Math.random() * ws.length)]; seenMeme["meme_" + w] = 0; unlock("meme_" + w); },
    reset: function () { ach = {}; saveA(); renderAch(); }
  };
})();
