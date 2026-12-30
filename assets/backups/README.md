# Pre-Overhaul Backup Archive (`backup-game`)

Every preserved HTML version and a full compressed snapshot of the entire project before the overhaul.

## Included Files

| File | Description | Size | SHA-256 |
| --- | --- | --- | --- |
| `index.html` | Backup launcher page linking to every HTML version & download | — | — |
| `01-main-current-source.html` | **First Backup (Current Main Version)** — exact copy of `Build X.html` (pre-overhaul) | 475 KB | `76799d185d34ca0bdc74dca97bfb4fbe333ff3a7008b76ecab2e8b1eaf2ef4f9` |
| `01-main-current-compiled.html` | Compiled single-file bundle of the current main version (`DingleCraft-Compiled.html`) | 378 KB | `97416aed0ec75c2d8c2be1d39d1dc490c76e211c8b141eb227f576badfd4068f` |
| `01-main-current-compiled.html.gz` | Gzipped compiled bundle (`DingleCraft-Compiled.html.gz`) | 121 KB | — |
| `02-older-original-build-x.html` | **Older Version** — original Build X snapshot (`public/assets/aistudio/Build_X__1__b0771821.html`) | 138 KB | `b07718215c7084bc3cbf10cae51d7f2492b4774b5c73631b9a0bd4f7cd551fc1` |
| `02-older-original-server.js` | Original relay server companion (`Server_822b030e.js`) | 6.5 KB | — |
| `02-older-original-readme.txt` | Original Build X readme (`Readme_cc2cda96.txt`) | 2.0 KB | — |
| `dingle-craft-backup-game.tar.gz` | Full pre-overhaul project archive (client, server, scripts, Android, workflows, Firebase rules, docs; excludes `node_modules`, `dist`, `.playwright-cli`, and `.env` secrets) | 508 KB | `e7739e5e1148092bd44a6242690c74a10b3859d4b37b611e081f4f16c51c49c2` |

> **History note:** This workspace does not contain intermediate git commit history between the original Build X snapshot and the current pre-overhaul main version. Every genuine preserved HTML version available in the workspace is archived here.
