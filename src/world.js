import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STAIR, STAIR_HOLE } from "./navigation.js";
import { buildAttic } from "./attic.js";

export const rooms = [
  {
    id: "living",
    name: "客厅",
    en: "LIVING ROOM",
    floor: 0,
    point: [6.4, 0, 3.1],
    look: [3.6, 1.3, 2.5],
    label: [4, 1.4, 2.7],
    description: "浅色沙发、木作展示柜与共享起居空间。",
  },
  {
    id: "dining",
    name: "餐区",
    en: "DINING ROOM",
    floor: 0,
    point: [7.2, 0, 7.2],
    look: [9.5, 1, 6.6],
    label: [9.4, 1.5, 6.5],
    description: "木色长桌连接厨房与日常起居动线。",
  },
  {
    id: "kitchen",
    name: "厨房",
    en: "KITCHEN",
    floor: 0,
    point: [9.6, 0, 3.3],
    look: [10, 1.3, 1],
    label: [10, 1.7, 2],
    description: "木色橱柜、浅色台面和临窗操作区。",
  },
  {
    id: "stairs",
    name: "木楼梯",
    en: "STAIR HALL",
    floor: 0,
    point: [1.95, 0, 3.45],
    look: [1.95, 2.2, 7.7],
    label: [1.95, 1.7, 5.7],
    description: "沿木楼梯向上行走，可进入二层过厅。",
  },
  {
    id: "landing",
    name: "二层过厅",
    en: "UPPER HALL",
    floor: 1,
    point: [5.8, 3.2, 8.1],
    look: [5.8, 4.5, 6.5],
    label: [5.4, 4.3, 8.1],
    description: "木地板过厅连接楼梯、休闲区与卧室。",
  },
  {
    id: "attic-landing",
    name: "三层过厅",
    en: "ATTIC HALL",
    floor: 2,
    point: [4.3, 6.4, 3.1],
    look: [6.2, 8, 2.6],
    label: [4.3, 7.7, 3.2],
    description: "第二段木楼梯通往斜顶层，栏杆围合楼梯洞口。",
  },
  {
    id: "attic-double",
    name: "斜顶大床区",
    en: "TIMBER BEDROOM",
    floor: 2,
    point: [3.25, 6.4, 2.5],
    look: [0.7, 7.5, 2.5],
    label: [1.6, 7.6, 2.5],
    description: "木板包覆的倾斜屋面、山墙窗与浅色双人床。",
  },
  {
    id: "attic-twin",
    name: "斜顶双床区",
    en: "TWIN BEDROOM",
    floor: 2,
    point: [6.4, 6.4, 3.4],
    look: [6.6, 7.4, 1.2],
    label: [6.8, 7.6, 1.5],
    description: "依据视频布置并列床具、木色床头与山墙窗帘。",
  },
  {
    id: "attic-lounge",
    name: "三层休闲区",
    en: "ATTIC LOUNGE",
    floor: 2,
    point: [6.1, 6.4, 7.3],
    look: [7.65, 7.5, 5.2],
    label: [7.65, 7.6, 5.2],
    description: "圆桌与木椅位于斜顶下，连接双床区和楼梯过厅。",
  },
  {
    id: "bedroom",
    name: "卧室",
    en: "BEDROOM",
    floor: 1,
    point: [9.1, 3.2, 5.6],
    look: [10, 4.2, 2.7],
    label: [10, 4.6, 3],
    description: "保留温暖木作与浅色织物，呈现安静的住宅氛围。",
  },
].sort((a, b) => a.floor - b.floor);
export const stair = STAIR;
export const stairHole = STAIR_HOLE;

