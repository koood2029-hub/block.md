# Dingle Craft (Build X)

A multiplayer voxel survival, automation, and adventure game playable directly in the browser or wrapped for Android.

## Play in the Browser

- **Live Browser Playtest (Multiplayer & Cloud):** https://ais-pre-skcdbaddyysm3vcg2mss2j-394409477966.us-west2.run.app
- **Offline Single-File Build:** Open [`DingleCraft-Compiled.html`](./DingleCraft-Compiled.html) directly in any modern browser (`377.1 KB`, or download the gzipped bundle [`DingleCraft-Compiled.html.gz`](./DingleCraft-Compiled.html.gz) at `120.6 KB`).

## Android APK Releases (Cloud Servers + Email Gate)

The [`android/`](./android/) directory contains the native Android WebView wrapper with a dedicated **Cloud Servers** button that opens an **email login gate** and connects players directly to the live cloud multiplayer server.

Three versioned APK releases (oldest to latest) are configured to build and publish automatically via [`.github/workflows/build-apks.yml`](./.github/workflows/build-apks.yml):

| Version | Release Title | Highlights |
| --- | --- | --- |
| `v1.0.0` | Foundation & Core Survival | Voxel world, Survival/Hardcore/Creative, One Block, Skyblock, PvP Arena, Angel's Realm, Archangel Spartos, 250+ craftable items & 150+ machines, Dingle Marketplace, and Multiplayer relay. |
| `v1.1.0` | Tech Guide, Mobile & Optimization | Technology Guidebook, Machine Compressor & Tier 8 upgrades, Dingle Computer & DBTC, Dingle Phone, mobile auto-optimization profiler, Enchantment Table, TNT, rideable horses, and single-file compiler. |
| `v1.2.0` | **Latest — Architect Bot, Dungeons, SMP & Lucky Wars** | Architect Mega Bot, procedural dungeons & stacked Mob Spawners, Normal & Turbo Cash Registers (60s anti-dupe vault), Sky Factory & indoor farming, Combat Power Lv 100 (18,000 dmg), Online PvP SMP, Lucky Wars, Dingle Lucky Block, Food tab & tax, and pure JS Terminal. |

See [`CHANGELOG.md`](./CHANGELOG.md) for full patch notes for every release.

## Backup Server & Self-Hosting (Failover if Main Server Goes Down)

This repository is ready to act as a **second/backup server**:

- **GitHub Pages (Backup Browser Client):** [`.github/workflows/deploy-backup-pages.yml`](./.github/workflows/deploy-backup-pages.yml) automatically builds and deploys `DingleCraft-Compiled.html` to GitHub Pages on every push (enable **Settings → Pages → Source: GitHub Actions** in your repo).
- **One-Command Terminal Relay Server:** Run `./start-backup-server.sh` (macOS/Linux) or `start-backup-server.bat` (Windows) to start the live multiplayer relay server immediately on port `3000`.
- **Cloud Backup Relay (24/7 Failover):** Deploy this repo straight to Render (`render.yaml`), Railway/Heroku (`Procfile`), or any Docker host (`Dockerfile`).

Full step-by-step instructions and health checks are in [`SERVER_SETUP.md`](./SERVER_SETUP.md).

## Pre-Overhaul Backup Archive (`backup-game`)

Every preserved HTML version and a complete compressed project snapshot (`dingle-craft-backup-game.tar.gz`) are stored in [`assets/backups/`](./assets/backups/) — open [`assets/backups/index.html`](./assets/backups/index.html) to browse them. Pushing to GitHub automatically publishes the **`backup-game`** release via [`.github/workflows/release-backup-game.yml`](./.github/workflows/release-backup-game.yml) (notes in [`releases/backup-game.md`](./releases/backup-game.md)).

## License & Copyright

See [`LICENSE`](./LICENSE) to fill in your copyright holder name and preferred license terms before publishing.
