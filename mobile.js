// Подстройка под телефон: на узком экране по умолчанию небольшое поле (14×14), а не оригинальное 32×28.
(function () {
  if (!window.matchMedia || !matchMedia("(max-width:900px)").matches) return;
  function $(id) { return document.getElementById(id); }
  function go() {
    try {
      var ls = $("levelSelect"); if (!ls) return;
      var play = new URLSearchParams(location.search).get("play");
      if ((ls.value === "1" || ls.value === "3") && !(window.run && run.on)) {
        ls.value = "2";
        if (typeof renderLevelTiles === "function") renderLevelTiles();
        if (typeof renderMenu === "function") renderMenu();
        if (play !== "run" && $("newGameBtn") && !(window.coop && coop.mode)) $("newGameBtn").click();
      }
      var n = document.querySelector('[data-pane="grid"] .ng-note');
      if (n && !n.dataset.mob) { n.dataset.mob = 1; n.innerHTML += ' <b>📱 На телефоне удобнее Ур. 2 (14×14) или Ур. 3 (20×20).</b>'; }
    } catch (e) { console.error(e); }
  }
  // переключатель «прокрутка / выделение»: на поле палец выделяет слова, поэтому для прокрутки страницы поверх поля есть режим ✋
  var scrollMode = false, btn = document.createElement("button"), st = document.createElement("style");
  st.textContent = "#scrollTgl{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:61;padding:10px 14px;white-space:nowrap;border-radius:24px;border:1px solid #6366f1;background:#111a33ee;color:#e2e8f0;font:700 14px system-ui;box-shadow:0 4px 14px #0007}#scrollTgl.on{background:#4338ca}body.scrollmode #gridContainer{touch-action:pan-x pan-y!important}";
  document.head.appendChild(st);
  function upd() { btn.className = scrollMode ? "on" : ""; btn.textContent = scrollMode ? "✋ Прокрутка" : "✏️ Выделение"; document.body.classList.toggle("scrollmode", scrollMode); }
  btn.id = "scrollTgl"; btn.onclick = function () { scrollMode = !scrollMode; upd(); }; upd(); document.body.appendChild(btn);
  var gc = $("gridContainer");
  if (gc) gc.addEventListener("pointerdown", function (e) { if (scrollMode && e.pointerType === "touch") e.stopImmediatePropagation(); }, true);
  setInterval(function () { btn.style.display = (document.querySelector(".modal-backdrop.open") || ($("setDrawer") && $("setDrawer").classList.contains("open"))) ? "none" : ""; }, 400);
  setTimeout(go, 400);
})();
