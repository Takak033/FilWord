/* Боссы и противники — дополнение к RPG (shop.js). Только забег для одного игрока, RPG включён.
   • Обычный уровень: у поля есть «страж» — его ХП равно цели раунда, слова наносят урон.
   • Элита (уровни 3, 8, 13…): 2 поля подряд, слабые удары.
   • Босс (уровни 5, 10, 15…): 2–4 поля. Зачистка поля (все слова) наносит боссу удар, поле меняется на новое.
     Босс замахивается раз в несколько секунд: найдите любое слово за время замаха — парирование. Иначе урон по вам (щит блокирует).
   Новые вещи «под режим»: зелье, бомба, ярость, зеркало, меч, доспех, клык, руна, шлем. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  if (!window.__rpg || !$("boardCol")) return;
  var RP = window.__rpg;
  var B = null;           // текущая схватка
  var E = null;           // страж обычного уровня

  var BOSSES = [
    { id: "golem", ico: "🗿", name: "Каменный голем", about: "Бьёт редко, но больно", atk: [["strike", 1.3, "Сокрушающий удар"], ["curse", [3, 10, 11], "Землетрясение"]] },
    { id: "hydra", ico: "🐍", name: "Болотная гидра", about: "Три головы — три укуса", atk: [["strike", 0.8, "Укус"], ["strike", 0.8, "Укус"], ["curse", [0, 7, 9], "Ядовитый туман"]] },
    { id: "frost", ico: "❄️", name: "Ледяной король", about: "Замораживает поле", atk: [["curse", [1, 9, 5], "Ледяное дыхание"], ["strike", 1, "Ледяной шип"]] },
    { id: "vamp", ico: "🧛", name: "Вампир-архивариус", about: "Крадёт очки и лечится", atk: [["drain", 0, "Кража очков"], ["heal", 0, "Поглощение"], ["strike", 0.9, "Клыки"]] },
    { id: "wyrm", ico: "🐲", name: "Огненный змей", about: "Жжёт сильнее всех", atk: [["strike", 1.4, "Пламя"], ["curse", [12, 13, 11], "Огненный шторм"], ["strike", 1.4, "Пламя"]] },
    { id: "lich", ico: "💀", name: "Бессмертный лич", about: "Путает буквы и воскрешает силы", atk: [["curse", [2, 6, 4], "Проклятие"], ["drain", 0, "Кража очков"], ["heal", 0, "Воскрешение"], ["strike", 1.1, "Касание смерти"]] }
  ];
  var ELITES = [["🐺", "Матёрый волк"], ["🦂", "Каменный скорпион"], ["🦅", "Гарпия"], ["🕷️", "Паук-ткач"], ["🐗", "Вепрь-великан"]];

  function active() { return !!(RP.R().on && window.run && run.on && GM === "run" && !(window.coop && coop.mode)); }
  function mods() { return RP.mods(); }
  function kOf(L) { return Math.max(1, Math.floor(L / 5)); }
  function maxHpP() { return Math.round(100 + 8 * RP.R().lvl + mods().hp); }
  function running() { return B && !B.over && !B.lock && !state.roundOver && !document.querySelector(".modal-backdrop.open"); }

  // ---------- интерфейс ----------
  var bar = document.createElement("div"); bar.id = "bossBar";
  var hud = document.querySelector("#boardCol .round-hud");
  if (hud && hud.parentNode) hud.parentNode.insertBefore(bar, hud.nextSibling); else $("boardCol").insertBefore(bar, $("boardCol").firstChild);
  var flash = document.createElement("div"); flash.id = "hitFlash"; document.body.appendChild(flash);
  var st = document.createElement("style");
  st.textContent = "#bossBar{display:none;flex-shrink:0;gap:8px;padding:8px 12px;border-radius:12px;border:1px solid #7f1d1d;background:linear-gradient(135deg,#1c0b12,#2a1020);color:#fecaca;font:600 12.5px system-ui;flex-direction:column}" +
    "#bossBar .bb-row{display:flex;align-items:center;gap:10px}#bossBar .bb-ico{font-size:28px;line-height:1}#bossBar .bb-main{flex:1;min-width:0}#bossBar .bb-t{display:flex;justify-content:space-between;gap:8px;font-size:12px}" +
    "#bossBar .hp{position:relative;height:14px;border-radius:8px;background:#0b0710;overflow:hidden;border:1px solid #450a0a;margin-top:3px}#bossBar .hp i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#dc2626,#f97316);transition:width .25s}" +
    "#bossBar .hp.p i{background:linear-gradient(90deg,#16a34a,#4ade80)}#bossBar .hp b{position:absolute;inset:0;text-align:center;font-size:10px;line-height:13px;color:#fff;text-shadow:0 1px 2px #000}" +
    "#bossBar .tele{background:#7f1d1d;border:1px solid #f87171;border-radius:8px;padding:4px 8px;text-align:center;animation:bbp .5s infinite alternate}@keyframes bbp{to{background:#b91c1c}}" +
    "#bossBar .stg{display:flex;gap:4px;margin-top:3px}#bossBar .stg span{width:18px;height:6px;border-radius:3px;background:#3f1d2b}#bossBar .stg span.on{background:#f97316}#bossBar .stg span.cur{background:#fde047}" +
    "#bossBar.mob{border-color:#334155;background:#0f172a;color:#cbd5e1}#bossBar.mob .hp i{background:linear-gradient(90deg,#6366f1,#38bdf8)}" +
    "#hitFlash{position:fixed;inset:0;pointer-events:none;z-index:300;background:radial-gradient(circle,transparent 40%,#dc2626 130%);opacity:0;transition:opacity .35s}#hitFlash.on{opacity:.55;transition:none}" +
    ".bb-fl{position:fixed;z-index:310;font:800 20px system-ui;pointer-events:none;animation:bbf 1s ease-out forwards;text-shadow:0 2px 6px #000}@keyframes bbf{to{transform:translateY(-46px);opacity:0}}";
  document.head.appendChild(st);
  function float(t, col) {
    var r = bar.getBoundingClientRect(), e = document.createElement("div"); e.className = "bb-fl"; e.textContent = t; e.style.color = col || "#fde047";
    e.style.left = (r.left + 30 + Math.random() * Math.max(40, r.width - 120)) + "px"; e.style.top = (r.top + 8) + "px"; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 1000);
  }
  var last = "";
  function render() {
    var html = "", cls = "";
    if (B && active()) {
      var pct = Math.max(0, B.hp / B.max * 100), pp = Math.max(0, B.php / B.pmax * 100);
      var stg = ""; for (var i = 1; i <= B.stages; i++) stg += '<span class="' + (i < B.stage ? "on" : i === B.stage ? "cur" : "") + '"></span>';
      var tl = B.tele ? '<div class="tele">⚔️ ' + B.tele.atk[2] + '! Найдите любое слово, чтобы парировать (' + Math.max(0, B.tele.left).toFixed(1) + ' с)' + (run.shield ? ' · или щит 🛡️×' + run.shield : "") + '</div>' : "";
      html = '<div class="bb-row"><div class="bb-ico">' + B.ico + '</div><div class="bb-main"><div class="bb-t"><b>' + B.name + (B.elite ? " · элита" : "") + (B.rage ? " 🔥 ярость" : "") + (B.pf >= 0.25 ? " · 🩹 ослаблен" : B.pf <= -0.25 ? " · 💪 усилен" : "") + '</b><span>поле ' + B.stage + '/' + B.stages + ' · зачистка = удар</span></div>' +
        '<div class="hp"><i style="width:' + pct + '%"></i><b>' + Math.max(0, Math.round(B.hp)) + ' / ' + B.max + '</b></div><div class="stg">' + stg + '</div></div></div>' +
        '<div class="bb-row"><div class="bb-ico" style="font-size:20px">❤️</div><div class="bb-main"><div class="hp p"><i style="width:' + pp + '%"></i><b>' + Math.max(0, Math.round(B.php)) + ' / ' + B.pmax + '</b></div></div></div>' + tl;
    } else if (E && active() && !state.roundOver) {
      var left = Math.max(0, state.target - roundScore(false)); cls = "mob";
      html = '<div class="bb-row"><div class="bb-ico" style="font-size:22px">' + E.ico + '</div><div class="bb-main"><div class="bb-t"><b>' + E.name + '</b><span>' + (left ? "осталось урона: " + left : "☠️ повержен — завершите раунд") + '</span></div><div class="hp"><i style="width:' + Math.max(0, left / E.max * 100) + '%"></i><b>' + left + ' / ' + E.max + '</b></div></div></div>';
    }
    var key = cls + html; if (key === last) return; last = key;
    bar.className = cls; bar.style.display = html ? "flex" : "none"; bar.innerHTML = html;
  }

  // ---------- схватка ----------
  function startEncounter() {
    var L = run.level, k = kOf(L), type = L % 5 === 0 ? "boss" : (L >= 3 && L % 5 === 3 ? "elite" : null);
    B = null; E = null;
    if (!type) {
      var c = (state.activeCategories && state.activeCategories[0]) || "other", th = (window.THEMES && THEMES[c]) || ["", "", "👾"];
      E = { ico: th[2] || "👾", name: "Страж поля", max: Math.max(10, state.target) }; return;
    }
    var def = type === "boss" ? BOSSES[(k - 1) % BOSSES.length] : { id: "elite", ico: ELITES[(k - 1) % ELITES.length][0], name: ELITES[(k - 1) % ELITES.length][1], atk: [["strike", 0.6, "Укус"]] };
    var S = type === "boss" ? Math.min(4, 2 + Math.floor((k - 1) / 2)) : 2;
    var max = Math.round(state.target * 0.9 * S * (type === "boss" ? 1 + 0.1 * (k - 1) : 0.7) / 10) * 10;
    max = Math.round(max * (1 - 0.15 * clamp(run._perf || 0, -1, 1)) / 10) * 10;
    B = { def: def, id: def.id, ico: def.ico, name: def.name, elite: type === "elite", level: L, k: k, max: max, hp: max, stages: S, stage: 1, quota: max / S, dealt: 0,
      pf: clamp(run._perf || 0, -1, 1), pmax: maxHpP(), php: maxHpP(), t: 12, tele: null, rage: false, lock: false, over: false, won: false, rageW: 0, mirror: false, loading: false, kills: 0 };
    toast((type === "boss" ? "👹 БОСС: " : "⚔️ Элита: ") + B.name + " — " + S + " " + (S < 5 ? "поля" : "полей") + ". Зачистите поле — босс получит удар!");
    try { rlog(def.ico + " " + B.name + " · ХП " + max + " · полей " + S); } catch (e) {}
  }
  // «форма» игрока: чем чище и быстрее проходите, тем слабее босс (pf от −1 до +1); медленно и не до конца — сильнее
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function perfScore(res) {           // оценка прошедшего раунда/поля
    var used = res.seconds / Math.max(1, (res.seconds + res.left)), s = used < 0.4 ? 1 : used < 0.6 ? 0.5 : used < 0.8 ? 0 : used < 0.95 ? -0.5 : -1;
    if (!res.full) s *= 0.4;
    return clamp(s, -1, 1);
  }
  function pfDmg() { return B ? 1 - 0.25 * B.pf : 1; }          // множитель урона босса по вам
  function interval() { return Math.max(13, 30 - B.k) * (B.rage ? 0.7 : 1) * (B.elite ? 1.4 : 1) * (1 + 0.2 * B.pf); }
  function toast(t) { try { showToast(t); } catch (e) {} }
  function dealBoss(n, why, col) {
    if (!B || B.over) return;
    n = Math.max(0, Math.round(n)); if (!n) return; B.hp = Math.max(0, B.hp - n); float("−" + n, col);
    if (!B.rage && B.hp <= B.max * 0.35 && B.hp > 0 && !B.elite) { B.rage = true; toast("🔥 " + B.name + " в ярости! Атаки чаще и сильнее"); }
    if (B.hp <= 0) victory();
  }
  function hurt(n) {
    var m = mods(); n = Math.max(1, Math.round(n * (1 - m.def))); B.php = Math.max(0, B.php - n); float("−" + n + " ❤️", "#f87171");
    flash.classList.add("on"); setTimeout(function () { flash.classList.remove("on"); }, 80); try { tone(120, 0.25, 0, "sawtooth", 0.08); } catch (e) {}
    if (B.php <= 0) defeat();
  }
  function resolve(a) {
    var kind = a[0], L = B.level;
    if (B.mirror) { B.mirror = false; var back = Math.round((6 + 1.4 * L) * 2.2); dealBoss(back, "отражение", "#a5b4fc"); toast("🪞 Атака отражена! Босс получает " + back); return; }
    if (kind === "strike") {
      if (run.shield > 0) { run.shield--; toast("🛡️ Щит принял удар"); try { renderRunHud(); renderBoosters(); } catch (e) {} return; }
      hurt((5 + 1.4 * L) * a[1] * (B.rage ? 1.25 : 1) * pfDmg());
    } else if (kind === "curse") {
      var arr = a[1]; try { doCompl(arr[Math.floor(Math.random() * arr.length)]); } catch (e) {}
    } else if (kind === "drain") {
      if (run.shield > 0) { run.shield--; toast("🛡️ Щит остановил кражу"); return; }
      var v = Math.max(40, Math.round(run.pts * 0.12 * pfDmg())); try { addPts(-Math.min(v, run.pts), "🧛 кража"); } catch (e) {} float("−" + v + " 💎", "#c084fc");
    } else if (kind === "heal") {
      var h = Math.round(B.max * 0.06); B.hp = Math.min(B.max, B.hp + h); float("+" + h + " босс лечится", "#86efac"); toast("💚 " + B.name + " восстанавливает " + h + " ХП");
    }
  }
  function parry() {
    B.tele = null; B.t = interval() * 0.6; toast("⚔️ Парирование! Контрудар"); dealBoss(B.quota * 0.06 * mods().dmg, "парирование", "#7dd3fc");
    try { tone(880, 0.08, 0, "square", 0.05); } catch (e) {}
  }
  function tick() {
    try {
      if (B && !active()) { B = null; E = null; }
      if (B && running()) {
        var dt = 0.25;
        if (B.tele) { B.tele.left -= dt; if (B.tele.left <= 0) { var a = B.tele.atk; B.tele = null; B.t = interval(); resolve(a); } }
        else { B.t -= dt; if (B.t <= 0) { var atks = B.def.atk; B.tele = { atk: atks[(B.n || 0) % atks.length], left: 3 + mods().parry }; B.n = (B.n || 0) + 1; } }
      }
      render();
    } catch (e) { console.error(e); }
  }
  setInterval(tick, 250);

  function stageClear() {
    B.lock = true; B.tele = null;
    var rest = B.stage >= B.stages ? B.hp : Math.max(0, B.quota - B.dealt) + B.quota * 0.1 * mods().dmg;
    toast("💥 Зачистка поля " + B.stage + "! " + B.name + " получает " + Math.round(rest) + " урона");
    try { fanfare(); } catch (e) {}
    dealBoss(rest, "зачистка", "#fde047");
    if (B.over) return;
    var heal = Math.round(B.pmax * 0.2); B.php = Math.min(B.pmax, B.php + heal); float("+" + heal + " ❤️", "#4ade80");
    var sc = perfScore(calcRound("manual")), old = B.pf; B.pf = clamp(0.4 * B.pf + 0.6 * sc * 1.0 + (sc > 0 ? 0.1 : 0), -1, 1);
    var adj = Math.round(B.quota * 0.14 * (B.pf - old));
    if (B.hp > 0 && adj) { adj = clamp(adj, -B.max * 0.2, B.hp * 0.5); B.hp -= adj; B.max = Math.max(B.hp, B.max - adj); B.quota = B.max / B.stages; }
    if (adj > 0) toast("🩹 Зачистили быстро — " + B.name + " слабеет (−" + adj + " ХП, удары мягче)"); else if (adj < 0) toast("💪 Зачистка затянулась — " + B.name + " крепчает (+" + (-adj) + " ХП, удары сильнее)");
    B.stage++; B.dealt = 0; B.loading = true;
    setTimeout(function () {
      if (!B || B.over) return;
      toast("🌀 Поле меняется! " + B.name + ": поле " + B.stage + "/" + B.stages);
      window.startRunLevel(run.level);   // новое поле того же уровня
    }, 1500);
  }
  function victory() {
    if (!B || B.over) return; B.over = true; B.won = true; B.tele = null;
    var k = B.k, pts = Math.round(B.max * 0.35), gold = B.elite ? 15 + 8 * k : 40 + 20 * k, xp = B.elite ? 25 + 8 * k : 60 + 15 * k;
    var loot = lootRoll(B.elite, B.k);
    try { addPts(pts, "🏆 победа: " + B.name); RP.addGold(gold); RP.gainXp(xp, true); if (loot) RP.give(loot, 1); } catch (e) { console.error(e); }
    var d = loot && RP.ITEMS[loot];
    B.msg = "🏆 " + B.name + " повержен! +" + pts + " 💎, +" + gold + " 🪙, +" + xp + " опыта" + (d ? ", добыча: " + d.ico + " " + d.name : "");
    toast(B.msg);
    state.target = 0;
    setTimeout(function () { try { var res = finalizeRound("manual"); showRoundResult(res); var n = $("rrNote"); if (n) n.textContent = B.msg; } catch (e) { console.error(e); } }, 900);
  }
  function defeat() {
    if (!B || B.over) return; B.over = true; B.tele = null; toast("💀 Вы пали в бою с «" + B.name + "»");
    setTimeout(function () { try { var res = finalizeRound("timeout"); showRoundResult(res); $("rrTitle").textContent = "💀 Вы пали в бою"; $("rrNote").textContent = "Босс: " + Math.round(B.hp) + " / " + B.max + " ХП. Забег заканчивается — очки превратятся в золото."; } catch (e) { console.error(e); } }, 700);
  }
  function lootRoll(elite, k0) {
    var k = k0 || (B && B.k) || 5, w = elite ? [60, 35, 5, 0] : k <= 2 ? [10, 55, 30, 5] : [0, 35, 45, 20], r = Math.random() * 100, t = 0, tier = ["common", "rare", "epic", "legend"];
    for (var i = 0; i < 4; i++) { t += w[i]; if (r < t) { tier = tier[i]; break; } } if (typeof tier !== "string") tier = "rare";
    var pool = RP.ALL.filter(function (id) { return RP.ITEMS[id].tier === tier; }), bossy = pool.filter(function (id) { return RP.ITEMS[id].boss; });
    if (bossy.length && Math.random() < 0.5) pool = bossy;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  // ---------- подключение к игре ----------
  function wrap(name, after, before) {
    var o = window[name]; if (typeof o !== "function") return;
    window[name] = function () {
      if (before) { try { if (before.apply(this, arguments) === "skip") return; } catch (e) { console.error(e); } }
      var r = o.apply(this, arguments);
      if (after) { try { after.apply(this, arguments); } catch (e) { console.error(e); } }
      return r;
    };
  }
  wrap("startRun", null, function () { B = null; E = null; if (window.run) run._perf = 0; });
  wrap("finalizeRound", function () {
    if (!active() || B || !state.lastResult || state._perfFor === run.level + ":" + state.words.join("").length) return;
    state._perfFor = run.level + ":" + state.words.join("").length; var r = state.lastResult, sc = perfScore(r); if (!r.met) sc = -1;
    run._perf = clamp(0.5 * (run._perf || 0) + 0.7 * sc, -1, 1);
    if (Math.abs(sc) >= 0.5) toast(sc > 0 ? "🩹 Быстрое прохождение: следующие боссы будут слабее" : "💪 Медленно: следующие боссы будут сильнее");
  });
  wrap("startRunLevel", function () {
    if (!active()) { B = null; E = null; render(); return; }
    if (B && B.loading && B.level === run.level) { B.loading = false; B.lock = false; B.dealt = 0; B.t = 10; B.tele = null; state.target = Math.max(10, Math.round(B.quota)); render(); return; }
    startEncounter(); render();
  });
  wrap("runWordFound", function (w) {
    if (!B || B.over || B.lock || !active()) return;
    var m = mods(), pot = state.potential || 1, base = (window.wordBase ? wordBase(w) : 10);
    var chip = B.quota * 0.6 * (base / pot) * m.dmg * (1 + 0.08 * Math.max(0, (run.combo || 1) - 1)) * (B.rageW > 0 ? 2 : 1);
    if (B.rageW > 0) B.rageW--;
    chip = Math.min(chip, B.quota * 0.92 - B.dealt); if (chip > 0) { B.dealt += chip; dealBoss(chip, "слово"); }
    if (m.vamp && !B.over) { B.php = Math.min(B.pmax, B.php + m.vamp); float("+" + m.vamp + " ❤️", "#4ade80"); }
    if (B.tele && !B.over) parry();
  });
  // зачистка поля вместо обычного завершения раунда
  (function () {
    var o = window.checkWinCondition; if (typeof o !== "function") return;
    window.checkWinCondition = function () {
      if (B && !B.over && !B.lock && active() && !state.roundOver && state.words.length && Object.keys(state.found).length === state.words.length) { stageClear(); return; }
      return o.apply(this, arguments);
    };
  })();
  (function () {
    var o = window.calcRound; if (typeof o !== "function") return;
    window.calcRound = function () {
      var res = o.apply(this, arguments);
      if (B && active()) { res.met = !!B.won; res.target = B.won ? "босс повержен ✓" : "босс жив ✗"; if (B.won) res.stars = Math.max(res.stars, 2); else res.stars = 0; }
      return res;
    };
  })();
  wrap("updateFinishBtn", function () { var b = $("finishRoundBtn"); if (b && B && active() && !state.roundOver) b.style.display = "none"; });

  // ---------- вещи под бои ----------
  function inFight(msg) { if (B && !B.over && active()) return true; try { showToast(msg || "Это работает только в бою с боссом или элитой"); } catch (e) {} return false; }
  function C2(id, ico, name, desc, tier, price, use) { RP.C(id, ico, name, desc, tier, price, use); RP.ITEMS[id].boss = true; if (RP.ALL.indexOf(id) < 0) RP.ALL.push(id); }
  function P2(id, ico, name, desc, tier, price, slot, m) { RP.P(id, ico, name, desc, tier, price, slot, m); RP.ITEMS[id].boss = true; if (RP.ALL.indexOf(id) < 0) RP.ALL.push(id); }
  C2("c_potion", "🧪", "Зелье лечения", "Бой: +35% здоровья", "common", 70, function () { if (!inFight()) return false; var h = Math.round(B.pmax * 0.35); B.php = Math.min(B.pmax, B.php + h); float("+" + h + " ❤️", "#4ade80"); return true; });
  C2("c_bomb", "💣", "Бомба", "Бой: 12% здоровья босса", "rare", 140, function () { if (!inFight()) return false; dealBoss(B.max * 0.12, "бомба", "#fb923c"); return true; });
  C2("c_rage", "😡", "Эликсир ярости", "Бой: следующие 5 слов бьют ×2", "rare", 120, function () { if (!inFight()) return false; B.rageW = 5; toast("😡 5 слов бьют вдвое сильнее"); return true; });
  C2("c_mirror", "🪞", "Зеркало отражения", "Бой: следующая атака босса отразится на него ×2", "epic", 210, function () { if (!inFight()) return false; B.mirror = true; toast("🪞 Следующая атака отразится"); return true; });
  C2("c_stun", "🌀", "Оглушение", "Бой: сбрасывает замах босса и откладывает его атаку на 15 с", "rare", 110, function () { if (!inFight()) return false; B.tele = null; B.t = Math.max(B.t, 15); toast("🌀 Босс оглушён"); return true; });
  P2("p_sword", "🗡️", "Меч охотника на боссов", "Урон по боссам +25%", "rare", 230, "hand", { dmg: 1.25 });
  P2("p_plate", "🛡️", "Латный доспех", "+40 ❤️ и −15% урона от боссов", "epic", 300, "body", { hp: 40, def: 0.15 });
  P2("p_fang", "🧛", "Клык вампира", "+3 ❤️ за каждое слово в бою", "epic", 280, "amulet", { vamp: 3 });
  P2("p_rune", "🔰", "Руна парирования", "Окно парирования +2 с", "rare", 210, "ring", { parry: 2 });
  P2("p_brave", "⛑️", "Шлем храбреца", "+25 ❤️ и урон по боссам +10%", "common", 150, "head", { hp: 25, dmg: 1.1 });
  P2("p_titan", "🔱", "Доспех титана", "+80 ❤️, −25% урона, урон по боссам +20%", "legend", 640, "body", { hp: 80, def: 0.25, dmg: 1.2 });

  window.__boss = { B: function () { return B; }, E: function () { return E; }, dealBoss: dealBoss, hurt: hurt, victory: victory, defeat: defeat, tick: tick, resolve: resolve, BOSSES: BOSSES, stageClear: stageClear, render: render, parry: parry, loot: lootRoll };
})();
