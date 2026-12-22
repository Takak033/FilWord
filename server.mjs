// Филворд PRO — собственный сервер. Один процесс делает всё:
//   • раздаёт игру (public/index.html) по любому пути — 404 невозможен;
//   • держит комнаты для битвы 1×1 на /ws;
//   • сам поднимает публичную ссылку (cloudflared), если он установлен,
//     и отдаёт её игре через /api/info — ссылка для друга всегда правильная.
//
// Запуск:  node server.mjs        (или двойной клик по «Запуск.bat»)
// Переменные: PORT (по умолчанию 8080), PUBLIC_URL (если сервер уже в интернете: Render, VPS и т.п.)
import http from "node:http";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "./vendor/ws/wrapper.mjs";
import { handleMessage, detach } from "./netlify/server/rooms.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT) || 8080;

const RATING_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "ratings.json");
let ratings = {}; try { ratings = JSON.parse(readFileSync(RATING_FILE, "utf8")); } catch {}

let publicUrl = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + process.env.RAILWAY_PUBLIC_DOMAIN : "") || (process.env.FLY_APP_NAME ? "https://" + process.env.FLY_APP_NAME + ".fly.dev" : "")).replace(/\/+$/, "");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  // Рейтинг игроков (хранится у хоста в ratings.json, чтобы гость не терял его при смене адреса)
  if (url.pathname === "/api/rating") {
    const key = (n) => String(n || "").trim().toLowerCase().slice(0, 40);
    if (req.method === "POST") {
      let raw = ""; for await (const ch of req) { raw += ch; if (raw.length > 4000) break; }
      try {
        const j = JSON.parse(raw), k = key(j.nick), r = j.rec || {};
        if (k && [r.r, r.w, r.l, r.d].every((x) => Number.isFinite(x))) { ratings[k] = { r: r.r | 0, w: r.w | 0, l: r.l | 0, d: r.d | 0 }; try { writeFileSync(RATING_FILE, JSON.stringify(ratings)); } catch {} }
      } catch {}
      res.writeHead(200, { "content-type": "application/json" }); res.end('{"ok":true}'); return;
    }
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ rec: ratings[key(url.searchParams.get("nick"))] || null })); return;
  }

  if (url.pathname === "/api/info") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ ok: true, service: "filword-rooms", publicUrl: publicUrl || null }));
    return;
  }

  // Панель разработчика (dev.js) отдаётся только самому хосту на этом компьютере, не по ссылке из интернета
  if (url.pathname === "/dev.js") {
    const h = String(req.headers.host || "").replace(/:\d+$/, "").toLowerCase();
    const local = h === "localhost" || h === "127.0.0.1" || h === "[::1]";
    const viaTunnel = req.headers["cf-ray"] || req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"];
    if (!local || viaTunnel) { res.writeHead(404, { "content-type": "text/plain" }); res.end("not found"); return; }
  }

  // Статические файлы; всё неизвестное отдаёт игру (так любые старые/кривые ссылки тоже работают)
  let rel = decodeURIComponent(url.pathname);
  let file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) file = path.join(PUBLIC_DIR, "index.html");
  let body;
  try {
    body = await readFile(file);
  } catch {
    file = path.join(PUBLIC_DIR, "index.html");
    try { body = await readFile(file); } catch {
      res.writeHead(500); res.end("index.html не найден в папке public"); return;
    }
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    "content-type": MIME[ext] || "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(body);
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 600 * 1024 });

server.on("upgrade", (req, socket, head) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname !== "/ws") { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws));
});

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  ws.on("message", (data, isBinary) => {
    if (isBinary) return;
    handleMessage(ws, data.toString());
  });
  ws.on("close", () => detach(ws, false));
  ws.on("error", () => {});
});

// Выкидываем «мёртвые» соединения (ушёл Wi-Fi, закрыл ноутбук)
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false;
    try { ws.ping(); } catch {}
  }
}, 30000);

function lanAddresses() {
  const out = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const i of list || []) if (i.family === "IPv4" && !i.internal) out.push(i.address);
  }
  return out;
}

function startTunnel() {
  let child;
  try {
    child = spawn("cloudflared", ["tunnel", "--url", `http://localhost:${PORT}`, "--no-autoupdate"], { stdio: ["ignore", "pipe", "pipe"] });
  } catch { return false; }
  let found = false;
  const onData = (buf) => {
    const m = buf.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (m && !found) {
      found = true;
      publicUrl = m[0];
      console.log("\n  ✅ Публичная ссылка (она автоматически попадёт в приглашения):");
      console.log("     " + publicUrl + "\n");
    }
  };
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);
  child.on("error", () => {
    console.log("  ℹ️  cloudflared не найден — друг сможет зайти только из вашей локальной сети.");
    console.log("     Для игры через интернет установите его: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/");
    console.log("     (или задайте PUBLIC_URL, если сервер уже выложен в интернет)\n");
  });
  child.on("exit", () => { if (found) { publicUrl = (process.env.PUBLIC_URL || "").replace(/\/+$/, ""); console.log("  ⚠️  Туннель остановился."); } });
  process.on("exit", () => { try { child.kill(); } catch {} });
  return true;
}

server.listen(PORT, "0.0.0.0", () => {
  console.log("\n==========================================");
  console.log("        ФИЛВОРД PRO — сервер запущен");
  console.log("==========================================");
  console.log(`  На этом компьютере:  http://localhost:${PORT}/`);
  for (const ip of lanAddresses()) console.log(`  В вашей Wi-Fi сети:  http://${ip}:${PORT}/`);
  if (publicUrl) console.log(`  Публичный адрес:     ${publicUrl}/`);
  else startTunnel();
  console.log("\n  Не закрывайте это окно, пока играете.\n");
});
