import * as THREE from "three";
import { ATTIC_HOLE, ATTIC_STAIR, ROOF, roofHeight } from "./navigation.js";

// The roof's intersecting pitches are inferred from the late-video interior.
// Keep the visible surface and head-clearance calculation on the same profile.
export function buildAttic({
  attic,
  upper,
  ceiling,
  box,
  cyl,
  chair,
  materials: m,
  obstacles,
}) {
  const base = 6.4;
  const roof = new THREE.Group();
  const envelope = new THREE.Group();
  roof.name = "Pitched timber roof";
  attic.add(roof, envelope);
  const roofMaterial = m.pine.clone();
  roofMaterial.side = THREE.DoubleSide;
  roofMaterial.roughness = 0.78;
  const positions = [],
    uvs = [];
  const cell = 0.2;
  // Clip the two planes at their exact valley line to avoid grid-induced folds.
  function clip(polygon, distance) {
    const result = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      const da = distance(a),
        db = distance(b);
      if (da >= -1e-9) result.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        result.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
    return result;
  }
  for (const [minX, maxX] of [
    [0, ROOF.ridgeX],
    [ROOF.ridgeX, 12],
  ]) {
    for (const [minZ, maxZ] of [
      [0, ROOF.ridgeZ],
      [ROOF.ridgeZ, 9],
    ]) {
      const domain = [
        [minX, minZ],
        [maxX, minZ],
        [maxX, maxZ],
        [minX, maxZ],
      ];
      const difference = ([x, z]) =>
        ROOF.slopeZ * Math.abs(z - ROOF.ridgeZ) -
        ROOF.slopeX * Math.abs(x - ROOF.ridgeX);
      for (const direction of [1, -1]) {
        const polygon = clip(domain, (p) => direction * difference(p));
        for (let i = 1; i + 1 < polygon.length; i++) {
          const triangle = [polygon[0], polygon[i], polygon[i + 1]];
          const [a, b, c] = triangle;
          if (
            Math.abs(
              (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
            ) < 1e-9
          )
            continue;
          for (const [x, z] of triangle) {
            positions.push(x, roofHeight(x, z), z);
            uvs.push(
              (direction === 1 ? z : x) / 3,
              (direction === 1 ? x : z) / 3,
            );
          }
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const lining = new THREE.Mesh(geometry, roofMaterial);
  lining.castShadow = lining.receiveShadow = true;
  roof.add(lining);
  // Thin external skin gives the sloping roof a finished edge in overview.
  const skin = new THREE.Mesh(
    geometry.clone(),
    new THREE.MeshStandardMaterial({
      color: "#747c72",
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  skin.position.y = 0.12;
  skin.castShadow = skin.receiveShadow = true;
  roof.add(skin);

  const hole = ATTIC_HOLE;
  const slabs = [
    [hole.minX, 9, hole.minX / 2, 4.5],
    [12 - hole.maxX, 9, (12 + hole.maxX) / 2, 4.5],
    [
      hole.maxX - hole.minX,
      hole.minZ,
      (hole.minX + hole.maxX) / 2,
      hole.minZ / 2,
    ],
    [
      hole.maxX - hole.minX,
      9 - hole.maxZ,
      (hole.minX + hole.maxX) / 2,
      (9 + hole.maxZ) / 2,
    ],
  ];
  for (const [w, d, x, z] of slabs) {
    box(attic, w, 0.2, d, x, base - 0.1, z, m.atticTile);
    box(ceiling, w, 0.035, d, x, base - 0.22, z, m.trim);
  }

  function perimeter(axis, fixed, length, windowMin, windowMax) {
    const fittedWall = (w, h, d, x, y, z) => {
      const mesh = box(envelope, w, h, d, x, y, z, m.pine, true);
      mesh.geometry = mesh.geometry.clone();
      const vertices = mesh.geometry.attributes.position;
      const uv = mesh.geometry.attributes.uv;
      for (let i = 0; i < vertices.count; i++) {
        if (vertices.getY(i) > 0)
          vertices.setY(
            i,
            roofHeight(x + vertices.getX(i), z + vertices.getZ(i)) - y,
          );
        uv.setXY(
          i,
          (axis === "x" ? x + vertices.getX(i) : z + vertices.getZ(i)) / 3,
          (y + vertices.getY(i)) / 3,
        );
      }
      mesh.geometry.computeVertexNormals();
    };
    for (let t = 0; t < length - 0.01; t += cell) {
      const mid = t + cell / 2;
      const x = axis === "x" ? mid : fixed;
      const z = axis === "x" ? fixed : mid;
      const top = roofHeight(x, z);
      const slots = [
        windowMin + 0.3,
        (windowMin + windowMax) / 2,
        windowMax - 0.3,
      ];
      const opening =
        windowMax > windowMin &&
        slots.some((center) => Math.abs(mid - center) < 0.18);
      const w = axis === "x" ? cell + 0.002 : 0.16;
      const d = axis === "x" ? 0.16 : cell + 0.002;
      if (opening) {
        box(envelope, w, 0.85, d, x, base + 0.425, z, m.pine, true);
        fittedWall(w, top - base - 2.4, d, x, (top + base + 2.4) / 2, z);
      } else {
        fittedWall(w, top - base, d, x, (base + top) / 2, z);
      }
    }
    if (windowMax > windowMin) {
      const center = (windowMin + windowMax) / 2;
      const x = axis === "x" ? center : fixed;
      const z = axis === "x" ? fixed : center;
      const span = windowMax - windowMin;
      box(
        envelope,
        axis === "x" ? span : 0.03,
        1.55,
        axis === "x" ? 0.03 : span,
        x,
        base + 1.625,
        z,
        m.glass,
      );
      for (const t of [windowMin, center, windowMax])
        box(
          envelope,
          axis === "x" ? 0.065 : 0.22,
          1.65,
          axis === "x" ? 0.22 : 0.065,
          axis === "x" ? t : fixed,
          base + 1.625,
          axis === "x" ? fixed : t,
          m.wood,
        );
      for (const y of [base + 0.82, base + 2.43])
        box(
          envelope,
          axis === "x" ? span + 0.15 : 0.22,
          0.07,
          axis === "x" ? 0.22 : span + 0.15,
          x,
          y,
          z,
          m.wood,
        );
      for (const t of [windowMin + 0.13, windowMax - 0.13])
        for (let fold = 0; fold < 5; fold++)
          cyl(
            envelope,
            0.035,
            1.85,
            axis === "x" ? t - 0.12 + fold * 0.06 : fixed + 0.15,
            base + 1.65,
            axis === "x" ? fixed + 0.15 : t - 0.12 + fold * 0.06,
            m.curtain,
          );
    }
  }
  perimeter("x", 0, 12, 5, 7.4);
  perimeter("x", 9, 12, -1, -1);
  perimeter("z", 0, 9, 1.4, 3.6);
  perimeter("z", 12, 9, -1, -1);

  // Wood posts follow both roof ridges and make the low eaves legible indoors.
  box(roof, 0.14, 0.16, 9, 6, 9.98, 4.5, m.wood);
  box(roof, 12, 0.16, 0.14, 6, 9.98, 2.5, m.wood);
  for (const z of [0.25, 4.5, 8.75]) {
    for (const x of [0.35, 11.65]) {
      const h = roofHeight(x, z) - base;
      box(envelope, 0.12, h, 0.12, x, base + h / 2, z, m.wood);
    }
  }
  const flight = ATTIC_STAIR;
  for (let i = 0; i < 16; i++) {
    const z = flight.maxZ - ((i + 0.5) * 4.3) / 16;
    const y = flight.baseY + ((i + 1) * 3.2) / 16;
    box(upper, 1.4, 0.14, 4.3 / 16 + 0.02, 4.3, y - 0.07, z, m.wood);
    for (const x of [3.56, 5.04])
      box(upper, 0.055, 0.92, 0.055, x, y + 0.46, z, m.lightWood);
  }
  for (const x of [3.56, 5.04]) {
    const rail = box(
      upper,
      0.08,
      Math.hypot(4.3, 3.2),
      0.08,
      x,
      5.75,
      5.95,
      m.wood,
    );
    rail.rotation.x = -Math.atan2(4.3, 3.2);
    obstacles.push({
      minX: x - 0.06,
      maxX: x + 0.06,
      minZ: 3.85,
      maxZ: 8.1,
      minY: 3.2,
      maxY: 7.5,
    });
  }
  for (const x of [hole.minX, hole.maxX]) {
    for (let z = hole.minZ; z < hole.maxZ; z += 0.27)
      box(attic, 0.05, 1, 0.05, x, base + 0.5, z, m.wood);
    box(
      attic,
      0.075,
      0.075,
      hole.maxZ - hole.minZ,
      x,
      base + 1,
      (hole.maxZ + hole.minZ) / 2,
      m.wood,
    );
    obstacles.push({
      minX: x - 0.04,
      maxX: x + 0.04,
      minZ: hole.minZ,
      maxZ: hole.maxZ,
      minY: base,
      maxY: base + 1.05,
    });
  }
  box(
    attic,
    hole.maxX - hole.minX,
    1,
    0.08,
    4.3,
    base + 0.5,
    hole.maxZ,
    m.lightWood,
    true,
  );
  // Three beds and a round table are visible in the video. Keep circulation clear.
  function bed(x, z, width, rotation = 0) {
    const group = new THREE.Group();
    group.position.set(x, base, z);
    group.rotation.y = rotation;
    attic.add(group);
    box(group, width, 0.35, 2.1, 0, 0.175, 0, m.pine);
    box(group, width + 0.04, 0.25, 2.06, 0, 0.47, 0, m.fabric, false, true);
    box(group, width + 0.08, 1.02, 0.12, 0, 0.51, -1.05, m.pine, false, true);
    box(group, width + 0.08, 0.07, 1.35, 0, 0.62, 0.3, m.white, false, true);
    const pillows = width > 1.5 ? [-0.44, 0.44] : [0];
    for (const offset of pillows)
      box(group, 0.64, 0.15, 0.42, offset, 0.67, -0.68, m.white, false, true);
    const rotated = rotation !== 0;
    obstacles.push({
      minX: x - (rotated ? 1.1 : width / 2 + 0.04),
      maxX: x + (rotated ? 1.1 : width / 2 + 0.04),
      minZ: z - (rotated ? width / 2 + 0.04 : 1.1),
      maxZ: z + (rotated ? width / 2 + 0.04 : 1.1),
      minY: base,
      maxY: base + 1.03,
    });
  }
  bed(1.55, 2.5, 1.85, Math.PI / 2);
  bed(5.95, 1.35, 1.35);
  bed(7.65, 1.35, 1.05);
  for (const [x, z] of [
    [1, 3.85],
    [6.85, 0.6],
  ]) {
    box(attic, 0.48, 0.54, 0.45, x, base + 0.27, z, m.lightWood, true);
    box(attic, 0.36, 0.04, 0.25, x, base + 0.56, z, m.white);
  }
  const round = cyl(attic, 0.77, 0.09, 7.65, base + 0.78, 5.2, m.dark);
  round.name = "Round table";
  cyl(attic, 0.08, 0.74, 7.65, base + 0.37, 5.2, m.wood);
  obstacles.push({
    minX: 6.88,
    maxX: 8.42,
    minZ: 4.43,
    maxZ: 5.97,
    minY: base,
    maxY: base + 0.85,
  });
  for (const [x, z, rotation] of [
    [6.5, 5.2, -Math.PI / 2],
    [8.8, 5.2, Math.PI / 2],
    [7.65, 4.05, 0],
    [7.65, 6.35, Math.PI],
  ])
    chair(attic, x, base, z, rotation);
  for (const [x, z] of [
    [7.45, 5.1],
    [7.75, 5.35],
  ])
    cyl(attic, 0.055, 0.23, x, base + 0.94, z, m.glass);
  box(attic, 0.3, 0.07, 0.22, 7.95, base + 0.87, 5.15, m.pillow);
  // Refrigerator and open shelf follow the entrance-side furnishings in the footage.
  box(attic, 0.78, 1.75, 0.72, 9, base + 0.875, 2.5, m.metal, true);
  box(attic, 0.04, 0.38, 0.04, 8.74, base + 1.2, 2.88, m.dark);
  box(attic, 0.67, 0.012, 0.03, 9, base + 1.15, 2.87, m.dark);
  for (const y of [0.05, 0.42, 0.78])
    box(attic, 1.35, 0.06, 0.4, 9.8, base + y, 4.25, m.lightWood);
  for (const x of [9.15, 10.45])
    box(attic, 0.06, 0.82, 0.4, x, base + 0.41, 4.25, m.lightWood);
  obstacles.push({
    minX: 9.1,
    maxX: 10.5,
    minZ: 4.05,
    maxZ: 4.45,
    minY: base,
    maxY: base + 0.85,
  });
  return { roof, envelope };
}
