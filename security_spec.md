# Security Specification — Dingle Craft (Build X)

## 1. Security Invariants
- **No PII stored**: Collections store only Firebase UIDs, chosen public usernames, preset/compressed avatars, public bios, statuses, coin balances, owned Marketplace cosmetic IDs, and friend request edges. No emails, phone numbers, or real names.
- **Default Deny**: `match /{document=**} { allow read, write: if false; }`.
- **Zero Admin Coin Bypass**: No `isAdmin()` or privileged claim may bypass coin rules. Neither players nor admins can grant arbitrary Dingle Coins.
- **Anti-Cheat Coin Economy (`publicProfiles`)**:
  - Account creation MUST initialize `coins == 1000`, `kills == 0`, `pvpKills == 0`, `ownedSkins == []`, `ownedPacks == []`, `ownedCapes == []`, `dailyStreak == 0`, and server timestamps `createdAt == updatedAt == lastCoinAt == request.time`.
  - Earning coins (`earnCoins` branch) is owner-only, strictly positive, capped at `+200` per claim (Creepers/mob kills/PvP/Bitcoin trade/Cash Register), `kills` delta `0..1`, `pvpKills` delta `0..1`, gated by a `2s` server-time cooldown (`request.time >= existing().lastCoinAt + duration.value(2, 's')`), and stamps `lastCoinAt == updatedAt == request.time`.
  - Angel Boss victory (`angelBossVictory` branch) is owner-only, grants exact `+6000` coins, `kills` delta `0..1`, gated by a strict **6-hour** server-time cooldown (`!('lastBossAt' in existing()) || existing().lastBossAt == existing().createdAt || request.time >= existing().lastBossAt + duration.value(6, 'h')`), and stamps `lastBossAt == updatedAt == request.time`.
  - Daily Rewards (`dailyReward` branch) is owner-only, grants `+1..2500` coins, increments `dailyStreak`, gated by a `20h` server-time cooldown, and stamps `lastDailyAt == updatedAt == request.time`.
  - Spending coins (`marketplaceBuy` branch) is owner-only, strictly decreases `coins` (`>= 0`, delta `>= 20`), adds exactly `1` new skin, texture pack, or cape ID without removing existing owned items, and stamps `updatedAt == request.time`.
  - Profile edits (`profileEdit` branch) CANNOT touch `coins`, `kills`, `pvpKills`, `ownedSkins`, `ownedPacks`, `ownedCapes`, `lastCoinAt`, `lastBossAt`, `lastDailyAt`, or `dailyStreak`.
- **Public Server Directory (`/publicServers/{roomCode}`)**:
  - Hosts authenticated via Firebase can publish/update/delete ONLY their own room entry (`ownerId == request.auth.uid`, validated `roomCode`, `serverUrl`, `gameMode`, `worldTemplate` including `'pvp'`, `players` `0..64`, server timestamps).
  - Browsing (`list`) is strictly filtered to `isPublic == true && status == 'online'` so offline/private rooms are hidden.
- **Anti-Scraping / Zero Enumeration**:
  - `/usernames/{usernameLower}` allows exact `get` only (`allow list: if false`).
  - `/publicProfiles/{userId}` allows exact `get` only (`allow list: if false`).
  - `/friendRequests/{requestId}` scopes `list` queries strictly to `fromUid == request.auth.uid || toUid == request.auth.uid`.
- **Username Uniqueness**: `/usernames/{usernameLower}` only permits `create` when `!exists(...)` and `uid == request.auth.uid`, and `delete` only by owner.
- **Friend Request Integrity**:
  - Deterministic ID `${fromUid}_${toUid}` prevents spam duplicates.
  - `create` requires `fromUid == request.auth.uid`, `toUid != request.auth.uid`, `status == 'pending'`, and `exists(/publicProfiles/{toUid})`.
  - `update` is receiver-only (`existing().toUid == request.auth.uid`), requires `existing().status == 'pending'` (terminal state lock), and only transitions `['status', 'updatedAt']` to `'accepted'` or `'declined'`.
  - `delete` is allowed only by sender or receiver (cancel or unfriend).
- **Safe Client Rendering**: All user-supplied text (usernames, descriptions, About Me statuses, server names) is rendered with `textContent` / escaped HTML helpers, never raw `innerHTML`. Avatar URLs are validated strictly against `preset:<token>` or small `data:image/(png|jpeg|webp);base64,...` strings (<= 32768 chars).

## 2. Red Team ("Dirty Dozen") Audit Checklist
| # | Attack Payload | Expected Outcome |
|---|----------------|-----------------|
| 1 | Unauthenticated read/write on `/publicProfiles/u1` | Denied (`isSignedIn()` fails) |
| 2 | User A creates `/publicProfiles/uA` with `coins: 99999` | Denied (`coins == 0` fails) |
| 3 | User A calls `update` on `/publicProfiles/uA` with `{ coins: 50000 }` | Denied (delta > 25 fails) |
| 4 | User A spams `earnCoins` twice within 0.5s | Denied (`lastCoinAt + 2s` cooldown fails) |
| 5 | User A edits `description` and sneaks `coins: +10` in same update | Denied (`profileEdit` rejects `coins`, `earnCoins` rejects `description`) |
| 6 | User A claims `isAdmin: true` token and tries to set `coins: 10000` | Denied (no admin bypass exists) |
| 7 | User A buys a skin while keeping `coins` unchanged or increasing `coins` | Denied (`incoming().coins < existing().coins` fails) |
| 8 | User A tries `list` on `/publicProfiles` or `/usernames` | Denied (`allow list: if false`) |
| 9 | User A overwrites User B's `/usernames/bob` entry | Denied (`allow update: if false`, `delete` owner-only) |
| 10 | User A creates `/friendRequests/fake_id` with `fromUid: uB` | Denied (`fromUid == request.auth.uid` and ID check fail) |
| 11 | Sender User A tries to `accept` their own outgoing request | Denied (`existing().toUid == request.auth.uid` fails) |
| 12 | User B flips an already `declined` request back to `accepted` | Denied (`existing().status == 'pending'` terminal lock fails) |
