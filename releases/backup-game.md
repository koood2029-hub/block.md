# Dingle Craft (Build X) — `backup-game` (Pre-Overhaul Snapshot)

Full safety backup of **Dingle Craft (Build X)** taken right before the brand new overhaul & revamp.

### What's Included
- **Backup #1 — Current Main Version (`01-main-current-source.html` & `01-main-current-compiled.html`):** Full pre-overhaul game including Angel's Realm, 250+ items, 150+ machines, Technology Guidebook, Enchantment Table, Dingle Computer & DBTC, Architect Mega Bot, procedural dungeons & stacked Mob Spawners, Normal & Turbo Cash Registers (60s anti-dupe vault), Sky Factory & indoor farming, Combat Power Lv 100 (18,000 dmg), Online PvP SMP, Lucky Wars, pure JS Terminal, WebGL fallback & context-loss recovery, and `server.ts` CLI port/host fix.
- **Older Preserved Version (`02-older-original-build-x.html`):** Earliest preserved Build X HTML snapshot (plus original `02-older-original-server.js` and `02-older-original-readme.txt`).
- **Full Codebase Archive (`dingle-craft-backup-game.tar.gz`):** Complete compressed project snapshot (client, server, Android wrapper, GitHub workflows, backup server launchers, Dockerfile/Render/Procfile, Firebase blueprint/rules, and docs).
- **Backup Archive Index (`index.html`):** Open `assets/backups/index.html` to browse or launch any preserved HTML backup.

> **Note:** Only genuine preserved HTML snapshots available in this workspace are included (intermediate versions between the original Build X archive and the current build were not stored locally).

### Restoring From Backup
1. Extract `dingle-craft-backup-game.tar.gz` into a clean folder.
2. Run `npm install && npm run build`.
3. Launch with `./start-backup-server.sh` (macOS/Linux), `start-backup-server.bat` (Windows), or `npm start`.
