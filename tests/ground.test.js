import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildVilla, rooms } from "../src/world.js";
import { GROUND_LAYOUT as layout, GROUND_INFILL, insideFootprint } from "../src/layout.js";
import { floorHeight, canStand, movePlayer, STAIR, STAIR_RETURN, STAIR_LANDING } from "../src/navigation.js";

const villa = buildVilla(new THREE.Scene(), { textures: false });
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.015, `${a} != ${b}`);
function follow(start, route) {
  let p = { x: start[0], y: 0, z: start[1] };
  for (const [x, z] of route) {
    assert.ok(canStand(p.x, p.y, p.z, villa.obstacles), JSON.stringify(p));
    p = movePlayer(p, x - p.x, z - p.z, villa.obstacles);
    near(p.x, x); near(p.z, z); near(p.y, 0);
  }
  return p;
}

test("photo layout puts the staircase against the kitchen-back wall and keeps the bedrooms ahead", () => {
  const b = layout.bedroomB, a = layout.bedroomA;
  const stair = { x: (STAIR.minX + STAIR.maxX) / 2, z: (STAIR.minZ + STAIR_LANDING.maxZ) / 2 };
  assert.ok(stair.z > layout.living.z);
  assert.ok(12 - STAIR.maxX < 0.3);
  assert.equal(STAIR_RETURN.axis, "x");
  assert.equal(STAIR_RETURN.direction, -1);
  assert.ok(b.maxX < STAIR_RETURN.minX);
  assert.ok(a.minZ >= b.maxZ);
  assert.ok(layout.mahjong.x > b.minX && layout.mahjong.x < layout.living.x);
  assert.ok(layout.mahjong.z > layout.living.z && layout.mahjong.z < STAIR_LANDING.maxZ);
  assert.ok(Math.hypot(12 - layout.entrance.x, layout.entrance.z) <= 1.3);
  assert.ok(layout.kitchen.minX >= 12);
});

test("hall connects the one kitchen through the counter-side opening and returns", () => {
  follow([13, 1.2], [[11.4, 1.2], [11.4, 4.5], [13.4, 4.5], [11.4, 4.5], [11.4, 1.2], [13, 1.2]]);
});

test("photo sofas form a perpendicular corner with the long sofa in front of the kitchen", () => {
  const [long, short] = layout.sofas;
  near(long.rotation, -Math.PI / 2);
  near(short.rotation, Math.PI);
  assert.ok(long.width > short.width);
  assert.ok(long.x < layout.kitchen.minX && long.x > layout.living.x);
  const rug = { minX: 7.2 - 2.3, maxX: 7.2 + 2.3, minZ: 4.2 - 2.15, maxZ: 4.2 + 2.15 };
  assert.ok(long.z - long.width / 2 >= rug.minZ);
  assert.ok(long.z + long.width / 2 <= rug.maxZ);
  assert.ok(short.z > layout.living.z && short.z < STAIR_LANDING.minZ);
  const landing = rooms.find((room) => room.id === "landing");
  assert.ok(landing.look[0] < landing.point[0]);
  near(landing.look[2], landing.point[2]);
});

test("living room connects to both bedrooms around the mahjong table", () => {
  follow([8.3, 3.8], [
    [8.3, 5.8], [4.9, 5.8], [4.9, 7.45], [0.75, 7.45], [4.9, 7.45],
    [4.9, 13], [0.75, 13], [4.9, 13], [4.9, 5.8], [10.1, 5.8],
    [10.1, 5.05], [11.2, 5.05],
  ]);
});

test("television shares the bedroom door wall and has a clear passage before the coffee table", () => {
  assert.equal(layout.television.wallX, layout.bedroomA.maxX);
  assert.equal(layout.television.wallX, layout.bedroomB.maxX);
  const clearWidth = layout.coffee.x - layout.coffee.width / 2 - (layout.television.x + 0.225);
  assert.ok(clearWidth >= 1.2);
  for (const x of [5, 6.3])
    follow([x, 2.5], [[x, 3.5], [x, 4.5], [x, 5.65], [x, 2.5]]);
});

