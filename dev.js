/* ============================================================
   Филворд PRO — ПАНЕЛЬ РАЗРАБОТЧИКА (отдельный файл)
   Открывается кнопкой «🛠 Dev» в шапке или Ctrl+Shift+D.
   Чтобы убрать панель совсем — удалите этот файл и строку
   <script src="dev.js"></script> в конце index.html.
   Все действия меняют только ВАШЕ поле (в битве соперник их не увидит).
   ============================================================ */
(function () {
  "use strict";
  // Dev — только у хоста: открыт локально (localhost) и не гость чужой комнаты
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1|)$/.test(location.hostname);
  if (!LOCAL) return;
  if (window.__filwordDev) return;
  window.__filwordDev = true;
  function allowed() { try { return !(typeof coop !== "undefined" && coop.mode && !coop.isHost); } catch (e) { return true; } }

  var $ = function (id) { return document.getElementById(id); };
  var LS_HIDE = "filword-dev-hidden";

  // ---------- стили ----------
  var css = "\n" +
    "#devBtn{background:rgba(168,85,247,.18);border-color:#a855f7;color:#d8b4fe}\n" +
    "#devPanel{position:fixed;right:14px;top:64px;width:316px;max-height:82vh;overflow:auto;z-index:400;background:#0b1220;border:2px solid #a855f7;border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.65);font-size:12px;color:#e2e8f0}\n" +
    "#devPanel .dv-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#3b0764;cursor:move;border-radius:12px 12px 0 0;font-weight:800;font-size:13px}\n" +
    "#devPanel .dv-head button{padding:1px 8px;font-size:12px}\n" +
    "#devPanel .dv-sec{padding:8px 10px;border-top:1px solid #1e293b}\n" +
    "#devPanel .dv-t{font-size:10.5px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#c084fc;margin-bottom:6px}\n" +
    "#devPanel .dv-g{display:flex;flex-wrap:wrap;gap:5px}\n" +
    "#devPanel .dv-g button{padding:3px 8px;font-size:11.5px}\n" +
    "#devPanel .dv-g button.on{background:#7e22ce;color:#fff;border-color:#a855f7}\n" +
    "#devPanel .dv-row{display:flex;gap:5px;align-items:center;margin-top:6px}\n" +
    "#devPanel input[type=number]{width:64px}\n" +
    "#devPanel .dv-state{font-family:Consolas,monospace;font-size:11px;line-height:1.5;color:#cbd5e1;white-space:pre-wrap}\n" +
    "#devPanel .dv-note{font-size:10.5px;color:#94a3b8;margin-top:6px;line-height:1.4}\n";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ---------- вспомогательное ----------
  function toast(t) { try { showToast(t); } catch (e) { console.log(t); } }
  function inRun() { return !!(run && run.on); }
  function needRun() { if (!inRun()) { toast("Это работает только в режиме «Забег»"); return false; } return true; }
  function unfound() { return state.words.filter(function (w) { return !state.found[w]; }); }
  function refresh() { try { renderAll(); } catch (e) {} }

  function findOne() {
    if (state.roundOver) return false;
    var list = unfound();
    for (var i = 0; i < list.length; i++) {
      var path = findWordPathOnGrid(list[i]);
      if (!path) continue;
      state.currentPath = path; commitSelection();
      return true;
    }
    return false;
  }
  function findMany(n, untilGoal) {
    var done = 0;
    while (n-- > 0 && !state.roundOver) {
      if (untilGoal && roundScore(false) >= state.target) break;
      if (!findOne()) break;
      done++;
    }
    // выбор бустера не должен мешать массовому прогону
    var cm = $("choiceModal"); if (cm && cm.classList.contains("open") && done > 4) { cm.classList.remove("open"); if (run) run.pending = 0; }
    return done;
  }
  function giveBooster(c) {
    if (!needRun()) return;
    run.bought[c.id] = (run.bought[c.id] || 0) + 1;
    if (c.act) run.abil[c.id] = (run.abil[c.id] || 0) + 1; else c.f();
    if (c.perk) run.perks.push(c.ico);
    rlog("🛠 Dev: " + c.name);
    renderRunHud();
  }
  function fireEvent(k) {
    var sh = run ? run.shield : 0;
    if (run) run.shield = 0; // событие из панели не гасится щитом
    try { doCompl(k); } finally { if (run) run.shield = sh; }
    renderBoosters();
  }
  function clearEffects() {
    clearAllEffects(); toast("Эффекты сброшены");
  }

  // ---------- разметка панели ----------
  var panel = document.createElement("div"); panel.id = "devPanel"; panel.style.display = "none";
  document.body.appendChild(panel);

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(label, fn, title) { var b = el("button", "", label); if (title) b.title = title; b.onclick = function () { try { fn(b); } catch (e) { console.error(e); toast("Ошибка: " + e.message); } }; return b; }
  function sec(title) { var s = el("div", "dv-sec"); s.appendChild(el("div", "dv-t", title)); panel.appendChild(s); var g = el("div", "dv-g"); s.appendChild(g); return { s: s, g: g }; }

  var head = el("div", "dv-head");
  head.appendChild(el("span", "", "🛠 Разработчик"));
  var hb = el("span"); hb.style.display = "flex"; hb.style.gap = "5px";
  var hideBtn = btn("скрыть кнопку", function () { try { localStorage.setItem(LS_HIDE, "1"); } catch (e) {} devBtn.style.display = "none"; panel.style.display = "none"; toast("Кнопка скрыта. Вернуть: Ctrl+Shift+D"); }, "Спрятать кнопку «Dev» из шапки (вернуть — Ctrl+Shift+D)");
  var closeBtn = btn("✕", function () { panel.style.display = "none"; });
  hb.appendChild(hideBtn); hb.appendChild(closeBtn); head.appendChild(hb); panel.appendChild(head);

  // --- Состояние ---
  var stSec = el("div", "dv-sec"); stSec.appendChild(el("div", "dv-t", "Состояние")); var stBox = el("div", "dv-state"); stSec.appendChild(stBox); panel.appendChild(stSec);
  function renderState() {
    if (panel.style.display === "none") return;
    var D = diffCfg(), lines = [];
    var left = state.timeLimit ? Math.max(0, state.timeLimit - state.seconds) : 0;
    lines.push("Уровень: " + state.level + " · поле " + state.rows + "×" + state.cols + " · слов " + Object.keys(state.found).length + "/" + state.words.length);
    lines.push("Время: " + fmtTime(left) + " из " + fmtTime(state.timeLimit) + (state.devFreeze ? "  ❄ заморожено" : "") + (Date.now() < (state.hasteUntil || 0) ? "  ⏩" : ""));
    lines.push("Очки: " + roundScore(false) + " / цель " + state.target + (state.roundOver ? "  (раунд окончен)" : ""));
    lines.push("Сложность: " + D.name + " · режим: " + GM_LABEL[GM] + " · сеть: " + (coop.mode ? coop.mode + (coop.isHost ? " (хост)" : " (гость)") : "нет"));
    if (inRun()) {
      lines.push("💎 " + run.pts + " · ×" + run.mult.toFixed(2) + " · +" + run.flat + " · серия-бонус ×" + run.comboMul + " · серия " + (run.combo || 0));
      lines.push("Охотник " + run.hunter + " · щит " + run.shield + " · частота событий ×" + run.cmul.toFixed(2));
      var lv = run.level, kinds = []; KIND_UNLOCK.forEach(function (u, k) { if (lv >= u) kinds.push(DEBUFF_INFO[k][0]); });
      lines.push("События: все 14 доступны на любом уровне " + kinds.join(" ") + " · шторм каждые " + Math.max(10, 36 - 2 * lv) + " с · длительность ×" + (1 + Math.min(0.8, 0.03 * (lv - 1))).toFixed(2));
      lines.push("Слова: от " + Math.min(9, 5 + Math.floor((lv - 1) / 2)) + " до " + Math.min(16, 9 + lv) + " букв · бустеров собрано " + totalBoosters());
    }
    stBox.textContent = lines.join("\n");
  }

  // --- Очки и время ---
  var s1 = sec("Очки и время");
  [100, 500, 2000].forEach(function (n) { s1.g.appendChild(btn("+" + n + " 💎", function () { if (needRun()) { addPts(n, "🛠 Dev"); renderRunHud(); } }, "Добавить очки в кошелёк забега")); });
  s1.g.appendChild(btn("+30 с", function () { state.timeLimit += 30; updateTimerDisplay(); }, "Прибавить 30 секунд к лимиту раунда"));
  s1.g.appendChild(btn("−30 с", function () { state.seconds = Math.min(state.timeLimit, state.seconds + 30); updateTimerDisplay(); }, "Убрать 30 секунд"));
  s1.g.appendChild(btn("осталось 10 с", function () { state.seconds = Math.max(0, state.timeLimit - 10); updateTimerDisplay(); }, "Проверить конец времени"));
  var frz = btn("❄ стоп время", function (b) { state.devFreeze = !state.devFreeze; b.classList.toggle("on", !!state.devFreeze); }, "Остановить / запустить таймер");
  s1.g.appendChild(frz);

  // --- Слова и раунд ---
  var s2 = sec("Слова и раунд");
  s2.g.appendChild(btn("найти 1", function () { if (!findOne()) toast("Нечего искать"); }));
  s2.g.appendChild(btn("найти 5", function () { findMany(5); }));
  s2.g.appendChild(btn("до цели", function () { findMany(999, true); }, "Находить слова, пока очки не дойдут до цели"));
  s2.g.appendChild(btn("все слова", function () { findMany(999); }, "Найти все слова (полная зачистка)"));
  s2.g.appendChild(btn("подсказка", function () { var l = unfound(); if (l.length) { var w = l[Math.floor(Math.random() * l.length)]; triggerHintForWord(w); triggerHintForWord(w); } }, "Подсветить путь случайного слова"));
  s2.g.appendChild(btn("завершить раунд", function () { if (state.roundOver) { toast("Раунд уже окончен"); return; } state.target = Math.min(state.target, roundScore(false)); manualFinish(); }, "Завершить раунд с текущими очками (цель понижается до них)"));
  s2.g.appendChild(btn("время вышло", function () { if (!state.roundOver) timeUp(); }));
  s2.g.appendChild(btn("след. уровень", function () {
    if (inRun()) { $("roundModal").classList.remove("open"); startRunLevel(run.level + 1); }
    else $("nextLevelBtn").click();
  }, "Сразу перейти на следующий уровень"));
  var row = el("div", "dv-row"); s2.s.appendChild(row);
  var lvIn = el("input"); lvIn.type = "number"; lvIn.min = 1; lvIn.max = 99; lvIn.value = 10; row.appendChild(el("span", "", "Забег, уровень"));
  row.appendChild(lvIn);
  row.appendChild(btn("перейти", function () { if (!needRun()) return; $("roundModal").classList.remove("open"); startRunLevel(Math.max(1, Math.min(99, Number(lvIn.value) || 1))); }, "Проверить сложность высокого уровня"));

  // --- Бустеры ---
  var s3 = sec("Бустеры (забег)");
  RUN_CARDS.forEach(function (c) { s3.g.appendChild(btn(c.ico, function () { giveBooster(c); }, "+ " + c.name + ": " + c.desc)); });
  var row3 = el("div", "dv-row"); s3.s.appendChild(row3);
  row3.appendChild(btn("⚖ гибрид (плюс/минус)", function () { if (needRun()) { var h = makeHybrid(); run.bought[h.id] = 1; h.f(); rlog("🛠 Dev: " + h.name); renderRunHud(); } }, "Выдать случайную сделку «плюс и минус»"));
  row3.appendChild(btn("выбор бустеров", function () { if (needRun()) openChoice(); }, "Открыть окно выбора (1–5 бустеров)"));
  row3.appendChild(btn("+500 💎 и выбор", function () { if (needRun()) { addPts(500, "🛠 Dev"); openChoice(); } }));

  // --- События ---
  var s4 = sec("События / дебаффы");
  DEBUFF_INFO.forEach(function (d, k) { s4.g.appendChild(btn(d[0], function () { fireEvent(k); }, d[1] + " — " + d[2] + " (открывается с ур. " + KIND_UNLOCK[k] + ")")); });
  var row4 = el("div", "dv-row"); s4.s.appendChild(row4);
  row4.appendChild(btn("сбросить эффекты", clearEffects));
  row4.appendChild(btn("случайное для ур.", function () { fireEvent(pickKind(inRun() ? run.level : 3)); }));

  var s5 = sec("Ачивки и музыка");
  s5.g.appendChild(btn("🃏 мем-ачивка", function () { if (window.__fun) window.__fun.test(); }));
  s5.g.appendChild(btn("🎵 музык. бонус", function () { if (window.__fun) window.__fun.musicBonus("ГИТАРА"); }));
  s5.g.appendChild(btn("сброс ачивок", function () { if (window.__fun) window.__fun.reset(); }));
  var note = el("div", "dv-note", "Подсказка: наведите на кнопку — увидите описание. Панель можно перетаскивать за заголовок. Действия не синхронизируются с соперником.");
  var ns = el("div", "dv-sec"); ns.appendChild(note); panel.appendChild(ns);

  // ---------- кнопка в шапке ----------
  var devBtn = document.createElement("button");
  devBtn.id = "devBtn"; devBtn.textContent = "🛠 Dev"; devBtn.title = "Панель разработчика (Ctrl+Shift+D)";
  var controls = document.getElementById("sdDev") || document.querySelector(".controls") || document.querySelector("header") || document.body;
  controls.appendChild(devBtn);
  try { if (localStorage.getItem(LS_HIDE) === "1") devBtn.style.display = "none"; } catch (e) {}
  function guard() {
    var ok = allowed(), sec = document.getElementById("sdDevSec");
    if (sec) sec.style.display = ok ? "" : "none";
    if (!ok) { panel.style.display = "none"; devBtn.style.display = "none"; }
    else { try { if (localStorage.getItem(LS_HIDE) !== "1") devBtn.style.display = ""; } catch (e) { devBtn.style.display = ""; } }
  }
  guard(); setInterval(guard, 1000);

  function toggle(force) {
    var show = force != null ? force : panel.style.display === "none";
    panel.style.display = show ? "block" : "none";
    if (show) renderState();
  }
  devBtn.onclick = function () { toggle(); };
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && (e.code === "KeyD" || e.key === "D")) {
      if (!allowed()) return;
      e.preventDefault();
      try { localStorage.removeItem(LS_HIDE); } catch (x) {}
      devBtn.style.display = "";
      toggle();
    }
  });

  // ---------- перетаскивание ----------
  (function () {
    var drag = null;
    head.addEventListener("pointerdown", function (e) {
      if (e.target.tagName === "BUTTON") return;
      var r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener("pointermove", function (e) {
      if (!drag) return;
      panel.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - drag.dx)) + "px";
      panel.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - drag.dy)) + "px";
      panel.style.right = "auto";
    });
    head.addEventListener("pointerup", function () { drag = null; });
  })();

  setInterval(renderState, 500);
  window.__filwordDev = { toggle: toggle, state: renderState };
})();
