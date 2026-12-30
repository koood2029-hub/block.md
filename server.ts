import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RelayHub } from './src/server/relayLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === flag && args[i + 1]) return args[i + 1];
    if (arg.startsWith(`${flag}=`)) return arg.slice(flag.length + 1);
  }
  return undefined;
}

const PORT = parseInt(readCliArg('--port') || process.env.PORT || '3000', 10);
const HOST = readCliArg('--host') || process.env.HOST || '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';
const GAME_HTML = path.join(__dirname, 'Build X.html');
const DIST_DIR = path.join(__dirname, 'dist');

const hub = new RelayHub<express.Response>();

function sendSSE(res: express.Response, payload: unknown): void {
  try {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Client socket already closed
  }
}

function broadcast(roomClients: Map<string, { res: express.Response }>, payload: unknown, excludeId?: string): void {
  for (const [id, c] of roomClients) {
    if (id !== excludeId) sendSSE(c.res, payload);
  }
}

async function createServer() {
  const app = express();

  app.set('trust proxy', 1);

  // Allow cross-origin access (e.g., if a client passes a custom server URL)
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // 8 MB JSON limit for worlds with large edit histories + 128x128 custom PNG skins
  app.use(express.json({ limit: '8mb' }));

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  // Public Firebase web client configuration (safe for browser exposure; never contains private keys)
  app.get('/firebase-applet-config.json', (_req, res) => {
    const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
    fs.readFile(cfgPath, 'utf8', (err, raw) => {
      if (err) {
        res.status(404).json({ error: 'Firebase config not found' });
        return;
      }
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          projectId: parsed.projectId,
          appId: parsed.appId,
          apiKey: parsed.apiKey,
          authDomain: parsed.authDomain,
          firestoreDatabaseId: parsed.firestoreDatabaseId,
          storageBucket: parsed.storageBucket,
          messagingSenderId: parsed.messagingSenderId,
          measurementId: parsed.measurementId ?? '',
          oAuthClientId: parsed.oAuthClientId ?? '',
        });
      } catch {
        res.status(500).json({ error: 'Invalid Firebase config' });
      }
    });
  });

  // Health & room count endpoint used by Build X multiplayer client
  app.get('/api/ping', (_req, res) => {
    res.json(hub.getStats());
  });

  // Prune only empty non-persistent rooms idle for > 2 hours (public/SMP servers stay live!)
  setInterval(() => {
    hub.pruneStaleRooms(2 * 60 * 60 * 1000);
  }, 5 * 60 * 1000);

  // Live lobby list so players can tap any active or persistent public server room
  app.get('/api/rooms', (req, res) => {
    const publicOnly = req.query.public === '1' || req.query.public === 'true';
    res.json({ ok: true, rooms: hub.listRooms(publicOnly) });
  });

  // Explicitly shut down a hosted persistent room
  app.post('/api/rooms/:code/close', (req, res) => {
    const closed = hub.closeRoom(req.params.code);
    res.json({ ok: true, closed });
  });

  // Server-Sent Events stream for real-time multiplayer room sync
  app.get('/api/events', (req, res) => {
    const roomCode = req.query.room ?? 'BUILDX';
    const rawId = String(req.query.id ?? '').trim();
    const rawName = req.query.name ?? 'Player';
    const rawRole = req.query.role ?? 'guest';
    const isPublic = req.query.public === '1' || req.query.public === 'true';
    const persistent = isPublic || req.query.persistent === '1' || req.query.persistent === 'true';

    if (!rawId) {
      res.status(400).json({ error: 'Missing id' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    // 2KB padding comment flushes mobile Safari/Chrome & Cloud Run proxy buffers immediately
    res.write(`: ${' '.repeat(2048)}\n\n`);

    const { room, client, replaced, welcome, cachedInit } = hub.join(roomCode, rawId, rawName, rawRole, res, { isPublic, persistent });

    if (replaced && replaced.res !== res) {
      try {
        replaced.res.end();
      } catch {
        // Ignore already closed stream
      }
    }

    sendSSE(res, welcome);
    // Immediately send server-cached world state to late-joining guests so mobile/tablet clients never get stuck waiting
    if (cachedInit) {
      sendSSE(res, cachedInit);
    }
    broadcast(room.clients, { type: 'peer_join', id: client.id, name: client.name, role: client.role }, client.id);
    console.log(`[${room.key}] + ${client.name} (${client.role}) joined — ${room.clients.size} online`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      const left = hub.leave(room.key, client.id, res);
      if (left?.removed) {
        broadcast(left.room.clients, { type: 'peer_leave', id: left.removed.id, name: left.removed.name }, left.removed.id);
        console.log(`[${left.room.key}] - ${left.removed.name} left — ${left.room.clients.size} online`);
      }
    });
  });

  // Relay message POST endpoint (block edits, player poses, custom skins, chat, world init, nuke)
  app.post('/api/msg', (req, res) => {
    try {
      const msg = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const { room, from, to, cachedInit, skipBroadcast } = hub.applyMessage(msg);

      if (cachedInit) {
        const requester = room.clients.get(from);
        if (requester) sendSSE(requester.res, cachedInit);
      } else if (!skipBroadcast) {
        if (to) {
          const target = room.clients.get(to);
          if (target) sendSSE(target.res, msg);
        } else {
          broadcast(room.clients, msg, from);
        }
      }

      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid payload';
      res.status(400).json({ ok: false, error: message });
    }
  });

  // Serve Build X.html directly at the top level (required for WebXR, Pointer Lock & MediaRecorder)
  const serveGameHtml = (_req: express.Request, res: express.Response) => {
    fs.readFile(GAME_HTML, (err, data) => {
      if (err) {
        res.status(404).type('text/plain').send('Build X.html not found');
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(data);
    });
  };

  app.get(['/', '/index.html', '/Build X.html', '/Build%20X.html'], serveGameHtml);

  app.get('/DingleCraft-Compiled.html', (req, res) => {
    const filePath = path.join(__dirname, 'DingleCraft-Compiled.html');
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.status(404).type('text/plain').send('Compiled bundle not found');
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (req.query.download === '1') {
        res.setHeader('Content-Disposition', 'attachment; filename="DingleCraft-Compiled.html"');
      }
      res.setHeader('Cache-Control', 'no-store');
      res.send(data);
    });
  });

  app.get('/DingleCraft-Compiled.html.gz', (_req, res) => {
    const filePath = path.join(__dirname, 'DingleCraft-Compiled.html.gz');
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.status(404).type('text/plain').send('Compressed bundle not found');
        return;
      }
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename="DingleCraft-Compiled.html.gz"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(data);
    });
  });

  // Serve static assets from public/
  app.use('/assets', express.static(path.join(__dirname, 'public', 'assets')));

  if (isProd && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', serveGameHtml);
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', serveGameHtml);
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`\nBuild X Multiplayer & VR Server running on http://localhost:${PORT}`);
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name] ?? []) {
        if (net.family === 'IPv4' && !net.internal) {
          console.log(`  Network: http://${net.address}:${PORT}`);
        }
      }
    }
  });
  server.on('error', (err) => {
    console.error(`Failed to bind Build X server on ${HOST}:${PORT}:`, err);
    process.exit(1);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Build X server:', err);
  process.exit(1);
});
