import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildVilla, rooms } from "../src/world.js";
import { canStand, floorHeight, movePlayer, roofHeight, UPPER_ATRIUM, STAIR, STAIR_RETURN, STAIR_HOLE } from "../src/navigation.js";
import { upperSlabRectangles } from "../src/upper.js";

const scene = new THREE.Scene();
const villa = buildVilla(scene, { textures: false });
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

test("all room arrival points are clear of real scene colliders", () => {
  for (const room of rooms) {
    assert.ok(
      canStand(
        ...[room.point[0], room.point[1], room.point[2], villa.obstacles],
      ),
      room.id,
    );
  }
});

test("second-floor slab excludes the atrium and stair opening exactly", () => {
  const slabs = upperSlabRectangles();
  const area = slabs.reduce((sum, slab) => sum + slab.width * slab.depth, 0);
  const holeArea = (h) => Math.max(0, Math.min(12, h.maxX) - Math.max(0, h.minX)) *
    Math.max(0, Math.min(9, h.maxZ) - Math.max(0, h.minZ));
  near(area, 108 - holeArea(UPPER_ATRIUM) - holeArea(STAIR_HOLE));
  for (const slab of slabs) {
    assert.ok(slab.x + slab.width / 2 <= 12 && slab.z + slab.depth / 2 <= 9);
    for (const hole of [UPPER_ATRIUM, STAIR_HOLE])
      assert.equal(slab.x > hole.minX && slab.x < hole.maxX && slab.z > hole.minZ && slab.z < hole.maxZ, false);
  }
});

test("atrium has no upstairs surface and its balustrade stops a walking player", () => {
  assert.equal(floorHeight(3.8, 1.2, 3.2), null);
  assert.equal(canStand(3.8, 3.2, 1.2, villa.obstacles), false);
  near(floorHeight(3.8, 1.2, 0), 0);
  const stopped = movePlayer({ x: 3.5, y: 3.2, z: 2.95 }, 0, -3, villa.obstacles);
  assert.ok(stopped.z > UPPER_ATRIUM.maxZ + 0.22);
  near(stopped.y, 3.2);
});

test("upper hall connects the gallery, long table and bedroom side doorway", () => {
  let p = { x: 7.75, y: 3.2, z: 8.25 };
  p = movePlayer(p, -0.4, 0, villa.obstacles);
  p = movePlayer(p, 0, 5.6 - p.z, villa.obstacles);
  for (const [x, z] of [[7.35, 5.6], [7.35, 4.75], [9.1, 4.75], [9.1, 4.95], [9.1, 4.75], [7.35, 4.75], [7.35, 3.0], [3.6, 3.0], [3.6, 2.95]]) {
    p = movePlayer(p, x - p.x, z - p.z, villa.obstacles);
    near(p.x, x);
    near(p.z, z);
    near(p.y, 3.2);
  }
});

test("wall and furniture colliders stay within the house footprint", () => {
  for (const box of villa.obstacles) {
    assert.ok(
      box.minX >= -2.1 &&
        box.maxX <= 18.1 &&
        box.minZ >= -1.25 &&
        box.maxZ <= 18.9,
      JSON.stringify(box),
    );
  }
});

test("relocated stair supports both runs and stops at the pending upstairs exit", () => {
  const startZ = STAIR.minZ - 0.65, turnZ = (STAIR_RETURN.minZ + STAIR_RETURN.maxZ) / 2;
  const endX = 8.65, endY = 1.6 + (STAIR_RETURN.maxX - endX) / 2.4 * 1.6;
  let p = { x: 11.2, y: 0, z: startZ };
  for (const [x, y, z] of [[11.2, 1.6, turnZ], [endX, endY, turnZ],
    [11.2, 1.6, turnZ], [11.2, 0, startZ]]) {
    p = movePlayer(p, x - p.x, z - p.z, villa.obstacles);
    near(p.x, x); near(p.z, z); near(p.y, y);
  }
  p = movePlayer(p, 0, turnZ - p.z, villa.obstacles);
  p = movePlayer(p, -5, 0, villa.obstacles);
  assert.ok(p.x > STAIR_RETURN.minX && p.x < 8.7);
  assert.equal(canStand(7.75, 3.2, turnZ, villa.obstacles), false);
});

test("living room has a continuous walking route to the relocated stair foot", () => {
  let p = { x: 8.3, y: 0, z: 4.5 };
  for (const target of [
    { x: 8.3, y: 0, z: 2.5 },
    { x: 11.2, y: 0, z: 2.5 },
    { x: 11.2, y: 0, z: STAIR.minZ - 0.65 },
  ]) {
    p = movePlayer(p, target.x - p.x, target.z - p.z, villa.obstacles);
    near(p.x, target.x);
    near(p.y, target.y);
    near(p.z, target.z);
  }
});

