import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildVilla, rooms } from "../src/world.js";
import {
  GROUND_LAYOUT as layout, GROUND_INFILL, GROUND_DOORS, GROUND_WALLS,
  GROUND_PLATFORM, GROUND_TOILETS, wallSegments, insideFootprint,
} from "../src/layout.js";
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
  assert.ok(layout.mahjong.z > layout.sofas[1].z && layout.mahjong.z < layout.bedroomA.minZ);
  assert.ok(Math.hypot(12 - layout.entrance.x, layout.entrance.z) <= 1.3);
  assert.ok(layout.kitchen.minX >= 12);
  near(STAIR.minZ, layout.kitchen.maxZ);
  near(layout.kitchen.maxX - layout.kitchen.minX, 6);
  near(layout.kitchen.maxZ - layout.kitchen.minZ, 5.4);
  near(STAIR_RETURN.minZ, 11.35);
  near(layout.rearToilet.minZ, 12.9);
});

test("hall connects the one kitchen through the counter-side opening and returns", () => {
  follow([13, 1.2], [[11.4, 1.2], [11.4, 4.5], [13.4, 4.5], [11.4, 4.5], [11.4, 1.2], [13, 1.2]]);
});

test("expanded kitchen has a clear route between its counters", () => {
  follow([13.4, 4.5], [[13.4, 5.4], [16.6, 5.4], [16.6, 6.5],
    [13.4, 6.5], [13.4, 4.5]]);
});

test("photo sofas form a perpendicular corner with the long sofa in front of the kitchen", () => {
  const [long, short] = layout.sofas;
  near(long.rotation, -Math.PI / 2);
  near(short.rotation, Math.PI);
  assert.ok(long.width > short.width);
  assert.ok(long.x < layout.kitchen.minX && long.x > layout.living.x);
  const rug = { minZ: layout.rug.z - layout.rug.depth / 2, maxZ: layout.rug.z + layout.rug.depth / 2 };
  assert.ok(long.z - long.width / 2 >= rug.minZ);
  assert.ok(long.z + long.width / 2 <= rug.maxZ);
  assert.ok(short.z > layout.living.z && short.x + short.width / 2 < STAIR_RETURN.minX);
  const longBounds = villa.groundModel.named.sofaBounds[0];
  assert.ok(longBounds.min.z >= 3 && longBounds.min.z < 3.2);
  assert.ok(longBounds.max.z >= 6 && longBounds.max.z <= 7);
  near(layout.rug.z, 5.1);
  near(layout.mahjong.z, 9.5);
  const landing = rooms.find((room) => room.id === "landing");
  assert.ok(landing.look[0] < landing.point[0]);
  near(landing.look[2], landing.point[2]);
});

