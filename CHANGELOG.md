# Dingle Craft (Build X) — Patch Notes & Release History

Releases are listed from **oldest (`v1.0.0`)** to **latest (`v1.2.0`)**.

---

## v1.0.0 — Foundation, Survival & Angel's Realm (Oldest Release)

- Core voxel engine with WebGL rendering, procedural biomes, caves, water/lava physics, and 3 world save slots.
- **Game Modes:** Survival (full item loss on death/void), Hardcore (1 life only), and Creative (flight).
- **World Templates:** Classic, One Block, Skyblock, and PvP Arena.
- **UI & Navigation:** Fixed overflow/scrolling inside modals and moved extra controls (Terminal, Fullscreen, Daily Rewards, Skins, VR) into the refined three-dots (`⋯`) menu.
- **Angel's Realm Dimension:** New trees, cloud blocks, saplings, Angel Guardians, and **Archangel Spartos** boss (120,000 HP, drops 10 golden apples, enchanted armor set, **Sword of Spartos**, and +6,000 Dingle Coins on a 6-hour cooldown).
- **Content Expansion:** 250+ craftable items and 150+ tiered machines across 10 metals, plus Dingle's Marketplace and real-time Multiplayer relay server.

---

## v1.1.0 — Tech Guide, Marketplace & Mobile Optimization

- **Mob Economy & Cave Spawning:** Hostile mobs spawn in caves with distinct payouts — Zombies (`20🪙`), Skeletons (`40🪙`), and Creepers (`200🪙`).
- **Technology Guidebook:** Self-contained in-game manual with dedicated pages for core automation machines and recipes.
- **Automation & Economy:** Machine Compressor (exclusive machine crafting), Tier 1–8 machine mastery skills, Enchantment Table with goofy Dingle enchantments, TNT crafting, Dingle Computer with self-contained **Dingle Bitcoin (DBTC)** market, and rideable horses with saddles.
- **Dingle Phone & Marketplace:** Friend teleport, world border warp, kill/PvP stats, new weapons, and official/exclusive capes.
- **Angel Boss Arena Fix:** Kept Archangel Spartos inside its arena bounds.
- **Mobile Auto-Optimization:** Automatic device hardware profiling to dynamically tune draw distance, resolution scale, and tick throttling for smooth mobile FPS.
- **Single-File Export:** Added minified single-file bundler (`DingleCraft-Compiled.html` & `.gz`).

---

## v1.2.0 — Architect Bot, Dungeons, SMP & Lucky Wars (Latest Release)

- **Architect Mega Bot & Player Bots:** Endgame bot that builds every machine, a giant storage hall stocked with 8–10 stacks of 64 per chest, a walkable underground cobblestone/torch staircase vault, and a farming base. Bots fight back when PvP is enabled.
- **Dungeons & Stacked Mob Spawners:** Procedural underground dungeons with cobblestone walls, loot chests, and Mob Spawners (capped at **6 active** per world, merging spawns into **1 stacked entity up to 12×** for zero lag).
- **Normal & Turbo Cash Registers + Anti-Dupe Vault:**
  - Claim **3 free** normal `dingle cash register` blocks from Daily Rewards (`2,000` lifetime max).
  - Buy special `turbo cash register` blocks (`120🪙` base + tax, **max 3 owned**, `64 coins/sec`, `2,000` lifetime max).
  - Register earnings route into a vault with a **60-second anti-dupe deposit lock** (synced with deployed Firestore security rules).
- **Sky Factory, Indoor Farming & Stat Crops:** New `skyfactory` template, Farming Hoe to till dirt/grass into Farmland, indoor crop growth (no sky required), and stat-boosting crops (`titan seed`, `frostberry seed`, `embercorn seed`).
- **Combat Power Skill:** Fair skill progression inside the Skills modal (no HUD clutter) scaling base weapon and bow damage up to **18,000 at Level 100**.
- **Online PvP SMP & Persistent Servers:** New `smp` template and persistent public server rooms that stay live after the host leaves. Toggle PvP anytime via Pause menu, Dingle Phone, or `/pvp`.
- **Lucky Wars & Dingle Lucky Block:** New 3-round sky tower knockback bow match (`+400🪙` to winner) and `dingle lucky block` (`+400🪙`, **1.2% ultra-rare 2,000–3,000🪙 jackpot**).
- **Marketplace Food Tab & Even Tax:** Added dedicated Food & Seeds tab with consistent **5%–10% tax** across guest and Firebase accounts.
- **Pure JavaScript Terminal:** Clean full-JS execution console with Ctrl/Cmd+Enter run shortcut and live output controls.
- **Android Cloud Server Wrapper:** Added `android/` APK wrapper with a dedicated **Cloud Servers** button and email login gate, plus GitHub Actions release automation.
