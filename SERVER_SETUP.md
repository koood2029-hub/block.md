# Self-Hosting a Dingle Craft (Build X) Multiplayer Server

This guide explains how to host your own Dingle Craft relay server locally, on your LAN, or on the cloud so friends can join your worlds and keep persistent PvP SMP servers online.

---

## Requirements

- **Node.js 20+** (download from https://nodejs.org)
- **npm** (included with Node.js)
- *(Optional)* A **Firebase** project if you want global accounts, cloud Dingle Coins, friends, and Firestore-backed public server listings.

---

## 1. Quick Local & LAN Setup

1. Clone this repository and open a terminal inside the project folder:
   ```bash
   git clone <YOUR_GITHUB_REPO_URL>
   cd <REPO_FOLDER>
   npm install
   ```
2. Build the single-file download bundle and web assets:
   ```bash
   npm run build
   ```
3. Start the server (listens on port `3000` by default):
   ```bash
   NODE_ENV=production npm start
   ```
4. Open the game in your browser:
   - **Same computer:** `http://localhost:3000`
   - **Friends on the same Wi-Fi (LAN):** Use the `Network: http://<YOUR_IP>:3000` URL printed in the terminal.

---

## 2. Environment Variables (Optional)

Copy `.env.example` to `.env` if you need custom configuration:

```bash
cp .env.example .env
```

- `PORT` — HTTP port for the relay server (default: `3000`).
- `NODE_ENV` — Set to `production` when hosting publicly.

---

## 3. Deploying to a Cloud Host (Public Online Servers)

You can deploy this Node.js server to any container or VM host (Google Cloud Run, Render, Railway, Fly.io, or a Linux VPS with Nginx/Caddy):

1. Set the build command to:
   ```bash
   npm install && npm run build
   ```
2. Set the start command to:
   ```bash
   npm start
   ```
3. Expose port `3000` (or let the platform inject `PORT`).
4. Ensure HTTPS is enabled (required on mobile browsers for fullscreen, audio, and WebXR VR).
5. In the game, open **Multiplayer → Server URL** and paste your deployed HTTPS URL (for example, `https://your-server.example.com`).

### Persistent Public & SMP Servers

When a host checks **Host Public Server** (or hosts a `smp` world), the relay server marks the room `persistent: true` and skips idle expiration. The room remains open after the host disconnects so friends can keep rejoining.

To explicitly shut down a persistent room from the command line:

```bash
curl -X POST https://your-server.example.com/api/rooms/<ROOM_CODE>/close
```

---

## 4. Optional Firebase Setup (Cloud Accounts & Public Server Directory)

If you want global Dingle Coins, friend requests, daily rewards, and the cross-server public lobby list:

1. Create a Firebase project at https://console.firebase.google.com.
2. Enable **Authentication** (Google provider and/or Email/Password) and **Cloud Firestore**.
3. Create `firebase-applet-config.json` in the project root with your **public** Firebase web app configuration (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`). Never commit private Admin SDK service account keys.
4. Deploy the security rules from `firestore.rules` using the Firebase CLI:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

---

## 5. Health Check & Troubleshooting

- Verify your server is reachable: `GET https://your-server.example.com/api/ping`
- List public rooms: `GET https://your-server.example.com/api/rooms?public=1`
- If mobile clients disconnect on a reverse proxy (Nginx/Caddy), disable response buffering for `/api/events` so Server-Sent Events (SSE) stream immediately (`proxy_buffering off;`).

---

## 6. Using This Repository as a Backup / Failover Server

GitHub itself hosts static sites (via **GitHub Pages**), not long-running Node.js processes. This repo includes **both** a live GitHub Pages browser backup and ready-to-run relay server configs so you can fail over in seconds if your primary Google server goes down:

### Option A — Instant Terminal Backup Relay (Your PC / Mac / Linux Box)

- **macOS / Linux:**
  ```bash
  ./start-backup-server.sh
  ```
- **Windows:**
  ```bat
  start-backup-server.bat
  ```

Both scripts install missing packages, build `DingleCraft-Compiled.html` + `dist/` if needed, and launch `server.ts` in production mode on port `3000`. You can change the port with `PORT=4000 ./start-backup-server.sh`.

### Option B — Free/Always-On Cloud Backup Relay (Docker / Render / Railway)

- **Render:** Create a new **Blueprint** from this GitHub repo — Render detects [`render.yaml`](./render.yaml) automatically and runs the Docker container with `/api/ping` health checks.
- **Railway / Heroku-style hosts:** Connect this repo — [`Procfile`](./Procfile) runs `web: node server.ts` automatically.
- **Docker / VPS:**
  ```bash
  docker build -t dingle-craft-backup .
  docker run -d -p 3000:3000 --name dingle-craft-backup --restart unless-stopped dingle-craft-backup
  ```

Once the backup relay is online, players switch to it by opening **Multiplayer → Server URL** and pasting the backup HTTPS URL.

### Option C — GitHub Pages Backup Browser Client

1. In your GitHub repo, open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. On every push to `main` or `master`, [`.github/workflows/deploy-backup-pages.yml`](./.github/workflows/deploy-backup-pages.yml) rebuilds and publishes `DingleCraft-Compiled.html` as your live backup web client. (Players can still connect to any running relay server via **Multiplayer → Server URL**.)

