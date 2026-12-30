<p align="center">
  <img src="https://raw.githubusercontent.com/__REPO__/__BRANCH__/releases/sandbox-land-icon.png" alt="Sandbox Land App Icon" width="128" height="128" />
</p>

# Sandbox Land v2.0.0 — Full 3D Vibrant Visuals & Complete Overhaul

> **Separate Release Category (`sandbox-land-v2.0.0`)** — This is the **fully scripted, fully built Sandbox Land release**, published in its own dedicated release category separate from legacy `v1.0.0` / `v1.1.0` / `v1.2.0` / `backup-game` releases.

---

## Assets Included in This Release

| Asset | Description |
| --- | --- |
| **`SandboxLand-v2.0.0.apk`** | Fullscreen Android APK with custom **Sandbox Land** launcher icon (adaptive + round + all DPIs), true **sticky immersive mode** hiding Home / Back / Recents & status bars, cutout edge-to-edge layout, hardware acceleration, and double-tap Back guard. |
| **`sandbox-land-icon.png`** | High-resolution `512×512` Sandbox Land app icon artwork. |
| **`DingleCraft-Compiled.html`** | Full standalone single-file browser build (`~399 KB`, offline-ready). |
| **`DingleCraft-Compiled.html.gz`** | Gzip-compressed single-file browser build (`~128 KB`). |

---

## What's New & Overhauled in Sandbox Land v2.0.0

### 1. Vibrant 3D Visuals & Realistic World Effects
- Upgraded atmospheric sky shader with smooth Rayleigh gradients, warm horizon haze, twinkling night stars, wispy sky streaks, and a radiant sun corona.
- Animated **flowing water** with Fresnel sky reflections, multi-octave wave motion, caustics, and foam sparkle.
- Churning **molten lava** with glowing amber-white magma veins.
- Gentle breeze sway on leaves and grass tufts, plus upgraded sunlit key lighting, cool sky fill, and balanced filmic tone mapping.
- Upgraded **block textures** across grass, stone, sand, snow, water, lava, and Angel's Realm blocks.
- Enhanced **glowing particles**: water splash droplets, fire/lava embers, golden Angel's Realm celestial motes, and night fireflies with smooth shrink-out physics.
- Fixed WebGL shader precision compatibility across mobile and desktop GPUs (0 console errors / warnings).

### 2. Upgraded 3D Mobs & Bosses (Classic Player Scale Preserved)
- Kept the player avatar scale classic Minecraft-style and kept held items **2D-but-3D-ish** with beveled depth tilt, clean hand seating, and drop shadows.
- Rebuilt all 12 mob and boss models with layered 3D silhouettes, armor, horns, and animated details:
  - **Archangel Spartos (Boss)**: Gilded cuirass, crimson royal tabard, crown, blazing eyes, twin counter-rotating halo rings, 3-layer sweeping wings, massive pauldrons, blazing greatsword, and orbiting radiant shards.
  - **Angel Guardian**: Golden sash, rotating halo, shoulder pauldrons, and twin-layered feathered wings.
  - **End Shadow**: Glowing void core rune, horned crown, and orbiting crystal shards.
  - **Skeleton**: Ribcage, spine, quiver, glowing cyan eye sockets, and recurve bow.
  - **Spider**: Segmented abdomen, hourglass mark, 4 glowing eyes, fangs, and 8 two-segment bent legs.
  - **Slime**: Translucent jelly shell, glowing inner core, glossy highlight, and expressive face.
  - **Cow, Pig, Sheep, Zombie, Creeper & Horse**: Added horns/cowbell/hooves, ears/snout/tails, hair crests/belts, moss collar/flash, and crimson saddle/bridle details.

### 3. Brand-New Sandbox Land UI & Quality-of-Life Fixes
- Full **Sandbox Land** rebrand across title screen, HUD, Marketplace, and metadata (preserving all existing world saves, `localStorage` keys, and online account compatibility).
- Frosted dark-glass menu buttons for crisp contrast over bright terrain, refined obsidian-slate modals, and clean single-line world template chips (`Classic`, `One Block`, `Skyblock`, `Sky Factory`, `Lucky Wars`, `PvP SMP`, `PvP Arena`).
- Fixed **Angel's Realm spawn orientation** so players face north straight toward **Archangel Spartos** on arrival.
- Repositioned the **Archangel Spartos boss bar** cleanly below top HUD icons, and offset toast messages below the boss bar during boss fights.

### 4. Complete Marketplace Overhaul (60/60 Items Preserved & Refreshed)
- **All 60 Marketplace items are 100% preserved** (0 removed, all internal item IDs kept intact so purchases and saves never break) and **every single item was overhauled** with new tiers (`Starter` / `Rare` / `Epic` / `Legendary` / `Mythic`), crisp stat readouts, and refreshed descriptions:
  - **30** Weapons, Gear, Bots & Spawners (`DINGLE_MERCH`)
  - **15** Feast & Seed items (`SHOP_FOODS`)
  - **5** Capes (`MARKET_CAPES`)
  - **5** Character Skins (`MARKET_SKINS`)
  - **5** Visual Texture Packs (`TEXTURE_PACKS`)
- Added live **search filtering**, **tier-tinted icon frames**, and the **Sovereign Banhammer** featured spotlight banner.

---

## Android APK Fullscreen Highlights
- **Custom Sandbox Land icon** across every Android density (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`) plus **Android 8+ adaptive & round icons** — no generic Android placeholder icon.
- **True Sticky Immersive Fullscreen** on Android 7–15+: hides the status bar and bottom Home / Back / Recents navigation buttons automatically, keeps them hidden during play, and renders edge-to-edge around display cutouts/notches.
- **Smooth hardware-accelerated WebGL playback** with screen-awake lock (`FLAG_KEEP_SCREEN_ON`) and accidental-exit protection (double-tap Back to exit).

---

## Play Online or Build Locally
- **Play in Browser**: [Shared App URL](https://ais-pre-skcdbaddyysm3vcg2mss2j-394409477966.us-west2.run.app)
- **Build APK locally**: Copy `DingleCraft-Compiled.html` to `android-sandbox-land/app/src/main/assets/index.html`, then run `gradle assembleRelease` inside `android-sandbox-land/`.
