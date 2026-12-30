Build X — Complete Package
==========================

Files included:
- Build X.html   Self-contained WebGL voxel survival game (beta UI, 3 persistent world slots,
                 drifting multi-part clouds, 64x64 humanoid skins with Obsidian Knight default
                 & PNG import, 1P/3P/2P camera modes, UI-free screen recorder, multiplayer client)
- server.js      Zero-dependency Node.js multiplayer relay server (HTTP + SSE, binds to
                 0.0.0.0 on process.env.PORT || 8080)
- package.json   Minimal Node package config ("start": "node server.js")
- README.txt     These setup instructions and Google AI Studio prompt

Local Quick Start
-----------------
1. Unzip BuildX-Package.zip into a folder.
2. Run: node server.js  (or: npm start)
3. Open http://localhost:8080 in your browser (or the LAN address printed in the terminal).
Note: Without server.js running, opening Build X.html in two browser tabs on the same origin
still syncs automatically via BroadcastChannel.

Cloud Hosting (Google AI Studio / Cloud Run / Render)
-----------------------------------------------------
- Use `npm start` or `node server.js` as the start command.
- No `npm install` step is needed (server.js uses only built-in Node.js modules).
- The server automatically binds to `process.env.PORT || 8080`.

Ready-to-Paste Google AI Studio Prompt
--------------------------------------
I uploaded Build X.html, server.js, and package.json. Deploy and run this complete Build X
voxel survival game using `node server.js` (binds to `process.env.PORT || 8080` with zero
external npm dependencies). Keep all existing features intact without truncating or removing
any code: the dark frosted-glass beta UI, 3 persistent world slots (with legacy save
migration), enhanced drifting multi-part voxel clouds, 64x64 humanoid skins (Obsidian Knight
default + 5 presets + custom PNG import), 1st/3rd/2nd person camera modes (V key & Cam
button), built-in UI-free screen recorder (R key), and multiplayer room sync with chat (T).
