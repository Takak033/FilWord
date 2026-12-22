/* save.js — автосохранение забега, «Продолжить», переназначаемые клавиши (герой), общий слой настроек клавиш */
(function () {
  "use strict";
  var CK = "filword-ckpt", KS = "filword-keys";
  function $(i) { return document.getElementById(i); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  var keys = {}; try { keys = JSON.parse(ls(KS) || "{}") || {}; } catch (e) { keys = {}; }
  keys.hero = keys.hero || "KeyG";
  window.__keys = keys;
  function saveKeys() { ls(KS, JSON.stringify(keys)); }
  function lbl(c) { try { return keyLabel(c); } catch (e) { return String(c || "").replace(/^Key|^Digit/, ""); } }

  // ---------- чекпоинт забега ----------
  function inSolo() { return typeof run !== "undefined" && run && run.on && run.level > 0 && run._gold == null && typeof GM !== "undefined" && GM === "run"; }
  function snap() { try { return JSON.stringify({ v: 1, t: Date.now(), cat: run.cat, run: run }); } catch (e) { return null; } }
  function write() { if (!inSolo()) return false; var s = snap(); if (!s) return false; ls(CK, s); return true; }
  function read() { try { var o = JSON.parse(ls(CK) || "null"); return o && o.run && o.run.level > 0 ? o : null; } catch (e) { return null; } }
  window.__ckpt = { has: function () { return !!read(); }, write: write, clear: function () { ls(CK, null); } };

  function wrap(name, after) { var o = window[name]; if (typeof o !== "function") return; window[name] = function () { var r = o.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { console.error(e); } return r; }; }
  wrap("startRunLevel", function () { write(); });
  wrap("endRun", function () { ls(CK, null); hideBanner(); });
  function flush() { write(); try { var r = window.__rpg && __rpg.R(); if (r) localStorage.setItem("filword-rpg", JSON.stringify(r)); } catch (e) {} }
  window.addEventListener("pagehide", flush, true);
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(); });
  setInterval(function () { if (!document.hidden) write(); }, 20000);

  // ---------- «Продолжить забег» ----------
  var bn = document.createElement("div"); bn.id = "ckptBanner";
  var st = document.createElement("style"); st.textContent = "#ckptBanner{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9000;display:none;gap:8px;align-items:center;padding:8px 12px;border-radius:14px;background:rgba(15,23,42,.96);border:1px solid #22c55e;color:#e2e8f0;font:600 13px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.5);max-width:94vw;flex-wrap:wrap;justify-content:center}#ckptBanner button{cursor:pointer;border:0;border-radius:9px;padding:6px 12px;font:700 13px system-ui;background:#22c55e;color:#04210f}#ckptBanner button.x{background:#334155;color:#cbd5e1}#keyRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}#keyRow button{cursor:pointer}";
  document.head.appendChild(st); document.body.appendChild(bn);
  function hideBanner() { bn.style.display = "none"; }
  function showBanner() {
    var o = read(); if (!o) return hideBanner();
    var age = Math.round((Date.now() - o.t) / 60000);
    bn.innerHTML = '💾 Сохранён забег: уровень <b>' + o.run.level + '</b>, <b>' + (o.run.pts | 0) + '</b> 💎 <span style="opacity:.6">(' + (age < 1 ? "только что" : age < 90 ? age + " мин назад" : Math.round(age / 60) + " ч назад") + ')</span> <button id="ckGo">▶ Продолжить</button><button class="x" id="ckNo" title="Закрыть забег: очки станут золотом">Завершить</button>';
    bn.style.display = "flex";
    $("ckGo").onclick = resume; $("ckNo").onclick = discard;
  }
  function resume() {
    var o = read(); if (!o) return hideBanner();
    ["menuModal", "inviteModal", "runEndModal", "newGameModal"].forEach(function (i) { var e = $(i); if (e) e.classList.remove("open"); });
    try { GM = "run"; } catch (e) {}
    window.run = o.run; run = o.run; run.on = true; run._gold = null;
    try { if (typeof applyRunSetup === "function") applyRunSetup(); } catch (e) {}
    hideBanner(); startRunLevel(run.level);
    try { showToast("▶ Забег продолжен с уровня " + run.level); } catch (e) {}
  }
  function discard() { // закрыть сохранённый забег: неистраченные очки → золото
    var o = read(); if (!o) return hideBanner();
    try { var g = __rpg.goldFor(o.run.pts, o.run.level); __rpg.addGold(g); showToast("🪙 Забег закрыт: +" + g + " золота"); } catch (e) {}
    ls(CK, null); hideBanner();
  }
  setTimeout(function () { if (!(typeof run !== "undefined" && run && run.on)) showBanner(); }, 600);
  setInterval(function () { if (typeof run !== "undefined" && run && run.on) hideBanner(); }, 1500);

  // ---------- клавиша героя ----------
  window.__setHeroKey = function (code) {
    if (/^(Shift|Control|Alt|Meta)|^Arrow|^Key[WASD]$|^Space$|^Escape$/.test(code)) return false;
    try { abAll().forEach(function (c) { if (abKeyOf(c.id) === code) abKeys[c.id] = ""; }); localStorage.setItem("filword-abkeys", JSON.stringify(abKeys)); } catch (e) {}
    keys.hero = code; saveKeys(); paint(); return true;
  };
  var binding = false;
  function paint() { var b = $("heroKeyBtn"); if (b) b.textContent = binding ? "нажмите клавишу… (Esc — отмена)" : "Герой: " + lbl(keys.hero) + " ✎"; var f = $("heroFab"); if (f) f.setAttribute("data-key", lbl(keys.hero)); }
  window.addEventListener("keydown", function (e) {
    if (!binding) return; e.preventDefault(); e.stopPropagation();
    if (e.code === "Escape") { binding = false; return paint(); }
    if (!window.__setHeroKey(e.code)) { try { showToast("Эта клавиша занята управлением"); } catch (x) {} return; }
    binding = false; paint(); try { showToast("Герой: клавиша " + lbl(keys.hero)); } catch (x) {}
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#heroKeyBtn"); if (b) { binding = !binding; paint(); }
  });
  // кнопка в панели настроек: ищем контейнер дополнительных функций, иначе плавающая рядом с героем
  function mount() {
    if ($("heroKeyBtn")) return;
    var host = $("optSec") || null; if (!host && !mount.n) { mount.n = 1; } 
    var b = document.createElement("button"); b.id = "heroKeyBtn"; b.className = "btn"; b.title = "Переназначить клавишу активной силы героя";
    var row = document.createElement("div"); row.id = "keyRow"; row.appendChild(b);
    if (host) host.appendChild(row); else { row.style.cssText = "position:fixed;left:68px;bottom:44px;z-index:59"; b.style.cssText = "padding:3px 8px;border-radius:9px;border:1px solid #6366f1;background:rgba(15,23,42,.9);color:#e2e8f0;font:600 11px system-ui"; row.style.display = "none"; window.__heroKeyRow = row; document.body.appendChild(row); }
    paint();
  }
  var mi = setInterval(function () { if ($("optSec")) { clearInterval(mi); mount(); } }, 700); setTimeout(function () { if (!$("heroKeyBtn")) { clearInterval(mi); mount(); } }, 6000);
  var hf = null; setInterval(function () { var f = $("heroFab"); if (f && f !== hf) { hf = f; f.addEventListener("contextmenu", function (e) { e.preventDefault(); binding = true; mount(); var r = window.__heroKeyRow; if (r) r.style.display = "block"; paint(); try { showToast("Нажмите новую клавишу героя (Esc — отмена)"); } catch (x) {} }); paint(); } }, 800);
})();
