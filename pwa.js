// Установка на телефон (PWA) + регистрация сервис-воркера. Не влияет на ПК-версию.
(function () {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  var dp = null, standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; });
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent), android = /android/i.test(navigator.userAgent);
  function help() {
    var m = document.getElementById("pwaHelp"); if (m) { m.remove(); }
    m = document.createElement("div"); m.id = "pwaHelp";
    m.style.cssText = "position:fixed;inset:0;z-index:9999;background:#000b;display:flex;align-items:center;justify-content:center;padding:14px;font:15px system-ui;color:#e2e8f0";
    var steps = ios ? "1. Откройте игру в <b>Safari</b>.<br>2. Нажмите <b>Поделиться</b> ⬆️.<br>3. Выберите <b>«На экран Домой»</b>."
      : android ? "1. Откройте игру в <b>Chrome</b>.<br>2. Меню <b>⋮</b> → <b>«Установить приложение»</b> (или «Добавить на главный экран»)."
      : "На телефоне откройте ссылку игры в Chrome (Android) или Safari (iPhone) и выберите «Установить приложение» / «На экран Домой».<br>На ПК: значок установки в адресной строке Chrome/Edge.";
    m.innerHTML = '<div style="max-width:420px;background:#111a33;border:1px solid #6366f1;border-radius:16px;padding:18px;line-height:1.6"><h3 style="margin:0 0 8px">📲 Игра на телефоне</h3>' + steps +
      '<p style="opacity:.8;font-size:13px">Для игры по сети хост присылает ссылку (https://…trycloudflare.com) — откройте её на телефоне. Игра подстроится под экран; режимы и сохранения те же.</p><button style="margin-top:6px;padding:10px 16px;border-radius:10px;border:0;background:#6366f1;color:#fff;font:600 14px system-ui;width:100%">Понятно</button></div>';
    m.onclick = function (e) { if (e.target === m || e.target.tagName === "BUTTON") m.remove(); }; document.body.appendChild(m);
  }
  window.__pwa = { install: function () { if (dp) { dp.prompt(); dp.userChoice.finally(function () { dp = null; }); } else help(); }, help: help, standalone: function () { return !!standalone; } };
  function addBtn() {
    if (standalone) return;
    var host = document.querySelector("#setDrawer .sd-body") || document.querySelector(".menu-foot,.foot,footer");
    var b = document.createElement("button"); b.id = "pwaBtn"; b.textContent = "📲 Установить на телефон";
    if (document.getElementById("setDrawer") && host) { var s = document.createElement("section"); s.className = "sd-sec"; s.innerHTML = "<h4>📲 Телефон</h4>"; s.appendChild(b); host.appendChild(s); }
    else { b.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:50;padding:9px 14px;border-radius:12px;border:1px solid #6366f1;background:#111a33;color:#e2e8f0;font:600 13px system-ui"; document.body.appendChild(b); }
    b.onclick = function () { window.__pwa.install(); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(addBtn, 300); }); else setTimeout(addBtn, 300);
})();
