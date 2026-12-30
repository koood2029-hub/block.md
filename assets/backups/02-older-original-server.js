#!/usr/bin/env node
/**
 * Build X — Zero-Dependency Localhost Multiplayer Relay Server
 * Usage: node server.js [port]
 * Serves "Build X.html" and relays room state over HTTP + Server-Sent Events (SSE).
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = parseInt(process.argv[2] || process.env.PORT || "8080", 10);
const HTML_FILE = path.join(__dirname, "Build X.html");

/** @type {Map<string, { clients: Map<string, { res: http.ServerResponse, name: string, role: string, state: any }> }>} */
const rooms = new Map();

function getRoom(code) {
  const key = String(code || "BUILDX").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16) || "BUILDX";
  let room = rooms.get(key);
  if (!room) {
    room = { clients: new Map() };
    rooms.set(key, room);
  }
  return { key, room };
}

function sendSSE(res, payload) {
  try {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  } catch (_) {}
}

function broadcast(room, payload, excludeId) {
  for (const [id, c] of room.clients) {
    if (id !== excludeId) sendSSE(c.res, payload);
  }
}

function setCORS(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    let bytes = 0;
    const LIMIT = 4 * 1024 * 1024; // 4 MB max for large worlds with many edits
    req.on("data", chunk => {
      bytes += chunk.length;
      if (bytes > LIMIT) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCORS(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  let parsed;
  try {
    parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  } catch (_) {
    res.writeHead(400);
    res.end("Bad request");
    return;
  }

  const pathname = parsed.pathname;

  if (pathname === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname === "/api/ping") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: [...rooms.values()].reduce((a, r) => a + r.clients.size, 0) }));
    return;
  }

  // SSE event stream for a player joining a room
  if (pathname === "/api/events" && req.method === "GET") {
    const roomCode = parsed.searchParams.get("room") || "BUILDX";
    const id = String(parsed.searchParams.get("id") || "").slice(0, 48);
    const name = String(parsed.searchParams.get("name") || "Player").slice(0, 24);
    const role = parsed.searchParams.get("role") === "host" ? "host" : "guest";
    if (!id) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing id" }));
      return;
    }

    const { key, room } = getRoom(roomCode);

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.flushHeaders && res.flushHeaders();

    const prev = room.clients.get(id);
    if (prev && prev.res !== res) {
      try { prev.res.end(); } catch (_) {}
    }

    const client = { res, name, role, state: null };
    room.clients.set(id, client);

    const peers = [];
    let hostId = null;
    for (const [pid, c] of room.clients) {
      if (c.role === "host") hostId = pid;
      if (pid !== id) peers.push({ id: pid, name: c.name, role: c.role, state: c.state });
    }

    sendSSE(res, { type: "welcome", room: key, id, hostId, peers });
    broadcast(room, { type: "peer_join", id, name, role }, id);
    console.log(`[${key}] + ${name} (${role}) joined — ${room.clients.size} online`);

    const keepAlive = setInterval(() => {
      try { res.write(": ping\n\n"); } catch (_) {}
    }, 15000);

    req.on("close", () => {
      clearInterval(keepAlive);
      const current = room.clients.get(id);
      if (current && current.res === res) {
        room.clients.delete(id);
        broadcast(room, { type: "peer_leave", id, name }, id);
        console.log(`[${key}] - ${name} left — ${room.clients.size} online`);
        if (room.clients.size === 0) rooms.delete(key);
      }
    });
    return;
  }

  // Relay message POST endpoint
  if (pathname === "/api/msg" && req.method === "POST") {
    try {
      const msg = await readJson(req);
      const { room } = getRoom(msg.room);
      const from = String(msg.from || "");
      const sender = room.clients.get(from);
      if (sender && msg.type === "pos") {
        sender.state = msg.state || null;
      }
      if (msg.to) {
        const target = room.clients.get(String(msg.to));
        if (target) sendSSE(target.res, msg);
      } else {
        broadcast(room, msg, from);
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"ok":true}');
    } catch (e) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }

  // Serve Build X.html
  const cleanPath = decodeURIComponent(pathname);
  if (cleanPath === "/" || cleanPath === "/index.html" || cleanPath === "/Build X.html") {
    fs.readFile(HTML_FILE, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Build X.html not found next to server.js");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(data);
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\nBuild X Multiplayer Server running!`);
  console.log(`  Local:   http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`  Network: http://${net.address}:${PORT}`);
      }
    }
  }
  console.log(`\nPress Ctrl+C to stop.\n`);
});