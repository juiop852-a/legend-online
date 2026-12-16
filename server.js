const http = require("node:http");
const crypto = require("node:crypto");
const { WebSocketServer, WebSocket } = require("ws");

const PORT = Number(process.env.PORT || 10000);
const MAX_PLAYERS = 100;
const players = new Map();
const server = http.createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, online: players.size, service: "legend-online-realtime" }));
  }
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
  res.end("Aden Legend Online realtime server");
});
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 4096 });

function safeName(value) {
  const name = String(value || "冒險者").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 14);
  return name || "冒險者";
}
function snapshot() {
  return {
    type: "state",
    online: players.size,
    players: [...players.values()].map(({ id, name, x, y, joinedAt }) => ({ id, name, x, y, joinedAt }))
  };
}
function broadcast(payload, exceptId = null) {
  const data = JSON.stringify(payload);
  for (const [id, player] of players) {
    if (id !== exceptId && player.ws.readyState === WebSocket.OPEN) player.ws.send(data);
  }
}
wss.on("connection", (ws) => {
  if (players.size >= MAX_PLAYERS) {
    ws.close(1013, "伺服器人數已滿");
    return;
  }
  const id = crypto.randomUUID();
  const player = { id, name: "冒險者", x: 0, y: 0, joinedAt: Date.now(), ws, lastAction: 0, lastChat: 0 };
  players.set(id, player);
  ws.send(JSON.stringify({ type: "welcome", id, player: { id, name: player.name, x: 0, y: 0 } }));

  ws.on("message", (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (!message || typeof message.type !== "string") return;
    const now = Date.now();

    if (message.type === "join") {
      player.name = safeName(message.name);
      broadcast({ type: "notice", text: player.name + " 進入了亞丁世界。" });
      broadcast(snapshot());
      ws.send(JSON.stringify({ type: "joined", id, name: player.name }));
      return;
    }

    if (message.type === "move") {
      if (now - player.lastAction < 70) return;
      player.lastAction = now;
      const dx = Number(message.dx), dy = Number(message.dy);
      if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return;
      player.x = Math.max(-10, Math.min(10, player.x + dx));
      player.y = Math.max(-9, Math.min(9, player.y + dy));
      broadcast(snapshot());
      return;
    }

    if (message.type === "chat") {
      if (now - player.lastChat < 650) return;
      player.lastChat = now;
      const text = String(message.text || "").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 120);
      if (!text) return;
      broadcast({ type: "chat", id, name: player.name, text, at: now });
    }
  });

  ws.on("close", () => {
    players.delete(id);
    broadcast({ type: "notice", text: player.name + " 離開了亞丁世界。" });
    broadcast(snapshot());
  });
  ws.on("error", () => {});
  ws.send(JSON.stringify(snapshot()));
});

setInterval(() => {
  const now = Date.now();
  for (const player of players.values()) {
    if (player.ws.readyState === WebSocket.OPEN && now - player.lastPing > 25000) {
      player.lastPing = now;
      player.ws.ping();
    }
  }
}, 15000);

server.listen(PORT, "0.0.0.0", () => {
  console.log("Legend Online realtime server listening on " + PORT);
});
