import { insideFootprint } from "./layout.js";

// Coordinates use metres and player positions describe the soles of the feet.
export const EYE_HEIGHT = 1.7;
export const PLAYER_RADIUS = 0.23;
export const PLAYER_HEIGHT = 1.8;
export const UPPER_ATRIUM = Object.freeze({
  minX: 0.16,
  maxX: 7.62,
  minZ: 0.16,
  maxZ: 2.35,
});
export function insideUpperAtrium(x, z, margin = 0) {
  return (
    x > UPPER_ATRIUM.minX - margin &&
    x < UPPER_ATRIUM.maxX + margin &&
    z > UPPER_ATRIUM.minZ - margin &&
    z < UPPER_ATRIUM.maxZ + margin
  );
}
export const STAIR = Object.freeze({
  minX: 10.6,
  maxX: 11.8,
  minZ: 8.1,
  maxZ: 11.3,
  upperY: 1.6,
  height: 1.6,
  baseY: 0,
  direction: 1,
});
export const STAIR_RETURN = Object.freeze({
  minX: 8.2, maxX: 10.6, minZ: 11.35, maxZ: 12.55,
  baseY: 1.6, upperY: 3.2, height: 1.6, direction: -1, axis: "x",
});
export const STAIR_LANDING = Object.freeze({
  minX: 10.6, maxX: 11.8, minZ: 11.3, maxZ: 12.65, y: 1.6,
});
export const STAIR_HOLE = Object.freeze({
  minX: 8.2,
  maxX: 11.9,
  minZ: 8.1,
  maxZ: 12.65,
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
  { ...STAIR_RETURN, hole: STAIR_HOLE },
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
const EPSILON = 1e-7;
const MAX_STEP = 0.12;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function flightCoordinates(x, z, stair) {
  return stair.axis === "x"
    ? { along: x, cross: z, min: stair.minX, max: stair.maxX, crossMin: stair.minZ, crossMax: stair.maxZ }
    : { along: z, cross: x, min: stair.minZ, max: stair.maxZ, crossMin: stair.minX, crossMax: stair.maxX };
}
const withinWidth = (p) => p.cross >= p.crossMin - EPSILON && p.cross <= p.crossMax + EPSILON;
function supportedStair(x, y, z) {
  return FLIGHTS.some((stair) => {
    const p = flightCoordinates(x, z, stair);
    if (!withinWidth(p) || p.along < p.min - EPSILON || p.along > p.max + EPSILON) return false;
    const fraction = clamp((p.along - p.min) / (p.max - p.min), 0, 1);
    const height = stair.baseY + (stair.direction === 1 ? fraction : 1 - fraction) * stair.height;
    return Math.abs(height - y) < 0.13;
  }) || (Math.abs(y - STAIR_LANDING.y) < 0.13 &&
    x >= STAIR_LANDING.minX && x <= STAIR_LANDING.maxX &&
    z >= STAIR_LANDING.minZ && z <= STAIR_LANDING.maxZ);
}

/**
 * Return the walkable surface below the player.
 *
 * previousY identifies the occupied floor outside the stair shaft. The ramp
 * connects both floors and the short level section at its top meets the landing.
 * movePlayer applies the opening and guard rules before accepting this height.
 */
export function floorHeight(x, z, previousY = 0) {
  if (Math.abs(previousY - STAIR_LANDING.y) < 0.25 &&
      x >= STAIR_LANDING.minX && x <= STAIR_LANDING.maxX &&
      z >= STAIR_LANDING.minZ && z <= STAIR_LANDING.maxZ)
    return STAIR_LANDING.y;
  for (const stair of FLIGHTS) {
    if (previousY < stair.baseY - 0.25 || previousY > stair.upperY + 0.25)
      continue;
    const p = flightCoordinates(x, z, stair);
    if (withinWidth(p) && p.along >= p.min - EPSILON && p.along <= p.max + EPSILON) {
      const fraction = clamp((p.along - p.min) / (p.max - p.min), 0, 1);
      return (
        stair.baseY +
        (stair.direction === 1 ? fraction : 1 - fraction) * stair.height
      );
    }
  }
  const level = clamp(Math.round(previousY / 3.2), 0, 2) * 3.2;
  if (!insideFootprint(x, z, level)) return null;
  if (level === 3.2 && insideUpperAtrium(x, z)) return null;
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
    const p = flightCoordinates(x, z, stair);
    const old = flightCoordinates(previous.x, previous.z, stair);
    const holeMin = stair.axis === "x" ? hole.minX : hole.minZ;
    const holeMax = stair.axis === "x" ? hole.maxX : hole.maxZ;
    const crossMin = stair.axis === "x" ? hole.minZ : hole.minX;
    const crossMax = stair.axis === "x" ? hole.maxZ : hole.maxX;
    const bottomGap =
      stair.direction === 1
        ? p.along > holeMin - PLAYER_RADIUS && p.along < p.min
        : p.along < holeMax + PLAYER_RADIUS && p.along > p.max;
    if (
      previous.y > stair.upperY - 0.25 &&
      p.cross > crossMin - PLAYER_RADIUS &&
      p.cross < crossMax + PLAYER_RADIUS &&
      bottomGap
    )
      return false;
    const onFlight = p.along > p.min + EPSILON && p.along < p.max - EPSILON;
    const currentOnFlight =
      withinWidth(old) && old.along > old.min + EPSILON && old.along < old.max - EPSILON;
    const candidateOnFlight = withinWidth(p) && onFlight;
    const safeMin = p.crossMin + PLAYER_RADIUS;
    const safeMax = p.crossMax - PLAYER_RADIUS;
    if (
      (candidateOnFlight || (currentOnFlight && onFlight)) &&
      (p.cross < safeMin || p.cross > safeMax)
    )
      return false;
    if (
      candidateOnFlight &&
      !withinWidth(old) &&
      p.along > p.min + 0.15 &&
      p.along < p.max - 0.15
    )
      return false;
  }
  return true;
}

export function canStand(x, y, z, colliders = []) {
  const height = floorHeight(x, z, y);
  return (
    height !== null && Math.abs(height - y) < 0.13 &&
    (insideFootprint(x, z, Math.round(y / 3.2) * 3.2, PLAYER_RADIUS + 0.08) ||
      supportedStair(x, y, z)) &&
    !(Math.abs(y - 3.2) < 0.05 && insideUpperAtrium(x, z, PLAYER_RADIUS)) &&
    !blockedByObstacle(x, y, z, colliders)
  );
}

function tryPosition(previous, x, z, colliders) {
  const level = clamp(Math.round(previous.y / 3.2), 0, 2) * 3.2;
  const y = floorHeight(x, z, previous.y);
  if (!insideFootprint(x, z, level, PLAYER_RADIUS + 0.08) &&
      (y === null || !supportedStair(x, y, z))) return previous;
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
