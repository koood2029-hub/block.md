import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RelayHub,
  sanitizeRoomCode,
  sanitizePlayerId,
  sanitizePlayerName,
} from './relayLogic';

test('sanitize helpers normalize room codes, IDs, and names', () => {
  assert.equal(sanitizeRoomCode('quest 1!@#'), 'QUEST1');
  assert.equal(sanitizeRoomCode(''), 'BUILDX');
  assert.equal(sanitizeRoomCode('a'.repeat(30)), 'A'.repeat(16));
  assert.equal(sanitizePlayerId('  p_1234  '), 'p_1234');
  assert.equal(sanitizePlayerName('   '), 'Player');
  assert.equal(sanitizePlayerName('Alex'), 'Alex');
});

test('RelayHub join, welcome peer list, host tracking, and leave cleanup', () => {
  const hub = new RelayHub<string>();
  const r1 = hub.join('quest', 'host1', 'Sam', 'host', 'res1');
  assert.equal(r1.room.key, 'QUEST');
  assert.equal(r1.welcome.hostId, 'host1');
  assert.deepEqual(r1.welcome.peers, []);

  const r2 = hub.join('QUEST', 'guest1', 'Alex', 'guest', 'res2');
  assert.equal(r2.welcome.hostId, 'host1');
  assert.equal(r2.welcome.peers.length, 1);
  assert.equal(r2.welcome.peers[0].id, 'host1');
  assert.equal(hub.getStats().rooms, 1);
  assert.equal(hub.getStats().players, 2);

  // Stale response handle must not remove the live client
  const staleLeave = hub.leave('QUEST', 'guest1', 'wrong-res');
  assert.equal(staleLeave, null);
  assert.equal(hub.getStats().players, 2);

  // Removing host promotes guest while keeping room alive
  hub.leave('QUEST', 'host1', 'res1');
  assert.equal(hub.getOrCreateRoom('QUEST').hostId, 'guest1');
  assert.equal(hub.getStats().players, 1);

  // Removing last player deletes the room
  hub.leave('QUEST', 'guest1', 'res2');
  assert.equal(hub.getStats().rooms, 0);
  assert.equal(hub.getStats().players, 0);
});

test('RelayHub caches world init + incremental block edits for late joiners', () => {
  const hub = new RelayHub<string>();
  hub.join('WORLD1', 'host1', 'Sam', 'host', 'res1');
  hub.applyMessage({
    type: 'init',
    room: 'WORLD1',
    from: 'host1',
    seed: 4242,
    name: 'VR Base',
    creative: true,
    clock: 120,
    edits: [['1000,25,1000', 12]],
    mach: [],
  });
  hub.applyMessage({
    type: 'block',
    room: 'WORLD1',
    from: 'host1',
    x: 1001,
    y: 25,
    z: 1000,
    v: 13,
  });
  // Idempotent overwrite of same block coordinate
  hub.applyMessage({
    type: 'block',
    room: 'WORLD1',
    from: 'host1',
    x: 1001,
    y: 25,
    z: 1000,
    v: 24,
  });

  // Host leaves, guest joins and requests init from missing host
  hub.leave('WORLD1', 'host1', 'res1');
  hub.join('WORLD1', 'guest2', 'VRPal', 'guest', 'res2');
  hub.applyMessage({
    type: 'init',
    room: 'WORLD1',
    from: 'guest2',
    seed: 4242,
    name: 'VR Base',
    creative: true,
    clock: 120,
    edits: [
      ['1000,25,1000', 12],
      ['1001,25,1000', 24],
    ],
    mach: [],
  });
  const res = hub.applyMessage({
    type: 'req_init',
    room: 'WORLD1',
    from: 'guest2',
    to: 'missing-host',
  });
  assert.ok(res.cachedInit);
  assert.equal(res.cachedInit.seed, 4242);
  assert.equal(res.cachedInit.creative, true);
  assert.deepEqual(res.cachedInit.edits, [
    ['1000,25,1000', 12],
    ['1001,25,1000', 24],
  ]);
});

