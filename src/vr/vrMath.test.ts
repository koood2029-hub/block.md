import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeadzone,
  buildXrViewProj,
  computeXrRay,
  invertRigidMat4,
  mapQuestThumbstickMove,
  mulMat4,
  raycastVoxel,
  stepSnapTurn,
  yawTranslateMat4,
} from './vrMath';

const approx = (actual: number, expected: number, eps = 1e-4) => {
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${actual} ≈ ${expected} (±${eps})`);
};

test('invertRigidMat4 produces identity when multiplied with original', () => {
  const m = yawTranslateMat4(12.5, 4, -7.25, 0.85);
  const inv = invertRigidMat4(m);
  const prod = mulMat4(m, inv);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      approx(prod[c * 4 + r], r === c ? 1 : 0);
    }
  }
});

test('yawTranslateMat4 forward matches Build X camera convention (-sin(yaw), -cos(yaw))', () => {
  const yaw = Math.PI / 3;
  const m = yawTranslateMat4(10, 20, 30, yaw);
  const ray = computeXrRay([10, 20, 30], yaw, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
  approx(ray.origin[0], 10);
  approx(ray.origin[1], 20);
  approx(ray.origin[2], 30);
  approx(ray.dir[0], -Math.sin(yaw));
  approx(ray.dir[1], 0);
  approx(ray.dir[2], -Math.cos(yaw));
});

test('buildXrViewProj places local-floor eye at player anchor + headset height', () => {
  const viewMat = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.2, 1.65, -0.1, 1]);
  const projMat = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]);
  const { eyeWorld, forwardWorld } = buildXrViewProj([1000, 24, 1000], 0, viewMat, projMat);
  approx(eyeWorld[0], 1000.2);
  approx(eyeWorld[1], 25.65);
  approx(eyeWorld[2], 999.9);
  approx(forwardWorld[0], 0);
  approx(forwardWorld[1], 0);
  approx(forwardWorld[2], -1);
});

test('applyDeadzone suppresses stick drift and rescales full throw', () => {
  assert.equal(applyDeadzone(0.05, 0.15), 0);
  assert.equal(applyDeadzone(-0.14, 0.15), 0);
  approx(applyDeadzone(1, 0.15), 1);
  approx(applyDeadzone(-1, 0.15), -1);
});

test('mapQuestThumbstickMove moves relative to headset forward direction', () => {
  // Looking straight ahead (-Z), pushing forward (axisY=-1) moves along -Z
  const fwd = mapQuestThumbstickMove(0, -1, [0, -1]);
  approx(fwd.dx, 0);
  approx(fwd.dz, -1);
  approx(fwd.magnitude, 1);

  // Looking straight ahead (-Z), pushing right (axisX=+1) strafes along +X
  const right = mapQuestThumbstickMove(1, 0, [0, -1]);
  approx(right.dx, 1);
  approx(right.dz, 0);

  // Looking east (+X), pushing forward (axisY=-1) moves along +X
  const eastFwd = mapQuestThumbstickMove(0, -1, [1, 0]);
  approx(eastFwd.dx, 1);
  approx(eastFwd.dz, 0);

  // Small drift inside deadzone produces zero velocity
  const idle = mapQuestThumbstickMove(0.05, -0.05, [0, -1]);
  assert.equal(idle.magnitude, 0);
});

test('stepSnapTurn enforces 30° hysteresis snap turns and smooth turn mode', () => {
  // Flick right turns right (negative yaw delta) once and disarms
  const t1 = stepSnapTurn(0.9, 0, true, 0.016, false);
  assert.equal(t1.turned, true);
  assert.equal(t1.armed, false);
  approx(t1.yaw, -Math.PI / 6);

  // Holding stick stays disarmed (no rapid spinning)
  const t2 = stepSnapTurn(0.9, t1.yaw, t1.armed, 0.016, false);
  assert.equal(t2.turned, false);
  assert.equal(t2.armed, false);
  approx(t2.yaw, t1.yaw);

  // Returning near center re-arms snap turn
  const t3 = stepSnapTurn(0.1, t2.yaw, t2.armed, 0.016, false);
  assert.equal(t3.armed, true);

  // Smooth turn integrates continuously by dt
  const s1 = stepSnapTurn(1.0, 0, true, 0.5, true, Math.PI / 6, 2.0);
  assert.equal(s1.turned, true);
  approx(s1.yaw, -1.0);
});

test('raycastVoxel hits solid block, skips water, and returns placement cell', () => {
  const world = new Map<string, number>([
    ['2,0,0', 6], // water (ignored)
    ['3,0,0', 3], // stone (solid)
  ]);
  const hit = raycastVoxel(
    [0.5, 0.5, 0.5],
    [1, 0, 0],
    6,
    (x, y, z) => world.get(`${x},${y},${z}`) ?? 0
  );
  assert.ok(hit);
  assert.deepEqual(hit.p, [3, 0, 0]);
  assert.equal(hit.v, 3);
  assert.deepEqual(hit.last, [2, 0, 0]);
});
