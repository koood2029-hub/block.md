/**
 * Pure room relay state & helper logic for Build X multiplayer server.
 * Compatible with Node 22 native type stripping (no enums/parameter properties).
 */

export interface PeerState {
  x: number;
  y: number;
  z: number;
  yaw?: number;
  pit?: number;
  skinId?: string;
  skin?: string;
  shirt?: string;
  hand?: string;
  moving?: boolean;
  crouch?: boolean;
  name?: string;
  vr?: boolean;
  lHand?: [number, number, number] | null;
  rHand?: [number, number, number] | null;
}

export interface RoomClient<TRes = unknown> {
  id: string;
  name: string;
  role: 'host' | 'guest';
  state: PeerState | null;
  skinData: string | null;
  res: TRes;
  joinedAt: number;
}

export interface NukeZone {
  x: number;
  y: number;
  z: number;
  r: number;
  col?: boolean;
}

export type WorldTemplate = 'classic' | 'oneblock' | 'skyblock' | 'pvp' | 'skyfactory' | 'luckywars' | 'smp';

export interface CachedWorldState {
  seed: number;
  name: string;
  creative: boolean;
  gameMode: 'survival' | 'hardcore' | 'creative';
  worldTemplate: WorldTemplate;
  clock: number;
  edits: Map<string, number>;
  mach: Array<[string, unknown]>;
  nukeZones: NukeZone[];
  worldNuked: boolean;
}

export interface Room<TRes = unknown> {
  key: string;
  clients: Map<string, RoomClient<TRes>>;
  hostId: string | null;
  hostName: string;
  isPublic: boolean;
  persistent: boolean;
  lastActive: number;
  world: CachedWorldState | null;
}

export function sanitizeRoomCode(code: unknown): string {
  const cleaned = String(code ?? 'BUILDX')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned || 'BUILDX';
}

export function sanitizePlayerId(id: unknown): string {
  return String(id ?? '').trim().slice(0, 48);
}

export function sanitizePlayerName(name: unknown): string {
  const s = String(name ?? 'Player').trim().slice(0, 24);
  return s || 'Player';
}

function normalizeGameMode(mode: unknown, creativeFallback?: unknown): 'survival' | 'hardcore' | 'creative' {
  if (mode === 'hardcore') return 'hardcore';
  if (mode === 'creative' || (mode !== 'survival' && Boolean(creativeFallback))) return 'creative';
  return 'survival';
}

function normalizeTemplate(tpl: unknown): WorldTemplate {
  if (tpl === 'oneblock') return 'oneblock';
  if (tpl === 'skyblock') return 'skyblock';
  if (tpl === 'pvp') return 'pvp';
  if (tpl === 'skyfactory') return 'skyfactory';
  if (tpl === 'luckywars') return 'luckywars';
  if (tpl === 'smp') return 'smp';
  return 'classic';
}

export class RelayHub<TRes = unknown> {
  rooms: Map<string, Room<TRes>>;

  constructor() {
    this.rooms = new Map();
  }

  getOrCreateRoom(code: unknown): Room<TRes> {
    const key = sanitizeRoomCode(code);
    let room = this.rooms.get(key);
    if (!room) {
      room = {
        key,
        clients: new Map(),
        hostId: null,
        hostName: 'Host',
        isPublic: false,
        persistent: false,
        lastActive: Date.now(),
        world: null,
      };
      this.rooms.set(key, room);
    }
    return room;
  }

  buildCachedInit(room: Room<TRes>, toId: string): Record<string, unknown> | null {
    if (!room.world) return null;
    return {
      type: 'init',
      room: room.key,
      from: room.hostId ?? 'server',
      to: toId,
      seed: room.world.seed,
      name: room.world.name,
      creative: room.world.creative,
      gameMode: room.world.gameMode,
      worldTemplate: room.world.worldTemplate,
      isPublic: room.isPublic,
      persistent: room.persistent,
      clock: room.world.clock,
      edits: [...room.world.edits.entries()],
      mach: room.world.mach,
      nukeZones: room.world.nukeZones,
      worldNuked: room.world.worldNuked,
    };
  }