function texture(kind) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle =
    kind === "pine"
      ? "#ecd8b4"
      : kind === "wood" || kind === "grain"
        ? "#d7b78b"
        : "#f0efeb";
  x.fillRect(0, 0, 256, 256);
  let seed = 193;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  if (kind === "pine") {
    for (let board = 0; board < 8; board++) {
      const left = board * 32;
      x.fillStyle = `rgba(133,96,45,${random() * 0.045})`;
      x.fillRect(left, 0, 32, 256);
      x.fillStyle = "rgba(104,77,41,.14)";
      x.fillRect(left, 0, 0.6, 256);
      for (let line = 0; line < 18; line++) {
        const px = left + random() * 32;
        x.strokeStyle = `rgba(136,100,48,${random() * 0.09})`;
        x.beginPath();
        x.moveTo(px, 0);
        x.bezierCurveTo(px + 2, 80, px - 2, 180, px + 1, 256);
        x.stroke();
      }
      if (board % 2 === 0) {
        const px = left + 8 + random() * 16,
          py = 30 + random() * 180;
        for (let ring = 1; ring <= 3; ring++) {
          x.strokeStyle = `rgba(112,78,39,${0.22 / ring})`;
          x.beginPath();
          x.ellipse(px, py, ring * 0.9, ring * 2.2, 0, 0, Math.PI * 2);
          x.stroke();
        }
      }
    }
  } else if (kind === "wood" || kind === "grain") {
    for (let i = 0; i < 500; i++) {
      x.strokeStyle = `rgba(81,51,21,${random() * 0.16})`;
      x.beginPath();
      const y = random() * 256;
      x.moveTo(0, y);
      x.bezierCurveTo(70, y + random() * 9, 180, y - random() * 9, 256, y);
      x.stroke();
    }
    if (kind === "wood") {
      x.strokeStyle = "#a48057";
      for (let y = 0; y < 256; y += 64) {
        x.fillStyle = `rgba(255,255,255,${random() * 0.16})`;
        x.fillRect(0, y, 256, 64);
        x.beginPath();
        x.moveTo(0, y);
        x.lineTo(256, y);
        x.stroke();
        const offset = ((y / 64) % 2) * 128;
        x.beginPath();
        x.moveTo(offset, y);
        x.lineTo(offset, y + 64);
        x.stroke();
      }
    }
  } else {
    for (let i = 0; i < 5000; i++) {
      x.fillStyle = `rgba(65,65,55,${random() * 0.07})`;
      x.fillRect(random() * 256, random() * 256, 1, 1);
    }
  }
  if (kind === "fabric") {
    x.strokeStyle = "rgba(90,85,75,.12)";
    for (let i = 0; i < 256; i += 4) {
      x.beginPath();
      x.moveTo(0, i);
      x.lineTo(256, i);
      x.stroke();
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, 256);
      x.stroke();
    }
  } else if (kind === "tile") {
    x.strokeStyle = "#c3c3ba";
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(0, 128);
    x.lineTo(256, 128);
    x.moveTo(128, 0);
    x.lineTo(128, 256);
    x.strokeRect(0, 0, 256, 256);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(
    kind === "pine" ? 3 : kind === "wood" ? 3 : kind === "grain" ? 1 : 6,
    kind === "pine" ? 3 : kind === "wood" ? 4 : kind === "grain" ? 2 : 5,
  );
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function buildVilla(scene, { textures = true } = {}) {
  const root = new THREE.Group(),
    ground = new THREE.Group(),
    upper = new THREE.Group(),
    attic = new THREE.Group();
  root.add(ground, upper, attic);
  scene.add(root);
  const obstacles = [],
    cutWalls = [],
    ceiling = new THREE.Group();
  upper.add(ceiling);
  const mat = (color, roughness = 0.8, more = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const surface = (kind) => (textures ? texture(kind) : null);
  const grain = surface("grain"),
    weave = surface("fabric"),
    tile = surface("tile"),
    wood = surface("wood"),
    pine = surface("pine");
  const m = {
    wall: mat("#f2eee4"),
    trim: mat("#fcfaf4"),
    wood: mat("#b17c4d", 0.6, { map: grain, bumpMap: grain, bumpScale: 0.015 }),
    lightWood: mat("#e3c69c", 0.65, { map: grain }),
    pine: mat("#fff3df", 0.8, { map: pine, bumpMap: pine, bumpScale: 0.003 }),
    tile: mat("#f2f1ed", 0.45, { map: tile, bumpMap: tile, bumpScale: 0.025 }),
    floor: mat("#e1bc89", 0.6, { map: wood, bumpMap: wood, bumpScale: 0.015 }),
    atticTile: mat("#bbbcb8", 0.85, {
      map: tile,
      bumpMap: tile,
      bumpScale: 0.007,
    }),
    curtain: mat("#738c91", 1, { bumpMap: weave, bumpScale: 0.015 }),
    fabric: mat("#e8e3d8", 1, { bumpMap: weave, bumpScale: 0.018 }),
    pillow: mat("#8b977e", 1, { bumpMap: weave, bumpScale: 0.015 }),
    dark: mat("#303d35"),
    black: mat("#1c2223", 0.25),
    metal: mat("#7b776b", 0.3, { metalness: 0.7 }),
    glass: mat("#b7d2d0", 0.15, {
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    green: mat("#536c48"),
    pot: mat("#c09b7e"),
    rug: mat("#aaa78f", 1),
    white: mat("#f7f4ea"),
    screen: mat("#24353c", 0.25, {
      emissive: "#324b50",
      emissiveIntensity: 0.25,
    }),
  };
  const geometries = new Map();
  const leafGeometry = new THREE.SphereGeometry(0.35, 12, 8);
  function box(
    g,
    w,
    h,
    d,
    x,
    y,
    z,
    material = m.wall,
    solid = false,
    rounded = false,
  ) {
    const key = [w, h, d, rounded].join("/");
    if (!geometries.has(key))
      geometries.set(
        key,
        rounded
          ? new RoundedBoxGeometry(
              w,
              h,
              d,
              2,
              Math.min(0.07, w / 3, h / 3, d / 3),
            )
          : new THREE.BoxGeometry(w, h, d),
      );
    const o = new THREE.Mesh(geometries.get(key), material);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    if (solid)
      obstacles.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
      });
    return o;
  }
  function cyl(g, r, h, x, y, z, material = m.wood) {
    const key = `cylinder/${r}/${h}`;
    if (!geometries.has(key))
      geometries.set(key, new THREE.CylinderGeometry(r, r, h, 16));
    let o = new THREE.Mesh(geometries.get(key), material);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function wall(g, x, z, w, d, base = 0, h = 3.2, cut = false) {
    let o = box(g, w, h, d, x, base + h / 2, z, m.wall, true);
    if (cut) cutWalls.push({ mesh: o, base, height: h });
    box(g, w + 0.02, 0.1, d + 0.02, x, base + 0.05, z, m.trim);
    return o;
  }
  function horizontal(g, z, a, b, base = 0, cut = false) {
    wall(g, (a + b) / 2, z, b - a, 0.16, base, 3.2, cut);
  }
  function vertical(g, x, a, b, base = 0, cut = false) {
    wall(g, x, (a + b) / 2, 0.16, b - a, base, 3.2, cut);
  }
  function windowFront(g, a, b, z, base = 0) {
    horizontal(g, z, 0, a, base);
    horizontal(g, z, b, 12, base);
    wall(g, (a + b) / 2, z, b - a, 0.16, base, 0.85);
    wall(g, (a + b) / 2, z, b - a, 0.16, base + 2.65, 0.55);
    box(g, b - a, 1.8, 0.035, (a + b) / 2, base + 1.75, z, m.glass);
    for (let xx = a; xx <= b + 0.01; xx += (b - a) / 3)
      box(g, 0.065, 1.9, 0.13, xx, base + 1.75, z, m.wood);
    for (const yy of [0.8, 2.7])
      box(g, b - a + 0.13, 0.07, 0.14, (a + b) / 2, base + yy, z, m.wood);
    for (const edge of [a - 0.14, b + 0.14]) {
      box(g, 0.34, 2.75, 0.16, edge, base + 1.75, 0.17, m.fabric);
      for (let i = 0; i < 5; i++)
        cyl(
          g,
          0.045,
          2.7,
          edge - 0.13 + i * 0.065,
          base + 1.75,
          0.26,
          m.fabric,
        );
    }
  }
  function doorway(g, z, a, b, base = 0) {
    box(g, b - a, 0.8, 0.18, (a + b) / 2, base + 2.8, z, m.wall, true);
    for (const xx of [a, b]) box(g, 0.09, 2.4, 0.24, xx, base + 1.2, z, m.wood);
    box(g, b - a + 0.12, 0.1, 0.24, (a + b) / 2, base + 2.4, z, m.wood);
    let leaf = box(
      g,
      0.07,
      2.3,
      b - a - 0.12,
      a + 0.12,
      base + 1.15,
      z - 0.6,
      m.wood,
      true,
    );
    for (const yy of [0.55, 1.55])
      box(
        g,
        0.012,
        0.64,
        b - a - 0.35,
        a + 0.16,
        base + yy,
        z - 0.6,
        m.lightWood,
      );
    box(g, 0.1, 0.04, 0.15, a + 0.22, base + 1.08, z - 0.98, m.metal);
    return leaf;
  }
  function plant(g, x, y, z, r = 0.33) {
    cyl(g, r, 0.5, x, y + 0.25, z, m.pot);
    cyl(g, 0.035, 0.9, x, y + 0.9, z, m.wood);
    for (let i = 0; i < 9; i++) {
      let a = i * 2.4;
      let leaf = new THREE.Mesh(leafGeometry, m.green);
      leaf.scale.set(0.5, 1, 0.35);
      leaf.position.set(
        x + Math.cos(a) * 0.28,
        y + 0.85 + (i % 3) * 0.2,
        z + Math.sin(a) * 0.28,
      );
      leaf.rotation.z = Math.cos(a) * 0.7;
      g.add(leaf);
    }
  }
  function sofa(g, x, z, rot = 0) {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    s.rotation.y = rot;
    g.add(s);
    box(s, 3.1, 0.35, 1, 0, 0.45, 0, m.fabric, false, true);
    box(s, 3.1, 0.8, 0.22, 0, 0.9, -0.46, m.fabric, false, true);
    for (const xx of [-1.45, 1.45])
      box(s, 0.2, 0.7, 1.06, xx, 0.65, 0, m.fabric, false, true);
    for (const xx of [-0.97, 0, 0.97]) {
      box(s, 0.91, 0.16, 0.78, xx, 0.69, 0.03, m.fabric, false, true);
      box(s, 0.55, 0.45, 0.16, xx, 0.97, -0.24, m.pillow, false, true);
    }
    for (const xx of [-1.28, 1.28])
      for (const zz of [-0.33, 0.33])
        box(s, 0.09, 0.28, 0.09, xx, 0.14, zz, m.wood);
    const d = 1.1;
    obstacles.push({
      minX: x - 1.57,
      maxX: x + 1.57,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      minY: 0,
      maxY: 1.35,
    });
  }
  function chair(g, x, y, z, rot = 0) {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = rot;
    g.add(c);
    box(c, 0.56, 0.12, 0.58, 0, 0.48, 0, g === attic ? m.pillow : m.fabric);
    box(c, 0.56, 0.55, 0.09, 0, 0.78, -0.25, m.wood);
    for (let a of [-0.22, 0.22])
      for (let b of [-0.22, 0.22])
        box(c, 0.055, 0.46, 0.055, a, 0.23, b, m.wood);
    obstacles.push({
      minX: x - 0.3,
      maxX: x + 0.3,
      minZ: z - 0.3,
      maxZ: z + 0.3,
      minY: y,
      maxY: y + 1.05,
    });
  }
  function table(g, x, y, z, w, d) {
    box(g, w, 0.13, d, x, y + 0.77, z, m.lightWood, true);
    for (let a of [-w / 2 + 0.15, w / 2 - 0.15])
      for (let b of [-d / 2 + 0.15, d / 2 - 0.15])
        box(g, 0.09, 0.7, 0.09, x + a, y + 0.35, z + b, m.wood);
  }
  // Ground floor and actual openings.
  box(ground, 12, 0.2, 9, 6, -0.1, 4.5, m.tile);
  windowFront(ground, 1.1, 6.8, 0);
  vertical(ground, 0, 0, 9);
  vertical(ground, 12, 0, 9, 0, true);
  horizontal(ground, 9, 0, 5.4, 0, true);
  horizontal(ground, 9, 6.7, 12, 0, true);
  doorway(ground, 9, 5.4, 6.7);
  vertical(ground, 7.6, 0, 3.9);
  vertical(ground, 7.6, 5.45, 6.15);
  box(ground, 0.18, 0.75, 1.55, 7.6, 2.825, 4.675, m.wall, true);
  // Upper floor has a real stair opening.
  box(upper, 0.85, 0.2, 9, 0.425, 3.1, 4.5, m.floor);
  box(upper, 8.9, 0.2, 9, 7.55, 3.1, 4.5, m.floor);
  box(upper, 2.25, 0.2, 3.5, 1.975, 3.1, 1.75, m.floor);
  box(upper, 2.25, 0.2, 0.9, 1.975, 3.1, 8.55, m.floor);
  box(upper, 0.85, 0.035, 9, 0.425, 2.99, 4.5, m.trim);
  box(upper, 8.9, 0.035, 9, 7.55, 2.99, 4.5, m.trim);
  box(upper, 2.25, 0.035, 3.5, 1.975, 2.99, 1.75, m.trim);
  box(upper, 2.25, 0.035, 0.9, 1.975, 2.99, 8.55, m.trim);
  windowFront(upper, 3.7, 10.8, 0, 3.2);
  vertical(upper, 0, 0, 9, 3.2);
  vertical(upper, 12, 0, 9, 3.2, true);
  horizontal(upper, 9, 0, 12, 3.2, true);
  vertical(upper, 7.7, 0, 7.1, 3.2);
  horizontal(upper, 7.1, 3.1, 3.32, 3.2);
  horizontal(upper, 7.1, 6.55, 9.6, 3.2);
  horizontal(upper, 7.1, 10.95, 12, 3.2);
  doorway(upper, 7.1, 5.3, 6.55, 3.2);
  doorway(upper, 7.1, 9.6, 10.95, 3.2);
  // Sixteen treads and continuous sloping handrails.
  for (let i = 0; i < 16; i++) {
    let z = 3.8 + ((i + 0.5) * 4.3) / 16,
      y = ((i + 1) * 3.2) / 16;
    box(ground, 1.7, 0.14, 4.3 / 16 + 0.02, 1.95, y - 0.07, z, m.wood);
    for (const x of [1.07, 2.83])
      box(ground, 0.05, 0.9, 0.05, x, y + 0.45, z, m.lightWood);
  }
  for (const x of [1.07, 2.83]) {
    const rail = box(
      ground,
      0.07,
      Math.hypot(4.3, 3.2),
      0.07,
      x,
      2.5,
      5.95,
      m.wood,
    );
    rail.rotation.x = Math.atan2(4.3, 3.2);
    obstacles.push({
      minX: x - 0.06,
      maxX: x + 0.06,
      minZ: 3.8,
      maxZ: 8.05,
      minY: 0,
      maxY: 4.3,
    });
  }
  for (let z = 3.6; z < 8.05; z += 0.3)
    box(upper, 0.055, 1, 0.055, 3.08, 3.7, z, m.wood);
  box(upper, 0.08, 0.08, 4.55, 3.08, 4.2, 5.8, m.wood);
  obstacles.push({
    minX: 3.02,
    maxX: 3.14,
    minZ: 3.5,
    maxZ: 8.05,
    minY: 3.2,
    maxY: 4.25,
  });
  // Living room.
  box(ground, 4.8, 0.025, 4, 4.5, 0.013, 2.85, m.rug);
  sofa(ground, 4.35, 1.45);
  sofa(ground, 4.35, 4.6, Math.PI);
  table(ground, 4.3, 0, 2.65, 1.6, 0.85);
  box(ground, 0.48, 0.04, 0.3, 4.02, 0.86, 2.65, m.pillow);
  box(ground, 0.43, 0.025, 0.28, 4.02, 0.89, 2.65, m.white);
  cyl(ground, 0.1, 0.13, 4.6, 0.9, 2.65, m.pot);
  box(ground, 0.1, 1.35, 2.3, 7.42, 1.65, 2, m.black);
  box(ground, 0.025, 1.16, 2.08, 7.36, 1.65, 2, m.screen);
  box(ground, 0.55, 0.48, 2.85, 7.17, 0.34, 2, m.wood, true);
  box(ground, 0.06, 2.45, 2.45, 0.12, 1.225, 1.7, m.lightWood, true);
  for (const z of [0.45, 2.95])
    box(ground, 0.4, 2.45, 0.06, 0.3, 1.225, z, m.wood);
  for (let y of [0.5, 1, 1.5, 2, 2.45]) {
    box(ground, 0.4, 0.07, 2.5, 0.3, y, 1.7, m.wood);
    for (let z = 0.65; z < 2.8; z += 0.45) {
      const toyMaterial = [m.pillow, m.pot, m.white, m.dark][
        Math.round(z * 10) % 4
      ];
      box(
        ground,
        0.16,
        0.16,
        0.27,
        0.34,
        y + 0.12,
        z,
        toyMaterial,
        false,
        true,
      );
      box(ground, 0.12, 0.07, 0.14, 0.36, y + 0.23, z, toyMaterial);
      for (const zz of [-0.085, 0.085])
        cyl(ground, 0.04, 0.03, 0.43, y + 0.07, z + zz, m.black).rotation.z =
          Math.PI / 2;
    }
  }
  plant(ground, 6.7, 0, 0.6);
  plant(ground, 0.6, 0, 8.3);
  // Kitchen, worktops and glazing.
  for (let i = 0; i < 5; i++) {
    let x = 8.2 + i * 0.75;
    box(ground, 0.73, 0.83, 0.66, x, 0.415, 0.5, m.lightWood, true);
    box(ground, 0.73, 0.85, 0.38, x, 2.12, 0.3, m.wood);
    box(ground, 0.36, 0.025, 0.03, x, 2.1, 0.51, m.metal);
    box(ground, 0.22, 0.025, 0.04, x, 0.7, 0.85, m.metal);
  }
  box(ground, 3.75, 0.09, 0.76, 9.7, 0.875, 0.52, m.white, true);
  box(ground, 1.0, 0.02, 0.45, 9.35, 0.93, 0.5, m.metal);
  box(ground, 0.7, 0.02, 0.43, 10.7, 0.94, 0.5, m.black);
  cyl(ground, 0.025, 0.35, 9.3, 1.1, 0.22, m.metal);
  box(ground, 0.2, 0.025, 0.025, 9.38, 1.28, 0.22, m.metal);
  for (const x of [10.52, 10.86])
    for (const z of [0.4, 0.65]) cyl(ground, 0.09, 0.016, x, 0.963, z, m.metal);
  box(ground, 0.83, 2.2, 0.75, 11.4, 1.1, 1.55, m.white, true);
  box(ground, 0.025, 0.4, 0.025, 11.05, 1.55, 1.96, m.metal);
  table(ground, 9.55, 0, 6.5, 2.4, 1.1);
  for (const x of [8.75, 9.6, 10.45]) {
    chair(ground, x, 0, 5.62);
    chair(ground, x, 0, 7.38, Math.PI);
  }
  cyl(ground, 0.22, 0.14, 9.55, 0.91, 6.5, m.pot);
  for (const x of [8.9, 10.3]) {
    cyl(ground, 0.19, 0.018, x, 0.85, 6.5, m.white);
    cyl(ground, 0.065, 0.12, x, 0.91, 6.17, m.glass);
  }
  const diningLamp = new THREE.Group();
  ground.add(diningLamp);
  box(diningLamp, 0.035, 0.6, 0.035, 9.55, 2.9, 6.5, m.black);
  box(diningLamp, 1.6, 0.12, 0.32, 9.55, 2.57, 6.5, m.dark, false, true);
  box(
    diningLamp,
    1.45,
    0.025,
    0.25,
    9.55,
    2.5,
    6.5,
    mat("#fff8dc", 0.6, { emissive: "#ffe2a3", emissiveIntensity: 0.5 }),
  );
  plant(ground, 11.35, 0, 8.3, 0.25);
  // Upstairs bedroom and shared sitting room.
  box(upper, 2.25, 0.3, 2.8, 9.85, 3.55, 2.4, m.wood, true);
  box(upper, 2.15, 0.24, 2.7, 9.85, 3.82, 2.4, m.fabric, false, true);
  box(upper, 2.35, 1.15, 0.16, 9.85, 3.9, 1.02, m.lightWood);
  for (const x of [9.27, 10.43])
    box(upper, 0.82, 0.16, 0.55, x, 4.01, 1.56, m.white, false, true);
  box(upper, 2.16, 0.07, 1.25, 9.85, 3.98, 2.98, m.pillow);
  for (let x = 8.85; x < 10.9; x += 0.13)
    box(upper, 0.015, 0.01, 1.21, x, 4.02, 2.98, m.fabric);
  for (const x of [8.35, 11.35]) {
    box(upper, 0.55, 0.55, 0.55, x, 3.48, 1.6, m.lightWood, true);
    cyl(upper, 0.14, 0.25, x, 3.96, 1.6, m.white);
  }
  plant(upper, 11.3, 3.2, 5.9);
  box(upper, 0.55, 2.35, 1.65, 11.6, 4.375, 4.5, m.lightWood, true);
  for (const z of [4.13, 4.87])
    box(upper, 0.025, 0.35, 0.025, 11.3, 4.3, z, m.metal);
  box(upper, 0.08, 0.82, 1.35, 7.82, 5.0, 3.2, m.wood);
  box(upper, 0.03, 0.69, 1.22, 7.87, 5.0, 3.2, m.white);
  box(upper, 0.04, 0.35, 0.44, 7.9, 4.94, 3.0, m.pillow);
  box(upper, 0.05, 0.44, 0.28, 7.92, 5.08, 3.4, m.pot);
  table(upper, 5.35, 3.2, 3.1, 1.4, 1.1);
  chair(upper, 4.25, 3.2, 3.1, -Math.PI / 2);
  chair(upper, 6.4, 3.2, 3.1, Math.PI / 2);
  box(upper, 2.8, 0.75, 0.45, 5.4, 3.575, 0.35, m.lightWood, true);
  plant(upper, 3.65, 3.2, 0.7);
  const { roof, envelope } = buildAttic({
    attic,
    upper,
    ceiling,
    box,
    cyl,
    chair,
    materials: m,
    obstacles,
  });
  for (const [x, z] of [
    [4, 3],
    [10, 5],
  ])
    cyl(ceiling, 0.24, 0.07, x, 6.13, z, m.white);
  // A quiet, warm exterior base.
  const base = box(root, 14, 0.22, 11, 6, -0.35, 4.5, mat("#bbb8a9"));
  base.castShadow = false;
  const pad = box(scene, 200, 0.1, 200, 6, -0.53, 4.5, mat("#dfe8e5"));
  pad.castShadow = false;
  // Batch static meshes per floor and material. Moving cutaway walls stay separate.
  const moving = new Set(cutWalls.map((wall) => wall.mesh));
  for (const group of [ground, upper, attic]) {
    group.updateWorldMatrix(true, true);
    const inverse = group.matrixWorld.clone().invert();
    const batches = new Map();
    group.traverse((object) => {
      if (!object.isMesh || moving.has(object)) return;
      for (
        let parent = object.parent;
        parent && parent !== group;
        parent = parent.parent
      ) {
        if (parent === ceiling || parent === roof || parent === envelope)
          return;
      }
      const material = object.material;
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push(object);
    });
    for (const [material, meshes] of batches) {
      if (meshes.length < 2) continue;
      const pieces = meshes.map((mesh) => {
        const geometry = mesh.geometry.index
          ? mesh.geometry.toNonIndexed()
          : mesh.geometry.clone();
        geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
        return geometry;
      });
      const geometry = mergeGeometries(pieces, false);
      pieces.forEach((piece) => piece.dispose());
      if (!geometry) continue;
      const batch = new THREE.Mesh(geometry, material);
      batch.castShadow = true;
      batch.receiveShadow = true;
      group.add(batch);
      meshes.forEach((mesh) => mesh.removeFromParent());
    }
  }
  // The roof envelope has its own batches so a floor inspection can cut it down.
  envelope.updateMatrixWorld(true);
  const envelopeBatches = new Map();
  for (const mesh of envelope.children) {
    if (!mesh.isMesh) continue;
    if (!envelopeBatches.has(mesh.material))
      envelopeBatches.set(mesh.material, []);
    envelopeBatches.get(mesh.material).push(mesh);
  }
  for (const [material, meshes] of envelopeBatches) {
    const pieces = meshes.map((mesh) => {
      const geometry = mesh.geometry.index
        ? mesh.geometry.toNonIndexed()
        : mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrix);
      return geometry;
    });
    const geometry = mergeGeometries(pieces, false);
    pieces.forEach((piece) => piece.dispose());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    meshes.forEach((original) => original.removeFromParent());
    envelope.add(mesh);
  }
  function setRoofVisible(visible) {
    roof.visible = visible;
    envelope.scale.y = visible ? 1 : 0.18;
    envelope.position.y = 6.4 * (1 - envelope.scale.y);
  }
  function setView(view, roaming = false) {
    ground.visible =
      view === "all" || view === "ground" || view === "top" || roaming;
    upper.visible = view === "all" || view === "upper" || roaming;
    attic.visible = view === "all" || view === "attic" || roaming;
    upper.position.y = !roaming && view === "all" ? 2.3 : 0;
    attic.position.y = !roaming && view === "all" ? 4.6 : 0;
    ceiling.visible = roaming;
    setRoofVisible(roaming || view === "all");
    for (const w of cutWalls) {
      w.mesh.scale.y = roaming ? 1 : 0.25;
      w.mesh.position.y = w.base + w.height * (roaming ? 0.5 : 0.125);
    }
  }
  setView("all");
  return {
    root,
    ground,
    upper,
    attic,
    roof,
    obstacles,
    setView,
    setRoofVisible,
    materials: m,
  };
}
