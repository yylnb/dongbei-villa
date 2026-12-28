// Metres in Three.js coordinates. User coordinates remain X=z, Y=12-x, Z=y.
export const GROUND_OUTLINE = [
  [-2, 3], [2.4, 3], [2.4, 0], [5.2, 0], [5.6, -0.7], [6.6, -1.15], [9.5, -1.15],
  [10.3, -0.7], [10.8, 0], [12, 0], [12, 0.2], [13.5, 0.2],
  [13.5, 2.7], [18, 2.7], [18, 16.5], [-2, 16.5],
];
export const GROUND_PLATFORM = Object.freeze({
  minX: 3.6, maxX: 7.2, minZ: 16.5, maxZ: 18.8,
});
export const GROUND_WALK_OUTLINE = [
  ...GROUND_OUTLINE.slice(0, -1),
  [7.2, 16.5], [7.2, 18.8], [3.6, 18.8], [3.6, 16.5], [-2, 16.5],
];
export const MAIN_OUTLINE = [[0, 0], [12, 0], [12, 9], [0, 9]];
export const GROUND_LAYOUT = Object.freeze({
  entrance: { x: 12, z: 1.2, inward: [-1, 0, 0] },
  kitchen: { minX: 12, maxX: 18, minZ: 2.7, maxZ: 8.1 },
  living: { x: 7.1, z: 5.1 },
  dining: { x: 8.2, z: 0.45, height: 1.08 },
  coffee: { x: 7.45, z: 5.4, width: 0.7, depth: 1.55 },
  rug: { x: 7.2, z: 5.1, width: 4.6, depth: 4.3 },
  mahjong: { x: 6, z: 9.5, size: 1.4 },
  stairPlant: { x: 9.65, z: 7.05, radius: 0.25 },
  sofas: [
    { x: 9.2, z: 4.7, rotation: -Math.PI / 2, width: 3.35 },
    { x: 6.55, z: 7.6, rotation: Math.PI, width: 2.65 },
  ],
  television: { x: 2.8, wallX: 2.5, z: 3.8, wallThickness: 0.2, facing: [1, 0, 0] },
  bedroomA: { minX: -2, maxX: 2.5, minZ: 12, maxZ: 16.5, doorZ: 13.2, bedZ: 14.6 },
  bedroomB: { minX: -2, maxX: 2.5, minZ: 3, maxZ: 8.4, doorZ: 7.3, bedZ: 4.7 },
  toiletA: { minX: -2, maxX: 2.5, minZ: 10.2, maxZ: 12 },
  toiletB: { minX: -2, maxX: 2.5, minZ: 8.4, maxZ: 10.2 },
  rearToilet: { minX: 8.2, maxX: 12, minZ: 12.9, maxZ: 16.5 },
  backDoor: { x: 5.35, z: 16.5 },
});
// Only the blank region in the owner's drawing is filled solid.
export const GROUND_INFILL = Object.freeze([
  // Stop below the second-floor slab so the two surfaces do not intersect.
  { minX: 12, maxX: 18, minZ: 8.1, maxZ: 16.5, height: 2.9 },
]);
export const GROUND_DOORS = Object.freeze({
  entrance: { axis: "z", at: 12, start: 0.6, end: 1.8, swing: 1 },
  bedroomA: { axis: "z", at: 2.4, start: 12.6, end: 13.8, swing: -1 },
  bedroomB: { axis: "z", at: 2.4, start: 6.7, end: 7.9, swing: -1 },
  toiletA: { axis: "x", at: 12, start: -0.35, end: 0.75, swing: -1 },
  toiletB: { axis: "x", at: 8.4, start: -0.35, end: 0.75, swing: 1 },
  rearToilet: { axis: "z", at: 8.2, start: 13.25, end: 14.35, swing: 1 },
  backDoor: { axis: "x", at: 16.5, start: 4.7, end: 6, swing: 1 },
});

// A segment runs along its named axis. Its fixed coordinate is on the other axis.
export const GROUND_WALLS = [
  { id: "bedroom-back", axis: "z", at: -2, start: 3, end: 16.5 },
  { id: "rear", axis: "x", at: 16.5, start: -2, end: 18, door: "backDoor" },
  { id: "bedroom-b-end", axis: "x", at: 3, start: -2, end: 2.4 },
  { id: "front-right", axis: "x", at: 0, start: 2.4, end: 5.2 },
  { id: "front-left", axis: "x", at: 0, start: 10.8, end: 12 },
  { id: "entrance", axis: "z", at: 12, start: 0, end: 3.2, door: "entrance" },
  { id: "kitchen-front", axis: "x", at: 2.7, start: 12, end: 18 },
  { id: "kitchen-back", axis: "x", at: 8.1, start: 12, end: 18 },
  { id: "kitchen-window-front", axis: "z", at: 18, start: 2.7, end: 4.2 },
  { id: "kitchen-window-back", axis: "z", at: 18, start: 6.6, end: 8.1 },
  { id: "kitchen-hall-back", axis: "z", at: 12, start: 6.75, end: 8.1 },
  { id: "bedroom-b-front", axis: "z", at: 2.4, start: 0, end: 8.4, door: "bedroomB" },
  { id: "toilet-b-front", axis: "z", at: 2.4, start: 8.4, end: 10.2 },
  { id: "toilet-a-front", axis: "z", at: 2.4, start: 10.2, end: 12 },
  { id: "bedroom-a-front", axis: "z", at: 2.4, start: 12, end: 16.5, door: "bedroomA" },
  { id: "toilet-b-door-wall", axis: "x", at: 8.4, start: -2, end: 2.5, door: "toiletB" },
  { id: "toilet-divider", axis: "x", at: 10.2, start: -2, end: 2.5 },
  { id: "toilet-a-door-wall", axis: "x", at: 12, start: -2, end: 2.5, door: "toiletA" },
  { id: "rear-toilet-front", axis: "z", at: 8.2, start: 12.9, end: 16.5, door: "rearToilet" },
  { id: "rear-toilet-stair", axis: "x", at: 12.9, start: 8.2, end: 12 },
  { id: "rear-toilet-solid", axis: "z", at: 12, start: 12.9, end: 16.5 },
].map((item) => ({ thickness: 0.2, ...item }));

export function wallSegments(item) {
  const door = GROUND_DOORS[item.door];
  return (door ? [[item.start, door.start], [door.end, item.end]] : [[item.start, item.end]])
    .filter(([start, end]) => end > start)
    .map(([start, end]) => ({ ...item, start, end }));
}

export const GROUND_TOILETS = [
  { id: "ground-toilet-a", name: "一楼厕所 A", area: GROUND_LAYOUT.toiletA, point: [1.3, 0, 11.1], look: [0.2, 1, 12] },
  { id: "ground-toilet-b", name: "一楼厕所 B", area: GROUND_LAYOUT.toiletB, point: [1.3, 0, 9.3], look: [0.2, 1, 8.4] },
  { id: "rear-toilet", name: "楼梯后厕所", area: GROUND_LAYOUT.rearToilet, point: [9.4, 0, 13.8], look: [8.2, 1, 13.8] },
];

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
  const polygon = level === 0 ? GROUND_WALK_OUTLINE : MAIN_OUTLINE;
  if (!pointInPolygon(x, z, polygon)) return false;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[(i + 1) % polygon.length];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < margin - 1e-7) return false;
  }
  return true;
}
