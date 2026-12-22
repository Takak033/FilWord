/* ============================================================
   Филворд PRO — ПРОФИЛЬ ИГРОКА и сохранение прогресса.
   Работает и на стартовом экране, и в игре. Данные лежат в браузере
   (localStorage); кнопки «Сохранить в файл / Загрузить из файла»
   переносят весь прогресс на другой компьютер или браузер.
   Удалить: файл + строки <script src="profile.js"></script>.
   ============================================================ */
(function () {
  "use strict";
  if (window.__prof) return;
  var $ = function (id) { return document.getElementById(id); };
  var LS = "filword-profile", AVS = ["🦊", "🐼", "🐯", "🦉", "🐲", "🦄", "🐙", "🦁", "🐺", "🐸", "🤖", "👾", "🧙", "🥷", "🧛", "👽"];
  var P = { av: "🦊", created: Date.now(), runs: 0, best: 0, words: 0, pts: 0 };
  try { var sv = JSON.parse(localStorage.getItem(LS) || "null"); if (sv) P = Object.assign(P, sv); } catch (e) {}
  function save() { try { localStorage.setItem(LS, JSON.stringify(P)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } }
  function nick() { try { return localStorage.getItem("filword-nick") || "Игрок"; } catch (e) { return "Игрок"; } }
  function title() { var b = P.best; return b >= 25 ? "Легенда филворда" : b >= 15 ? "Мастер слов" : b >= 10 ? "Знаток" : b >= 5 ? "Следопыт" : b >= 3 ? "Ученик" : "Новичок"; }
  function rpg() { try { return window.__rpg ? window.__rpg.R() : null; } catch (e) { return null; } }
  function toast(t) { try { showToast(t); } catch (e) {} }

  var css = document.createElement("style");
  css.textContent = "#profModal{display:none;position:fixed;inset:0;z-index:210;background:rgba(2,6,23,.72);align-items:center;justify-content:center;font:14px system-ui,sans-serif;color:#e2e8f0}#profModal.open{display:flex}\n" +
    "#profModal .pm{width:min(560px,94vw);max-height:92vh;overflow:auto;background:#111a2e;border:2px solid #38bdf8;border-radius:18px;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}\n" +
    "#profModal h2{margin:0 0 10px;font-size:20px}#profModal button,.prof-chip{font:inherit;cursor:pointer;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:7px 12px}#profModal button:hover,.prof-chip:hover{filter:brightness(1.2)}#profModal .pri{background:#2563eb;border-color:#2563eb}\n" +
    ".pf-head{display:flex;align-items:center;gap:12px;margin-bottom:10px}.pf-av{font-size:54px;line-height:1;width:76px;height:76px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#0b1220;border:3px solid #38bdf8}\n" +
    ".pf-head input{width:100%;padding:8px 10px;border-radius:10px;border:1px solid #334155;background:#0b1220;color:#e2e8f0;font:inherit;font-size:16px;font-weight:700}.pf-head small{color:#94a3b8;display:block;margin-top:3px}\n" +
    ".pf-avs{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin-bottom:12px}.pf-avs button{font-size:22px;padding:4px 0}.pf-avs button.on{border-color:#facc15;background:#2a2108}\n" +
    ".pf-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-bottom:12px}.pf-st div{background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:8px 10px}.pf-st b{display:block;font-size:20px;color:#facc15}.pf-st span{font-size:11px;color:#94a3b8}\n" +
    ".pf-h{font-size:11px;font-weight:800;letter-spacing:1px;color:#7dd3fc;margin:10px 0 6px}.pf-row{display:flex;gap:8px;flex-wrap:wrap}.pf-note{font-size:11.5px;color:#94a3b8;margin-top:6px;line-height:1.45}\n" +
    ".prof-chip{display:inline-flex;align-items:center;gap:8px;border-radius:99px;padding:5px 14px 5px 6px}.prof-chip .a{font-size:22px;background:#0b1220;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center}.prof-chip small{color:#facc15;font-weight:700}\n";
  document.head.appendChild(css);

  var modal = document.createElement("div"); modal.id = "profModal"; modal.innerHTML = '<div class="pm" id="profBody"></div>'; document.body.appendChild(modal);
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  window.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("open")) modal.classList.remove("open"); });

  function render() {
    var r = rpg(), ach = Object.keys(get("filword-ach", {})).length, rat = get("filword-rating", { r: 1000, w: 0, l: 0, d: 0 });
    var days = Math.max(1, Math.round((Date.now() - P.created) / 864e5));
    var h = '<h2>👤 Профиль игрока</h2><div class="pf-head"><div class="pf-av">' + P.av + '</div><div style="flex:1"><input id="pfNick" maxlength="16" placeholder="Ваш ник" value="' + esc(nick() === "Игрок" ? "" : nick()) + '"><small>' + title() + " · играете " + days + " дн.</small></div></div>" +
      '<div class="pf-avs">' + AVS.map(function (a) { return '<button data-av="' + a + '" class="' + (a === P.av ? "on" : "") + '">' + a + "</button>"; }).join("") + "</div>" +
      '<div class="pf-st"><div><b>' + P.runs + '</b><span>забегов сыграно</span></div><div><b>' + P.best + '</b><span>лучший уровень</span></div><div><b>' + P.words + '</b><span>слов в забегах</span></div><div><b>' + P.pts + '</b><span>очков за все забеги</span></div>' +
      '<div><b>' + (rat.r || 1000) + '</b><span>рейтинг битв</span></div><div><b>' + ach + '</b><span>достижений и мемов</span></div>' + (r ? '<div><b>' + r.lvl + '</b><span>уровень героя</span></div><div><b>' + r.gold + ' 🪙</b><span>золото</span></div>' : "") + "</div>" +
      '<div class="pf-row">' + (window.__rpg ? '<button class="pri" id="pfChar">🧙 Персонаж и рюкзак</button>' : "") + (window.__cur ? '<button id="pfCur">🖱 Курсоры</button>' : "") + "</div>" +
      '<div class="pf-h">СОХРАНЕНИЕ ПРОГРЕССА</div><div class="pf-row"><button id="pfExp">💾 Сохранить в файл</button><button id="pfImp">📂 Загрузить из файла</button><input type="file" id="pfFile" accept=".json,application/json" style="display:none"></div>' +
      '<div class="pf-note">Прогресс (профиль, герой, рюкзак, золото, достижения, музыка, рейтинг, настройки) хранится в этом браузере автоматически. Файл нужен, чтобы перенести его на другой компьютер или не потерять при очистке браузера.</div>' +
      '<div class="pf-row" style="margin-top:12px;justify-content:flex-end"><button class="pri" id="pfClose">Готово</button></div>';
    $("profBody").innerHTML = h;
    $("pfClose").onclick = function () { modal.classList.remove("open"); };
    $("pfNick").onchange = function () { try { localStorage.setItem("filword-nick", this.value.trim()); var n = $("nick"); if (n) n.value = this.value.trim(); } catch (e) {} chip(); };
    document.querySelectorAll("#profBody [data-av]").forEach(function (b) { b.onclick = function () { P.av = b.dataset.av; save(); render(); chip(); }; });
    if ($("pfCur")) $("pfCur").onclick = function () { modal.classList.remove("open"); window.__cur.open(); };
    if ($("pfChar")) $("pfChar").onclick = function () { modal.classList.remove("open"); window.__rpg.open("char"); };
    $("pfExp").onclick = exportSave; $("pfImp").onclick = function () { $("pfFile").click(); };
    $("pfFile").onchange = function () { var f = this.files[0]; if (f) importSave(f); };
  }
  function chip() {
    var c = $("profChip"); if (!c) return; var r = rpg();
    c.innerHTML = '<span class="a">' + P.av + "</span><span>" + esc(nick()) + "</span>" + (r ? "<small>Ур. " + r.lvl + " · " + r.gold + " 🪙</small>" : "<small>" + title() + "</small>");
  }
  function exportSave() {
    var data = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^filword-/.test(k)) data[k] = localStorage.getItem(k); } } catch (e) {}
    var blob = new Blob([JSON.stringify({ game: "filword", v: 1, at: new Date().toISOString(), data: data }, null, 1)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "filword-save-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast("💾 Сохранение скачано");
  }
  function importSave(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var j = JSON.parse(fr.result); if (!j || j.game !== "filword" || !j.data || typeof j.data !== "object") throw new Error("формат");
        var keys = Object.keys(j.data).filter(function (k) { return /^filword-[a-z0-9-]+$/.test(k) && typeof j.data[k] === "string" && j.data[k].length < 2e6; });
        if (!keys.length) throw new Error("пусто");
        if (!confirm("Загрузить сохранение? Текущий прогресс в этом браузере будет заменён (" + keys.length + " записей).")) return;
        keys.forEach(function (k) { localStorage.setItem(k, j.data[k]); });
        toast("📂 Сохранение загружено"); setTimeout(function () { location.reload(); }, 600);
      } catch (e) { alert("Не получилось прочитать файл сохранения (" + e.message + ")."); }
    };
    fr.readAsText(file);
  }

  // статистика забегов
  function wrap(name, after, before) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () { if (before) { try { before.apply(this, arguments); } catch (e) { console.error(e); } } var r = o.apply(this, arguments); if (after) { try { after.apply(this, arguments); } catch (e) { console.error(e); } } return r; };
  }
  wrap("endRun", null, function () { if (!run || run._counted || !run.on) return; run._counted = 1; P.runs++; P.best = Math.max(P.best, run.level || 0); P.pts += run.pts || 0; save(); chip(); });
  wrap("runWordFound", function () { if (run && run.on) { P.words++; if (P.words % 5 === 0) save(); } });
  window.addEventListener("pagehide", save);

  // кнопка в настройках игры
  function drawer() {
    var anchor = $("sdDevSec"), host = anchor && anchor.parentNode; if (!host || $("profOpt")) return;
    var sec = document.createElement("section"); sec.className = "sd-sec"; sec.id = "profOpt";
    sec.innerHTML = '<h4>👤 Профиль и сохранение</h4><div class="sd-btns"><button id="profOpen">Открыть профиль</button></div>';
    host.insertBefore(sec, anchor); $("profOpen").onclick = function () { var d = $("setDrawer"); if (d) d.classList.remove("open"); open(); };
  }
  function open() { render(); modal.classList.add("open"); }
  var pc = $("profChip"); if (pc) pc.onclick = open;
  drawer(); chip(); window.addEventListener("load", chip);
  window.__prof = { open: open, data: function () { return P; }, refresh: function () { chip(); if (modal.classList.contains("open")) render(); }, export: exportSave, title: title };
})();
