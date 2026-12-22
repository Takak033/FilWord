/* ============================================================
   Филворд PRO — КАСТОМНЫЕ КУРСОРЫ: коллекция, ачивки-открытия, кейсы.
   12 курсоров пяти редкостей: обычный → необычный → редкий → эпический → легендарный.
   Часть открывается за достижения (слова, уровни забега, герой), часть выпадает из кейсов
   за золото 🪙 (нужен shop.js). Удалить: файл + строки <script src="cursors.js"></script>.
   ============================================================ */
(function () {
  "use strict";
  if (window.__cur) return;
  var $ = function (id) { return document.getElementById(id); };
  var LS = "filword-cursors";
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function toast(t) { try { showToast(t); } catch (e) { var d = document.createElement("div"); d.textContent = t; d.style.cssText = "position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#0b1220;color:#fff;border:2px solid #facc15;border-radius:12px;padding:10px 16px;z-index:500;font:14px system-ui"; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); } }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }

  // ---------- редкости ----------
  var TIERS = { common: ["Обычный", "#94a3b8", 20], uncommon: ["Необычный", "#4ade80", 40], rare: ["Редкий", "#38bdf8", 80], epic: ["Эпический", "#a855f7", 150], legend: ["Легендарный", "#facc15", 300] };
  var ORDER = ["common", "uncommon", "rare", "epic", "legend"];

  // ---------- рисунки курсоров (SVG 32×32) ----------
  var ARROW = "M4 2 L4 25 L10 19.5 L14.5 29.5 L18.5 27.6 L14 17.8 L22 17.8 Z";
  function svg(inner, defs) { return '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' + (defs ? "<defs>" + defs + "</defs>" : "") + inner + "</svg>"; }
  function arrow(fill, stroke, extra, defs) { return svg('<path d="' + ARROW + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round"/>' + (extra || ""), defs); }
  function grad(id, stops, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 || 1) + '" y2="' + (y2 || 1) + '">' + stops.map(function (s, i) { return '<stop offset="' + Math.round(i / (stops.length - 1) * 100) + '%" stop-color="' + s + '"/>'; }).join("") + "</linearGradient>"; }

  // need: функция → [текущее, нужное]
  var CURSORS = [
    { id: "classic", name: "Классика", tier: "common", hot: [4, 2], svg: arrow("#ffffff", "#0f172a"), free: true },
    { id: "ocean", name: "Океан", tier: "common", hot: [4, 2], svg: arrow("#38bdf8", "#0c4a6e"), why: "Сыграйте 1 забег", need: function (s) { return [s.runs, 1]; } },
    { id: "lime", name: "Лайм", tier: "common", hot: [4, 2], svg: arrow("#a3e635", "#365314"), why: "Найдите 25 слов в забегах", need: function (s) { return [s.words, 25]; } },
    { id: "pencil", name: "Карандаш", tier: "uncommon", hot: [3, 29], svg: svg('<path d="M3 29 L5 21 L22 4 Q24 2 26 4 L28 6 Q30 8 28 10 L11 27 Z" fill="#facc15" stroke="#78350f" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 29 L5 21 L11 27 Z" fill="#fde7c3" stroke="#78350f" stroke-width="1.4" stroke-linejoin="round"/><path d="M3 29 L4.2 25.6 L6.4 27.8 Z" fill="#1f2937"/><path d="M22 4 L28 10" stroke="#f87171" stroke-width="3"/>'), why: "Найдите 100 слов в забегах", need: function (s) { return [s.words, 100]; } },
    { id: "lens", name: "Лупа", tier: "uncommon", hot: [12, 12], svg: svg('<line x1="18.5" y1="18.5" x2="28" y2="28" stroke="#78350f" stroke-width="4.5" stroke-linecap="round"/><circle cx="12" cy="12" r="8.5" fill="rgba(186,230,253,.35)" stroke="#e2e8f0" stroke-width="3"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="#0f172a" stroke-width=".8"/><path d="M7.5 10 Q9 6.5 13 6.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'), why: "Дойдите до 5 уровня забега", need: function (s) { return [s.best, 5]; } },
    { id: "target", name: "Мишень", tier: "rare", hot: [16, 16], svg: svg('<circle cx="16" cy="16" r="12" fill="rgba(239,68,68,.12)" stroke="#ef4444" stroke-width="2.4"/><circle cx="16" cy="16" r="6.5" fill="none" stroke="#ef4444" stroke-width="2.2"/><circle cx="16" cy="16" r="2" fill="#ef4444"/><path d="M16 1 V8 M16 24 V31 M1 16 H8 M24 16 H31" stroke="#0f172a" stroke-width="2"/><path d="M16 1 V8 M16 24 V31 M1 16 H8 M24 16 H31" stroke="#fff" stroke-width=".8"/>'), why: "Дойдите до 8 уровня забега", need: function (s) { return [s.best, 8]; } },
    { id: "star", name: "Звезда", tier: "rare", hot: [16, 16], svg: svg('<polygon points="16,2 20,12 30,12.5 22,19 25,29.5 16,23.5 7,29.5 10,19 2,12.5 12,12" fill="#fde047" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/><polygon points="16,7 18,13 23,13.3 19,17 20.4,22 16,19 11.6,22 13,17 9,13.3 14,13" fill="#fff" opacity=".45"/>'), why: "Откройте 15 достижений и мемов", need: function (s) { return [s.ach, 15]; } },
    { id: "bolt", name: "Молния", tier: "rare", hot: [16, 16], svg: svg('<path d="M19 1 L6 18 L14 18 L11 31 L26 12 L17 12 Z" fill="#fde047" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 5 L10 16 L15.5 16" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7"/>'), why: "Найдите 300 слов в забегах", need: function (s) { return [s.words, 300]; } },
    { id: "flame", name: "Огненная стрела", tier: "epic", hot: [4, 2], svg: arrow("url(#fg)", "#7c2d12", '<path d="M24 24 Q29 17 24 10 Q23 16 19 18 Q22 21 24 24Z" fill="#fbbf24" stroke="#b45309" stroke-width="1"/>', grad("fg", ["#fde047", "#f97316", "#dc2626"])), why: "Дойдите до 12 уровня забега", need: function (s) { return [s.best, 12]; } },
    { id: "crystal", name: "Кристалл", tier: "epic", hot: [16, 16], svg: svg('<polygon points="16,2 28,12 16,30 4,12" fill="url(#cg)" stroke="#0e7490" stroke-width="1.6" stroke-linejoin="round"/><polygon points="16,2 22,12 16,30 10,12" fill="#fff" opacity=".28"/><path d="M4 12 H28 M10 12 L16 2 L22 12" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>', grad("cg", ["#a5f3fc", "#22d3ee", "#7c3aed"])), why: "Достигните 10 уровня героя (RPG)", need: function (s) { return [s.hero, 10]; } },
    { id: "crown", name: "Корона", tier: "legend", hot: [16, 16], svg: svg('<path d="M3 24 L4.5 8.5 L11 15.5 L16 5 L21 15.5 L27.5 8.5 L29 24 Z" fill="url(#kg)" stroke="#78350f" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="24" width="26" height="4.5" rx="1.2" fill="#f59e0b" stroke="#78350f" stroke-width="1.4"/><circle cx="16" cy="20" r="2.2" fill="#ef4444" stroke="#7f1d1d" stroke-width=".8"/><circle cx="9.5" cy="21" r="1.6" fill="#38bdf8"/><circle cx="22.5" cy="21" r="1.6" fill="#4ade80"/>', grad("kg", ["#fef08a", "#facc15", "#d97706"], 0, 1)), why: "Дойдите до 20 уровня забега", need: function (s) { return [s.best, 20]; } },
    { id: "rainbow", name: "Радужная стрела", tier: "legend", hot: [4, 2], svg: arrow("url(#rg)", "#1e1b4b", '<path d="M25 6 l1.3 3.2 3.2 1.3 -3.2 1.3 -1.3 3.2 -1.3 -3.2 -3.2 -1.3 3.2 -1.3z" fill="#fff" stroke="#facc15" stroke-width=".8"/>', grad("rg", ["#f43f5e", "#f59e0b", "#facc15", "#4ade80", "#38bdf8", "#a855f7"])), why: "Только из кейсов", need: null }
  ];
  var CASES = [
    { id: "small", ico: "📦", name: "Кейс курсоров", price: 80, w: [55, 30, 12, 3, 0] },
    { id: "big", ico: "🎁", name: "Редкий кейс курсоров", price: 220, w: [0, 30, 45, 20, 5] }
  ];

  // ---------- состояние ----------
  var S = { own: { classic: 1 }, sel: "classic" };
  try { var sv = JSON.parse(localStorage.getItem(LS) || "null"); if (sv) S = Object.assign(S, sv); } catch (e) {}
  S.own = S.own || {}; S.own.classic = 1;
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function byId(id) { return CURSORS.filter(function (c) { return c.id === id; })[0]; }
  function stats() {
    var p = window.__prof ? __prof.data() : get("filword-profile", {}), r = window.__rpg ? __rpg.R() : get("filword-rpg", {});
    return { runs: p.runs || 0, best: p.best || 0, words: p.words || 0, ach: Object.keys(get("filword-ach", {})).length, hero: r.lvl || 1 };
  }
  function url(c) { return 'url("data:image/svg+xml,' + encodeURIComponent(c.svg) + '") ' + c.hot[0] + " " + c.hot[1]; }
  function apply() {
    var st = $("curStyle"); if (!st) { st = document.createElement("style"); st.id = "curStyle"; document.head.appendChild(st); }
    var c = byId(S.sel);
    st.textContent = !c || c.id === "classic" ? "" : "html,html *{cursor:" + url(c) + ", auto !important}input,textarea,select{cursor:text !important}";
  }
  function check(silent) { // открытие курсоров за достижения
    var s = stats(), got = [];
    CURSORS.forEach(function (c) { if (!S.own[c.id] && c.need) { var n = c.need(s); if (n[0] >= n[1]) { S.own[c.id] = 1; got.push(c); } } });
    if (got.length) { save(); if (!silent) got.forEach(function (c) { toast("🖱 Новый курсор: «" + c.name + "» (" + TIERS[c.tier][0] + ")"); }); render(); }
  }
  function select(id) { if (!S.own[id]) return; S.sel = id; save(); apply(); render(); }

  // ---------- кейсы ----------
  function gold() { return window.__rpg ? __rpg.gold() : 0; }
  var busy = false, reelHtml = "";
  function roll(cs) { var t = cs.w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * t, ti = 0; for (var i = 0; i < 5; i++) { if (r < cs.w[i]) { ti = i; break; } r -= cs.w[i]; } var pool = CURSORS.filter(function (c) { return c.tier === ORDER[ti]; }); return pool[rnd(pool.length)]; }
  function openCase(id) {
    if (busy) return; var cs = CASES.filter(function (c) { return c.id === id; })[0];
    if (!window.__rpg) return toast("Кейсы работают вместе с RPG-дополнением (shop.js)");
    if (gold() < cs.price) return toast("Не хватает " + (cs.price - gold()) + " 🪙");
    __rpg.addGold(-cs.price); busy = true;
    var res = roll(cs), n = 0;
    (function spin() {
      var a = CURSORS[rnd(CURSORS.length)], b = CURSORS[rnd(CURSORS.length)], c2 = CURSORS[rnd(CURSORS.length)];
      reelHtml = '<div class="cu-spin">' + [a, b, c2].map(function (x) { return '<i style="border-color:' + TIERS[x.tier][1] + '">' + x.svg + "</i>"; }).join("") + "</div>"; var rb = $("cuReel"); if (rb) rb.innerHTML = reelHtml;
      if (++n < 22) return setTimeout(spin, 45 + n * n * 0.7);
      var dup = !!S.own[res.id], refund = TIERS[res.tier][2];
      if (dup) __rpg.addGold(refund); else { S.own[res.id] = 1; save(); }
      reelHtml = '<div class="cu-win" style="--tc:' + TIERS[res.tier][1] + '"><i>' + res.svg + "</i><div><b>" + esc(res.name) + "</b><span>" + TIERS[res.tier][0] + (dup ? " · уже была — возврат " + refund + " 🪙" : " · новый курсор!") + "</span></div></div>";
      busy = false; render(); try { window.__prof && __prof.refresh(); } catch (e) {}
    })();
  }

  // ---------- интерфейс ----------
  var css = document.createElement("style");
  css.textContent = "#curModal{display:none;position:fixed;inset:0;z-index:215;background:rgba(2,6,23,.72);align-items:center;justify-content:center;font:14px system-ui,sans-serif;color:#e2e8f0}#curModal.open{display:flex}\n" +
    "#curModal .cm{width:min(760px,95vw);max-height:92vh;overflow:auto;background:#111a2e;border:2px solid #a855f7;border-radius:18px;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}#curModal h2{margin:0 0 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#curModal h2 span{margin-left:auto;font-size:14px;color:#facc15}\n" +
    "#curModal button{font:inherit;cursor:pointer;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:6px 12px}#curModal button:hover{filter:brightness(1.2)}#curModal button:disabled{opacity:.4;cursor:default}#curModal .pri{background:#7c3aed;border-color:#7c3aed}\n" +
    ".cu-h{font-size:11px;font-weight:800;letter-spacing:1px;color:#c4b5fd;margin:12px 0 6px}.cu-note{font-size:12px;color:#94a3b8;margin:4px 0}\n" +
    ".cu-cases{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.cu-case{border:2px dashed #a855f7;border-radius:14px;padding:10px;text-align:center;background:#150d24}.cu-case .ci{font-size:34px}.cu-case small{display:block;color:#94a3b8;margin:3px 0 6px;font-size:11px}\n" +
    ".cu-spin{display:flex;gap:10px;justify-content:center;margin-top:8px}.cu-spin i,.cu-win i{display:flex;align-items:center;justify-content:center;width:56px;height:56px;background:#0b1220;border:2px solid #475569;border-radius:12px}.cu-spin svg,.cu-win svg{width:36px;height:36px}\n" +
    ".cu-win{display:flex;gap:12px;align-items:center;margin-top:8px;padding:10px;border:2px solid var(--tc);border-radius:14px;background:#0b1220;box-shadow:0 0 22px var(--tc);animation:cuw .5s}.cu-win i{border-color:var(--tc)}.cu-win b{display:block;color:var(--tc);font-size:16px}.cu-win span{font-size:12px;color:#cbd5e1}@keyframes cuw{from{transform:scale(.6);opacity:0}}\n" +
    ".cu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.cu-c{border:2px solid var(--tc);border-radius:14px;padding:8px;background:#0b1220;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:12px}.cu-c.sel{box-shadow:0 0 16px var(--tc);background:#10192d}.cu-c.lock{opacity:.5}\n" +
    ".cu-c .pv{width:60px;height:60px;display:flex;align-items:center;justify-content:center;background:#05080f;border-radius:10px}.cu-c .pv svg{width:40px;height:40px}.cu-c b{font-size:13px}.cu-c .tr{font-size:10px;font-weight:800;letter-spacing:.5px;color:var(--tc)}.cu-c small{color:#94a3b8;line-height:1.3;min-height:30px}.cu-bar{width:100%;height:5px;background:#1e293b;border-radius:3px;overflow:hidden}.cu-bar i{display:block;height:100%;background:var(--tc)}\n";
  document.head.appendChild(css);
  var modal = document.createElement("div"); modal.id = "curModal"; modal.innerHTML = '<div class="cm" id="curBody"></div>'; document.body.appendChild(modal);
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  window.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("open")) modal.classList.remove("open"); });

  function render() {
    var body = $("curBody"); if (!body || !modal.classList.contains("open")) return;
    var s = stats(), have = CURSORS.filter(function (c) { return S.own[c.id]; }).length, ok = !!window.__rpg;
    var h = '<h2>🖱 Курсоры<span>' + (ok ? gold() + " 🪙 · " : "") + have + " / " + CURSORS.length + " собрано</span></h2><div class=\"cu-note\">Курсор действует на всех страницах игры. Открывайте за достижения или добывайте в кейсах за золото 🪙 (золото даётся за забеги в RPG-режиме).</div>" +
      '<div class="cu-h">КЕЙСЫ</div><div class="cu-cases">' + CASES.map(function (c) { return '<div class="cu-case"><div class="ci">' + c.ico + "</div><b>" + c.name + "</b><small>" + c.w.map(function (w, i) { return w ? TIERS[ORDER[i]][0] + " " + w + "%" : ""; }).filter(Boolean).join(" · ") + '</small><button class="pri" data-case="' + c.id + '"' + (!ok || busy || gold() < c.price ? " disabled" : "") + ">" + c.price + " 🪙 — открыть</button></div>"; }).join("") + '</div><div id="cuReel">' + reelHtml + "</div>" +
      (ok ? "" : '<div class="cu-note">Для кейсов нужен файл shop.js (RPG-дополнение).</div>') +
      '<div class="cu-h">КОЛЛЕКЦИЯ</div><div class="cu-grid">' + CURSORS.slice().sort(function (a, b) { return ORDER.indexOf(a.tier) - ORDER.indexOf(b.tier); }).map(function (c) {
        var own = !!S.own[c.id], n = c.need ? c.need(s) : null, t = TIERS[c.tier];
        return '<div class="cu-c' + (S.sel === c.id ? " sel" : "") + (own ? "" : " lock") + '" style="--tc:' + t[1] + '"><div class="pv">' + c.svg + '</div><b>' + esc(c.name) + '</b><span class="tr">' + t[0].toUpperCase() + "</span>" +
          (own ? '<small>' + (c.free ? "Базовый курсор" : "Получен") + '</small><button data-sel="' + c.id + '"' + (S.sel === c.id ? " disabled" : "") + ">" + (S.sel === c.id ? "Выбран" : "Выбрать") + "</button>"
            : '<small>🔒 ' + esc(c.why) + (n ? " (" + Math.min(n[0], n[1]) + "/" + n[1] + ")" : "") + '</small>' + (n ? '<div class="cu-bar"><i style="width:' + Math.min(100, Math.round(n[0] / n[1] * 100)) + '%"></i></div>' : "")) + "</div>";
      }).join("") + '</div><div style="text-align:right;margin-top:12px"><button class="pri" id="cuClose">Готово</button></div>';
    body.innerHTML = h; var r = $("cuReel"); if (r) r.innerHTML = reelHtml;
    body.querySelectorAll("[data-case]").forEach(function (b) { b.onclick = function () { openCase(b.dataset.case); }; });
    body.querySelectorAll("[data-sel]").forEach(function (b) { b.onclick = function () { select(b.dataset.sel); }; });
    $("cuClose").onclick = function () { modal.classList.remove("open"); };
  }
  function open() { check(true); modal.classList.add("open"); render(); }
  function drawer() {
    var anchor = $("sdDevSec"), host = anchor && anchor.parentNode; if (!host || $("curOpt")) return;
    var sec = document.createElement("section"); sec.className = "sd-sec"; sec.id = "curOpt";
    sec.innerHTML = '<h4>🖱 Курсоры</h4><div class="sd-btns"><button id="curOpen">Коллекция и кейсы</button></div>';
    host.insertBefore(sec, anchor); $("curOpen").onclick = function () { var d = $("setDrawer"); if (d) d.classList.remove("open"); open(); };
  }
  apply(); drawer(); check(true);
  setInterval(function () { check(false); }, 4000);
  window.__cur = { open: open, check: check, S: function () { return S; }, CURSORS: CURSORS, CASES: CASES, roll: roll, openCase: openCase, select: select, apply: apply, TIERS: TIERS };
})();