test("living room connects to both bedrooms around the mahjong table", () => {
  follow([8.3, 3.8], [
    [8.3, 6.65], [4.9, 6.65], [4.9, layout.bedroomB.doorZ], [1.3, layout.bedroomB.doorZ],
    [4.9, layout.bedroomB.doorZ], [4.9, layout.bedroomA.doorZ], [1.3, layout.bedroomA.doorZ],
    [4.9, layout.bedroomA.doorZ], [4.9, 6.65], [8.3, 6.65], [8.3, 2.5],
    [11.2, 2.5], [11.2, 5.05],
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

test("the TV and bedroom doors share an ordinary full-height partition", () => {
  const sharedWall = villa.obstacles.find((obstacle) =>
    Math.abs(obstacle.minX - 2.3) < 0.001 &&
    Math.abs(obstacle.maxX - 2.5) < 0.001 &&
    Math.abs(obstacle.minZ) < 0.001 &&
    Math.abs(obstacle.maxZ - GROUND_DOORS.bedroomB.start) < 0.001);
  assert.ok(sharedWall);
  near(sharedWall.maxY, 3.2);
  near(sharedWall.maxX - sharedWall.minX, 0.2);
  assert.equal(canStand(2.4, 0, 3.8, villa.obstacles), false);
  assert.equal(canStand(2.4, 0, layout.bedroomB.doorZ, villa.obstacles), true);
  assert.equal(canStand(2.4, 0, layout.bedroomA.doorZ, villa.obstacles), true);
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
  const partition = movePlayer({ x: 1.5, y: 0, z: 9.3 }, 0, 2, villa.obstacles);
  assert.ok(partition.z < layout.toiletB.maxZ - 0.25);
  const counter = movePlayer({ x: 13.4, y: 0, z: 4.5 }, 0, -2, villa.obstacles);
  assert.ok(counter.z > 3.5);
});

test("enlarged mahjong table and relocated plant do not intersect sofas or stair flights", () => {
  const { mahjongBounds, stairPlantBounds } = villa.groundModel.named;
  assert.ok(layout.mahjong.size >= 1.4);
  assert.ok(mahjongBounds.max.x < layout.rearToilet.minX);
  for (const bounds of villa.groundModel.named.sofaBounds) {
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
  const stopped = movePlayer({ x: 13.4, y: 0, z: 4.5 }, 0, 5, villa.obstacles);
  assert.ok(stopped.z < layout.kitchen.maxZ - 0.3);
  assert.equal(canStand(13.4, 0, 8, villa.obstacles), false);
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
  const rearWall = GROUND_INFILL[0];
  [12 - rearWall.maxX, 12 - rearWall.minX, rearWall.minZ, rearWall.maxZ]
    .forEach((value, i) => near(value, [-6, 0, 8.1, 16.5][i]));
  assert.equal(canStand(7, 0, 13, villa.obstacles), true);
  follow([4.9, 9], [[4.9, 15.5], [4.9, 9]]);
});

test("wider hall connects bedrooms beside the mahjong table and solid white perimeter", () => {
  follow([4.9, 3.2], [[4.9, 7.45], [0.75, 7.45], [4.9, 7.45], [4.9, 13], [0.75, 13]]);
  assert.equal(layout.bedroomB.maxX, 2.5);
  const stopped = movePlayer({ x: -1, y: 0, z: 8.5 }, -2, 0, villa.obstacles);
  assert.ok(stopped.x > -1.7);
  assert.ok(villa.obstacles.some((o) => o.minX <= -2 && o.maxX >= -2 &&
    o.minZ <= layout.bedroomB.minZ && o.maxZ >= 16.5 && o.maxY === 3.2));
});

test("ground and top inspection keep the first-floor ceiling removed", () => {
  villa.setView("ground");
  assert.equal(villa.groundModel.canopy.visible, false);
  assert.equal(villa.ground.visible, true);
  villa.setView("all", true);
  assert.equal(villa.groundModel.canopy.visible, false);
  assert.equal(rooms.filter((r) => r.id.startsWith("ground-bedroom-")).length, 2);
});

test("the right side follows bedroom A, ensuite A, ensuite B and bedroom B", () => {
  near(layout.bedroomA.minZ, layout.toiletA.maxZ);
  near(layout.toiletA.minZ, layout.toiletB.maxZ);
  near(layout.toiletB.minZ, layout.bedroomB.maxZ);
  assert.ok(layout.television.z > layout.bedroomB.minZ && layout.television.z < layout.bedroomB.maxZ);
  near(layout.bedroomB.maxX, layout.television.wallX);
  for (const area of GROUND_TOILETS.map((room) => room.area))
    for (const solid of GROUND_INFILL)
      assert.equal(area.minX < solid.maxX && area.maxX > solid.minX &&
        area.minZ < solid.maxZ && area.maxZ > solid.minZ, false);
});

test("bedroom B ends behind the hall front and its furniture stays inside", () => {
  assert.ok(layout.bedroomB.minZ >= 3);
  assert.equal(insideFootprint(0, 1.5, 0), false);
  assert.equal(canStand(0, 0, 1.5, villa.obstacles), false);
  const stopped = movePlayer({ x: 1, y: 0, z: 4 }, 0, -3, villa.obstacles);
  assert.ok(stopped.z > 3.3);
  for (const { room, bedBounds, plantBounds } of villa.groundModel.named.bedroomContents) {
    assert.equal(plantBounds.length, 2);
    for (const bounds of [bedBounds, ...plantBounds]) {
      assert.ok(bounds.min.x > room.minX + 0.1);
      assert.ok(bounds.max.x < room.maxX - 0.2);
      assert.ok(bounds.min.z > room.minZ + 0.1);
      assert.ok(bounds.max.z < room.maxZ - 0.1);
    }
    for (const bounds of plantBounds)
      assert.equal(bounds.intersectsBox(bedBounds), false);
    assert.equal(plantBounds[0].intersectsBox(plantBounds[1]), false);
  }
});

test("each ensuite is reachable through its bedroom and can be exited", () => {
  for (const [bedroom, toilet] of [[layout.bedroomA, layout.toiletA], [layout.bedroomB, layout.toiletB]]) {
    const centerZ = (toilet.minZ + toilet.maxZ) / 2;
    follow([4.9, 5.8], [
      [4.9, bedroom.doorZ], [1.3, bedroom.doorZ], [0.2, bedroom.doorZ],
      [0.2, centerZ], [0.2, bedroom.doorZ], [1.3, bedroom.doorZ],
      [4.9, bedroom.doorZ], [4.9, 5.8],
    ]);
    const stopped = movePlayer({ x: 4.9, y: 0, z: centerZ }, -4, 0, villa.obstacles);
    assert.ok(stopped.x > 2.7, JSON.stringify(stopped));
  }
});

test("the separate rear toilet is reachable from the public hall", () => {
  const door = GROUND_DOORS.rearToilet, center = (door.start + door.end) / 2;
  assert.ok(layout.rearToilet.minZ > STAIR_LANDING.maxZ);
  follow([4.9, 5.8], [[4.9, center], [9.4, center], [10.7, center], [9.4, center], [4.9, center], [4.9, 5.8]]);
});

test("the rear door leads onto a supported platform and back", () => {
  const { x } = layout.backDoor;
  follow([4.9, 13.8], [[x, 13.8], [x, 15.7], [x, 17.9], [x, 15.7], [x, 13.8], [4.9, 13.8]]);
  near(floorHeight(x, 17.9, 0), 0);
  for (const y of [3.2, 6.4]) {
    assert.equal(floorHeight(x, 17.9, y), null);
    assert.equal(canStand(x, y, 17.9, villa.obstacles), false);
  }
  for (const [dx, dz] of [[0, 5], [5, 0], [-5, 0]]) {
    const stopped = movePlayer({ x, y: 0, z: 17.9 }, dx, dz, villa.obstacles);
    assert.ok(canStand(stopped.x, stopped.y, stopped.z, villa.obstacles));
    assert.ok(stopped.x > GROUND_PLATFORM.minX && stopped.x < GROUND_PLATFORM.maxX);
    assert.ok(stopped.z < GROUND_PLATFORM.maxZ);
  }
  const rearWall = movePlayer({ x: 6.8, y: 0, z: 15.7 }, 0, 2, villa.obstacles);
  assert.ok(rearWall.z < 16.2);
});

test("all doorway centers are clear while the adjoining wall segments are solid", () => {
  for (const [id, door] of Object.entries(GROUND_DOORS)) {
    const center = (door.start + door.end) / 2;
    const [x, z] = door.axis === "x" ? [center, door.at] : [door.at, center];
    assert.ok(canStand(x, 0, z, villa.obstacles), id);
  }
  for (const part of GROUND_WALLS.flatMap(wallSegments)) {
    const center = (part.start + part.end) / 2;
    const [x, z] = part.axis === "x" ? [center, part.at] : [part.at, center];
    assert.equal(canStand(x, 0, z, villa.obstacles), false, part.id);
  }
});

test("ground walls stay full height except in an explicit plan cutaway", () => {
  villa.setView("all");
  const solid = GROUND_INFILL[0];
  const matches = (mesh) => mesh.isMesh && mesh.material === villa.materials.wall &&
    Math.abs(mesh.position.x - (solid.minX + solid.maxX) / 2) < 0.001 &&
    Math.abs(mesh.position.z - (solid.minZ + solid.maxZ) / 2) < 0.001;
  const mesh = villa.ground.children.find(matches);
  assert.ok(mesh);
  near(mesh.scale.y, 1);
  near(mesh.position.y, GROUND_INFILL[0].height / 2);
  villa.setView("ground");
  near(mesh.scale.y, 1);
  near(mesh.geometry.parameters.height, GROUND_INFILL[0].height);
  villa.setView("ground", false, true);
  near(mesh.scale.y, 0.25);
  near(mesh.position.y, GROUND_INFILL[0].height * 0.25 / 2);
  villa.setView("all", true);
  near(mesh.scale.y, 1);
});

test("ground-floor finished ceilings provide approximately three metres of clear height", () => {
  villa.setView("all", true);
  villa.root.updateWorldMatrix(true, true);
  for (const [x, z] of [[6, 6], [13.4, 4.5], [9.4, 13.8], [1.3, 13.2]]) {
    const ray = new THREE.Raycaster(
      new THREE.Vector3(x, 1.7, z), new THREE.Vector3(0, 1, 0), 0, 2,
    );
    const hit = ray.intersectObject(villa.root, true)[0];
    assert.ok(hit, `missing ceiling at ${x}, ${z}`);
    assert.ok(hit.point.y >= 2.95 && hit.point.y <= 3.05,
      `ceiling height at ${x}, ${z} is ${hit.point.y}`);
  }
});