test('RelayHub stores latest VR player pose including hands', () => {
  const hub = new RelayHub<string>();
  hub.join('VR1', 'p1', 'QuestUser', 'guest', 'r1');
  hub.applyMessage({
    type: 'pos',
    room: 'VR1',
    from: 'p1',
    state: {
      x: 1002,
      y: 26,
      z: 998,
      yaw: 1.2,
      pit: 0.1,
      vr: true,
      lHand: [1001.8, 27.1, 997.7],
      rHand: [1002.2, 27.2, 997.6],
    },
  });
  const joiner = hub.join('VR1', 'p2', 'Host', 'host', 'r2');
  assert.equal(joiner.welcome.peers[0].state?.vr, true);
  assert.deepEqual(joiner.welcome.peers[0].state?.rHand, [1002.2, 27.2, 997.6]);
});

test('RelayHub caches to:server init with skipBroadcast and delivers cachedInit on guest join', () => {
  const hub = new RelayHub<string>();
  hub.join('LOBBY', 'host1', 'Sam', 'host', 'r1');
  const initRes = hub.applyMessage({
    type: 'init',
    room: 'LOBBY',
    from: 'host1',
    to: 'server',
    seed: 777,
    name: 'Dingle World',
    creative: false,
    clock: 45,
    edits: [['2500000,25,2500000', 4]],
    mach: [],
  });
  assert.equal(initRes.skipBroadcast, true);

  const guestJoin = hub.join('LOBBY', 'guest1', 'PhonePal', 'guest', 'r2');
  assert.ok(guestJoin.cachedInit);
  assert.equal(guestJoin.cachedInit.seed, 777);
  assert.equal(guestJoin.cachedInit.name, 'Dingle World');
  assert.equal(guestJoin.cachedInit.to, 'guest1');
  assert.deepEqual(guestJoin.cachedInit.edits, [['2500000,25,2500000', 4]]);
});

test('RelayHub validates PNG skins, clears edits on nuke clearEdits, and lists rooms sorted', () => {
  const hub = new RelayHub<string>();
  hub.join('ALPHA', 'h1', 'HostA', 'host', 'r1');
  hub.join('BETA', 'h2', 'HostB', 'host', 'r2');
  hub.join('BETA', 'g2', 'GuestB', 'guest', 'r3');

  const png = 'data:image/png;base64,iVBORw0KGgo=';
  hub.applyMessage({ type: 'skin', room: 'ALPHA', from: 'h1', skinData: png });
  const joinAlpha = hub.join('ALPHA', 'g1', 'GuestA', 'guest', 'r4');
  assert.equal(joinAlpha.welcome.peers[0].skinData, png);

  // Reject non-PNG skin strings
  hub.applyMessage({ type: 'skin', room: 'ALPHA', from: 'h1', skinData: 'javascript:alert(1)' });
  const joinAlpha2 = hub.join('ALPHA', 'g3', 'GuestA2', 'guest', 'r5');
  assert.equal(joinAlpha2.welcome.peers.find((p) => p.id === 'h1')?.skinData, null);

  // Update name from pos packet
  hub.applyMessage({ type: 'pos', room: 'BETA', from: 'g2', state: { x: 1, y: 2, z: 3, name: 'Renamed' } });
  const betaRooms = hub.listRooms();
  assert.equal(betaRooms.length, 2);
  assert.equal(betaRooms[0].code, 'ALPHA'); // 3 players
  assert.equal(betaRooms[0].players, 3);
  assert.equal(betaRooms[1].code, 'BETA'); // 2 players
  assert.equal(betaRooms[1].hasHost, true);

  // Nuke with clearEdits wipes cached edits
  hub.applyMessage({
    type: 'init',
    room: 'ALPHA',
    from: 'h1',
    to: 'server',
    seed: 9,
    name: 'Nuke Test',
    creative: true,
    clock: 10,
    edits: [['1,1,1', 2]],
    mach: [],
  });
  hub.applyMessage({ type: 'nuke', room: 'ALPHA', from: 'h1', mode: 'destroyer', x: 2500000, y: 25, z: 2500000, r: 130 });
  const afterDestroyer = hub.join('ALPHA', 'g5', 'GuestDestroyer', 'guest', 'r7');
  assert.equal((afterDestroyer.cachedInit?.nukeZones as Array<unknown>)?.length, 1);

  hub.applyMessage({ type: 'nuke', room: 'ALPHA', from: 'h1', mode: 'world' });
  const afterWorldNuke = hub.join('ALPHA', 'g6', 'GuestWorld', 'guest', 'r8');
  assert.equal(afterWorldNuke.cachedInit?.worldNuked, true);

  hub.applyMessage({ type: 'nuke', room: 'ALPHA', from: 'h1', clearEdits: true });
  const afterRepair = hub.join('ALPHA', 'g4', 'GuestAfter', 'guest', 'r6');
  assert.deepEqual(afterRepair.cachedInit?.edits, []);
  assert.deepEqual(afterRepair.cachedInit?.nukeZones, []);
  assert.equal(afterRepair.cachedInit?.worldNuked, false);
});

