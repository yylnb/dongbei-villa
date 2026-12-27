// Metres in Three.js coordinates. User coordinates remain X=z, Y=12-x, Z=y.
export const GROUND_OUTLINE = [
  [-4.5, 0], [5.2, 0], [5.6, -0.7], [6.6, -1.15], [9.5, -1.15],
  [10.3, -0.7], [10.8, 0], [12, 0], [12, 0.2], [13.5, 0.2],
  [13.5, 2], [15.3, 2], [15.3, 6.6], [12, 6.6], [12, 16.5], [-4.5, 16.5],
];
export const MAIN_OUTLINE = [[0, 0], [12, 0], [12, 9], [0, 9]];
export const GROUND_LAYOUT = Object.freeze({
  entrance: { x: 12, z: 1.2, inward: [-1, 0, 0] },
  kitchen: { minX: 12, maxX: 15.3, minZ: 2, maxZ: 6.6 },
  living: { x: 7.1, z: 4.2 },
  dining: { x: 8.2, z: 0.45, height: 1.08 },
  coffee: { x: 7.45, z: 4.5, width: 0.7, depth: 1.55 },
  mahjong: { x: 6, z: 8.6, size: 1.4 },
  stairPlant: { x: 9.65, z: 6.8, radius: 0.25 },
  sofas: [
    { x: 9.2, z: 3.8, rotation: -Math.PI / 2, width: 3.35 },
    { x: 6.55, z: 6.7, rotation: Math.PI, width: 2.65 },
  ],
  television: { x: 2.8, wallX: 2.5, z: 3.8, wallThickness: 2, facing: [1, 0, 0] },
  bedroomA: { minX: -4.5, maxX: 2.5, minZ: 9.5, maxZ: 16.5, doorZ: 13 },
  bedroomB: { minX: -4.5, maxX: 2.5, minZ: 5.4, maxZ: 9.5, doorZ: 7.45 },
});
// Unknown areas are reserved as white solids until their layout is confirmed.
export const GROUND_INFILL = Object.freeze([
  { minX: -4.5, maxX: 0.5, minZ: 0, maxZ: 5.4 },
  { minX: 8, maxX: 12, minZ: 10, maxZ: 16 },
]);

export function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax)
      inside = !inside;
  }
  return inside;
}

export function insideFootprint(x, z, level, margin = 0) {
  const polygon = level === 0 ? GROUND_OUTLINE : MAIN_OUTLINE;
  if (!pointInPolygon(x, z, polygon)) return false;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[(i + 1) % polygon.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < margin - 1e-7) return false;
  }
  return true;
}