  join(
    roomCode: unknown,
    rawId: unknown,
    rawName: unknown,
    rawRole: unknown,
    res: TRes,
    opts?: { isPublic?: boolean; persistent?: boolean }
  ): {
    room: Room<TRes>;
    client: RoomClient<TRes>;
    replaced: RoomClient<TRes> | null;
    welcome: {
      type: 'welcome';
      room: string;
      id: string;
      hostId: string | null;
      isPublic: boolean;
      persistent: boolean;
      peers: Array<{ id: string; name: string; role: string; state: PeerState | null; skinData: string | null }>;
    };
    cachedInit: Record<string, unknown> | null;
  } {
    const id = sanitizePlayerId(rawId);
    const name = sanitizePlayerName(rawName);
    const role: 'host' | 'guest' = rawRole === 'host' ? 'host' : 'guest';
    const room = this.getOrCreateRoom(roomCode);
    room.lastActive = Date.now();
    if (opts?.isPublic) {
      room.isPublic = true;
      room.persistent = true;
    }
    if (opts?.persistent) {
      room.persistent = true;
    }

    const replaced = room.clients.get(id) ?? null;
    const client: RoomClient<TRes> = {
      id,
      name,
      role,
      state: replaced?.state ?? null,
      skinData: replaced?.skinData ?? null,
      res,
      joinedAt: Date.now(),
    };
    room.clients.set(id, client);

    if (role === 'host' || !room.hostId || !room.clients.has(room.hostId)) {
      if (role === 'host' || !room.hostId) {
        room.hostId = id;
        room.hostName = name;
      }
    }

    const peers: Array<{ id: string; name: string; role: string; state: PeerState | null; skinData: string | null }> = [];
    for (const [pid, c] of room.clients) {
      if (pid !== id) {
        peers.push({ id: pid, name: c.name, role: c.role, state: c.state, skinData: c.skinData });
      }
    }

    return {
      room,
      client,
      replaced,
      welcome: {
        type: 'welcome',
        room: room.key,
        id,
        hostId: room.hostId,
        isPublic: room.isPublic,
        persistent: room.persistent,
        peers,
      },
      cachedInit: role === 'guest' || (role === 'host' && room.persistent && room.world)
        ? this.buildCachedInit(room, id)
        : null,
    };
  }

  leave(roomCode: unknown, rawId: unknown, res: TRes): { room: Room<TRes>; removed: RoomClient<TRes> | null } | null {
    const key = sanitizeRoomCode(roomCode);
    const id = sanitizePlayerId(rawId);
    const room = this.rooms.get(key);
    if (!room) return null;

    const current = room.clients.get(id);
    if (!current || current.res !== res) return null;

    room.clients.delete(id);
    room.lastActive = Date.now();
    if (room.hostId === id) {
      const next = room.clients.values().next().value ?? null;
      room.hostId = next ? next.id : null;
      if (next) room.hostName = next.name;
    }
    if (room.clients.size === 0 && !room.persistent) {
      this.rooms.delete(key);
    }
    return { room, removed: current };
  }

  closeRoom(roomCode: unknown): boolean {
    const key = sanitizeRoomCode(roomCode);
    return this.rooms.delete(key);
  }

  pruneStaleRooms(maxIdleMs = 2 * 60 * 60 * 1000): number {
    const now = Date.now();
    let removed = 0;
    for (const [key, room] of this.rooms) {
      if (room.persistent || room.isPublic) continue;
      if (room.clients.size === 0 && now - room.lastActive > maxIdleMs) {
        this.rooms.delete(key);
        removed++;
      }
    }
    return removed;
  }

