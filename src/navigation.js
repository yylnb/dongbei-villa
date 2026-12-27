// Coordinates use metres and player positions describe the soles of the feet.
export const EYE_HEIGHT = 1.6;
export const PLAYER_RADIUS = 0.23;
export const PLAYER_HEIGHT = 1.72;
export const STAIR = Object.freeze({
  minX: 1.1,
  maxX: 2.8,
  minZ: 3.8,
  maxZ: 8.1,
  upperY: 3.2,
  height: 3.2,
  baseY: 0,
  direction: 1,
});
export const STAIR_HOLE = Object.freeze({
  minX: 0.85,
  maxX: 3.1,
  minZ: 3.5,
  maxZ: 8.1,
});
export const ATTIC_STAIR = Object.freeze({
  minX: 3.6,
  maxX: 5,
  minZ: 3.8,
  maxZ: 8.1,
  baseY: 3.2,
  upperY: 6.4,
  height: 3.2,
  direction: -1,
});
export const ATTIC_HOLE = Object.freeze({
  minX: 3.35,
  maxX: 5.25,
  minZ: 3.8,
  maxZ: 8.35,
});
export const FLIGHTS = [
  { ...STAIR, hole: STAIR_HOLE },
  { ...ATTIC_STAIR, hole: ATTIC_HOLE },
];
export const ROOF = Object.freeze({
  ridgeY: 10.1,
  ridgeX: 6,
  ridgeZ: 2.5,
  slopeX: 0.6,
  slopeZ: 1.15,
});
export function roofHeight(x, z) {
  return Math.max(
    ROOF.ridgeY - ROOF.slopeX * Math.abs(x - ROOF.ridgeX),
    ROOF.ridgeY - ROOF.slopeZ * Math.abs(z - ROOF.ridgeZ),
  );
}
const BOUNDS = { minX: 0.31, maxX: 11.69, minZ: 0.31, maxZ: 8.69 };
const EPSILON = 1e-7;
const MAX_STEP = 0.12;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const withinStairWidth = (x, stair) => x >= stair.minX && x <= stair.maxX;

/**
 * Return the walkable surface below the player.
 *
 * previousY identifies the occupied floor outside the stair shaft. The ramp
 * connects both floors and the short level section at its top meets the landing.
 * movePlayer applies the opening and guard rules before accepting this height.
 */
export function floorHeight(x, z, previousY = 0) {
  for (const stair of FLIGHTS) {
    if (previousY < stair.baseY - 0.25 || previousY > stair.upperY + 0.25)
      continue;
    if (withinStairWidth(x, stair) && z >= stair.minZ && z <= stair.maxZ) {
      const fraction = (z - stair.minZ) / (stair.maxZ - stair.minZ);
      return (
        stair.baseY +
        (stair.direction === 1 ? fraction : 1 - fraction) * stair.height
      );
    }
  }
  const level = clamp(Math.round(previousY / 3.2), 0, 2) * 3.2;
  for (const stair of FLIGHTS) {
    const hole = stair.hole;
    if (
      level === stair.upperY &&
      x >= hole.minX &&
      x <= hole.maxX &&
      z >= hole.minZ &&
      z <= hole.maxZ
    )
      return null;
  }
  return level;
}

function circleIntersectsBox(x, z, radius, box) {
  const nearestX = clamp(x, box.minX, box.maxX);
  const nearestZ = clamp(z, box.minZ, box.maxZ);
  const deltaX = x - nearestX;
  const deltaZ = z - nearestZ;
  return deltaX * deltaX + deltaZ * deltaZ < radius * radius - EPSILON;
}

function blockedByObstacle(x, y, z, colliders) {
  if (y > 6.15) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      if (
        roofHeight(
          x + Math.cos(angle) * PLAYER_RADIUS,
          z + Math.sin(angle) * PLAYER_RADIUS,
        ) <
        y + PLAYER_HEIGHT + 0.04
      )
        return true;
    }
  }
  return colliders.some((box) => {
    const minY = box.minY ?? 0;
    const maxY = box.maxY ?? 3;
    const verticalOverlap =
      y + PLAYER_HEIGHT > minY + EPSILON && y < maxY - EPSILON;
    return verticalOverlap && circleIntersectsBox(x, z, PLAYER_RADIUS, box);
  });
}

function allowedSurface(previous, x, z, y) {
  if (y === null || Math.abs(y - previous.y) > MAX_STEP + EPSILON) return false;

  for (const stair of FLIGHTS) {
    if (previous.y < stair.baseY - 0.25 || previous.y > stair.upperY + 0.25)
      continue;
    const hole = stair.hole;
    const bottomGap =
      stair.direction === 1
        ? z > hole.minZ - PLAYER_RADIUS && z < stair.minZ
        : z < hole.maxZ + PLAYER_RADIUS && z > stair.maxZ;
    if (
      previous.y > stair.upperY - 0.25 &&
      x > hole.minX - PLAYER_RADIUS &&
      x < hole.maxX + PLAYER_RADIUS &&
      bottomGap
    )
      return false;
    const onFlight = z > stair.minZ + EPSILON && z < stair.maxZ - EPSILON;
    const currentOnFlight =
      withinStairWidth(previous.x, stair) &&
      previous.z > stair.minZ + EPSILON &&
      previous.z < stair.maxZ - EPSILON;
    const candidateOnFlight = withinStairWidth(x, stair) && onFlight;
    const safeMinX = stair.minX + PLAYER_RADIUS;
    const safeMaxX = stair.maxX - PLAYER_RADIUS;
    if (
      (candidateOnFlight || (currentOnFlight && onFlight)) &&
      (x < safeMinX || x > safeMaxX)
    )
      return false;
    if (
      candidateOnFlight &&
      !withinStairWidth(previous.x, stair) &&
      z > stair.minZ + 0.15 &&
      z < stair.maxZ - 0.15
    )
      return false;
  }
  return true;
}

export function canStand(x, y, z, colliders = []) {
  return (
    x >= BOUNDS.minX &&
    x <= BOUNDS.maxX &&
    z >= BOUNDS.minZ &&
    z <= BOUNDS.maxZ &&
    !blockedByObstacle(x, y, z, colliders)
  );
}

function tryPosition(previous, x, z, colliders) {
  x = clamp(x, BOUNDS.minX, BOUNDS.maxX);
  z = clamp(z, BOUNDS.minZ, BOUNDS.maxZ);
  const y = floorHeight(x, z, previous.y);
  if (!allowedSurface(previous, x, z, y)) return previous;
  if (blockedByObstacle(x, y, z, colliders)) return previous;
  return { x, y, z };
}

/**
 * Move a vertical capsule's circular footprint through axis-aligned obstacles.
 * Small swept substeps prevent tunnelling during slow frames. Resolving each
 * axis separately lets the player slide along a wall instead of getting stuck.
 * Stair height is continuous so the camera stays steady over visual treads.
 */
export function movePlayer(position, dx, dz, colliders = []) {
  if (![position.x, position.y, position.z, dx, dz].every(Number.isFinite)) {
    throw new TypeError(
      "Player position and movement must contain finite numbers.",
    );
  }
  const substeps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06));
  const stepX = dx / substeps;
  const stepZ = dz / substeps;
  let result = { ...position };
  for (let step = 0; step < substeps; step += 1) {
    result = tryPosition(result, result.x + stepX, result.z, colliders);
    result = tryPosition(result, result.x, result.z + stepZ, colliders);
  }
  return result;
}