test("the shared TV and bedroom wall is two metres thick with full-depth door openings", () => {
  const sharedWall = villa.obstacles.find((obstacle) =>
    Math.abs(obstacle.minX - 0.5) < 0.001 &&
    Math.abs(obstacle.maxX - 2.5) < 0.001 &&
    Math.abs(obstacle.minZ) < 0.001 &&
    Math.abs(obstacle.maxZ - layout.bedroomB.minZ) < 0.001);
  assert.ok(sharedWall);
  near(sharedWall.maxY, 3.2);
  assert.equal(canStand(1.5, 0, 3.8, villa.obstacles), false);
  assert.equal(canStand(1.5, 0, layout.bedroomB.doorZ, villa.obstacles), true);
  assert.equal(canStand(1.5, 0, layout.bedroomA.doorZ, villa.obstacles), true);
});

test("the plant and bookshelf sit close to the living side of the shared wall", () => {
  const wallFace = layout.television.wallX;
  const { wallPlantBounds } = villa.groundModel.named;
  assert.ok(wallPlantBounds.min.x >= wallFace);
  assert.ok(wallPlantBounds.min.x - wallFace < 0.2);
  assert.ok(wallPlantBounds.min.z > 1.8);
  assert.ok(wallPlantBounds.max.z < 2.8);
  const { bookshelfBounds } = villa.groundModel.named;
  assert.ok(bookshelfBounds.min.x > wallFace);
  assert.ok(bookshelfBounds.min.x - wallFace < 0.1);
  assert.ok(wallPlantBounds.min.z > bookshelfBounds.max.z);
});

test("bay has one high table without chairs and wider floor-height glazing", () => {
  const tabletop = villa.obstacles.find((box) =>
    Math.abs(box.minX - (layout.dining.x - 1.25)) < 0.001 &&
    Math.abs(box.maxX - (layout.dining.x + 1.25)) < 0.001);
  assert.ok(tabletop);
  near(tabletop.maxY, layout.dining.height);
  assert.ok(layout.dining.height > 1);
  assert.ok(canStand(8.2, 0, 1.67, villa.obstacles));
  assert.ok(insideFootprint(5.5, -0.2, 0));
  assert.ok(insideFootprint(10.4, -0.2, 0));
});

test("mahjong table, bedroom partitions and U-shaped kitchen counters are solid", () => {
  const table = movePlayer({ x: 4.75, y: 0, z: layout.mahjong.z }, 2, 0, villa.obstacles);
  assert.ok(table.x < layout.mahjong.x - layout.mahjong.size / 2);
  const partition = movePlayer({ x: 1.5, y: 0, z: 8.7 }, 0, 1.2, villa.obstacles);
  assert.ok(partition.z < 9.22);
  const counter = movePlayer({ x: 13.4, y: 0, z: 4.5 }, 0, -2, villa.obstacles);
  assert.ok(counter.z > 3.5);
});

test("enlarged mahjong table and relocated plant do not intersect sofas or stair flights", () => {
  const { mahjongBounds, stairPlantBounds } = villa.groundModel.named;
  assert.ok(layout.mahjong.size >= 1.4);
  assert.ok(mahjongBounds.max.z < GROUND_INFILL[1].minZ);
  for (const item of layout.sofas) {
    const xAxis = Math.abs(Math.sin(item.rotation)) > 0.5;
    const halfX = xAxis ? 0.65 : item.width / 2 + 0.05;
    const halfZ = xAxis ? item.width / 2 + 0.05 : 0.65;
    const bounds = new THREE.Box3(
      new THREE.Vector3(item.x - halfX, 0, item.z - halfZ),
      new THREE.Vector3(item.x + halfX, 1.5, item.z + halfZ));
    assert.equal(mahjongBounds.intersectsBox(bounds), false);
    assert.equal(stairPlantBounds.intersectsBox(bounds), false);
  }
  for (const flight of [STAIR, STAIR_RETURN]) {
    const bounds = new THREE.Box3(
      new THREE.Vector3(flight.minX - 0.1, 0, flight.minZ - 0.1),
      new THREE.Vector3(flight.maxX + 0.1, 4, flight.maxZ + 0.1));
    assert.equal(mahjongBounds.intersectsBox(bounds), false);
    assert.equal(stairPlantBounds.intersectsBox(bounds), false);
  }
  follow([4.75, 7.45], [[4.75, 8.6], [4.75, 13], [4.75, 7.45]]);
});

