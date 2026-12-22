/* ============================================================
   Филворд PRO — RPG-ДОПОЛНЕНИЕ: лавка, кейсы, рюкзак, реликвии, уровень героя.
   Полностью необязательное: включается в «⚙ Настройки → RPG-дополнение»
   (хоть во время забега). Пока выключено — игра работает как раньше.
   Чтобы убрать совсем — удалите файл и строку <script src="shop.js"></script>.
   ============================================================ */
(function () {
  "use strict";
  if (window.__rpg) return;
  var $ = function (id) { return document.getElementById(id); };
  var LS = "filword-rpg", INV = 24, EQ = 5, STACK = 9;
  var SLOTS = [{ id: "head", ico: "🎩", name: "Голова", lv: 1 }, { id: "hand", ico: "🧤", name: "Руки", lv: 1 }, { id: "amulet", ico: "📿", name: "Амулет", lv: 3 }, { id: "body", ico: "🧥", name: "Тело", lv: 5 }, { id: "ring", ico: "💍", name: "Кольцо", lv: 7 }];
  var GAME = !!document.getElementById("roundModal"); // страница с игрой (а не стартовое меню)
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function toast(t) { try { showToast(t); } catch (e) {} }
  var TIER = { common: ["Обычный", "#94a3b8"], rare: ["Редкий", "#38bdf8"], epic: ["Эпический", "#a855f7"], legend: ["Легендарный", "#facc15"] };

  // ---------- состояние героя (хранится в браузере) ----------
  var R = { v: 2, hero: "mage", on: false, xp: 0, lvl: 1, sp: 0, gold: 0, runs: 0, town: null, st: { pow: 0, mind: 0, luck: 0 }, inv: [], eq: [] };
  try { var sv = JSON.parse(localStorage.getItem(LS) || "null"); if (sv) { R = Object.assign(R, sv); R.st = Object.assign({ pow: 0, mind: 0, luck: 0 }, sv.st || {}); } } catch (e) {}
  while (R.inv.length < INV) R.inv.push(null);
  while (R.eq.length < EQ) R.eq.push(null);
  if (!R.v) { // миграция со старой версии: снятые в слоты вещи возвращаем в рюкзак
    R.eq.forEach(function (x) { if (x) { var f = R.inv.findIndex(function (y) { return !y; }); if (f >= 0) R.inv[f] = x; } });
    R.eq = []; R.v = 2; R.gold = R.gold || 0; R.runs = R.runs || 0; while (R.eq.length < EQ) R.eq.push(null);
  }
  R.inv.length = INV; R.eq.length = EQ;
  function save() { try { localStorage.setItem(LS, JSON.stringify(R)); } catch (e) {} }
  function slotOpen(i) { return R.lvl >= SLOTS[i].lv; }
  function eqSlots() { return SLOTS.filter(function (x, i) { return slotOpen(i); }).length; }
  function worn() { var out = []; R.eq.forEach(function (s, i) { var d = s && slotOpen(i) && ITEMS[s.id]; if (d) out.push(d); }); return out; }
  function goldFor(pts, lvl) { return Math.max(0, Math.min(120 + 30 * (lvl || 1), Math.round(2.2 * Math.sqrt(Math.max(0, pts)) + 6 * (lvl || 1)))); }
  function avatar() { try { return (window.__prof && __prof.data().av) || "🧙"; } catch (e) { return "🧙"; } }
  function nick() { try { return localStorage.getItem("filword-nick") || "Игрок"; } catch (e) { return "Игрок"; } }
  function xpNeed(l) { return 60 + 40 * l; }
  function inRun() { return typeof run !== "undefined" && run && run.on; }

  // ---------- каталог предметов ----------
  var ITEMS = {};
  function card(id) { return function () { var c = RUN_CARDS.find(function (x) { return x.id === id; }); return c ? c.use() : false; }; }
  function C(id, ico, name, desc, tier, price, use) { ITEMS[id] = { id: id, kind: "c", ico: ico, name: name, desc: desc, tier: tier, price: price, use: use }; }
  function P(id, ico, name, desc, tier, price, slot, m, extra) { ITEMS[id] = Object.assign({ id: id, kind: "p", ico: ico, name: name, desc: desc, tier: tier, price: price, slot: slot, m: m || {} }, extra || {}); }
  // расходники (применяются из рюкзака)
  C("c_hour", "🧪", "Зелье времени", "+45 секунд к раунду", "common", 70, card("hourglass"));
  C("c_stop", "❄️", "Ледяная склянка", "Таймер замирает на 10 секунд", "common", 80, card("stop"));
  C("c_clean", "🧼", "Мыло очищения", "Снимает все действующие события", "common", 70, card("clean"));
  C("c_arch", "🏹", "Стрела охотника", "Сама найдёт самое короткое слово", "rare", 120, card("archer"));
  C("c_beacon", "🔦", "Фонарь", "Подсветит первую букву случайного слова", "common", 55, card("beacon"));
  C("c_oracle", "🔮", "Хрустальный шар", "Подсветит весь путь случайного слова", "rare", 120, card("oracle"));
  C("c_shield", "🛡️", "Оберег", "Блокирует 2 следующих усложнения", "common", 80, function () { run.shield += 2; return true; });
  C("c_hunt", "📜", "Свиток охотника", "Следующие 3 слова приносят ×3", "rare", 110, function () { run.hunter += 3; return true; });
  C("c_gold", "💰", "Мешочек монет", "Сразу +150 💎", "common", 100, function () { addPts(150, "🎒 мешочек"); return true; });
  C("c_book", "📖", "Книга опыта", "+70 опыта героя", "common", 60, function () { gainXp(70, true); return true; });
  C("c_key", "🔑", "Ключ от кейса", "Открывает обычный кейс бесплатно", "rare", 90, function () { setTimeout(function () { openCase("small", true); }, 50); return true; });
  C("c_dice", "🎲", "Кубик судьбы", "Бросок: от −30 до +150 💎, иногда ещё и бонус", "common", 45, function () {
    var d = 1 + rnd(6), t = "🎲 выпало " + d;
    if (d === 1) addPts(-30, t); else if (d <= 3) addPts(60, t); else if (d <= 5) addPts(150, t); else { addPts(100, t); run.hunter += 3; }
    toast("🎲 Выпало " + d + (d === 1 ? " — штраф 30" : d === 6 ? " — +100 и ×3 на 3 слова!" : "")); return true; });
  C("c_hyb", "⚗️", "Странный эликсир", "Случайный плюс с ценой — до конца забега", "epic", 180, function () { var h = makeHybrid(); h.f(); toast("⚗️ " + h.name); return true; });
  C("c_big", "💠", "Кристалл судьбы", "Сразу +500 💎", "legend", 380, function () { addPts(500, "🎒 кристалл"); return true; });
  // реликвии (надеваются в слоты персонажа: голова, руки, амулет, тело, кольцо)
  P("p_sage", "🧙", "Шапка мудреца", "Опыт героя +50%", "common", 120, "head", { xp: 1.5 });
  P("p_crown", "👑", "Корона", "Очки за слова ×1.15", "rare", 220, "head", { mult: 1.15 });
  P("p_owl", "🦉", "Глаз совы", "В начале уровня подсвечивает первую букву случайного слова", "rare", 200, "head", {}, { lvl: function () { hintLater(function () { return pick(left()); }); } });
  P("p_helm", "🪖", "Шлем стратега", "+8 секунд к раунду (в одиночном забеге)", "rare", 210, "head", { time: 8 });
  P("p_sprout", "🌱", "Росток", "+40 💎 в начале каждого уровня", "common", 130, "hand", {}, { lvl: function () { addPts(40, "🌱 росток"); } });
  P("p_broom", "🧹", "Метла", "+1 щит от усложнений каждый уровень", "rare", 210, "hand", {}, { lvl: function () { run.shield += 1; } });
  P("p_clock", "🕰", "Часы мастера", "+15 секунд к раунду (в одиночном забеге)", "rare", 220, "hand", { time: 15 });
  P("p_gloves", "🧤", "Перчатки счётчика", "Бонус серии слов ×1.25", "rare", 200, "hand", { comb: 1.25 });
  P("p_scope", "🔭", "Подзорная труба", "В начале уровня подсвечивает начало самого длинного слова", "epic", 320, "hand", {}, { lvl: function () { hintLater(function () { return left().sort(function (a, b) { return b.length - a.length; })[0]; }); } });
  P("p_magnet", "🧲", "Магнитный камень", "+15 очков к каждому слову", "common", 150, "amulet", { flat: 15 });
  P("p_medal", "🏅", "Медаль ветерана", "+8 к слову и опыт +20%", "common", 140, "amulet", { flat: 8, xp: 1.2 });
  P("p_treasure", "🗝", "Кладоискатель", "10% шанс найти +50 💎 после слова", "epic", 300, "amulet", {}, { word: function () { if (Math.random() < 0.1) { addPts(50, "🗝 клад"); toast("🗝 Клад! +50 💎"); } } });
  P("p_fox", "🦊", "Лисий хвост", "Усложнения на 25% реже", "rare", 200, "body", { cmul: 0.75 });
  P("p_cloak", "🧥", "Плащ странника", "Усложнения на 15% реже и +5 к слову", "rare", 210, "body", { cmul: 0.85, flat: 5 });
  P("p_chain", "⛓", "Цепь серии", "Бонус серии слов ×1.5", "epic", 280, "body", { comb: 1.5 });
  P("p_heart", "🫀", "Сердце дракона", "Очки ×1.35, +10 к слову, усложнения чуть чаще", "legend", 600, "body", { mult: 1.35, flat: 10, cmul: 1.2 });
  P("p_ring", "💍", "Проклятое кольцо", "Очки ×1.5, но усложнения на 40% чаще", "epic", 260, "ring", { mult: 1.5, cmul: 1.4 });
  P("p_luck", "🍀", "Кольцо удачи", "+3 к навыку «Удача»", "rare", 220, "ring", { luck: 3 });
  P("p_pact", "🔱", "Перстень жадности", "Очки ×1.3, но −10 к очкам каждого слова", "epic", 270, "ring", { mult: 1.3, flat: -10 });
  var ALL = Object.keys(ITEMS);
  function left() { return state.words.filter(function (w) { return !state.found[w]; }); }
  function hintLater(f) { setTimeout(function () { try { if (state.roundOver) return; var w = f(); if (w) triggerHintForWord(w); } catch (e) {} }, 700); }

  // ---------- герои: 1 активная + 2 пассивные силы ----------
  var lastHW = [];
  var HEROES = [
    { id: "mage", ico: "🧙", name: "Картограф", lv: 1, tier: "common", about: "Знает, где прячутся слова",
      act: { name: "Озарение", desc: "Подсвечивает первые буквы 3 случайных слов", cost: 40, cd: 50, use: function () { var l = left().sort(function () { return Math.random() - 0.5; }).slice(0, 3); if (!l.length) return false; lastHW = l.slice(); l.forEach(function (w) { try { triggerHintForWord(w); } catch (e) {} }); return true; } },
      pas: [{ name: "Мудрость", desc: "Опыт героя +25%; короткие слова (до 6 букв) ×1.1", m: { xp: 1.25, sm: 1.1 } }, { name: "Предвидение", desc: "Усложнения на 10% реже; окно парирования босса +1 с", m: { cmul: 0.9, parry: 1 } }] },
    { id: "guard", ico: "🛡️", name: "Страж", lv: 1, tier: "common", about: "Держит удар и бережёт время",
      act: { name: "Бастион", desc: "+3 щита от усложнений", cost: 60, cd: 60, use: function () { run.shield += 3; return true; } },
      pas: [{ name: "Броня", desc: "+1 щит в начале каждого уровня", lvl: function () { run.shield += 1; } }, { name: "Стойкость", desc: "+8 секунд к раунду (в одиночном забеге); в боях +25 ❤️ и −8% урона", m: { time: 8, hp: 25, def: 0.08 } }] },
    { id: "hunter", ico: "🏹", name: "Охотник", lv: 3, tier: "rare", about: "Бьёт точно по длинным словам",
      act: { name: "Метка", desc: "Следующие 3 слова приносят ×3", cost: 70, cd: 70, use: function () { run.hunter += 3; return true; } },
      pas: [{ name: "Меткий глаз", desc: "+8 очков к каждому слову; урон по боссам +12%; длинные слова (10+) ×1.15", m: { flat: 8, dmg: 1.12, lg: 1.15 } }, { name: "Азарт", desc: "Бонус серии слов ×1.2", m: { comb: 1.2 } }] },
    { id: "chrono", ico: "⏳", name: "Хронолог", lv: 5, tier: "rare", about: "Повелитель секунд",
      act: { name: "Остановка времени", desc: "Таймер замирает на 10 секунд", cost: 90, cd: 90, use: card("stop") },
      pas: [{ name: "Запас времени", desc: "+12 секунд к раунду (в одиночном забеге)", m: { time: 12 } }, { name: "Ритм", desc: "Бонус серии слов ×1.15; окно парирования +1 с", m: { comb: 1.15, parry: 1 } }] },
    { id: "gambler", ico: "🎰", name: "Авантюрист", lv: 8, tier: "epic", about: "Всё или почти всё",
      act: { name: "Ва-банк", desc: "Бросок: 30% потерять 40 💎, иначе +80…+200 💎", cost: 50, cd: 45, use: function () { if (Math.random() < 0.3) { addPts(-40, "🎰 ва-банк"); toast("🎰 Не повезло: −40 💎"); } else { var v = 80 + rnd(121); addPts(v, "🎰 ва-банк"); toast("🎰 Выигрыш +" + v + " 💎"); } return true; } },
      pas: [{ name: "Везунчик", desc: "Удача +3", m: { luck: 3 } }, { name: "Золотая жила", desc: "+30 💎 в начале каждого уровня", lvl: function () { addPts(30, "🎰 жила"); } }] },
    { id: "dragon", ico: "🐉", name: "Драконоборец", lv: 12, tier: "legend", about: "Легенда, которой боятся события",
      act: { name: "Огненное дыхание", desc: "Снимает все события и даёт +120 💎", cost: 150, cd: 80, use: function () { try { card("clean")(); } catch (e) {} addPts(120, "🐉 дыхание"); return true; } },
      pas: [{ name: "Чешуя", desc: "+1 щит в начале каждого уровня; в боях +20 ❤️ и −12% урона", m: { hp: 20, def: 0.12 }, lvl: function () { run.shield += 1; } }, { name: "Жадность дракона", desc: "Очки за слова ×1.15", m: { mult: 1.15 } }] }
  ];
  // командный эффект: срабатывает у партнёра в кооперативе (режим «Команда»)
  var TEAM = {
    mage: { d: "партнёр видит те же подсказки", f: function (m) { (m.w || []).forEach(function (w) { try { if (!state.found[w]) triggerHintForWord(w); } catch (e) {} }); } },
    guard: { d: "партнёр получает +1 щит", f: function () { run.shield += 1; } },
    hunter: { d: "партнёр получает метку ×3 на 1 слово", f: function () { run.hunter += 1; } },
    chrono: { d: "время останавливается и у партнёра", f: function () { card("stop")(); } },
    gambler: { d: "партнёр получает +30 💎", f: function () { addPts(30, "🎰 удача партнёра"); } },
    dragon: { d: "события снимаются и у партнёра", f: function () { try { card("clean")(); } catch (e) {} } }
  };
  function teamOn() { return typeof coop !== "undefined" && coop.mode && typeof GM !== "undefined" && GM === "team"; }
  function heroCost() { var h = heroDef(); return Math.round(h.act.cost * (1 + 0.5 * ((run && run._hn) || 0)) / 5) * 5; }
  function heroDef() { var h = HEROES.filter(function (x) { return x.id === R.hero && R.lvl >= x.lv; })[0]; return h || HEROES[0]; }
  function heroReady() { return !run || !run._hcd || Date.now() >= run._hcd ? 0 : Math.ceil((run._hcd - Date.now()) / 1000); }
  function useHero() {
    var h = heroDef();
    if (!R.on) return;
    if (!inRun()) return toast("Сила героя работает во время забега");
    if (state.roundOver) return toast("Раунд окончен — сила пригодится на следующем уровне");
    var c = heroReady(); if (c) return toast("⏳ Сила восстановится через " + c + " с");
    var cost = heroCost(); if (run.pts < cost) return toast("💎 Не хватает очков: сила стоит " + cost);
    addPts(-cost, h.ico + " " + h.act.name);
    var okUse; try { okUse = h.act.use(); } catch (e) { okUse = false; }
    if (okUse === false) { addPts(cost, "возврат: нечего применять"); return; }
    run._hn = (run._hn || 0) + 1;
    if (teamOn() && peer && Date.now() - peer.t < 20000) { try { broadcast({ type: "HERO_FX", h: h.id, nick: coop.myNick, w: h.id === "mage" ? lastHW : undefined }); } catch (e) {} toast("🤝 Партнёр тоже получил эффект: " + TEAM[h.id].d); }
    run._hcd = Date.now() + h.act.cd * 1000; toast(h.ico + " " + h.act.name + "!"); try { tone(700, 0.08, 0, "triangle", 0.05); tone(1000, 0.14, 0.08, "triangle", 0.05); renderBoosters(); renderRunHud(); } catch (e) {}
    heroBtn();
  }
  function selectHero(id) {
    var h = HEROES.filter(function (x) { return x.id === id; })[0]; if (!h) return;
    if (R.lvl < h.lv) return toast("🔒 Герой откроется с уровня " + h.lv);
    R.hero = id; save(); applyMods(); refresh(); heroBtn();
  }

  // ---------- сумма влияния героя ----------
  function mods() {
    var m = { mult: 1, flat: 0, cmul: 1, comb: 1, time: 0, xp: 1, luck: 0, dmg: 1, hp: 0, def: 0, vamp: 0, parry: 0, sm: 1, md: 1, lg: 1 };
    worn().forEach(function (d) { var x = d.m || {}; if (x.luck) m.luck += x.luck;
      if (x.mult) m.mult *= x.mult; if (x.flat) m.flat += x.flat; if (x.cmul) m.cmul *= x.cmul; if (x.comb) m.comb *= x.comb; if (x.time) m.time += x.time; if (x.xp) m.xp *= x.xp; });
    heroDef().pas.forEach(function (p) { var x = p.m; if (!x) return; if (x.mult) m.mult *= x.mult; if (x.flat) m.flat += x.flat; if (x.cmul) m.cmul *= x.cmul; if (x.comb) m.comb *= x.comb; if (x.time) m.time += x.time; if (x.xp) m.xp *= x.xp; if (x.luck) m.luck += x.luck; });
    var ex = function (x) { if (x.dmg) m.dmg *= x.dmg; if (x.hp) m.hp += x.hp; if (x.def) m.def += x.def; if (x.vamp) m.vamp += x.vamp; if (x.parry) m.parry += x.parry; if (x.sm) m.sm *= x.sm; if (x.md) m.md *= x.md; if (x.lg) m.lg *= x.lg; };
    worn().forEach(function (d) { ex(d.m || {}); }); heroDef().pas.forEach(function (p) { ex(p.m || {}); });
    m.def = Math.min(0.6, m.def);
    m.mult *= 1 + 0.03 * R.st.pow; m.time += 4 * R.st.mind; m.luck += R.st.luck;
    return m;
  }
  var A = { ref: null, mult: 1, flat: 0, cmul: 1, comb: 1 };
  function applyMods() {
    if (typeof run === "undefined" || !run) return;
    if (A.ref !== run) A = { ref: run, mult: 1, flat: 0, cmul: 1, comb: 1 };
    run.mult /= A.mult; run.flat -= A.flat; run.cmul /= A.cmul; run.comboMul /= A.comb;
    var m = (R.on && run.on) ? mods() : { mult: 1, flat: 0, cmul: 1, comb: 1 };
    run.mult *= m.mult; run.flat += m.flat; run.cmul *= m.cmul; run.comboMul *= m.comb;
    A = { ref: run, mult: m.mult, flat: m.flat, cmul: m.cmul, comb: m.comb };
    try { renderBoosters(); } catch (e) {}
  }

  // ---------- опыт ----------
  function gainXp(n, silent) {
    n = Math.round(n * mods().xp); R.xp += n;
    var up = 0; while (R.xp >= xpNeed(R.lvl)) { R.xp -= xpNeed(R.lvl); R.lvl++; R.sp++; up++; }
    save();
    if (up) { toast("⭐ Уровень героя " + R.lvl + "! Есть очко навыка"); try { tone(660, 0.1, 0, "triangle", 0.06); tone(990, 0.2, 0.1, "triangle", 0.06); } catch (e) {} }
    else if (!silent) { /* тихо */ }
    refresh();
  }

  // ---------- рюкзак ----------
  function giveItem(id, n) {
    n = n || 1; var d = ITEMS[id]; if (!d) return false;
    if (d.kind === "c") for (var i = 0; i < INV && n; i++) { var s = R.inv[i]; if (s && s.id === id && s.n < STACK) { var t = Math.min(n, STACK - s.n); s.n += t; n -= t; } }
    while (n > 0) {
      var f = R.inv.findIndex(function (x) { return !x; });
      if (f < 0) { var v = Math.round(d.price * 0.5) * n; if (inRun()) addPts(v, "рюкзак полон: продано"); toast("🎒 Рюкзак полон — предмет продан"); n = 0; break; }
      var t2 = d.kind === "c" ? Math.min(n, STACK) : 1; R.inv[f] = { id: id, n: t2 }; n -= t2;
    }
    save(); return true;
  }
  function getSlot(r) { return r.t === "eq" ? R.eq[r.i] : R.inv[r.i]; }
  function setSlot(r, v) { if (r.t === "eq") R.eq[r.i] = v; else R.inv[r.i] = v; }
  function canPut(r, it) { if (!it) return true; if (r.t === "eq") return ITEMS[it.id].kind === "p" && ITEMS[it.id].slot === SLOTS[r.i].id && slotOpen(r.i); return true; }
  function move(a, b) {
    if (a.t === b.t && a.i === b.i) return false;
    var x = getSlot(a), y = getSlot(b); if (!x) return false;
    if (!canPut(b, x) || !canPut(a, y)) { var dd = ITEMS[x.id]; toast(b.t === "eq" && !slotOpen(b.i) ? "🔒 Слот откроется с уровня " + SLOTS[b.i].lv : b.t === "eq" ? "Сюда подходит только: " + SLOTS[b.i].name.toLowerCase() : "Эту вещь нельзя сюда положить"); return false; }
    if (y && x.id === y.id && ITEMS[x.id].kind === "c" && b.t === "inv" && a.t === "inv") { var t = Math.min(x.n, STACK - y.n); if (t > 0) { y.n += t; x.n -= t; if (x.n <= 0) setSlot(a, null); save(); applyMods(); return true; } }
    setSlot(a, y || null); setSlot(b, x); save(); applyMods(); return true;
  }
  function sell(r) {
    var s = getSlot(r); if (!s) return; var d = ITEMS[s.id];
    if (inRun()) addPts(Math.round(d.price * 0.5), "продажа: " + d.name);
    else { var g = Math.max(5, Math.round(d.price * 0.25 / 5) * 5); R.gold += g; toast("🪙 +" + g + " за «" + d.name + "»"); }
    if (s.n > 1 && d.kind === "c") s.n--; else setSlot(r, null);
    save(); applyMods(); refresh(); try { window.__prof && __prof.refresh(); } catch (e) {}
  }
  function useItem(r) {
    var s = getSlot(r); if (!s) return; var d = ITEMS[s.id];
    if (d.kind !== "c") { toast("Реликвию надевают в слот — перетащите её или нажмите «Надеть»"); return; }
    if (!inRun()) { toast("Расходники используются во время забега"); return; }
    if (state.roundOver) { toast("Раунд уже окончен — используйте в следующем уровне"); return; }
    if (d.use() === false) return;
    s.n--; if (s.n <= 0) setSlot(r, null);
    save(); try { rlog(d.ico + " " + d.name); renderBoosters(); renderRunHud(); } catch (e) {} refresh();
  }
  function toggleEquip(r) {
    var s = getSlot(r); if (!s || ITEMS[s.id].kind !== "p") return;
    if (r.t === "eq") { var f = R.inv.findIndex(function (x) { return !x; }); if (f < 0) return toast("Рюкзак полон"); move(r, { t: "inv", i: f }); }
    else { var e = SLOTS.findIndex(function (x) { return x.id === ITEMS[s.id].slot; }); if (e < 0 || !slotOpen(e)) return toast("🔒 Слот «" + SLOTS[e].name + "» откроется с уровня " + SLOTS[e].lv); var cur = R.eq[e]; if (cur) { move(r, { t: "eq", i: e }); } else move(r, { t: "eq", i: e }); }
    sel = null; refresh();
  }

  // ---------- лавка и кейсы ----------
  var CASES = {
    small: { ico: "📦", name: "Обычный кейс", price: 60, w: [62, 28, 9, 1] },
    mid: { ico: "🎁", name: "Редкий кейс", price: 140, w: [30, 42, 22, 6] },
    big: { ico: "💎", name: "Легендарный кейс", price: 300, w: [0, 35, 45, 20] }
  };
  var stock = null, stockKey = "", rerolls = 0;
  function owned(id) { return R.inv.concat(R.eq).some(function (s) { return s && s.id === id; }); }
  function genStock() {
    var cons = ALL.filter(function (i) { return ITEMS[i].kind === "c" && ITEMS[i].tier !== "legend"; }), pas = ALL.filter(function (i) { return ITEMS[i].kind === "p" && ITEMS[i].tier !== "legend" && !owned(i); });
    var out = [], used = {};
    function take(list, n) { var l = list.slice(); while (n-- > 0 && l.length) { var id = l.splice(rnd(l.length), 1)[0]; used[id] = 1; out.push({ id: id, price: Math.round(ITEMS[id].price * (0.9 + Math.random() * 0.25) / 5) * 5, sold: false }); } }
    take(cons, 3); take(pas, 2);
    if (Math.random() < 0.2 + 0.03 * mods().luck) { var lg = ALL.filter(function (i) { return ITEMS[i].tier === "legend"; }); take(lg, 1); }
    return out;
  }
  function ensureStock() { if (!stock || stockKey !== (run && run.level) + "") { stock = genStock(); stockKey = (run && run.level) + ""; rerolls = 0; } }
  function buy(i) {
    var o = stock[i]; if (!o || o.sold) return; if (!inRun()) return toast("Лавка работает во время забега");
    if (run.pts < o.price) return toast("Не хватает " + (o.price - run.pts) + " 💎");
    addPts(-o.price, "лавка: " + ITEMS[o.id].name); o.sold = true; giveItem(o.id, 1); try { tone(520, 0.08, 0, "triangle", 0.05); } catch (e) {} refresh();
  }
  function weights(c) {
    var w = c.w.slice(), sh = mods().luck * 2; w[0] = Math.max(0, w[0] - sh); w[1] += sh * 0.3; w[2] += sh * 0.4; w[3] += sh * 0.3; return w;
  }
  function rollTier(w) { var t = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * t; for (var i = 0; i < 4; i++) { if (r < w[i]) return ["common", "rare", "epic", "legend"][i]; r -= w[i]; } return "common"; }
  function rollCase(key) {
    var c = CASES[key], tier = rollTier(weights(c)), r = Math.random();
    if (r < 0.78) { var pool = ALL.filter(function (i) { return ITEMS[i].tier === tier; }); if (!pool.length) pool = ALL; return { type: "item", id: pick(pool), tier: tier }; }
    if (r < 0.90) { var v = Math.round(c.price * (0.6 + Math.random() * 1.6) / 5) * 5; return { type: "pts", v: v, tier: v > c.price * 1.6 ? "epic" : "rare" }; }
    if (r < 0.96) return { type: "buff", tier: "rare" };
    return { type: "mimic", tier: "common" };
  }
  var caseBusy = false, reelHtml = "";
  function openCase(key, free, instant) {
    if (caseBusy) return; var c = CASES[key];
    if (!free) { if (!inRun()) return toast("Кейсы открываются во время забега"); if (run.pts < c.price) return toast("Не хватает " + (c.price - run.pts) + " 💎"); addPts(-c.price, "кейс: " + c.name); }
    var res = rollCase(key); caseBusy = true;
    reelHtml = ""; tab = "shop"; if (!modal.classList.contains("open")) modal.classList.add("open"); render(); var box = $("rpgReel");
    var icons = ALL.map(function (i) { return ITEMS[i].ico; }).concat(["💰", "🎯", "🐀"]);
    var final = res.type === "item" ? ITEMS[res.id].ico : res.type === "pts" ? "💰" : res.type === "buff" ? "🎯" : "🐀";
    function reveal() {
      var t = TIER[res.tier][1], title, desc;
      if (res.type === "item") { var d = ITEMS[res.id]; giveItem(res.id, 1); title = d.name; desc = d.desc + " — в рюкзаке"; }
      else if (res.type === "pts") { addPts(res.v, "кейс: куш"); title = "Куш! +" + res.v + " 💎"; desc = "Монеты сразу в кошельке"; }
      else if (res.type === "buff") { run.hunter += 3; title = "Жатва"; desc = "Следующие 3 слова ×3"; try { renderBoosters(); } catch (e) {} }
      else { addPts(-40, "кейс: мимик"); giveItem("c_key", 1); title = "Мимик!"; desc = "Он откусил 40 💎, но оставил ключ от кейса"; }
      gainXp(8, true);
      reelHtml = '<div class="rp-win" style="--tc:' + t + '"><div class="rp-wi">' + final + '</div><div><b>' + esc(title) + '</b><span>' + esc(TIER[res.tier][0]) + " · " + esc(desc) + "</span></div></div>"; if (box) box.innerHTML = reelHtml;
      try { tone(784, 0.1, 0, "triangle", 0.06); tone(1175, 0.25, 0.1, "triangle", 0.06); } catch (e) {}
      caseBusy = false; lastCase = res; setTimeout(function () { var ui = $("rpgModal"); if (ui && ui.classList.contains("open")) refresh(true); }, 100);
    }
    if (instant) { reveal(); return; }
    var n = 0, steps = 22;
    (function spin() {
      reelHtml = '<div class="rp-spin">' + [0, 1, 2].map(function () { return "<i>" + pick(icons) + "</i>"; }).join("") + "</div>"; if (box) box.innerHTML = reelHtml;
      n++; if (n < steps) setTimeout(spin, 50 + n * n * 0.7); else reveal();
    })();
  }
  var lastCase = null;

  // ---------- торговец: золото 🪙 (за забеги), вне забега ----------
  function settle() { // неистраченные очки забега → золото по убывающей шкале
    if (!R.on || !inRun() || run._gold != null) return 0;
    var g = goldFor(run.pts, run.level); run._gold = g; R.gold += g; R.runs++; R.town = null; save();
    try { window.__prof && __prof.refresh(); } catch (e) {}
    return g;
  }
  function goldPrice(d) { return Math.round(d.price * (d.kind === "p" ? 0.9 : 0.7) / 5) * 5; }
  function townStock() {
    if (R.town && R.town.seed === R.runs) return R.town.offers;
    var cons = ALL.filter(function (i) { return ITEMS[i].kind === "c" && ITEMS[i].tier !== "legend"; }), pas = ALL.filter(function (i) { return ITEMS[i].kind === "p" && ITEMS[i].tier !== "legend"; }), lg = ALL.filter(function (i) { return ITEMS[i].tier === "legend"; });
    var out = [];
    function take(list, n) { var l = list.slice(); while (n-- > 0 && l.length) out.push({ id: l.splice(rnd(l.length), 1)[0], sold: false }); }
    take(cons, 2); take(pas, 3); if (Math.random() < 0.3 + 0.03 * mods().luck) take(lg, 1);
    R.town = { seed: R.runs, offers: out, rr: 0 }; save(); return out;
  }
  function townBuy(i) {
    var o = townStock()[i]; if (!o || o.sold) return; var price = goldPrice(ITEMS[o.id]);
    if (R.gold < price) return toast("Не хватает " + (price - R.gold) + " 🪙");
    R.gold -= price; o.sold = true; giveItem(o.id, 1); save(); try { tone(520, 0.08, 0, "triangle", 0.05); } catch (e) {} refresh(); try { window.__prof && __prof.refresh(); } catch (e) {}
  }
  function townReroll() { var c = 40 + 20 * ((R.town && R.town.rr) || 0); if (R.gold < c) return toast("Не хватает " + (c - R.gold) + " 🪙"); R.gold -= c; var rr = ((R.town && R.town.rr) || 0) + 1; R.town = null; townStock(); R.town.rr = rr; save(); refresh(); }

  // ---------- интерфейс ----------
  var sel = null, tab = "char", dragFrom = null, lastClick = { t: "", i: -1, at: 0 };
  var st = document.createElement("style");
  if (!GAME) st.textContent = "#rpgModal{display:none;position:fixed;inset:0;z-index:200;background:rgba(2,6,23,.7);align-items:center;justify-content:center;font:14px system-ui,sans-serif;color:#e2e8f0}#rpgModal.open{display:flex}#rpgModal .modal{background:#111a2e;border:2px solid #f59e0b;border-radius:18px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,.6)}#rpgModal button{font:inherit;cursor:pointer;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:6px 12px}#rpgModal button:hover{filter:brightness(1.2)}#rpgModal button:disabled{opacity:.4;cursor:default}#rpgModal .primary{background:#2563eb;border-color:#2563eb}#rpgModal .modal-actions{display:flex;justify-content:flex-end;margin-top:10px}\n";
  else st.textContent = "";
  st.textContent += "#rpgFab{position:fixed;left:14px;bottom:14px;z-index:90;width:46px;height:46px;border-radius:50%;border:2px solid #f59e0b;background:#1c1407;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.5);display:none}#rpgFab:hover{transform:scale(1.08)}#rpgFab b{position:absolute;right:-4px;top:-4px;background:#ef4444;color:#fff;border-radius:999px;font-size:10px;padding:1px 5px}\n" +
    "#rpgModal .modal{max-width:760px;width:96vw;max-height:92vh;overflow:auto;border-color:#f59e0b}#rpgModal h2{margin:0 0 6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}#rpgModal h2 span{font-size:14px;color:#facc15;margin-left:auto}\n" +
    ".rp-tabs{display:flex;gap:6px;margin:6px 0 10px}.rp-tabs button{flex:1}.rp-tabs button.on{background:#f59e0b;color:#111827;border-color:#f59e0b}\n" +
    ".rp-offers{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.rp-offer{border:2px solid var(--tc);border-radius:12px;padding:8px;background:#0b1220;display:flex;flex-direction:column;gap:3px;font-size:12px;position:relative}.rp-offer .oi{font-size:30px}.rp-offer b{font-size:13px}.rp-offer small{color:#94a3b8;line-height:1.3}.rp-offer .ot{font-size:10px;font-weight:800;letter-spacing:.6px;color:var(--tc)}.rp-offer button{margin-top:auto}.rp-offer.sold{opacity:.35}\n" +
    ".rp-h{font-size:11px;font-weight:800;letter-spacing:1px;color:#fbbf24;margin:12px 0 6px}\n" +
    ".rp-cases{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rp-case{border:2px dashed #f59e0b;border-radius:12px;padding:8px;text-align:center;background:#1c1407;cursor:pointer;font-size:12px}.rp-case:hover{background:#2a1d0a}.rp-case .ci{font-size:34px}.rp-case small{display:block;color:#fcd34d}\n" +
    "#rpgReel{min-height:64px;margin-top:8px}.rp-spin{display:flex;gap:10px;justify-content:center;font-size:40px}.rp-spin i{font-style:normal;background:#0b1220;border:2px solid #475569;border-radius:12px;padding:4px 10px}\n" +
    ".rp-win{display:flex;gap:12px;align-items:center;border:2px solid var(--tc);border-radius:14px;padding:10px;background:#0b1220;box-shadow:0 0 22px var(--tc);animation:rpwin .5s}.rp-win .rp-wi{font-size:44px}.rp-win b{display:block;color:var(--tc);font-size:16px}.rp-win span{font-size:12px;color:#cbd5e1}@keyframes rpwin{from{transform:scale(.6);opacity:0}}\n" +
    ".rp-inv{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}.rp-sl{aspect-ratio:1;border:2px solid #263244;border-radius:10px;background:#0b1220;display:flex;align-items:center;justify-content:center;font-size:24px;position:relative;cursor:pointer;user-select:none;min-width:0}.rp-sl.it{border-color:var(--tc);box-shadow:inset 0 0 10px rgba(255,255,255,.05)}.rp-sl.sel{outline:3px solid #facc15}.rp-sl.over{background:#1e293b}.rp-sl.lock{opacity:.35;cursor:not-allowed}.rp-sl em{position:absolute;right:3px;bottom:1px;font-size:11px;font-style:normal;font-weight:800;color:#fff;text-shadow:0 1px 2px #000}\n" +
    ".rp-char{display:grid;grid-template-columns:minmax(260px,1fr) 1fr;gap:12px;align-items:start}@media(max-width:620px){.rp-char{grid-template-columns:1fr}}\n" +
    ".rp-doll{display:grid;grid-template-columns:repeat(3,1fr);grid-template-areas:'. head .' 'hand av amulet' 'ring body .';gap:8px;padding:12px;border-radius:16px;background:radial-gradient(circle at 50% 45%,#1e1b4b,#0b1220 70%);border:1px solid #334155}.rp-doll .rp-sl{border-style:dashed;font-size:30px}.rp-doll .ar-head{grid-area:head}.rp-doll .ar-hand{grid-area:hand}.rp-doll .ar-amulet{grid-area:amulet}.rp-doll .ar-body{grid-area:body}.rp-doll .ar-ring{grid-area:ring}\n" +
    ".rp-av{grid-area:av;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-width:0}.rp-av .av{font-size:54px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))}.rp-av b{font-size:13px;overflow:hidden;text-overflow:ellipsis;max-width:100%;white-space:nowrap}.rp-av small{color:#fbbf24}.rp-av .rp-bar{width:80%;margin:4px 0 0}\n" +
    ".rp-sl .ph{display:flex;flex-direction:column;align-items:center;opacity:.35;font-size:22px;line-height:1}.rp-sl small{font-size:9px;opacity:.9}.rp-heroes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.rp-hc{display:flex;gap:10px;padding:9px;border:2px solid var(--tc);border-radius:14px;background:#0b1220;cursor:pointer}.rp-hc.on{box-shadow:0 0 16px var(--tc);background:#10192d}.rp-hc.lock{opacity:.45;cursor:not-allowed}.rp-hc .hi{font-size:38px;line-height:1}.rp-hc .hb{min-width:0;font-size:12px;display:flex;flex-direction:column;gap:2px}.rp-hc .hb b{font-size:14px}.rp-hc .ht{font-size:10px;font-weight:800;letter-spacing:.5px;color:var(--tc)}.rp-hc small{color:#94a3b8}.rp-hc .hs{color:#cbd5e1;line-height:1.35}.rp-hc .hs.act{color:#fde68a}.rp-hc .hs i{color:#94a3b8;font-style:normal;font-size:11px}#heroFab{position:fixed;left:68px;bottom:14px;z-index:90;height:46px;min-width:46px;padding:0 12px;border-radius:23px;border:2px solid #a855f7;background:#150d24;color:#fff;font-size:20px;cursor:pointer;display:none;box-shadow:0 6px 18px rgba(0,0,0,.5);align-items:center;gap:6px}#heroFab small{font-size:11px;font-weight:800;color:#e9d5ff}#heroFab.cd{opacity:.55;border-style:dashed}#heroFab.rdy{animation:hfPulse 1.6s infinite}@keyframes hfPulse{50%{box-shadow:0 0 0 8px rgba(168,85,247,.25)}}.rp-note{font-size:12px;color:#fde68a;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.35);border-radius:10px;padding:6px 10px;margin-bottom:6px}\n" +
    ".rp-det{margin-top:8px;padding:8px 10px;border-radius:12px;background:#0b1220;border:1px solid #334155;font-size:12px;min-height:50px}.rp-det b{font-size:14px}.rp-det .rp-b{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}\n" +
    ".rp-sell{margin-top:8px;padding:8px;border:2px dashed #ef4444;border-radius:10px;text-align:center;color:#fca5a5;font-size:12px}.rp-sell.over{background:#3b0d0d}\n" +
    ".rp-hero{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:560px){.rp-hero{grid-template-columns:1fr}.rp-inv{grid-template-columns:repeat(6,1fr)}}\n" +
    ".rp-bar{height:8px;border-radius:5px;background:#1e293b;overflow:hidden;margin:3px 0 8px}.rp-bar i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#facc15)}\n" +
    ".rp-stat{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed #1e293b;font-size:13px}.rp-stat span{flex:1}.rp-stat small{display:block;color:#94a3b8;font-size:11px}.rp-stat button{padding:2px 10px}\n" +
    ".rp-fx{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.rp-fx i{font-style:normal;font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid #22c55e;color:#86efac}\n";
  document.head.appendChild(st);

  var modal = document.createElement("div"); modal.className = "modal-backdrop"; modal.id = "rpgModal"; modal.style.zIndex = "200";
  modal.innerHTML = '<div class="modal"><div id="rpgBody"></div><div class="modal-actions"><button class="primary" id="rpgClose">Закрыть</button></div></div>';
  document.body.appendChild(modal);
  var fab = document.createElement("button"); fab.id = "rpgFab"; fab.title = "Рюкзак и лавка (RPG-дополнение)"; fab.innerHTML = "🎒"; document.body.appendChild(fab);
  $("rpgClose").onclick = function () { modal.classList.remove("open"); };
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  fab.onclick = function () { openUI("char"); };
  var hfab = document.createElement("button"); hfab.id = "heroFab"; document.body.appendChild(hfab); hfab.onclick = useHero;
  function heroBtn() {
    var show = R.on && GAME && inRun(); hfab.style.display = show ? "flex" : "none"; if (!show) return;
    var h = heroDef(), c = heroReady(); var cost = heroCost(), poor = run.pts < cost; hfab.className = c ? "cd" : poor ? "rdy poor" : "rdy"; hfab.title = h.name + ": " + h.act.name + " — " + h.act.desc + ". Цена " + cost + " 💎 (растёт на 50% с каждым применением за уровень)" + (teamOn() ? ". Команда: " + TEAM[h.id].d : "") + " (клавиша G)";
    hfab.innerHTML = h.ico + "<small>" + (c ? c + " с" : h.act.name + " · " + cost + "💎") + "</small>";
    peerBadge();
  }
  var peer = null, peerEl = document.createElement("div"); peerEl.id = "peerHero"; document.body.appendChild(peerEl);
  var st = document.createElement("style"); st.textContent = "#heroFab.poor{opacity:.55;filter:grayscale(.6)}#peerHero{position:fixed;left:68px;bottom:78px;z-index:60;display:none;padding:4px 10px;border-radius:12px;background:rgba(15,23,42,.92);border:1px solid #6366f1;color:#e2e8f0;font:600 12px system-ui;box-shadow:0 4px 14px #0006}"; document.head.appendChild(st);
  function sendInfo() { try { if (R.on && teamOn()) broadcast({ type: "HERO_INFO", h: heroDef().id, nick: coop.myNick }); } catch (e) {} }
  function peerBadge() {
    var ok = R.on && GAME && inRun() && teamOn() && peer && Date.now() - peer.t < 15000;
    peerEl.style.display = ok ? "block" : "none"; if (!ok) return;
    var x = HEROES.filter(function (q) { return q.id === peer.h; })[0]; if (!x) { peerEl.style.display = "none"; return; }
    peerEl.textContent = "🤝 " + (peer.nick || "Партнёр") + ": " + x.ico + " " + x.name; peerEl.title = "Активная сила: " + x.act.name + " — " + x.act.desc;
  }
  window.addEventListener("message", function () {});
  var oHI = window.handleIncoming;
  if (typeof oHI === "function") window.handleIncoming = function (msg) {
    try {
      if (msg && msg.type === "HERO_INFO") { peer = { h: msg.h, nick: msg.nick, t: Date.now() }; peerBadge(); sendInfo(); return; }
      if (msg && msg.type === "HERO_FX") {
        if (!R.on || !inRun() || state.roundOver) return; var t = TEAM[msg.h], x = HEROES.filter(function (q) { return q.id === msg.h; })[0];
        if (t && x) { peer = { h: msg.h, nick: msg.nick, t: Date.now() }; t.f(msg); toast("🤝 " + (msg.nick || "Партнёр") + ": " + x.ico + " " + x.act.name + " — " + t.d); try { renderBoosters(); renderRunHud(); } catch (e) {} }
        return;
      }
    } catch (e) { console.error(e); }
    return oHI.apply(this, arguments);
  };
  setInterval(function () { try { heroBtn(); } catch (e) {} }, 500);
  setInterval(sendInfo, 5000);
  window.addEventListener("keydown", function (e) {
    if (e.code !== ((window.__keys && __keys.hero) || "KeyG") || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    var t = document.activeElement && document.activeElement.tagName; if (t === "INPUT" || t === "TEXTAREA") return;
    if (document.querySelector(".modal-backdrop.open")) return; if (R.on && inRun()) { e.preventDefault(); useHero(); }
  }, true);
  function openUI(t) { tab = t === "bag" ? "char" : (t || tab); modal.classList.add("open"); refresh(true); }

  function slotHtml(r, s, locked) {
    var d = s && ITEMS[s.id], tc = d ? TIER[d.tier][1] : "";
    var isSel = sel && sel.t === r.t && sel.i === r.i, sd = r.t === "eq" ? SLOTS[r.i] : null;
    return '<div class="rp-sl' + (d ? " it" : "") + (isSel ? " sel" : "") + (locked ? " lock" : "") + (sd ? " ar-" + sd.id : "") + '" data-t="' + r.t + '" data-i="' + r.i + '"' + (d ? ' style="--tc:' + tc + '" draggable="true"' : "") + (d ? ' title="' + esc(d.name) + '"' : (sd ? ' title="' + sd.name + '"' : "")) + ">" +
      (locked ? "🔒<small>ур. " + sd.lv + "</small>" : d ? d.ico + (s.n > 1 ? "<em>" + s.n + "</em>" : "") : (sd ? '<span class="ph">' + sd.ico + "<small>" + sd.name + "</small></span>" : "")) + "</div>";
  }
  function offerHtml(o, i, gold) {
    var d = ITEMS[o.id], tc = TIER[d.tier][1], price = gold ? goldPrice(d) : o.price, have = gold ? R.gold : (inRun() ? run.pts : 0), cur = gold ? "🪙" : "💎";
    return '<div class="rp-offer' + (o.sold ? " sold" : "") + '" style="--tc:' + tc + '"><span class="ot">' + (d.kind === "p" ? "ВЕЩЬ · " + SLOTS.filter(function (x) { return x.id === d.slot; })[0].name.toUpperCase() : "РАСХОДНИК") + " · " + TIER[d.tier][0].toUpperCase() + '</span><span class="oi">' + d.ico + "</span><b>" + esc(d.name) + "</b><small>" + esc(d.desc) + '</small><button ' + (gold ? "data-tbuy" : "data-buy") + '="' + i + '"' + (o.sold || (!gold && !inRun()) || have < price ? " disabled" : "") + ">" + (o.sold ? "Продано" : price + " " + cur) + "</button></div>";
  }
  function bonusChips() {
    var m = mods();
    return [m.mult !== 1 ? "очки ×" + m.mult.toFixed(2) : "", m.flat ? (m.flat > 0 ? "+" : "") + m.flat + " к слову" : "", m.cmul !== 1 ? "усложнения ×" + m.cmul.toFixed(2) : "", m.comb !== 1 ? "серия ×" + m.comb.toFixed(2) : "", m.dmg !== 1 ? "урон по боссам ×" + m.dmg.toFixed(2) : "", m.hp ? "+" + m.hp + " ❤️" : "", m.def ? "−" + Math.round(m.def * 100) + "% урона" : "", m.vamp ? "+" + m.vamp + " ❤️ за слово" : "", m.parry ? "парирование +" + m.parry + " с" : "", m.sm !== 1 ? "короткие ×" + m.sm.toFixed(2) : "", m.md !== 1 ? "средние ×" + m.md.toFixed(2) : "", m.lg !== 1 ? "длинные ×" + m.lg.toFixed(2) : "", m.time ? "+" + m.time + " с раунду" : "", m.xp !== 1 ? "опыт ×" + m.xp.toFixed(2) : "", m.luck ? "удача +" + m.luck : ""].filter(Boolean);
  }
  function render() {
    var body = $("rpgBody"); if (!body) return;
    var wallet = (inRun() ? run.pts + " 💎 · " : "") + R.gold + " 🪙";
    var h = '<h2>🎒 Персонаж и лавка<span>' + wallet + "</span></h2>" +
      '<div class="rp-tabs">' + [["char", "🧙 Персонаж"], ["heroes", "🦸 Герои"], ["shop", "🛒 Лавка"], ["town", "🏪 Торговец"], ["hero", "⭐ Навыки"]].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("") + "</div>";
    if (tab === "shop") {
      if (!inRun()) h += '<p style="color:#94a3b8">Лавка работает во время забега: траты идут из очков забега 💎. Начните «Забег» с RPG — после каждого раунда лавка будет доступна. Очки, которые вы не потратите, по окончании забега частично превратятся в золото 🪙.</p>';
      else { ensureStock();
        h += '<div class="rp-note">💡 В конце забега неистраченные очки превращаются в 🪙 по убывающей шкале: сейчас ≈ <b>' + goldFor(run.pts, run.level) + ' 🪙</b>. Тратить или копить — решать вам.</div>';
        h += '<div class="rp-h">ТОВАРЫ ЭТОГО УРОВНЯ</div><div class="rp-offers">' + stock.map(function (o, i) { return offerHtml(o, i, false); }).join("") + '</div><div style="margin-top:6px"><button data-reroll="1"' + (run.pts < 25 + rerolls * 15 ? " disabled" : "") + '>🔄 Обновить товары — ' + (25 + rerolls * 15) + " 💎</button></div>";
        h += '<div class="rp-h">МИНИ-КЕЙСЫ</div><div class="rp-cases">' + Object.keys(CASES).map(function (k) { var c = CASES[k]; return '<div class="rp-case" data-case="' + k + '"><div class="ci">' + c.ico + "</div><b>" + c.name + "</b><small>" + c.price + " 💎</small></div>"; }).join("") + '</div><div id="rpgReel">' + reelHtml + '</div>';
        h += '<div style="font-size:11px;color:#94a3b8;margin-top:6px">В кейсе: предмет, куш очков, «Жатва» (×3 на 3 слова) или мимик, который откусывает 40 💎, но оставляет ключ. Удача повышает шанс редких.</div>';
      }
    } else if (tab === "town") {
      var offs = townStock(), rc = 40 + 20 * ((R.town && R.town.rr) || 0);
      h += '<div class="rp-note">🪙 Золото даётся за <b>окончание забега</b> (неистраченные очки + пройденные уровни, с потолком) и за продажу вещей вне забега. Ассортимент обновляется после каждого забега.</div>' +
        '<div class="rp-h">ТОРГОВЕЦ — ТОВАРЫ ЗА ЗОЛОТО (У ВАС ' + R.gold + ' 🪙)</div><div class="rp-offers">' + offs.map(function (o, i) { return offerHtml(o, i, true); }).join("") + '</div>' +
        '<div style="margin-top:6px"><button data-treroll="1"' + (R.gold < rc ? " disabled" : "") + '>🔄 Обновить ассортимент — ' + rc + ' 🪙</button></div>' +
        '<div style="font-size:11px;color:#94a3b8;margin-top:8px">Вещи из рюкзака можно продать торговцу: во вкладке «Персонаж» выберите вещь → «Продать» (вне забега — за золото, но дешевле, чем покупка).</div>';
    } else if (tab === "heroes") {
      h += '<div class="rp-note">Выберите героя: у каждого <b>1 активная сила</b> (кнопка 🦸 или клавиша <kbd>G</kbd> в забеге, потом перезарядка; <b>стоит 💎 очков забега</b>, каждое новое применение на уровне на 50% дороже) и <b>2 пассивные</b>, которые действуют всегда. Новые герои открываются с ростом уровня.</div><div class="rp-heroes">' +
        HEROES.map(function (x) { var lock = R.lvl < x.lv, on = heroDef().id === x.id;
          return '<div class="rp-hc' + (on ? " on" : "") + (lock ? " lock" : "") + '" data-hero="' + x.id + '" style="--tc:' + TIER[x.tier][1] + '"><div class="hi">' + x.ico + '</div><div class="hb"><b>' + x.name + '</b><span class="ht">' + TIER[x.tier][0] + (lock ? " · 🔒 ур. " + x.lv : on ? " · выбран" : "") + '</span><small>' + esc(x.about) + '</small>' +
            '<div class="hs act">⚡ <b>' + esc(x.act.name) + '</b> — ' + esc(x.act.desc) + ' <i>(цена ' + x.act.cost + ' 💎, перезарядка ' + x.act.cd + ' с)</i></div><div class="hs">🤝 <b>В команде:</b> ' + esc(TEAM[x.id].d) + '</div>' +
            x.pas.map(function (p) { return '<div class="hs">🔹 <b>' + esc(p.name) + '</b> — ' + esc(p.desc) + '</div>'; }).join("") + '</div></div>'; }).join("") + '</div>';
    } else if (tab === "char") {
      var sdet = sel && getSlot(sel), dd = sdet && ITEMS[sdet.id], chips = bonusChips();
      h += '<div class="rp-char"><div class="rp-doll">' + SLOTS.map(function (x, i) { return slotHtml({ t: "eq", i: i }, R.eq[i], !slotOpen(i)); }).join("") +
        '<div class="rp-av"><div class="av">' + heroDef().ico + '</div><b>' + esc(nick()) + '</b><small>' + heroDef().name + ' · ур. ' + R.lvl + '</small><div class="rp-bar"><i style="width:' + Math.round(R.xp / xpNeed(R.lvl) * 100) + '%"></i></div></div></div>' +
        '<div class="rp-side"><div class="rp-h" style="margin-top:0">ДАЮТ ВЕЩИ И НАВЫКИ</div><div class="rp-fx">' + (chips.map(function (t) { return "<i>" + t + "</i>"; }).join("") || '<span style="color:#94a3b8;font-size:12px">пока ничего — оденьте вещи в слоты</span>') + '</div>' +
        '<div class="rp-det">' + (dd ? '<b style="color:' + TIER[dd.tier][1] + '">' + dd.ico + " " + esc(dd.name) + "</b> · " + TIER[dd.tier][0] + (dd.slot ? " · " + SLOTS.filter(function (x) { return x.id === dd.slot; })[0].name : "") + "<br>" + esc(dd.desc) + '<div class="rp-b">' +
        (dd.kind === "c" ? '<button data-act="use">Использовать</button>' : '<button data-act="equip">' + (sel.t === "eq" ? "Снять" : "Надеть") + "</button>") + '<button data-act="sell">Продать +' + (inRun() ? Math.round(dd.price * 0.5) + " 💎" : Math.max(5, Math.round(dd.price * 0.25 / 5) * 5) + " 🪙") + "</button></div>" : '<span style="color:#94a3b8">Выберите вещь — появится описание. Каждая вещь подходит к своему слоту; новые слоты открываются с ростом уровня.</span>') + '</div></div></div>' +
        '<div class="rp-h">РЮКЗАК — ПЕРЕТАСКИВАЙТЕ ВЕЩИ, ЛИБО НАЖМИТЕ ДВА РАЗА</div><div class="rp-inv">' + R.inv.map(function (x, i) { return slotHtml({ t: "inv", i: i }, x, false); }).join("") + "</div>" +
        '<div class="rp-sell" id="rpgSell">🗑 Перетащите сюда, чтобы продать (в забеге — за 💎, вне забега — за 🪙, ' + "дешевле покупки)</div>";
    } else {
      var need = xpNeed(R.lvl);
      h += '<div class="rp-hero"><div><b style="font-size:18px">⭐ Уровень героя ' + R.lvl + '</b><div class="rp-bar"><i style="width:' + Math.round(R.xp / need * 100) + '%"></i></div><small style="color:#94a3b8">Опыт: ' + R.xp + " / " + need + ' — даётся за слова и кейсы</small>' +
        '<div class="rp-h">ОЧКИ НАВЫКОВ: ' + R.sp + "</div>" +
        [["pow", "💪 Мощь", "+3% к очкам за слова"], ["mind", "🧠 Разум", "+4 с к раунду (в одиночном забеге)"], ["luck", "🍀 Удача", "реже обычное в кейсах, чаще редкое у торговцев"]].map(function (x) { return '<div class="rp-stat"><span>' + x[1] + " · " + R.st[x[0]] + "<small>" + x[2] + '</small></span><button data-stat="' + x[0] + '"' + (R.sp ? "" : " disabled") + ">+</button></div>"; }).join("") + "</div>" +
        '<div><b>Слоты вещей</b><div style="font-size:12px;color:#cbd5e1;margin-top:4px">' + SLOTS.map(function (x, i) { return (slotOpen(i) ? "✅ " : "🔒 ") + x.ico + " " + x.name + " — с уровня " + x.lv; }).join("<br>") + '</div>' +
        '<div style="margin-top:14px"><button data-act="reset">Сбросить прогресс героя</button></div></div></div>';
    }
    body.innerHTML = h; bind(body);
  }
  function refresh() { if (modal.classList.contains("open")) render(); updateFab(); }
  function updateFab() { fab.style.display = R.on && GAME ? "block" : "none"; try { heroBtn(); } catch (e) {} fab.innerHTML = "🎒" + (R.sp ? "<b>" + R.sp + "</b>" : ""); }
  function ref(el) { return { t: el.dataset.t, i: +el.dataset.i }; }
  function bind(body) {
    body.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    body.querySelectorAll("[data-buy]").forEach(function (b) { b.onclick = function () { buy(+b.dataset.buy); }; });
    body.querySelectorAll("[data-hero]").forEach(function (b) { b.onclick = function () { selectHero(b.dataset.hero); }; });
    body.querySelectorAll("[data-tbuy]").forEach(function (b) { b.onclick = function () { townBuy(+b.dataset.tbuy); }; });
    body.querySelectorAll("[data-treroll]").forEach(function (b) { b.onclick = townReroll; });
    body.querySelectorAll("[data-case]").forEach(function (b) { b.onclick = function () { openCase(b.dataset.case, false); }; });
    body.querySelectorAll("[data-reroll]").forEach(function (b) { b.onclick = function () { var c = 25 + rerolls * 15; if (!inRun() || run.pts < c) return; addPts(-c, "обновление лавки"); rerolls++; var r2 = rerolls; stock = genStock(); rerolls = r2; refresh(true); }; });
    body.querySelectorAll("[data-stat]").forEach(function (b) { b.onclick = function () { if (R.sp > 0) { R.sp--; R.st[b.dataset.stat]++; save(); applyMods(); refresh(true); } }; });
    body.querySelectorAll("[data-act]").forEach(function (b) { b.onclick = function () {
      var a = b.dataset.act;
      if (a === "reset") { if (confirm("Сбросить уровень, навыки, вещи и золото героя?")) { var on = R.on; R = { v: 2, hero: "mage", on: on, xp: 0, lvl: 1, sp: 0, gold: 0, runs: 0, town: null, st: { pow: 0, mind: 0, luck: 0 }, inv: Array(INV).fill(null), eq: Array(EQ).fill(null) }; sel = null; save(); applyMods(); refresh(true); } return; }
      if (!sel) return; if (a === "use") useItem(sel); else if (a === "equip") toggleEquip(sel); else if (a === "sell") { sell(sel); sel = null; refresh(true); }
    }; });
    body.querySelectorAll(".rp-sl").forEach(function (el) {
      var r = ref(el);
      el.onclick = function () {
        var now = Date.now(), dbl = lastClick.t === r.t && lastClick.i === r.i && now - lastClick.at < 380; lastClick = { t: r.t, i: r.i, at: now };
        if (dbl && getSlot(r)) { sel = r; var s0 = getSlot(r); if (ITEMS[s0.id].kind === "c") useItem(r); else toggleEquip(r); return; }
        if (el.classList.contains("lock")) return toast("🔒 Слот откроется с ростом уровня");
        if (sel && !(sel.t === r.t && sel.i === r.i) && getSlot(sel)) { if (move(sel, r)) { sel = null; } else sel = getSlot(r) ? r : null; }
        else sel = (sel && sel.t === r.t && sel.i === r.i) ? null : (getSlot(r) ? r : null);
        render();
      };
      el.ondragstart = function (e) { dragFrom = r; sel = r; try { e.dataTransfer.setData("text/plain", "x"); e.dataTransfer.effectAllowed = "move"; } catch (x) {} };
      el.ondragover = function (e) { e.preventDefault(); el.classList.add("over"); };
      el.ondragleave = function () { el.classList.remove("over"); };
      el.ondrop = function (e) { e.preventDefault(); el.classList.remove("over"); if (dragFrom && move(dragFrom, r)) sel = r; dragFrom = null; render(); };
    });
    var sl = $("rpgSell");
    if (sl) { sl.ondragover = function (e) { e.preventDefault(); sl.classList.add("over"); }; sl.ondragleave = function () { sl.classList.remove("over"); };
      sl.ondrop = function (e) { e.preventDefault(); if (dragFrom) { sell(dragFrom); dragFrom = null; sel = null; } render(); }; sl.onclick = function () { if (sel) { sell(sel); sel = null; render(); } }; }
  }

  // ---------- настройки ----------
  function buildSettings() {
    var anchor = $("sdDevSec"), host = anchor && anchor.parentNode; if (!host || $("rpgOpt")) return;
    var sec = document.createElement("section"); sec.className = "sd-sec"; sec.id = "rpgOpt";
    sec.innerHTML = '<h4>🎒 RPG-дополнение</h4><label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer"><input type="checkbox" id="rpgToggle"> Лавка, кейсы, рюкзак и реликвии героя</label>' +
      '<div style="font-size:11px;color:#94a3b8;margin:4px 0">Необязательное дополнение для «Забега» и «Кооп-уровней»: после раунда трата очков в лавке, кейсы, перетаскиваемый рюкзак и уровень героя. Выключено — режимы работают как раньше. Можно включить прямо во время забега.</div>' +
      '<div class="sd-btns"><button id="rpgOpen">🎒 Открыть рюкзак</button></div>';
    host.insertBefore(sec, anchor);
    $("rpgToggle").checked = R.on;
    $("rpgToggle").onchange = function () { R.on = this.checked; save(); applyMods(); updateFab(); toast(R.on ? "🎒 RPG-дополнение включено" : "RPG-дополнение выключено"); if (!R.on) modal.classList.remove("open"); addShopBtn(); };
    $("rpgOpen").onclick = function () { if (!R.on) { R.on = true; $("rpgToggle").checked = true; save(); updateFab(); } var d = $("setDrawer"); if (d) d.classList.remove("open"); openUI("char"); };
  }

  // кнопка «Лавка» в окне результата раунда
  function addShopBtn() {
    var act = document.querySelector("#roundModal .modal-actions"); if (!act) return;
    var b = $("rrShop");
    if (!(R.on && inRun())) { if (b) b.style.display = "none"; return; }
    if (!b) { b = document.createElement("button"); b.id = "rrShop"; b.textContent = "🛒 Лавка"; b.onclick = function () { openUI("shop"); }; act.insertBefore(b, act.firstChild); }
    b.style.display = "";
  }
  var rm = $("roundModal");
  if (rm) new MutationObserver(function () { if (rm.classList.contains("open")) addShopBtn(); }).observe(rm, { attributes: true, attributeFilter: ["class"] });

  // ---------- подключение к игре (только когда включено) ----------
  function wrap(name, after, before) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () { if (before && R.on) { try { before.apply(this, arguments); } catch (e) { console.error(e); } } var r = o.apply(this, arguments); if (after && R.on) { try { after.apply(this, arguments); } catch (e) { console.error(e); } } return r; };
  }
  wrap("startRunLevel", function () {
    applyMods(); stock = null;
    worn().forEach(function (d) { if (d.lvl) d.lvl(); });
    heroDef().pas.forEach(function (p) { if (p.lvl) p.lvl(); }); if (run) { run._hcd = 0; run._hn = 0; } heroBtn(); sendInfo();
    try { renderRunHud(); } catch (e) {}
  });
  wrap("startRun", function () { applyMods(); }, function () { if (inRun() && run.level > 0) settle(); });
  wrap("endRun", function () { var g = run && run._gold; if (g != null && $("runEndTxt")) $("runEndTxt").innerHTML += "<br>🪙 Неистраченные очки и уровни → <b>+" + g + " золота</b> (всего " + R.gold + "). Потратьте у торговца в «🎒 Персонаж»."; }, function () { settle(); });
  window.addEventListener("pagehide", function () { try { if (window.__ckpt && __ckpt.has() && inRun() && run._gold == null) return; settle(); } catch (e) {} });
  try { if (/[?&]rpg=1\b/.test(location.search)) { R.on = true; save(); } } catch (e) {}
  wrap("computeRoundGoal", function () { if (inRun() && !coop.mode && state.timeLimit) { var t = mods().time; if (t) state.timeLimit += t; } });
  wrap("runWordFound", function (w) {
    if (!inRun()) return; gainXp(8 + (w ? w.length : 0), true);
    worn().forEach(function (d) { if (d.word) d.word(w); });
  });

  buildSettings(); updateFab(); addShopBtn();
  window.__rpg = {
    R: function () { return R; }, ITEMS: ITEMS, CASES: CASES, mods: mods, give: giveItem, move: move, use: useItem, sell: sell, equip: toggleEquip, openCase: openCase, buy: buy,
    stock: function () { ensureStock(); return stock; }, addGold: function (n) { R.gold = Math.max(0, R.gold + n); save(); try { window.__prof && __prof.refresh(); } catch (e) {} refresh(); }, HEROES: HEROES, TEAM: TEAM, ALL: ALL, C: C, P: P, TIER: TIER, giveItem: giveItem, heroCost: heroCost, hero: heroDef, useHero: useHero, selectHero: selectHero, gold: function () { return R.gold; }, goldFor: goldFor, settle: settle, town: townStock, tbuy: townBuy, worn: worn, SLOTS: SLOTS, gainXp: gainXp, apply: applyMods, open: openUI, last: function () { return lastCase; }, eqSlots: eqSlots, rollCase: rollCase,
    setOn: function (v) { R.on = !!v; save(); updateFab(); applyMods(); }
  };
})();
