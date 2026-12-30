/**
 * Pure WebXR / Meta Quest VR math & controller mapping helpers.
 * Mirrors the exact inline WebXR logic embedded in Build X.html so it can be unit-tested cleanly.
 */

export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];

export function mulMat4(a: ArrayLike<number>, b: ArrayLike<number>): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function invertRigidMat4(m: ArrayLike<number>): Mat4 {
  const out = new Float32Array(16);
  // Transpose upper 3x3 rotation
  out[0] = m[0];
  out[1] = m[4];
  out[2] = m[8];
  out[3] = 0;
  out[4] = m[1];
  out[5] = m[5];
  out[6] = m[9];
  out[7] = 0;
  out[8] = m[2];
  out[9] = m[6];
  out[10] = m[10];
  out[11] = 0;
  const tx = m[12];
  const ty = m[13];
  const tz = m[14];
  out[12] = -(out[0] * tx + out[4] * ty + out[8] * tz);
  out[13] = -(out[1] * tx + out[5] * ty + out[9] * tz);
  out[14] = -(out[2] * tx + out[6] * ty + out[10] * tz);
  out[15] = 1;
  return out;
}

export function yawTranslateMat4(x: number, y: number, z: number, yaw: number): Mat4 {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]);
}

export function transformPointMat4(m: ArrayLike<number>, p: Vec3): Vec3 {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

export function transformDirMat4(m: ArrayLike<number>, d: Vec3): Vec3 {
  const rx = m[0] * d[0] + m[4] * d[1] + m[8] * d[2];
  const ry = m[1] * d[0] + m[5] * d[1] + m[9] * d[2];
  const rz = m[2] * d[0] + m[6] * d[1] + m[10] * d[2];
  const len = Math.hypot(rx, ry, rz) || 1;
  return [rx / len, ry / len, rz / len];
}

export function buildXrViewProj(
  anchor: Vec3,
  snapYaw: number,
  viewTransformMatrix: ArrayLike<number>,
  projectionMatrix: ArrayLike<number>
): { viewProj: Mat4; eyeWorld: Vec3; forwardWorld: Vec3 } {
  const worldFromRef = yawTranslateMat4(anchor[0], anchor[1], anchor[2], snapYaw);
  const worldFromView = mulMat4(worldFromRef, viewTransformMatrix);
  const viewFromWorld = invertRigidMat4(worldFromView);
  const viewProj = mulMat4(projectionMatrix, viewFromWorld);
  const eyeWorld = transformPointMat4(worldFromView, [0, 0, 0]);
  const forwardWorld = transformDirMat4(worldFromView, [0, 0, -1]);
  return { viewProj, eyeWorld, forwardWorld };
}

export function computeXrRay(
  anchor: Vec3,
  snapYaw: number,
  poseMatrix: ArrayLike<number>
): { origin: Vec3; dir: Vec3 } {
  const worldFromRef = yawTranslateMat4(anchor[0], anchor[1], anchor[2], snapYaw);
  const worldFromRay = mulMat4(worldFromRef, poseMatrix);
  return {
    origin: transformPointMat4(worldFromRay, [0, 0, 0]),
    dir: transformDirMat4(worldFromRay, [0, 0, -1]),
  };
}

export function applyDeadzone(val: number, dz = 0.15): number {
  const a = Math.abs(val);
  if (a < dz) return 0;
  return (Math.sign(val) * (a - dz)) / (1 - dz);
}

/**
 * Maps Meta Quest left thumbstick axes (xr-standard: axes[2]=X, axes[3]=Y)
 * into world XZ velocity relative to the player's current headset yaw.
 */
export function mapQuestThumbstickMove(
  axisX: number,
  axisY: number,
  headForwardXZ: [number, number],
  deadzone = 0.15
): { dx: number; dz: number; magnitude: number } {
  const sx = applyDeadzone(axisX, deadzone);
  const sy = applyDeadzone(axisY, deadzone);
  // On Meta Quest xr-standard: axisY = -1 is push forward, +1 is pull back
  const forward = -sy;
  const strafe = sx;
  const mag = Math.min(1, Math.hypot(forward, strafe));
  if (mag === 0) return { dx: 0, dz: 0, magnitude: 0 };

  const fLen = Math.hypot(headForwardXZ[0], headForwardXZ[1]) || 1;
  const fx = headForwardXZ[0] / fLen;
  const fz = headForwardXZ[1] / fLen;
  // Right vector = cross(forward, up(0,1,0)) = (-fz, fx)
  const rx = -fz;
  const rz = fx;

  const rawX = fx * forward + rx * strafe;
  const rawZ = fz * forward + rz * strafe;
  const rLen = Math.hypot(rawX, rawZ) || 1;
  return {
    dx: (rawX / rLen) * mag,
    dz: (rawZ / rLen) * mag,
    magnitude: mag,
  };
}

/**
 * Snap-turn / smooth-turn handler for Meta Quest right thumbstick X.
 * Uses hysteresis (engage > 0.65, reset < 0.35) so a flick turns exactly once.
 */
export function stepSnapTurn(
  axisX: number,
  currentYaw: number,
  armed: boolean,
  dt: number,
  smoothMode: boolean,
  snapStepRad = Math.PI / 6,
  smoothSpeedRad = 2.0
): { yaw: number; armed: boolean; turned: boolean } {
  if (smoothMode) {
    const sx = applyDeadzone(axisX, 0.18);
    if (sx === 0) return { yaw: currentYaw, armed: true, turned: false };
    return { yaw: currentYaw - sx * smoothSpeedRad * dt, armed: true, turned: true };
  }
  if (armed && Math.abs(axisX) > 0.65) {
    return {
      yaw: currentYaw - Math.sign(axisX) * snapStepRad,
      armed: false,
      turned: true,
    };
  }
  if (!armed && Math.abs(axisX) < 0.35) {
    return { yaw: currentYaw, armed: true, turned: false };
  }
  return { yaw: currentYaw, armed, turned: false };
}

export function raycastVoxel(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  getBlock: (x: number, y: number, z: number) => number,
  waterId = 6
): { p: [number, number, number]; v: number; last: [number, number, number] | null; dist: number } | null {
  let last: [number, number, number] | null = null;
  for (let t = 0; t <= maxDist; t += 0.04) {
    const p: [number, number, number] = [
      Math.floor(origin[0] + dir[0] * t),
      Math.floor(origin[1] + dir[1] * t),
      Math.floor(origin[2] + dir[2] * t),
    ];
    const v = getBlock(p[0], p[1], p[2]);
    if (v && v !== waterId) {
      return { p, v, last, dist: t };
    }
    last = p;
  }
  return null;
}