test("kitchen extension exists only on ground floor with no invisible upper floor", () => {
  assert.equal(floorHeight(13.4, 4.5, 0), 0);
  for (const y of [3.2, 6.4]) {
    assert.equal(floorHeight(13.4, 4.5, y), null);
    assert.equal(canStand(13.4, y, 4.5, villa.obstacles), false);
    const stopped = movePlayer({ x: 11.4, y, z: 2.8 }, 3, 0, []);
    assert.ok(stopped.x < 11.7);
  }
  const stopped = movePlayer({ x: 13.4, y: 0, z: 4.5 }, 0, 5, []);
  assert.ok(stopped.z < 6.3);
  assert.equal(insideFootprint(13.4, 8, 0), false);
});

test("entry and watching television both face positive user Y without rotating the coordinate axes", () => {
  const entrance = rooms.find((r) => r.id === "entrance");
  const living = rooms.find((r) => r.id === "living");
  for (const room of [entrance, living]) {
    assert.ok(room.look[0] < room.point[0]);
    near(room.look[2], room.point[2]);
  }
  assert.deepEqual(layout.entrance.inward, [-1, 0, 0]);
  assert.deepEqual(layout.television.facing, [1, 0, 0]);
  const door = movePlayer({ x: 13, y: 0, z: 1.2 }, -1.6, 0, villa.obstacles);
  near(door.x, 11.4);
  const wall = movePlayer({ x: 13, y: 0, z: 1.9 }, -2, 0, villa.obstacles);
  assert.ok(wall.x > 12.2);
});

test("ground floor expands along both axes without adding unsupported upper floors", () => {
  for (const [x, z] of [[4.9, 15.5], [-1, 11]]) {
    assert.ok(canStand(x, 0, z, villa.obstacles));
    assert.equal(floorHeight(x, z, 3.2), null);
    assert.equal(floorHeight(x, z, 6.4), null);
  }
  for (const room of [layout.bedroomA, layout.bedroomB])
    assert.ok((room.maxX - room.minX) * (room.maxZ - room.minZ) > 20);
});

test("unconfirmed empty areas are solid infill while the bedroom corridor stays clear", () => {
  for (const area of GROUND_INFILL) {
    const x = (area.minX + area.maxX) / 2, z = (area.minZ + area.maxZ) / 2;
    assert.equal(canStand(x, 0, z, villa.obstacles), false);
  }
  const rearWall = GROUND_INFILL[1];
  assert.deepEqual(
    [12 - rearWall.maxX, 12 - rearWall.minX, rearWall.minZ, rearWall.maxZ],
    [0, 4, 10, 16],
  );
  assert.equal(canStand(7, 0, 13, villa.obstacles), true);
  follow([4.9, 9], [[4.9, 15.5], [4.9, 9]]);
});

test("wider hall connects bedrooms beside the mahjong table and solid white perimeter", () => {
  follow([4.9, 3.2], [[4.9, 7.45], [0.75, 7.45], [4.9, 7.45], [4.9, 13], [0.75, 13]]);
  assert.equal(layout.bedroomB.maxX, 2.5);
  const stopped = movePlayer({ x: -1, y: 0, z: 8.5 }, -2, 0, villa.obstacles);
  assert.ok(stopped.x > -1.7);
  assert.ok(villa.obstacles.some((o) => o.minX <= -4.5 && o.maxX >= -4.5 && o.minZ <= 0 && o.maxZ >= 16.5 && o.maxY === 3.2));
});

test("ground and top inspection remove the kitchen roof without hiding the floor", () => {
  villa.setView("ground");
  assert.equal(villa.groundModel.canopy.visible, false);
  assert.equal(villa.ground.visible, true);
  villa.setView("all", true);
  assert.equal(villa.groundModel.canopy.visible, true);
  assert.equal(rooms.filter((r) => r.id.startsWith("ground-bedroom-")).length, 2);
});
