import test from "node:test";
import assert from "node:assert/strict";
import {
  EYE_HEIGHT,
  PLAYER_RADIUS,
  STAIR,
  STAIR_RETURN,
  STAIR_LANDING,
  ATTIC_STAIR,
  roofHeight,
  canStand,
  floorHeight,
  movePlayer,
} from "../src/navigation.js";

const close = (actual, expected, tolerance = 0.001) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} should be near ${expected}`,
  );
const wall = { minX: 5, maxX: 5.2, minZ: 1, maxZ: 8, minY: 0, maxY: 3 };
const stairX = (STAIR.minX + STAIR.maxX) / 2;

test("eye and stair heights use the agreed scene coordinates", () => {
  close(EYE_HEIGHT, 1.6);
  close(floorHeight(stairX, STAIR.minZ), 0);
  close(floorHeight(stairX, 6.5), 0.8);
  close(floorHeight(stairX, STAIR.maxZ), 1.6);
  close(floorHeight(11.2, 8.25, 1.6), 1.6);
  close(floorHeight(9.4, 8.25, 2.4), 2.4);
  close(floorHeight(8.2, 8.25, 3.2), 3.2);
  close(floorHeight(8, 5, 3.2), 3.2);
  close(floorHeight(5, 5, 0), 0);
});

test("a long movement cannot tunnel through a wall", () => {
  const result = movePlayer({ x: 3, y: 0, z: 4 }, 8, 0, [wall]);
  assert.ok(result.x <= wall.minX - PLAYER_RADIUS + 0.001);
  assert.ok(result.x > 4.65);
  close(result.z, 4);
});

test("the player slides along a wall", () => {
  const result = movePlayer({ x: 4.7, y: 0, z: 2 }, 2, 3, [wall]);
  assert.ok(result.x < 4.78);
  close(result.z, 5);
});

test("furniture blocks the ground floor and leaves the upper floor usable", () => {
  const table = { minX: 7, maxX: 9, minZ: 2, maxZ: 3, minY: 0.6, maxY: 0.9 };
  const ground = movePlayer({ x: 6, y: 0, z: 2.5 }, 4, 0, [table]);
  assert.ok(ground.x < 6.78);
  const upper = movePlayer({ x: 6, y: 3.2, z: 2.5 }, 4, 0, [table]);
  close(upper.x, 10);
  close(upper.y, 3.2);
});

test("overhead walls consider the full standing height", () => {
  const lowBeam = { minX: 6, maxX: 6.2, minZ: 2, maxZ: 5, minY: 1.4, maxY: 2 };
  const result = movePlayer({ x: 5, y: 0, z: 3 }, 3, 0, [lowBeam]);
  assert.ok(result.x < 5.78);
});

test("one long free move and many short moves agree", () => {
  const origin = { x: 8, y: 0, z: 3 };
  const once = movePlayer(origin, 3, 2);
  let many = origin;
  for (let i = 0; i < 100; i += 1) many = movePlayer(many, 0.03, 0.02);
  close(once.x, many.x);
  close(once.z, many.z);
});

test("stairs connect the ground and upper landing in both directions", () => {
  let upstairs = movePlayer({ x: stairX, y: 0, z: 5.05 }, 0, 3.2);
  close(upstairs.z, 8.25);
  close(upstairs.y, 1.6);
  upstairs = movePlayer(upstairs, 7.75 - stairX, 0);
  close(upstairs.y, 3.2);
  const landingExit = movePlayer(upstairs, -1, 0);
  close(landingExit.x, 6.75);
  close(landingExit.y, 3.2);
  let downstairs = movePlayer(upstairs, stairX - 7.75, 0);
  downstairs = movePlayer(downstairs, 0, -3.2);
  close(downstairs.z, 5.05);
  close(downstairs.y, 0);
});

test("the flight guard stops sideways departure and entry", () => {
  const halfway = { x: stairX, y: 0.8, z: 6.5 };
  const departure = movePlayer(halfway, 3, 0);
  assert.ok(departure.x <= STAIR.maxX - PLAYER_RADIUS + 0.001);
  close(departure.y, 0.8);
  const lowerEntry = movePlayer({ x: 10, y: 0, z: 6.5 }, 3, 0);
  assert.ok(lowerEntry.x <= STAIR.minX);
  close(lowerEntry.y, 0);
  const upperEntry = movePlayer({ x: 9.4, y: 3.2, z: 7 }, 0, 2);
  assert.ok(upperEntry.z <= STAIR_RETURN.minZ);
  close(upperEntry.y, 3.2);
});

test("second flight rises in the reverse direction and preserves lower floors", () => {
  close(floorHeight(4.3, ATTIC_STAIR.maxZ, 3.2), 3.2);
  close(floorHeight(4.3, 5.95, 4.8), 4.8);
  close(floorHeight(4.3, ATTIC_STAIR.minZ, 6.4), 6.4);
  close(floorHeight(4.3, 5.95, 0), 0);
  assert.equal(floorHeight(4.3, 8.25, 6.4), null);
});

test("pitched roof clearance stops a standing player at low eaves", () => {
  assert.ok(roofHeight(6, 7) > roofHeight(0.4, 7) + 2);
  assert.ok(canStand(6, 6.4, 7));
  assert.equal(canStand(0.4, 6.4, 7), false);
  const stopped = movePlayer({ x: 6, y: 6.4, z: 7 }, -5, 0);
  assert.ok(stopped.x > 2.8);
  assert.ok(canStand(stopped.x, stopped.y, stopped.z));
});

test("an upstairs player cannot step into the opening from its south edge", () => {
  const result = movePlayer({ x: stairX, y: 3.2, z: 5 }, 0, 3);
  assert.ok(result.z < 5.4);
  close(result.y, 3.2);
});

test("building bounds prevent walking outside", () => {
  const result = movePlayer({ x: 7, y: 0, z: 5 }, 40, 40);
  assert.ok(result.x <= 11.69 && result.x > 11.62);
  assert.ok(result.z <= 16.19 && result.z > 16.12);
});

test("invalid deltas are rejected", () => {
  assert.throws(() => movePlayer({ x: 1, y: 0, z: 1 }, NaN, 0), TypeError);
});

test("half landing supports a turn and stops unsupported departures", () => {
  const p = { x: stairX, y: 1.6, z: 8.25 };
  const turn = movePlayer(p, 0, 0.2);
  close(turn.y, STAIR_LANDING.y);
  close(turn.x, stairX);
  const stopped = movePlayer(turn, 0, 3);
  assert.ok(stopped.z < STAIR_LANDING.maxZ + 0.06);
  close(stopped.y, 1.6);
});