test('RelayHub keeps persistent public server rooms online when players disconnect and preserves gameMode/worldTemplate', () => {
  const hub = new RelayHub<string>();
  hub.join('PUB01', 'host99', 'DingleKing', 'host', 'r1', { isPublic: true, persistent: true });
  hub.applyMessage({
    type: 'init',
    room: 'PUB01',
    from: 'host99',
    to: 'server',
    seed: 9001,
    name: 'Angel Sky Server',
    gameMode: 'hardcore',
    worldTemplate: 'skyblock',
    isPublic: true,
    persistent: true,
    clock: 40,
    edits: [['100,20,100', 55]],
    mach: [],
  });

  // Host temporarily disconnects -> room persists!
  hub.leave('PUB01', 'host99', 'r1');
  const rooms = hub.listRooms(true);
  assert.equal(rooms.length, 1);
  assert.equal(rooms[0].code, 'PUB01');
  assert.equal(rooms[0].players, 0);
  assert.equal(rooms[0].isPublic, true);
  assert.equal(rooms[0].gameMode, 'hardcore');
  assert.equal(rooms[0].worldTemplate, 'skyblock');

  // New guest joins persistent room and receives full cachedInit even with host offline
  const guestJoin = hub.join('PUB01', 'guest77', 'SkyExplorer', 'guest', 'r2');
  assert.ok(guestJoin.cachedInit);
  assert.equal(guestJoin.cachedInit.gameMode, 'hardcore');
  assert.equal(guestJoin.cachedInit.worldTemplate, 'skyblock');
  assert.deepEqual(guestJoin.cachedInit.edits, [['100,20,100', 55]]);

  // Explicit close removes the persistent room
  assert.equal(hub.closeRoom('PUB01'), true);
  assert.equal(hub.listRooms(true).length, 0);

  hub.join('PVP01', 'hostpvp', 'ArenaHost', 'host', 'r3', { isPublic: true, persistent: true });
  hub.applyMessage({
    type: 'init',
    room: 'PVP01',
    from: 'hostpvp',
    to: 'server',
    seed: 1234,
    name: 'PvP Arena',
    gameMode: 'survival',
    worldTemplate: 'pvp',
    isPublic: true,
    persistent: true,
    clock: 0,
    edits: [],
    mach: [],
  });
  const pvpRooms = hub.listRooms(true);
  assert.equal(pvpRooms.find((r) => r.code === 'PVP01')?.worldTemplate, 'pvp');

  hub.join('SMP01', 'hostsmp', 'SmpHost', 'host', 'r4', { isPublic: true, persistent: true });
  hub.applyMessage({
    type: 'init',
    room: 'SMP01',
    from: 'hostsmp',
    to: 'server',
    seed: 5555,
    name: 'PvP SMP Live',
    gameMode: 'survival',
    worldTemplate: 'smp',
    isPublic: true,
    persistent: true,
    clock: 0,
    edits: [],
    mach: [],
  });
  hub.leave('SMP01', 'hostsmp', 'r4');
  // Even after idle timeout passes, persistent public SMP room stays live!
  const smpRoom = hub.getOrCreateRoom('SMP01');
  smpRoom.lastActive = Date.now() - 24 * 60 * 60 * 1000;
  assert.equal(hub.pruneStaleRooms(1000), 0);
  assert.equal(hub.listRooms(true).find((r) => r.code === 'SMP01')?.worldTemplate, 'smp');

  for (const tpl of ['skyfactory', 'luckywars'] as const) {
    const code = tpl.toUpperCase();
    hub.join(code, 'h_' + tpl, 'Host', 'host', 'rx_' + tpl, { isPublic: true, persistent: true });
    hub.applyMessage({
      type: 'init',
      room: code,
      from: 'h_' + tpl,
      to: 'server',
      seed: 42,
      name: tpl,
      gameMode: 'survival',
      worldTemplate: tpl,
      isPublic: true,
      persistent: true,
      clock: 0,
      edits: [],
      mach: [],
    });
    assert.equal(hub.listRooms(true).find((r) => r.code === code)?.worldTemplate, tpl);
  }
});

