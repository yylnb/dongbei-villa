import * as THREE from "three";
import { GROUND_LAYOUT, GROUND_OUTLINE, GROUND_INFILL } from "./layout.js";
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
    cutWalls.push({ mesh: head, base: headY, height: 3.2 - headY });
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
  function sideDoor(x, centerZ, swing = -1, wallThickness = 0.16) {
    const a = centerZ - 0.6, b = centerZ + 0.6;
    box(ground, wallThickness, 0.8, b - a, x, 2.8, centerZ, m.wall, true);
    for (const z of [a, b])
      box(ground, wallThickness + 0.08, 2.4, 0.075, x, 1.2, z, m.wood);
    box(ground, wallThickness + 0.08, 0.09, 1.33, x, 2.4, centerZ, m.wood);
    const doorX = x + swing * (wallThickness / 2 + 0.04);
    box(ground, 1.1, 2.3, 0.065, doorX, 1.15, a + 0.1, m.wood, true);
    for (const y of [0.6, 1.6])
      box(ground, 0.81, 0.65, 0.025, doorX, y, a + 0.14, m.lightWood);
    box(ground, 0.14, 0.035, 0.1, doorX + swing * 0.41, 1.08, a + 0.18, m.metal);
  }
  // The old rear entrance is closed. The new door is beside the bay and kitchen.
  const bedroomWall = GROUND_LAYOUT.bedroomB.maxX;
  const bedroomWallCenter = bedroomWall - 1;
  const farWall = GROUND_LAYOUT.bedroomA.maxZ;
  const backWall = GROUND_LAYOUT.bedroomB.minX;
  // Only evidenced windows remain. Unconfirmed perimeter openings are solid white walls.
  vertical(ground, backWall, 0, farWall, 0, true);
  horizontal(ground, farWall, backWall, 12, 0, true);
  horizontal(ground, 0, backWall, GROUND_OUTLINE[1][0], 0, true);
  horizontal(ground, 0, GROUND_OUTLINE[6][0], 12, 0, true);
  // Looking inward through this x-normal doorway means looking along user +Y.
  vertical(ground, 12, 0, 0.6, 0, true);
  sideDoor(12, GROUND_LAYOUT.entrance.z, 1);
  vertical(ground, 12, 1.8, 3.2, 0, true);
  for (let i = 1; i < 6; i++) {
    const a = GROUND_OUTLINE[i], b = GROUND_OUTLINE[i + 1];
    glazedEdge(...a, ...b, 0.12, 3.02);
  }
  // One kitchen extension, open to the hall beside the peninsula.
  vertical(ground, 12, 5.25, farWall, 0, true);
  horizontal(ground, 2, 12, 15.3, 0, true);
  horizontal(ground, 6.6, 12, 15.3, 0, true);
  vertical(ground, 15.3, 2, 3.3, 0, true);
  glazedEdge(15.3, 3.3, 15.3, 5.4, 1.05);
  vertical(ground, 15.3, 5.4, 6.6, 0, true);
  box(canopy, 3.3, 0.16, 4.6, 13.65, 3.12, 4.3, m.trim);
  box(canopy, 14, 0.16, farWall - 9, 5, 3.12, (9 + farWall) / 2, m.trim);
  box(canopy, 2, 0.16, 9, -1, 3.12, 4.5, m.trim);
  box(canopy, 1.5, 0.12, 1.65, 12.65, 2.68, 1.2, m.dark);
  for (let step = 0; step < 3; step++)
    box(ground, 0.22, 0.12, 1.7 + step * 0.1, 13.6 + step * 0.22, -0.06 - step * 0.12, 1.2, m.trim);

  // Two real bedrooms are ahead of the stair, with A to B's left in the agreed view.
  horizontal(ground, 5.4, backWall, bedroomWall, 0);
  horizontal(ground, 9.5, backWall, bedroomWall, 0);
  let start = 5.4;
  for (const room of [GROUND_LAYOUT.bedroomB, GROUND_LAYOUT.bedroomA]) {
    vertical(ground, bedroomWallCenter, start, room.doorZ - 0.6, 0, false, 2);
    sideDoor(bedroomWallCenter, room.doorZ, -1, 2);
    start = room.doorZ + 0.6;
    const z = (room.minZ + room.maxZ) / 2;
    const bed = new THREE.Group();
    bed.name = room === GROUND_LAYOUT.bedroomA ? "Ground bedroom A bed" : "Ground bedroom B bed";
    ground.add(bed);
    const bedCenterX = -0.75;
    const bedCenterZ = z + 1.1;
    box(bed, 2.25, 0.27, 1.36, bedCenterX, 0.28, bedCenterZ, m.wood, true);
    box(bed, 2.15, 0.23, 1.3, bedCenterX, 0.53, bedCenterZ, m.fabric, false, true);
    box(bed, 0.12, 1.0, 1.5, bedCenterX - 1.15, 0.63, bedCenterZ, m.lightWood);
    box(bed, 0.5, 0.14, 0.85, bedCenterX - 0.75, 0.72, bedCenterZ, m.white, false, true);
    box(bed, 1.05, 0.05, 1.32, bedCenterX + 0.5, 0.68, bedCenterZ, m.pillow);
    plant(ground, bedroomWall - 2 - 0.25, 0, room.minZ + 0.38, 0.18);
    plant(ground, backWall + 0.25, 0, room.maxZ - 0.32, 0.16);
  }
  vertical(ground, bedroomWallCenter, start, farWall, 0, false, 2);
  for (const area of GROUND_INFILL)
    wall(ground, (area.minX + area.maxX) / 2, (area.minZ + area.maxZ) / 2,
      area.maxX - area.minX, area.maxZ - area.minZ, 0, 3.2, true);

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
  upperGuard(STAIR_HOLE.minX, STAIR_HOLE.minZ, STAIR_HOLE.maxX, STAIR_HOLE.minZ);
  upperGuard(STAIR_HOLE.maxX, STAIR_HOLE.minZ, STAIR_HOLE.maxX, STAIR_HOLE.maxZ);
  upperGuard(STAIR_HOLE.minX, STAIR_HOLE.maxZ, STAIR_HOLE.maxX, STAIR_HOLE.maxZ);
  upperGuard(STAIR_HOLE.minX, STAIR_HOLE.minZ, STAIR_HOLE.minX, STAIR_RETURN.minZ);

  box(ground, 4.6, 0.018, 4.3, 7.2, 0.012, 4.2, m.rug);
  for (const item of GROUND_LAYOUT.sofas)
    sofa(ground, item.x, item.z, item.rotation, item.width, true);
  // Grey coffee top and black open frame match the living-room photographs.
  const coffee = GROUND_LAYOUT.coffee;
  box(ground, coffee.width, 0.055, coffee.depth, coffee.x, 0.55, coffee.z, m.stone, true);
  for (const z of [3.78, 5.22]) {
    for (const x of [coffee.x - 0.31, coffee.x + 0.31]) box(ground, 0.035, 0.52, 0.035, x, 0.26, z, m.black);
    box(ground, 0.65, 0.035, 0.035, coffee.x, 0.03, z, m.black);
  }
  box(ground, 0.24, 0.13, 0.17, coffee.x, 0.64, coffee.z, m.white, false, true);
  box(ground, 0.15, 0.03, 0.1, coffee.x, 0.72, coffee.z, m.fabric);
  const tv = GROUND_LAYOUT.television;
  vertical(ground, tv.wallX - 1, 0, GROUND_LAYOUT.bedroomB.minZ, 0, false, tv.wallThickness);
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
  cabinet(14.86, 4.3, 0.68, 3.8);
  cabinet(13.5, 6.16, 2.1, 0.68);
  cabinet(13.55, 2.95, 2.65, 0.75);
  box(ground, 0.45, 0.025, 0.75, 14.83, 0.92, 4.3, m.black);
  box(ground, 0.38, 0.015, 0.63, 14.83, 0.94, 4.3, m.metal);
  cyl(ground, 0.025, 0.4, 15.0, 1.1, 4.3, m.metal);
  box(ground, 0.18, 0.025, 0.025, 14.92, 1.3, 4.3, m.metal);
  box(ground, 0.85, 0.035, 0.46, 13.6, 0.925, 6.12, m.black);
  for (const x of [13.34, 13.85]) cyl(ground, 0.12, 0.02, x, 0.955, 6.12, m.metal);
  box(ground, 0.78, 0.13, 0.45, 13.6, 1.93, 6.28, m.metal);
  for (const x of [12.7, 14.48]) {
    box(ground, 0.7, 0.7, 0.34, x, 2.25, 6.36, m.lightWood);
    box(ground, 0.13, 0.025, 0.04, x, 2.01, 6.17, m.metal);
  }
  box(ground, 0.76, 2.05, 0.75, 12.55, 1.025, 5.95, m.white, true, true);
  box(ground, 0.6, 0.025, 0.025, 12.55, 1.36, 5.56, m.metal);
  box(ground, 1.9, 0.58, 0.035, 13.55, 0.43, 2.56, m.black);
  box(ground, 1.73, 0.28, 0.018, 13.55, 0.42, 2.535, m.fire);
  for (let i = 0; i < 9; i++)
    box(ground, 0.13, 0.035 + (i % 3) * 0.035, 0.025, 12.85 + i * 0.17, 0.36, 2.518, m.ember, false, true);
  return { canopy, named, outline: GROUND_OUTLINE };
}
