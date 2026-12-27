import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildVilla, rooms } from "../src/world.js";
import { canStand, movePlayer, roofHeight } from "../src/navigation.js";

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

test("wall and furniture colliders stay within the house footprint", () => {
  for (const box of villa.obstacles) {
    assert.ok(
      box.minX >= -0.1 &&
        box.maxX <= 12.1 &&
        box.minZ >= -0.1 &&
        box.maxZ <= 9.1,
      JSON.stringify(box),
    );
  }
});

test("actual stairs connect both floors and the landing without wall clipping", () => {
  let p = { x: 1.95, y: 0, z: 3.45 };
  p = movePlayer(p, 0, 5.1, villa.obstacles);
  near(p.z, 8.55);
  near(p.y, 3.2);
  p = movePlayer(p, 3.85, 0, villa.obstacles);
  near(p.x, 5.8);
  p = movePlayer(p, -3.85, 0, villa.obstacles);
  p = movePlayer(p, 0, -5.1, villa.obstacles);
  near(p.z, 3.45);
  near(p.y, 0);
});

test("living room has a continuous walking route to the upstairs bedroom", () => {
  let p = { x: 6.4, y: 0, z: 3.1 };
  for (const target of [
    { x: 6.4, y: 0, z: 3.45 },
    { x: 1.95, y: 0, z: 3.45 },
    { x: 1.95, y: 3.2, z: 8.5 },
    { x: 10.5, y: 3.2, z: 8.5 },
    { x: 10.5, y: 3.2, z: 5.6 },
  ]) {
    p = movePlayer(p, target.x - p.x, target.z - p.z, villa.obstacles);
    near(p.x, target.x);
    near(p.y, target.y);
    near(p.z, target.z);
  }
});

test("kitchen and bedroom doorways can be crossed in either direction", () => {
  let p = movePlayer({ x: 6.3, y: 0, z: 4.85 }, 2.2, 0, villa.obstacles);
  near(p.x, 8.5);
  p = movePlayer(p, -2.2, 0, villa.obstacles);
  near(p.x, 6.3);
  p = movePlayer({ x: 10.5, y: 3.2, z: 8.3 }, 0, -2.7, villa.obstacles);
  near(p.z, 5.6);
  p = movePlayer(p, 0, 2.7, villa.obstacles);
  near(p.z, 8.3);
});

test("wall, window and sofa block the real player footprint", () => {
  const wall = movePlayer({ x: 6.3, y: 0, z: 3 }, 3, 0, villa.obstacles);
  assert.ok(wall.x < 7.4);
  const sofa = movePlayer({ x: 4.3, y: 0, z: 2.8 }, 0, -2, villa.obstacles);
  assert.ok(sofa.z > 2);
  const window = movePlayer({ x: 5, y: 0, z: 0.7 }, 0, -2, villa.obstacles);
  assert.ok(window.z >= 0.3);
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

test("continuous route connects all three floors and returns through both flights", () => {
  let p = { x: 1.95, y: 0, z: 3.45 };
  const route = [
    [1.95, 3.2, 8.6],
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
    [1.95, 3.2, 8.6],
    [1.95, 0, 3.45],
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
