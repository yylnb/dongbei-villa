import * as THREE from "three";
import {
  GROUND_LAYOUT, GROUND_OUTLINE, GROUND_INFILL, GROUND_PLATFORM,
  GROUND_DOORS, GROUND_WALLS, GROUND_TOILETS, wallSegments,
} from "./layout.js";
import { STAIR, STAIR_RETURN, STAIR_LANDING, STAIR_HOLE } from "./navigation.js";

export function buildGround({ ground, upper, box, cyl, wall, horizontal, vertical,
  doorway, sofa, chair, plant, materials: m, obstacles, cutWalls }) {
  const shape = new THREE.Shape(GROUND_OUTLINE.map(([x, z]) => new THREE.Vector2(x, -z)));
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }), m.tile);
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = -0.2;
  slab.receiveShadow = true;
  ground.add(slab);
  const canopy = new THREE.Group();
  canopy.name = "Ground-floor canopy and kitchen ceiling";
  ground.add(canopy);
  const named = {};
  function segment(x1, z1, x2, z2, width, height, y, material) {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const mesh = box(ground, length, height, width, (x1 + x2) / 2, y, (z1 + z2) / 2, material);
    mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    return mesh;
  }
  function glazedEdge(x1, z1, x2, z2, sill = 0.65, headY = 2.82) {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const low = segment(x1, z1, x2, z2, 0.16, sill, sill / 2, m.wall);
    const head = segment(x1, z1, x2, z2, 0.16, 3.2 - headY, (3.2 + headY) / 2, m.wall);
    cutWalls.push({ mesh: head, base: headY, height: 3.2 - headY, floorBase: 0 });
    segment(x1, z1, x2, z2, 0.035, headY - sill, (headY + sill) / 2, m.glass);
    for (const y of [sill, headY]) segment(x1, z1, x2, z2, 0.14, 0.075, y, m.dark);
    const count = Math.max(1, Math.round(length / 0.9));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      box(ground, 0.065, headY - sill + 0.075, 0.065,
        x1 + (x2 - x1) * t, (headY + sill) / 2, z1 + (z2 - z1) * t, m.dark);
    }
    // A chain of short boxes follows the bay without blocking its interior.
    const steps = Math.max(1, Math.ceil(length / 0.22));
    for (let i = 0; i < steps; i++) {
      const a = i / steps, b = (i + 1) / steps;
      obstacles.push({
        minX: Math.min(x1 + (x2 - x1) * a, x1 + (x2 - x1) * b) - 0.08,
        maxX: Math.max(x1 + (x2 - x1) * a, x1 + (x2 - x1) * b) + 0.08,
        minZ: Math.min(z1 + (z2 - z1) * a, z1 + (z2 - z1) * b) - 0.08,
        maxZ: Math.max(z1 + (z2 - z1) * a, z1 + (z2 - z1) * b) + 0.08,
        minY: 0, maxY: 3.2,
      });
    }
    return low;
  }
  function openDoor(door) {
    const alongX = door.axis === "x";
    const width = door.end - door.start;
    const center = (door.start + door.end) / 2;
    const point = (along, cross) => alongX ? [along, cross] : [cross, along];
    const [x, z] = point(center, door.at);
    const lintel = box(ground, alongX ? width : 0.2, 0.8, alongX ? 0.2 : width,
      x, 2.8, z, m.wall, true);
    cutWalls.push({ mesh: lintel, base: 2.4, height: 0.8, floorBase: 0 });
    for (const edge of [door.start, door.end]) {
      const [px, pz] = point(edge, door.at);
      const post = box(ground, alongX ? 0.075 : 0.28, 2.4, alongX ? 0.28 : 0.075,
        px, 1.2, pz, m.wood, true);
      cutWalls.push({ mesh: post, base: 0, height: 2.4 });
    }
    const top = box(ground, alongX ? width + 0.15 : 0.28, 0.09, alongX ? 0.28 : width + 0.15,
      x, 2.4, z, m.wood);
    cutWalls.push({ mesh: top, base: 2.355, height: 0.09, floorBase: 0 });
    const leafWidth = width - 0.12;
    const [lx, lz] = point(door.start + 0.045, door.at + door.swing * (leafWidth / 2 + 0.12));
    const leaf = box(ground, alongX ? 0.065 : leafWidth, 2.3, alongX ? leafWidth : 0.065,
      lx, 1.15, lz, m.wood, true);
    cutWalls.push({ mesh: leaf, base: 0, height: 2.3 });
    for (const y of [0.6, 1.6]) {
      const panel = box(ground, alongX ? 0.075 : leafWidth - 0.18, 0.65,
        alongX ? leafWidth - 0.18 : 0.075, lx, y, lz, m.lightWood);
      cutWalls.push({ mesh: panel, base: y - 0.325, height: 0.65, floorBase: 0 });
    }
    const [hx, hz] = point(door.start + 0.1, door.at + door.swing * (leafWidth - 0.04));
    const handle = box(ground, 0.1, 0.035, 0.1, hx, 1.08, hz, m.metal);
    cutWalls.push({ mesh: handle, base: 1.0625, height: 0.035, floorBase: 0 });
  }
  const bedroomWall = GROUND_LAYOUT.bedroomB.maxX;
  const farWall = GROUND_LAYOUT.bedroomA.maxZ;
  const backWall = GROUND_LAYOUT.bedroomB.minX;
  for (const item of GROUND_WALLS) {
    for (const part of wallSegments(item)) {
      const alongX = part.axis === "x";
      const length = part.end - part.start, center = (part.start + part.end) / 2;
      wall(ground, alongX ? center : part.at, alongX ? part.at : center,
        alongX ? length : part.thickness, alongX ? part.thickness : length, 0, 3.2, true);
    }
  }
  for (const door of Object.values(GROUND_DOORS)) openDoor(door);
  const bayStart = GROUND_OUTLINE.findIndex(([x, z]) => x === 5.2 && z === 0);
  for (let i = bayStart; i < bayStart + 5; i++) {
    const a = GROUND_OUTLINE[i], b = GROUND_OUTLINE[i + 1];
    glazedEdge(...a, ...b, 0.12, 3.02);
  }
  const kitchen = GROUND_LAYOUT.kitchen;
  const kitchenWidth = kitchen.maxX - kitchen.minX;
  const kitchenDepth = kitchen.maxZ - kitchen.minZ;
  const kitchenCenterX = (kitchen.minX + kitchen.maxX) / 2;
  const kitchenCenterZ = (kitchen.minZ + kitchen.maxZ) / 2;
  glazedEdge(kitchen.maxX, 4.2, kitchen.maxX, 6.6, 1.05);
  box(canopy, kitchenWidth, 0.16, kitchenDepth, kitchenCenterX, 3.12, kitchenCenterZ, m.trim);
  for (const area of [
    { minX: backWall, maxX: STAIR_HOLE.minX, minZ: 9, maxZ: farWall },
    { minX: STAIR_HOLE.maxX, maxX: 12, minZ: 9, maxZ: farWall },
    { minX: STAIR_HOLE.minX, maxX: STAIR_HOLE.maxX, minZ: STAIR_HOLE.maxZ, maxZ: farWall },
  ]) box(canopy, area.maxX - area.minX, 0.16, area.maxZ - area.minZ,
    (area.minX + area.maxX) / 2, 3.12, (area.minZ + area.maxZ) / 2, m.trim);
  const bedroomStart = GROUND_LAYOUT.bedroomB.minZ;
  box(canopy, 2, 0.16, 9 - bedroomStart, -1, 3.12, (9 + bedroomStart) / 2, m.trim);
  box(canopy, 1.5, 0.12, 1.65, 12.65, 2.68, 1.2, m.dark);
  for (let step = 0; step < 3; step++)
    box(ground, 0.22, 0.12, 1.7 + step * 0.1, 13.6 + step * 0.22, -0.06 - step * 0.12, 1.2, m.trim);

  const platform = GROUND_PLATFORM;
  box(ground, platform.maxX - platform.minX, 0.2, platform.maxZ - platform.minZ,
    (platform.minX + platform.maxX) / 2, -0.1, (platform.minZ + platform.maxZ) / 2, m.stone);
  for (const x of [platform.minX, platform.maxX])
    box(ground, 0.12, 0.12, platform.maxZ - platform.minZ, x, 0.06,
      (platform.minZ + platform.maxZ) / 2, m.trim, true);
  box(ground, platform.maxX - platform.minX, 0.12, 0.12,
    (platform.minX + platform.maxX) / 2, 0.06, platform.maxZ, m.trim, true);

  for (const toilet of GROUND_TOILETS) {
    const area = toilet.area;
    box(ground, area.maxX - area.minX - 0.2, 0.014, area.maxZ - area.minZ - 0.2,
      (area.minX + area.maxX) / 2, 0.007, (area.minZ + area.maxZ) / 2, m.tile);
  }
  named.bedroomContents = [];
  for (const room of [GROUND_LAYOUT.bedroomB, GROUND_LAYOUT.bedroomA]) {
    const bed = new THREE.Group();
    bed.name = room === GROUND_LAYOUT.bedroomA ? "Ground bedroom A bed" : "Ground bedroom B bed";
    ground.add(bed);
    const bedCenterX = room.minX + 1.35;
    const bedCenterZ = room.bedZ;
    box(bed, 2.25, 0.27, 1.36, bedCenterX, 0.28, bedCenterZ, m.wood, true);
    box(bed, 2.15, 0.23, 1.3, bedCenterX, 0.53, bedCenterZ, m.fabric, false, true);
    box(bed, 0.12, 1.0, 1.5, bedCenterX - 1.15, 0.63, bedCenterZ, m.lightWood);
    box(bed, 0.5, 0.14, 0.85, bedCenterX - 0.75, 0.72, bedCenterZ, m.white, false, true);
    box(bed, 1.05, 0.05, 1.32, bedCenterX + 0.5, 0.68, bedCenterZ, m.pillow);
    const plants = [new THREE.Group(), new THREE.Group()];
    ground.add(...plants);
    plant(plants[0], bedroomWall - 0.95, 0,
      room === GROUND_LAYOUT.bedroomB ? room.minZ + 0.8 : room.maxZ - 0.7, 0.18);
    plant(plants[1], backWall + 0.8, 0, room.maxZ - 0.6, 0.16);
    named.bedroomContents.push({ room, bedBounds: new THREE.Box3().setFromObject(bed),
      plantBounds: plants.map((child) => new THREE.Box3().setFromObject(child)) });
  }
  for (const area of GROUND_INFILL)
    wall(ground, (area.minX + area.maxX) / 2, (area.minZ + area.maxZ) / 2,
      area.maxX - area.minX, area.maxZ - area.minZ, 0, area.height ?? 3.2, true);

  // Perpendicular flights share the wall-side half-landing.
  for (const flight of [STAIR, STAIR_RETURN]) {
    const alongX = flight.axis === "x";
    const low = alongX ? flight.minX : flight.minZ;
    const high = alongX ? flight.maxX : flight.maxZ;
    const crossLow = alongX ? flight.minZ : flight.minX;
    const crossHigh = alongX ? flight.maxZ : flight.maxX;
    const center = (crossLow + crossHigh) / 2;
    const run = high - low, width = crossHigh - crossLow;
    const point = (along, cross) => alongX ? [along, cross] : [cross, along];
    for (let i = 0; i < 8; i++) {
      const along = flight.direction === 1 ? low + (i + 0.5) * run / 8 : high - (i + 0.5) * run / 8;
      const [x, z] = point(along, center);
      const y = flight.baseY + (i + 1) * flight.height / 8;
      box(ground, alongX ? run / 8 + 0.018 : width, 0.15,
        alongX ? width : run / 8 + 0.018, x, y - 0.075, z, m.wood);
      for (const cross of [crossLow - 0.04, crossHigh + 0.04]) {
        const [px, pz] = point(along, cross);
        box(ground, 0.045, 0.9, 0.045, px, y + 0.45, pz, m.lightWood);
      }
    }
    for (const cross of [crossLow - 0.04, crossHigh + 0.04]) {
      const [x, z] = point((low + high) / 2, cross);
      const rail = box(ground, 0.07, Math.hypot(run, flight.height), 0.07, x,
        flight.baseY + flight.height / 2 + 0.95, z, m.wood);
      if (alongX) rail.rotation.z = -flight.direction * Math.atan2(run, flight.height);
      else rail.rotation.x = flight.direction * Math.atan2(run, flight.height);
      obstacles.push({ minX: alongX ? low : x - 0.055, maxX: alongX ? high : x + 0.055,
        minZ: alongX ? z - 0.055 : low, maxZ: alongX ? z + 0.055 : high,
        minY: flight.baseY, maxY: flight.upperY + 1.1 });
    }
    // Closed timber risers and wall cladding match the staircase in the photos.
    for (let i = 0; i < 8; i++) {
      const along = flight.direction === 1 ? low + (i + 0.5) * run / 8 : high - (i + 0.5) * run / 8;
      const top = flight.baseY + (i + 1) * flight.height / 8;
      const [x, z] = point(along, crossHigh + 0.06);
      box(ground, alongX ? run / 8 : 0.1, top, alongX ? 0.1 : run / 8,
        x, top / 2, z, m.wood, true);
      const [rx, rz] = point(along - flight.direction * run / 16, center);
      box(ground, alongX ? 0.035 : width, flight.height / 8, alongX ? width : 0.035,
        rx, top - flight.height / 16, rz, m.wood);
    }
  }
  const landing = STAIR_LANDING;
  box(ground, landing.maxX - landing.minX, 0.16, landing.maxZ - landing.minZ,
    (landing.minX + landing.maxX) / 2, landing.y - 0.08, (landing.minZ + landing.maxZ) / 2, m.wood);
  box(ground, 0.07, 1, landing.maxZ - landing.minZ, landing.maxX + 0.04,
    2.1, (landing.minZ + landing.maxZ) / 2, m.wood, true);
  for (let x = landing.minX; x <= landing.maxX; x += 0.24)
    box(ground, 0.045, 1, 0.045, x, 2.1, landing.maxZ, m.lightWood);
  box(ground, landing.maxX - landing.minX, 0.08, 0.07,
    (landing.minX + landing.maxX) / 2, 2.65, landing.maxZ, m.wood);
  obstacles.push({ minX: landing.minX, maxX: landing.maxX, minZ: landing.maxZ - 0.04,
    maxZ: landing.maxZ + 0.04, minY: 1.6, maxY: 2.7 });
  function upperGuard(x1, z1, x2, z2) {
    const length = Math.hypot(x2 - x1, z2 - z1), count = Math.ceil(length / 0.24);
    for (let i = 0; i <= count; i++)
      box(upper, 0.045, 1, 0.045, x1 + (x2 - x1) * i / count, 3.7,
        z1 + (z2 - z1) * i / count, m.wood);
    box(upper, Math.abs(x2 - x1) + 0.07, 0.08, Math.abs(z2 - z1) + 0.07,
      (x1 + x2) / 2, 4.23, (z1 + z2) / 2, m.wood);
    obstacles.push({ minX: Math.min(x1, x2) - 0.035, maxX: Math.max(x1, x2) + 0.035,
      minZ: Math.min(z1, z2) - 0.035, maxZ: Math.max(z1, z2) + 0.035, minY: 3.2, maxY: 4.3 });
  }
  // The first-floor plan takes priority while the upstairs connection is pending.
  const upperEdge = Math.min(9, STAIR_HOLE.maxZ);
  upperGuard(STAIR_HOLE.minX, STAIR_HOLE.minZ, STAIR_HOLE.maxX, STAIR_HOLE.minZ);
  upperGuard(STAIR_HOLE.maxX, STAIR_HOLE.minZ, STAIR_HOLE.maxX, upperEdge);
  upperGuard(STAIR_HOLE.minX, upperEdge, STAIR_HOLE.maxX, upperEdge);
  upperGuard(STAIR_HOLE.minX, STAIR_HOLE.minZ, STAIR_HOLE.minX, upperEdge);
  const endZ = (STAIR_RETURN.minZ + STAIR_RETURN.maxZ) / 2;
  box(ground, 0.07, 0.08, STAIR_RETURN.maxZ - STAIR_RETURN.minZ,
    STAIR_RETURN.minX - 0.04, 4.23, endZ, m.wood);
  for (let z = STAIR_RETURN.minZ; z <= STAIR_RETURN.maxZ + 0.001; z += 0.24)
    box(ground, 0.045, 1, 0.045, STAIR_RETURN.minX - 0.04, 3.7, z, m.wood);
  obstacles.push({ minX: STAIR_RETURN.minX - 0.08, maxX: STAIR_RETURN.minX,
    minZ: STAIR_RETURN.minZ, maxZ: STAIR_RETURN.maxZ, minY: 3.2, maxY: 4.3 });

  const rug = GROUND_LAYOUT.rug;
  box(ground, rug.width, 0.018, rug.depth, rug.x, 0.012, rug.z, m.rug);
  named.sofaBounds = GROUND_LAYOUT.sofas.map((item) =>
    new THREE.Box3().setFromObject(sofa(ground, item.x, item.z, item.rotation, item.width, true)));
  // Grey coffee top and black open frame match the living-room photographs.
  const coffee = GROUND_LAYOUT.coffee;
  box(ground, coffee.width, 0.055, coffee.depth, coffee.x, 0.55, coffee.z, m.stone, true);
  for (const z of [coffee.z - coffee.depth / 2 + 0.055, coffee.z + coffee.depth / 2 - 0.055]) {
    for (const x of [coffee.x - 0.31, coffee.x + 0.31]) box(ground, 0.035, 0.52, 0.035, x, 0.26, z, m.black);
    box(ground, 0.65, 0.035, 0.035, coffee.x, 0.03, z, m.black);
  }
  box(ground, 0.24, 0.13, 0.17, coffee.x, 0.64, coffee.z, m.white, false, true);
  box(ground, 0.15, 0.03, 0.1, coffee.x, 0.72, coffee.z, m.fabric);
  const tv = GROUND_LAYOUT.television;
  box(ground, 0.45, 0.46, 2.6, tv.x, 0.28, tv.z, m.lightWood, true);
  box(ground, 0.08, 1.15, 2.15, tv.wallX + 0.08, 1.56, tv.z, m.black);
  box(ground, 0.012, 1.03, 2.02, tv.wallX + 0.13, 1.56, tv.z, m.screen);
  const stairPlant = new THREE.Group();
  stairPlant.name = "Plant clear of staircase and sofa";
  ground.add(stairPlant);
  const plantLocation = GROUND_LAYOUT.stairPlant;
  plant(stairPlant, plantLocation.x, 0, plantLocation.z, plantLocation.radius);
  named.stairPlantBounds = new THREE.Box3().setFromObject(stairPlant);

  const table = GROUND_LAYOUT.mahjong;
  const mahjong = new THREE.Group();
  mahjong.name = "Mahjong table between living room, stairs and bedroom B";
  ground.add(mahjong);
  box(mahjong, table.size, 0.13, table.size, table.x, 0.75, table.z, m.wood, true, true);
  box(mahjong, table.size - 0.2, 0.018, table.size - 0.2, table.x, 0.824, table.z, m.felt);
  box(mahjong, 0.5, 0.68, 0.5, table.x, 0.34, table.z, m.dark);
  for (let edge = 0; edge < 4; edge++) {
    for (let i = 0; i < 7; i++) {
      const p = (i - 3) * 0.11, a = edge * Math.PI / 2, offset = table.size / 2 - 0.23;
      box(mahjong, 0.075, 0.07, 0.05,
        table.x + Math.cos(a) * p - Math.sin(a) * offset, 0.87,
        table.z + Math.sin(a) * p + Math.cos(a) * offset, m.white, false, true);
    }
  }
  named.mahjong = mahjong;
  named.mahjongBounds = new THREE.Box3().setFromObject(mahjong);

  // The bay has one tall table, with no chairs.
  const tableArea = GROUND_LAYOUT.dining;
  const bayTable = new THREE.Group();
  bayTable.name = "Tall bay table without chairs";
  ground.add(bayTable);
  box(bayTable, 2.5, 0.12, 0.85, tableArea.x, tableArea.height - 0.06, tableArea.z, m.lightWood, true, true);
  for (const x of [tableArea.x - 0.95, tableArea.x + 0.95])
    for (const z of [tableArea.z - 0.32, tableArea.z + 0.32])
      box(bayTable, 0.085, tableArea.height - 0.12, 0.085, x, (tableArea.height - 0.12) / 2, z, m.wood);
  cyl(bayTable, 0.16, 0.12, tableArea.x, tableArea.height + 0.07, tableArea.z, m.pot);
  named.bayTable = bayTable;
  const wallPlant = new THREE.Group();
  wallPlant.name = "Plant beside the wall-mounted bookshelf";
  wallPlant.position.x = GROUND_LAYOUT.television.wallX + 0.4;
  wallPlant.scale.x = 0.55;
  ground.add(wallPlant);
  plant(wallPlant, 0, 0, 2.3, 0.23);
  named.wallPlantBounds = new THREE.Box3().setFromObject(wallPlant);
  // Display shelves beside the bay.
  const bookshelfX = GROUND_LAYOUT.television.wallX + 0.22;
  const bookshelf = new THREE.Group();
  bookshelf.name = "Bookshelf beside the shared wall";
  ground.add(bookshelf);
  for (const y of [0.35, 0.8, 1.25, 1.7, 2.15]) {
    box(bookshelf, 0.34, 0.06, 1.35, bookshelfX, y, 1.1, m.wood);
    for (let j = 0; j < 4; j++)
      box(bookshelf, 0.18, 0.14, 0.19, bookshelfX, y + 0.1, 0.64 + j * 0.3, [m.pillow, m.pot, m.white, m.dark][j], false, true);
  }
  for (const z of [0.4, 1.8]) box(bookshelf, 0.35, 2.2, 0.055, bookshelfX, 1.1, z, m.wood, true);
  named.bookshelfBounds = new THREE.Box3().setFromObject(bookshelf);

  function cabinet(x, z, w, d) {
    box(ground, w, 0.81, d, x, 0.405, z, m.wood, true);
    box(ground, w + 0.035, 0.08, d + 0.05, x, 0.86, z, m.stone, true);
    if (w > d) {
      const count = Math.max(1, Math.round(w / 0.6));
      for (let i = 0; i < count; i++) {
        const px = x - w / 2 + w * (i + 0.5) / count;
        box(ground, w / count - 0.035, 0.63, 0.025, px, 0.43, z - d / 2 - 0.012, m.lightWood);
        box(ground, 0.13, 0.02, 0.035, px, 0.66, z - d / 2 - 0.045, m.metal);
      }
    }
  }
  const sinkX = kitchen.maxX - 0.44, backZ = kitchen.maxZ - 0.44;
  const peninsulaX = kitchen.minX + 2.7, peninsulaZ = kitchen.minZ + 0.6;
  cabinet(sinkX, kitchenCenterZ, 0.68, kitchenDepth - 0.8);
  cabinet(kitchenCenterX, backZ, kitchenWidth - 1.1, 0.68);
  cabinet(peninsulaX, peninsulaZ, 4.3, 0.75);
  box(ground, 0.45, 0.025, 0.75, sinkX - 0.03, 0.92, kitchenCenterZ, m.black);
  box(ground, 0.38, 0.015, 0.63, sinkX - 0.03, 0.94, kitchenCenterZ, m.metal);
  cyl(ground, 0.025, 0.4, sinkX + 0.14, 1.1, kitchenCenterZ, m.metal);
  box(ground, 0.18, 0.025, 0.025, sinkX + 0.06, 1.3, kitchenCenterZ, m.metal);
  box(ground, 0.85, 0.035, 0.46, kitchenCenterX, 0.925, backZ - 0.04, m.black);
  for (const x of [kitchenCenterX - 0.26, kitchenCenterX + 0.25])
    cyl(ground, 0.12, 0.02, x, 0.955, backZ - 0.04, m.metal);
  box(ground, 0.78, 0.13, 0.45, kitchenCenterX, 1.93, backZ + 0.12, m.metal);
  for (const x of [kitchenCenterX - 1.35, kitchenCenterX + 1.35]) {
    box(ground, 1.15, 0.7, 0.34, x, 2.25, kitchen.maxZ - 0.24, m.lightWood);
    box(ground, 0.13, 0.025, 0.04, x, 2.01, kitchen.maxZ - 0.43, m.metal);
  }
  box(ground, 0.76, 2.05, 0.75, kitchen.minX + 0.55, 1.025, kitchen.maxZ - 0.65, m.white, true, true);
  box(ground, 0.6, 0.025, 0.025, kitchen.minX + 0.55, 1.36, kitchen.maxZ - 1.04, m.metal);
  box(ground, 1.9, 0.58, 0.035, peninsulaX, 0.43, peninsulaZ - 0.39, m.black);
  box(ground, 1.73, 0.28, 0.018, peninsulaX, 0.42, peninsulaZ - 0.415, m.fire);
  for (let i = 0; i < 9; i++)
      box(ground, 0.13, 0.035 + (i % 3) * 0.035, 0.025, peninsulaX - 0.7 + i * 0.17, 0.36, peninsulaZ - 0.432, m.ember, false, true);
  return { canopy, named, outline: GROUND_OUTLINE };
}
