/* Множители слов и «билды»: чем длиннее слово, тем больше очков; отдельные усиления для коротких, средних, длинных слов и серий.
   Панель «Множители слов» показывает, сколько ×X и ≈очков даёт слово каждого класса прямо сейчас. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var NAME = { s: "Короткие", m: "Средние", l: "Длинные" }, RANGE = { s: "до 6 букв", m: "7–9 букв", l: "от 10 букв" }, REP = { s: 6, m: 8, l: 11 }, ICO = { s: "✍️", m: "📏", l: "🎓" };
  function clsOf(n) { return n <= 6 ? "s" : n <= 9 ? "m" : "l"; }
  function lenBase(n) { return Math.min(1.9, 1 + 0.08 * Math.max(0, n - 6)); }   // 6 б. ×1.00 · 8 ×1.16 · 10 ×1.32 · 12 ×1.48 · 16 ×1.80
  function cls() { return run.cls || (run.cls = { s: 1, m: 1, l: 1 }); }
  function rpm() { try { return window.__rpg && __rpg.R().on && run && run.on ? __rpg.mods() : null; } catch (e) { return null; } }
  function classMul(c) { var v = cls()[c], m = rpm(); if (m) v *= c === "s" ? m.sm : c === "m" ? m.md : m.lg; return v; }
  function wordMul(w) { if (!(window.run && run.on)) return null; var n = w.length, c = clsOf(n), lb = lenBase(n), cm = classMul(c); return { len: n, cls: c, length: lb, klass: cm, total: lb * cm }; }
  window.__wordMul = wordMul;
  window.__lenMul = function (n) { if (!(window.run && run.on)) return 1; return lenBase(n) * classMul(clsOf(n)); };
  window.__wordDone = function (w, b, pts) {
    var c = clsOf(w.length), st = run.cstat || (run.cstat = { s: { n: 0, p: 0 }, m: { n: 0, p: 0 }, l: { n: 0, p: 0 } });
    st[c].n++; st[c].p += Math.round(pts);
    run.lastCalc = { w: w, b: b, pts: Math.round(pts), cls: c };
  };

  // ---------- карточки-бустеры под билды ----------
  if (window.RUN_CARDS && !RUN_CARDS.some(function (c) { return c.id === "b_short"; })) {
    var mk = function (id, ico, name, desc, tier, val, cost, key, k) {
      return { id: id, ico: ico, name: name, desc: desc, cost: cost, perk: 1, tier: tier, val: val, build: key,
        f: function () { cls()[key] *= k; }, rm: function (n) { cls()[key] /= Math.pow(k, n); },
        stat: function () { return NAME[key] + " слова ×" + cls()[key].toFixed(2); } };
    };
    RUN_CARDS.push(mk("b_short", "✍️", "Скоропис", "Слова до 6 букв ×1.6", "rare", 3, 90, "s", 1.6));
    RUN_CARDS.push(mk("b_mid", "📏", "Середняк", "Слова 7–9 букв ×1.5", "rare", 3, 95, "m", 1.5));
    RUN_CARDS.push(mk("b_long", "🎓", "Эрудит", "Слова от 10 букв ×1.8", "epic", 4, 120, "l", 1.8));
    RUN_CARDS.push({ id: "b_chain", ico: "⛓️", name: "Цепная реакция", desc: "Бонус серии ×1.6 и окно серии +10 с", cost: 110, perk: 1, tier: "rare", val: 3, build: "c",
      f: function () { run.comboMul *= 1.6; run.comboWin = (run.comboWin || 20000) + 10000; }, rm: function (n) { run.comboMul /= Math.pow(1.6, n); run.comboWin = Math.max(20000, (run.comboWin || 20000) - 10000 * n); },
      stat: function () { return "Серия ×" + run.comboMul.toFixed(2) + ", окно " + Math.round((run.comboWin || 20000) / 1000) + " с"; } });
  }
  // ---------- реликвии RPG под билды ----------
  if (window.__rpg && __rpg.P && !__rpg.ITEMS.p_quill) {
    var P2 = function (id, ico, name, desc, tier, price, slot, m) { __rpg.P(id, ico, name, desc, tier, price, slot, m); __rpg.ITEMS[id].build = true; if (__rpg.ALL.indexOf(id) < 0) __rpg.ALL.push(id); };
    P2("p_quill", "🪶", "Перо скорописца", "Слова до 6 букв ×1.35", "rare", 190, "head", { sm: 1.35 });
    P2("p_ruler", "📐", "Линейка мастера", "Слова 7–9 букв ×1.3", "rare", 190, "amulet", { md: 1.3 });
    P2("p_scholar", "🔮", "Кольцо эрудита", "Слова от 10 букв ×1.5", "epic", 290, "ring", { lg: 1.5 });
    P2("p_tome", "📖", "Фолиант серий", "Бонус серии слов ×1.35", "rare", 200, "hand", { comb: 1.35 });
    P2("p_laurel", "🏛️", "Лавры эрудита", "Средние ×1.2, длинные ×1.8", "legend", 580, "head", { md: 1.2, lg: 1.8 });
  }

  // ---------- панель ----------
  var sb = document.querySelector(".sidebar"), sec = document.createElement("section"); sec.className = "sb-sec"; sec.id = "multSec"; sec.style.display = "none";
  if (sb) { var secs = sb.querySelectorAll(".sb-sec"); sb.insertBefore(sec, secs[2] || null); }
  var st = document.createElement("style");
  st.textContent = "#multSec .mt{width:100%;border-collapse:collapse;font-size:12px}#multSec .mt th{font-weight:600;color:var(--muted,#94a3b8);text-align:right;padding:2px 4px;font-size:10.5px}#multSec .mt th:first-child,#multSec .mt td:first-child{text-align:left}" +
    "#multSec .mt td{padding:5px 4px;text-align:right;border-top:1px solid #243049}#multSec .mt td b{font-size:13px}#multSec .mt tr.best td{background:rgba(250,204,21,.09)}#multSec .mt tr.best td:first-child{box-shadow:inset 3px 0 #facc15}" +
    "#multSec .x{color:#facc15;font-weight:800}#multSec .bd{display:inline-block;margin:0 0 6px;padding:3px 9px;border-radius:99px;background:#312e81;color:#e0e7ff;font-size:11.5px;font-weight:700}" +
    "#multSec .fm{margin-top:7px;padding:7px 9px;border-radius:9px;background:#0f172a;border:1px solid #243049;font-size:11.5px;line-height:1.5;color:#cbd5e1}#multSec .fm b{color:#fde68a}" +
    "#multSec .sbar{display:flex;gap:3px;margin-top:7px;height:9px;border-radius:5px;overflow:hidden;background:#0f172a}#multSec .sbar i{display:block;height:100%}" +
    "#multSec .lg{display:flex;justify-content:space-between;font-size:10.5px;color:#94a3b8;margin-top:3px;gap:6px;flex-wrap:wrap}#multSec .note{font-size:10.5px;color:#94a3b8;margin-top:6px;line-height:1.45}";
  document.head.appendChild(st);
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, "").replace(/\.$/, ""); }
  function build() {
    var c = cls(), rows = ["s", "m", "l"].map(function (k) { return [k, classMul(k)]; }), best = rows.slice().sort(function (a, b) { return b[1] - a[1]; });
    var hi = rows.filter(function (r) { return r[1] >= 1.3; });
    if (hi.length >= 2) return "🧩 Билд: универсал";
    if (hi.length === 1) return ICO[hi[0][0]] + " Билд: " + NAME[hi[0][0]].toLowerCase() + " слова";
    if (run.comboMul >= 1.8 || (run.comboWin || 20000) > 20000) return "⛓️ Билд: серия";
    return "Без билда — ищите карты ✍️ 📏 🎓 ⛓️";
  }
  function render() {
    if (!sb) return;
    var on = window.run && run.on && !(typeof state !== "undefined" && state.roundOver && false);
    if (!on) { if (sec.style.display !== "none") sec.style.display = "none"; return; }
    var now = Date.now(), alive = run.lastAt && now - run.lastAt < (run.comboWin || 20000) ? run.combo : 0, nextN = alive + 1, serie = 1 + 0.15 * (nextN - 1) * run.comboMul;
    var ev = eventMult(), hun = run.hunter > 0 ? 3 : 1, slow = run.slow > 0 ? 0.5 : 1, reward = diffCfg().reward;
    var left = state.words.filter(function (w) { return !state.found[w]; });
    var rows = ["s", "m", "l"].map(function (k) {
      var ws = left.filter(function (w) { return clsOf(w.length) === k; }), n = ws.length, avg = n ? Math.round(ws.reduce(function (a, w) { return a + w.length; }, 0) / n) : REP[k];
      var lb = lenBase(avg), cm = classMul(k), X = run.mult * lb * cm * serie * ev * hun * slow;
      var pts = Math.max(5, Math.round((Math.round(avg * 10 * reward) + run.flat) * run.mult * lb * cm * serie * ev * hun * slow));
      return { k: k, n: n, avg: avg, lb: lb, cm: cm, X: X, pts: pts };
    });
    var bestK = rows.slice().sort(function (a, b) { return b.pts - a.pts; })[0].k;
    var h = '<div class="sb-title"><span>📈 Множители слов</span></div><div class="bd">' + build() + "</div>" +
      '<table class="mt"><tr><th>Класс</th><th>×длина</th><th>×билд</th><th>итого ×</th><th>≈ очков</th></tr>' +
      rows.map(function (r) { return '<tr class="' + (r.k === bestK && r.n ? "best" : "") + '"><td>' + ICO[r.k] + " <b>" + NAME[r.k] + '</b><br><small style="color:#94a3b8">' + RANGE[r.k] + " · осталось " + r.n + "</small></td><td>" + f2(r.lb) + "</td><td>" + f2(r.cm) + '</td><td class="x">×' + f2(r.X) + "</td><td><b>" + r.pts + "</b></td></tr>"; }).join("") + "</table>";
    h += '<div class="fm">⛓️ <b>Серия:</b> сейчас ' + (alive ? "слово №" + alive + ", следующее ×" + f2(serie) : "нет — следующее слово начнёт серию") + ' · бонус серии ×' + f2(run.comboMul) + ' · окно ' + Math.round((run.comboWin || 20000) / 1000) + " с" +
      (ev > 1.001 ? " · 🎁 риск ×" + f2(ev) : "") + (run.hunter > 0 ? " · 🎯 ×3 (" + run.hunter + ")" : "") + (run.slow > 0 ? " · 🐌 ×0.5 (" + run.slow + ")" : "") + "</div>";
    var L = run.lastCalc;
    if (L) { var b = L.b, wm = b.wm || { length: 1, klass: 1 };
      h += '<div class="fm">🧮 «' + L.w + "»: <b>(" + b.base + (b.flat ? (b.flat > 0 ? "+" : "") + b.flat : "") + ")</b> × очки " + f2(b.mult) + " × длина " + f2(wm.length) + " × " + (NAME[L.cls] || "").toLowerCase() + " " + f2(wm.klass) + " × серия " + f2(b.serie) + (b.ev > 1.001 ? " × риск " + f2(b.ev) : "") + (b.hunter ? " × 3" : "") + (b.slow ? " × 0.5" : "") + " = <b>" + L.pts + "</b></div>"; }
    var cs = run.cstat, tot = cs ? cs.s.p + cs.m.p + cs.l.p : 0;
    if (tot) { var col = { s: "#38bdf8", m: "#a78bfa", l: "#facc15" };
      h += '<div class="sbar">' + ["s", "m", "l"].map(function (k) { return '<i style="width:' + (cs[k].p / tot * 100) + "%;background:" + col[k] + '"></i>'; }).join("") + "</div>" +
        '<div class="lg">' + ["s", "m", "l"].map(function (k) { return '<span style="color:' + col[k] + '">' + ICO[k] + " " + cs[k].n + " сл. · " + cs[k].p + " 💎</span>"; }).join("") + "</div>"; }
    h += '<div class="note">Формула слова: (10×длина + плоский бонус) × очки × <b>длина</b> × <b>билд</b> × серия × события. Длина: 7 букв ×1.08, 9 ×1.24, 12 ×1.48, 16 ×1.8.</div>';
    sec.style.display = ""; if (sec._h !== h) { sec._h = h; sec.innerHTML = h; }
  }
  setInterval(function () { try { render(); } catch (e) { console.error(e); } }, 500);
  window.__stats = { render: render, clsOf: clsOf, lenBase: lenBase, classMul: classMul, wordMul: wordMul, build: build };
})();
