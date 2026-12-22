/* lobby.js — хост онлайн-комнаты ждёт второго игрока на экране ожидания, а не на игровом поле */
(function () {
  "use strict";
  function $(i) { return document.getElementById(i); }
  var done = false, el = document.createElement("div"); el.id = "waitGate";
  var st = document.createElement("style");
  st.textContent = "#waitGate{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;background:rgba(7,11,24,.94);backdrop-filter:blur(6px);color:#e2e8f0;font-family:system-ui,sans-serif;padding:16px}#waitGate .wg{max-width:520px;width:100%;text-align:center;padding:28px 24px;border-radius:18px;background:#111a33;border:1px solid #334155;box-shadow:0 16px 60px rgba(0,0,0,.6)}#waitGate h2{margin:0 0 6px;font-size:24px}#waitGate .sp{font-size:44px;display:block;animation:wgs 1.6s ease-in-out infinite}@keyframes wgs{50%{transform:scale(1.15) rotate(10deg)}}#waitGate .cd{font:800 34px ui-monospace,Consolas,monospace;letter-spacing:6px;color:#facc15;margin:10px 0}#waitGate input{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #475569;background:#0b1224;color:#e2e8f0;font-size:13px;margin:6px 0}#waitGate button{cursor:pointer;border:0;border-radius:10px;padding:10px 16px;font:700 14px system-ui;margin:4px}#waitGate .go{background:#22c55e;color:#04210f}#waitGate .x{background:#334155;color:#cbd5e1}#waitGate small{display:block;color:#94a3b8;margin-top:8px;line-height:1.4}";
  document.head.appendChild(st); document.body.appendChild(el);
  el.innerHTML = '<div class="wg"><span class="sp">⏳</span><h2 id="wgTitle">Ждём второго игрока</h2><div style="color:#94a3b8;font-size:14px" id="wgMode"></div><div class="cd" id="wgCode">…</div><input id="wgLink" readonly><div><button class="go" id="wgCopy">📋 Скопировать ссылку</button><button class="x" id="wgCancel">Выйти из комнаты</button></div><small>Игра начнётся сама, как только друг откроет ссылку и нажмёт «Играть». Не закрывайте окно сервера.</small></div>';
  function link() { try { return coop.roomId ? buildShareUrl(coop.roomId) : ""; } catch (e) { return ""; } }
  function want() { return typeof coop !== "undefined" && coop.mode === "net" && coop.isHost && !done && (coop.netWanted || (typeof netWant !== "undefined" && netWant)); }
  function tick() {
    if (typeof coop === "undefined") return;
    if (!coop.mode) { done = false; }
    if (coop.mode === "net" && coop.oppOnline) done = true;
    var show = want() && !coop.oppOnline;
    el.style.display = show ? "flex" : "none"; if (!show) return;
    $("wgCode").textContent = coop.roomId || "…";
    var l = link(); if ($("wgLink").value !== l) $("wgLink").value = l;
    var m = (typeof netWant !== "undefined" && netWant && netWant.mode) || (typeof GM !== "undefined" && GM);
    $("wgMode").textContent = m === "team" ? "🤝 Кооп-уровни" : "⚔️ Битва 1×1";
  }
  setInterval(tick, 400);
  $("wgCopy").onclick = function () {
    var l = $("wgLink").value, b = $("wgCopy");
    function ok() { b.textContent = "✅ Скопировано"; setTimeout(function () { b.textContent = "📋 Скопировать ссылку"; }, 1500); }
    try { navigator.clipboard.writeText(l).then(ok, function () { $("wgLink").select(); document.execCommand("copy"); ok(); }); } catch (e) { $("wgLink").select(); try { document.execCommand("copy"); ok(); } catch (x) {} }
  };
  $("wgCancel").onclick = function () { try { leaveLocal(); leaveNet(); } catch (e) {} try { netWant = null; } catch (e) {} done = false; el.style.display = "none"; };
})();