test("kitchen and bedroom doorways can be crossed in either direction", () => {
  let p = movePlayer({ x: 11.3, y: 0, z: 4.5 }, 2.1, 0, villa.obstacles);
  near(p.x, 13.4);
  p = movePlayer(p, -2.1, 0, villa.obstacles);
  near(p.x, 11.3);
  p = movePlayer({ x: 7.35, y: 3.2, z: 4.75 }, 1.75, 0, villa.obstacles);
  near(p.x, 9.1);
  p = movePlayer(p, 0, 0.2, villa.obstacles);
  near(p.z, 4.95);
  p = movePlayer(p, 0, -0.2, villa.obstacles);
  near(p.z, 4.75);
});

test("wall, window and sofa block the real player footprint", () => {
  const wall = movePlayer({ x: 11.3, y: 0, z: 7.4 }, 3, 0, villa.obstacles);
  assert.ok(wall.x < 11.8);
  const sofa = movePlayer({ x: 8.5, y: 0, z: 5.4 }, 0, 2, villa.obstacles);
  assert.ok(sofa.z < 6);
  const rotated = movePlayer({ x: 8.3, y: 0, z: 3.8 }, 2, 0, villa.obstacles);
  assert.ok(rotated.x < 8.6);
  const window = movePlayer({ x: 6, y: 0, z: 0.7 }, 0, -2, villa.obstacles);
  assert.ok(window.z > -0.7);
});

test("floor visibility removes overlap in isolated and top views", () => {
  villa.setView("ground");
  assert.equal(villa.upper.visible, false);
  assert.equal(villa.attic.visible, false);
  villa.setView("attic");
  assert.equal(villa.attic.visible, true);
  assert.equal(
    villa.upper.visible || villa.ground.visible || villa.roof.visible,
    false,
  );
  villa.setView("upper");
  assert.equal(villa.ground.visible, false);
  villa.setView("top");
  assert.equal(villa.upper.visible, false);
  villa.setView("all");
  near(villa.upper.position.y, 2.3);
  near(villa.attic.position.y, 4.6);
  assert.equal(villa.roof.visible, true);
  villa.setView("all", true);
  near(villa.upper.position.y, 0);
  near(villa.attic.position.y, 0);
  assert.equal(villa.upper.visible && villa.ground.visible, true);
});

test("continuous route still connects the second and third floors in both directions", () => {
  let p = { x: 7.75, y: 3.2, z: 8.25 };
  const route = [
    [6.3, 3.2, 8.25],
    [6.3, 3.2, 8.6],
    [4.3, 3.2, 8.6],
    [4.3, 6.4, 3.1],
    [3.25, 6.4, 3.1],
    [3.25, 6.4, 2.5],
    [4.3, 6.4, 2.5],
    [4.3, 6.4, 3.1],
    [6.4, 6.4, 3.1],
    [6.4, 6.4, 3.4],
    [5.7, 6.4, 3.4],
    [5.7, 6.4, 7.3],
    [6.1, 6.4, 7.3],
    [5.7, 6.4, 7.3],
    [5.7, 6.4, 3.1],
    [4.3, 6.4, 3.1],
    [4.3, 3.2, 8.6],
    [6.3, 3.2, 8.6],
    [6.3, 3.2, 8.25],
    [7.75, 3.2, 8.25],
  ];
  for (const [x, y, z] of route) {
    p = movePlayer(p, x - p.x, z - p.z, villa.obstacles);
    near(p.x, x);
    near(p.y, y);
    near(p.z, z);
  }
});

test("third-floor stairwell guards and low roof block unsafe exits", () => {
  const hole = movePlayer({ x: 6, y: 6.4, z: 7.5 }, -4, 0, villa.obstacles);
  assert.ok(hole.x > 5.4);
  const eave = movePlayer({ x: 6, y: 6.4, z: 8.6 }, 5, 0, villa.obstacles);
  assert.ok(eave.x < 9.2);
});

test("pitched roof exactly covers the footprint and matches head clearance", () => {
  const vertices = villa.roof.children[0].geometry.attributes.position;
  let area = 0,
    low = Infinity,
    high = -Infinity;
  for (let i = 0; i < vertices.count; i += 3) {
    const points = [];
    for (let j = 0; j < 3; j++) {
      const x = vertices.getX(i + j),
        y = vertices.getY(i + j),
        z = vertices.getZ(i + j);
      assert.ok(Math.abs(y - roofHeight(x, z)) < 0.00001);
      low = Math.min(low, y);
      high = Math.max(high, y);
      points.push([x, z]);
    }
    const [a, b, c] = points;
    area +=
      Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) /
      2;
  }
  near(area, 108);
  assert.ok(high - low > 3);
  assert.ok(vertices.count < 100);
});