  applyMessage(msg: Record<string, unknown>): {
    room: Room<TRes>;
    from: string;
    to: string | null;
    cachedInit: Record<string, unknown> | null;
    skipBroadcast: boolean;
  } {
    const room = this.getOrCreateRoom(msg.room);
    room.lastActive = Date.now();
    const from = sanitizePlayerId(msg.from);
    const to = msg.to ? sanitizePlayerId(msg.to) : null;
    const type = String(msg.type ?? '');
    const sender = room.clients.get(from);

    if (sender && type === 'pos') {
      sender.state = (msg.state as PeerState | null) ?? null;
      if (sender.state?.name) sender.name = sanitizePlayerName(sender.state.name);
    }

    if (sender && type === 'skin') {
      const dataUrl =
        typeof msg.skinData === 'string' &&
        msg.skinData.startsWith('data:image/png;base64,') &&
        msg.skinData.length <= 512000
          ? msg.skinData
          : null;
      sender.skinData = dataUrl;
    }

    if (type === 'init') {
      const editsMap = new Map<string, number>();
      if (Array.isArray(msg.edits)) {
        for (const pair of msg.edits) {
          if (Array.isArray(pair) && pair.length >= 2) {
            editsMap.set(String(pair[0]), Number(pair[1]));
          }
        }
      }
      if (typeof msg.isPublic === 'boolean') {
        room.isPublic = msg.isPublic;
        if (msg.isPublic) room.persistent = true;
      }
      if (typeof msg.persistent === 'boolean') {
        room.persistent = msg.persistent || room.isPublic;
      }
      if (typeof msg.hostName === 'string' && msg.hostName.trim()) {
        room.hostName = sanitizePlayerName(msg.hostName);
      } else if (sender) {
        room.hostName = sender.name;
      }
      const gameMode = normalizeGameMode(msg.gameMode, msg.creative);
      const worldTemplate = normalizeTemplate(msg.worldTemplate);
      room.world = {
        seed: typeof msg.seed === 'number' && Number.isFinite(msg.seed) ? msg.seed : 12345,
        name: typeof msg.name === 'string' && msg.name ? msg.name.slice(0, 48) : `Room ${room.key}`,
        creative: gameMode === 'creative',
        gameMode,
        worldTemplate,
        clock: typeof msg.clock === 'number' && Number.isFinite(msg.clock) ? msg.clock : 20,
        edits: editsMap,
        mach: Array.isArray(msg.mach) ? (msg.mach as Array<[string, unknown]>) : [],
        nukeZones: Array.isArray(msg.nukeZones) ? (msg.nukeZones as NukeZone[]).slice(-32) : [],
        worldNuked: Boolean(msg.worldNuked),
      };
      if (sender && (!room.hostId || sender.role === 'host')) room.hostId = from;
      if (to === 'server') {
        return { room, from, to, cachedInit: null, skipBroadcast: true };
      }
    }

    if (type === 'block' && room.world) {
      const x = Number(msg.x);
      const y = Number(msg.y);
      const z = Number(msg.z);
      const v = Number(msg.v);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) && Number.isFinite(v)) {
        room.world.edits.set(`${x},${y},${z}`, v);
      }
    }

    if (type === 'nuke' && room.world) {
      if (msg.clearEdits) {
        room.world.edits.clear();
        room.world.nukeZones = [];
        room.world.worldNuked = false;
      } else if (msg.mode === 'world') {
        room.world.worldNuked = true;
      } else if (msg.mode === 'destroyer') {
        const x = Number(msg.x);
        const y = Number(msg.y);
        const z = Number(msg.z);
        const r = Number.isFinite(Number(msg.r)) ? Number(msg.r) : 130;
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
          room.world.nukeZones.push({ x, y, z, r: Math.min(250, Math.max(10, r)), col: true });
          if (room.world.nukeZones.length > 32) room.world.nukeZones.shift();
        }
      }
    }

    // If a guest asks for init and the host left/didn't respond or server already cached the world, serve cached init
    let cachedInit: Record<string, unknown> | null = null;
    if (type === 'req_init' && room.world && (!to || !room.clients.has(to) || to === 'server')) {
      cachedInit = this.buildCachedInit(room, from);
    }

    return { room, from, to, cachedInit, skipBroadcast: false };
  }

  listRooms(publicOnly = false): Array<{
    code: string;
    players: number;
    worldName: string;
    hostName: string;
    creative: boolean;
    gameMode: 'survival' | 'hardcore' | 'creative';
    worldTemplate: WorldTemplate;
    isPublic: boolean;
    persistent: boolean;
    hasHost: boolean;
    lastActive: number;
  }> {
    const out: Array<{
      code: string;
      players: number;
      worldName: string;
      hostName: string;
      creative: boolean;
      gameMode: 'survival' | 'hardcore' | 'creative';
      worldTemplate: WorldTemplate;
      isPublic: boolean;
      persistent: boolean;
      hasHost: boolean;
      lastActive: number;
    }> = [];
    for (const room of this.rooms.values()) {
      if (publicOnly && !room.isPublic) continue;
      out.push({
        code: room.key,
        players: room.clients.size,
        worldName: room.world?.name ?? `Room ${room.key}`,
        hostName: room.hostName,
        creative: Boolean(room.world?.creative),
        gameMode: room.world?.gameMode ?? 'survival',
        worldTemplate: room.world?.worldTemplate ?? 'classic',
        isPublic: room.isPublic,
        persistent: room.persistent,
        hasHost: Boolean(room.hostId && room.clients.has(room.hostId)),
        lastActive: room.lastActive,
      });
    }
    return out.sort((a, b) => b.players - a.players || (b.isPublic ? 1 : 0) - (a.isPublic ? 1 : 0) || a.code.localeCompare(b.code));
  }

  getStats(): { ok: true; rooms: number; publicRooms: number; players: number } {
    let players = 0;
    let publicRooms = 0;
    for (const room of this.rooms.values()) {
      players += room.clients.size;
      if (room.isPublic) publicRooms++;
    }
    return { ok: true, rooms: this.rooms.size, publicRooms, players };
  }
}
