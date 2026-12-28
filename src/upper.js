import * as THREE from "three";
import { STAIR_HOLE, UPPER_ATRIUM } from "./navigation.js";

// Rectangle subdivision keeps the visible slab and navigation openings aligned.
export function upperSlabRectangles() {
  const holes = [STAIR_HOLE, UPPER_ATRIUM];
  const xs = [...new Set([0, 12, ...holes.flatMap((h) => [h.minX, h.maxX]).filter((x) => x > 0 && x < 12)])].sort((a, b) => a - b);
  const zs = [...new Set([0, 9, ...holes.flatMap((h) => [h.minZ, h.maxZ]).filter((z) => z > 0 && z < 9)])].sort((a, b) => a - b);
  const slabs = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < zs.length; j++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      const z = (zs[j] + zs[j + 1]) / 2;
      if (holes.some((h) => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ)) continue;
      slabs.push({ x, z, width: xs[i + 1] - xs[i], depth: zs[j + 1] - zs[j] });
    }
  }
  return slabs;
}

export function buildUpperCommon({ upper, ceiling, box, cyl, chair, table, plant, materials: m, obstacles }) {
  const base = 3.2;
  for (const { x, z, width, depth } of upperSlabRectangles()) {
    box(upper, width, 0.2, depth, x, base - 0.1, z, m.floor);
    box(upper, width, 0.035, depth, x, base - 0.22, z, m.trim);
  }

  const edge = UPPER_ATRIUM.maxZ;
  const rail = new THREE.Group();
  rail.name = "Second-floor atrium balustrade";
  upper.add(rail);
  box(rail, 7.48, 0.1, 0.16, 3.89, base + 0.05, edge, m.wood);
  box(rail, 7.48, 0.1, 0.12, 3.89, base + 1.08, edge, m.wood);
  for (let x = 0.3; x < 7.6; x += 0.22)
    box(rail, 0.045, 0.98, 0.045, x, base + 0.56, edge, m.wood);
  const finialGeometry = new THREE.SphereGeometry(0.095, 12, 8);
  for (const x of [0.26, 2.66, 5.06, 7.56]) {
    box(rail, 0.13, 1.2, 0.13, x, base + 0.6, edge, m.wood);
    const finial = new THREE.Mesh(finialGeometry, m.wood);
    finial.position.set(x, base + 1.27, edge);
    rail.add(finial);
  }
  obstacles.push({
    minX: 0.16, maxX: 7.68,
    minZ: edge - 0.08, maxZ: edge + 0.08,
    minY: base, maxY: base + 1.4,
  });
  // The moved ground stair needs this floor opening clear of the old chairs.
  table(upper, 2.05, base, 2.97, 2.5, 0.62);
  chair(upper, 1.4, base, 4.15, Math.PI, m.pillow);
  chair(upper, 2.7, base, 4.15, Math.PI, m.pillow);
  box(upper, 0.45, 0.025, 0.32, 1.45, base + 0.86, 2.97, m.white);
  box(upper, 0.38, 0.025, 0.27, 1.45, base + 0.88, 2.97, m.pillow);
  cyl(upper, 0.2, 0.035, 2.55, base + 0.86, 2.97, m.metal);
  cyl(upper, 0.1, 0.26, 2.55, base + 1.0, 2.97, m.white);
  cyl(upper, 0.08, 0.22, 2.95, base + 0.96, 2.97, m.dark);

  // The television is on the wall perpendicular to the atrium railing.
  box(upper, 0.1, 1.0, 1.65, 0.22, base + 1.65, 6.0, m.black);
  box(upper, 0.018, 0.88, 1.5, 0.28, base + 1.65, 6.0, m.screen);
  box(upper, 0.45, 0.09, 1.9, 0.43, base + 0.73, 6.0, m.lightWood, true);
  for (const z of [5.23, 6.77])
    box(upper, 0.055, 0.7, 0.055, 0.43, base + 0.35, z, m.wood);
  plant(upper, 0.8, base, 7.4, 0.22);
  plant(upper, 0.45, base, 2.95, 0.23);

  // The fixture hangs through the true opening from the second-floor ceiling.
  const chandelier = new THREE.Group();
  chandelier.name = "Atrium suspended rings";
  upper.add(chandelier);
  const cx = 3.8, cz = 1.12, top = 6.1;
  const glow = new THREE.MeshStandardMaterial({
    color: "#fff7df", emissive: "#ffe9c0", emissiveIntensity: 1.4, roughness: 0.3,
  });
  cyl(ceiling, 0.22, 0.07, cx, top, cz, m.metal);
  for (let i = 0; i < 6; i++) {
    const radius = 1.0 - i * 0.1, y = 5.66 - i * 0.72;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 6, 64), glow);
    ring.rotation.set(Math.PI / 2 + (i % 2 ? -0.15 : 0.15), 0, 0.08);
    ring.position.set(cx, y, cz);
    chandelier.add(ring);
    for (let k = 0; k < 3; k++) {
      const angle = k * Math.PI * 2 / 3;
      const px = cx + Math.cos(angle) * radius;
      const pz = cz + Math.sin(angle) * radius;
      cyl(chandelier, 0.003, top - y, px, (top + y) / 2, pz, m.metal);
    }
  }
}
