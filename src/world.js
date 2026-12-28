import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STAIR, STAIR_HOLE } from "./navigation.js";
import { buildAttic } from "./attic.js";
import { buildUpperCommon } from "./upper.js";
import { buildGround } from "./ground.js";
import { GROUND_LAYOUT, GROUND_TOILETS } from "./layout.js";

export const rooms = [
  {
    id: "living",
    name: "客厅",
    en: "LIVING ROOM",
    floor: 0,
    point: [8.3, 0, 3.8],
    look: [4.25, 1.56, 3.8],
    label: [GROUND_LAYOUT.living.x, 1.3, GROUND_LAYOUT.living.z],
    description: "L 形双沙发与灰色茶几，电视背墙连着卧室门墙，茶几前留有过道。",
  },
  {
    id: "dining",
    name: "弧窗桌区",
    en: "BAY WINDOW TABLE",
    floor: 0,
    point: [11.4, 0, 1.2],
    look: [8.2, 1.08, 0.45],
    label: [8.2, 1.35, 0.45],
    description: "扩大落地窗旁的一张高实木桌，周围没有椅子。",
  },
  {
    id: "kitchen",
    name: "厨房",
    en: "KITCHEN",
    floor: 0,
    point: [13.4, 0, 4.5],
    look: [17.5, 1.2, 5.4],
    label: [15, 1.4, 5.4],
    description: "负 Y 侧外扩的同一个厨房，U 形台面旁与大厅开放相通。",
  },
  {
    id: "stairs",
    name: "木楼梯",
    en: "STAIR HALL",
    floor: 0,
    point: [11.2, 0, STAIR.minZ - 0.65],
    look: [11.2, 2.2, STAIR.maxZ],
    label: [11.2, 1.7, (STAIR.minZ + STAIR.maxZ) / 2],
    description: "厨房后沿起步，沿 +X 上行后转向 +Y。本轮优先校正一楼位置，二楼衔接暂待调整。",
  },
  {
    id: "entrance", name: "入户", en: "ENTRANCE", floor: 0,
    point: [13, 0, 1.2], look: [10, 1.6, 1.2], label: [12, 1.2, 1.2],
    description: "靠近坐标原点，沿 +Y 方向入户，左侧为同一个外扩厨房。",
  },
  {
    id: "mahjong", name: "麻将桌", en: "MAHJONG TABLE", floor: 0,
    point: [4.75, 0, GROUND_LAYOUT.mahjong.z],
    look: [6, 0.9, GROUND_LAYOUT.mahjong.z], label: [6, 1.2, GROUND_LAYOUT.mahjong.z],
    description: "位于起居区、木楼梯和卧室 B 之间，桌旁通道通往两个卧室。",
  },
  {
    id: "ground-bedroom-b", name: "一楼卧室 B", en: "GROUND BEDROOM B", floor: 0,
    point: [1.3, 0, GROUND_LAYOUT.bedroomB.doorZ],
    look: [-1.2, 0.9, GROUND_LAYOUT.bedroomB.doorZ],
    label: [0.4, 1.2, 5.5],
    description: "延伸到电视背后的卧室，内部连通厕所 B，暂放一张床与盆栽。",
  },
  {
    id: "ground-bedroom-a", name: "一楼卧室 A", en: "GROUND BEDROOM A", floor: 0,
    point: [1.3, 0, GROUND_LAYOUT.bedroomA.doorZ],
    look: [-1.2, 0.9, GROUND_LAYOUT.bedroomA.doorZ],
    label: [0.4, 1.2, 14.3],
    description: "一楼后侧卧室，内部连通厕所 A，暂放一张床与盆栽。",
  },
  ...GROUND_TOILETS.map((toilet, index) => ({
    id: toilet.id, name: toilet.name, en: index < 2 ? `ENSUITE ${index === 0 ? "A" : "B"}` : "REAR BATHROOM",
    floor: 0, point: toilet.point, look: toilet.look,
    label: [(toilet.area.minX + toilet.area.maxX) / 2, 1.2, (toilet.area.minZ + toilet.area.maxZ) / 2],
    description: index < 2 ? "从对应卧室内部进入，本轮先完成墙体、门洞与地面。" : "位于木楼梯后方，从公共走廊进入，本轮保留为空房间。",
  })),
  {
    id: "back-door", name: "后门平台", en: "REAR TERRACE", floor: 0,
    point: [GROUND_LAYOUT.backDoor.x, 0, 15.7],
    look: [GROUND_LAYOUT.backDoor.x, 1.5, 18.2],
    label: [GROUND_LAYOUT.backDoor.x, 1.2, 17.4],
    description: "公共走廊尽端的后门通向简单室外平台，可原路返回。平台尺寸为估算。",
  },
  {
    id: "landing",
    name: "二层过厅",
    en: "UPPER HALL",
    floor: 1,
    point: [7.75, 3.2, 8.25],
    look: [5, 4.8, 8.25],
    label: [7.75, 4.3, 8.25],
    description: "木地板过厅连接挑空栏廊、房门与上三楼的木楼梯。",
  },
  {
    id: "upper-study",
    name: "二层长桌区",
    en: "UPPER STUDY",
    floor: 1,
    point: [2.05, 3.2, 4.95],
    pitch: -0.12,
    look: [2.0, 4.4, 2.7],
    label: [2.0, 4.4, 3.1],
    description: "临挑空的木长桌、绿色坐垫木椅与侧墙电视。",
  },
  {
    id: "atrium",
    name: "挑空栏廊",
    en: "ATRIUM GALLERY",
    floor: 1,
    point: [3.6, 3.2, 2.95],
    pitch: -0.52,
    look: [3.8, 2.3, 1.1],
    label: [3.0, 4.3, 2.35],
    description: "木栏杆围合两层挑空，能俯看一层与悬垂环形吊灯。",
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
    point: [9.1, 3.2, 4.75],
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
    wall: mat("#f5f5f2"),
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
    sofa: mat("#cf9263", 1, { bumpMap: weave, bumpScale: 0.015 }),
    seat: mat("#527b70", 1, { bumpMap: weave, bumpScale: 0.012 }),
    stone: mat("#bebfba", 0.5, { bumpMap: tile, bumpScale: 0.003 }),
    felt: mat("#356b58", 1, { bumpMap: weave, bumpScale: 0.008 }),
    fire: mat("#803321", 0.8, { emissive: "#e34a17", emissiveIntensity: 0.8 }),
    ember: mat("#ed8c34", 0.8, { emissive: "#ff6621", emissiveIntensity: 1.3 }),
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
  function vertical(g, x, a, b, base = 0, cut = false, thickness = 0.16) {
    wall(g, x, (a + b) / 2, thickness, b - a, base, 3.2, cut);
  }
  function windowFront(g, a, b, z, base = 0, start = 0, end = 12) {
    horizontal(g, z, start, a, base);
    horizontal(g, z, b, end, base);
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
  function sofa(g, x, z, rot = 0, width = 3.1, patterned = false) {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    s.rotation.y = rot;
    g.add(s);
    s.name = patterned ? "Photo living sofa" : "Sofa";
    box(s, width, 0.35, 1, 0, 0.45, 0, m.fabric, false, true);
    box(s, width, 0.8, 0.22, 0, 0.9, -0.46, m.sofa, false, true);
    for (const xx of [-width / 2 + 0.1, width / 2 - 0.1])
      box(s, 0.2, 0.7, 1.06, xx, 0.65, 0, m.fabric, false, true);
    for (const xx of [-(width - 0.3) / 3, 0, (width - 0.3) / 3]) {
      box(s, (width - 0.3) / 3 - 0.035, 0.16, 0.78, xx, 0.69, 0.03, m.seat, false, true);
      const cushion = box(s, (width - 0.4) / 3 - 0.05, 0.58, 0.23, xx, 0.99, -0.24, m.sofa, false, true);
      cushion.rotation.x = -0.12;
    }
    if (patterned) {
      // Alternating cream diagonal strips echo the photographed chevron seat cover.
      for (let i = 0; i < 10; i++) {
        const strip = box(s, (width - 0.42) / 10, 0.012, 0.48,
          -width / 2 + 0.25 + i * (width - 0.5) / 9, 0.782, 0.04, m.fabric);
        strip.rotation.y = i % 2 ? 0.65 : -0.65;
      }
      for (const side of [-1, 1]) {
        const pillow = box(s, 0.48, 0.44, 0.2, side * (width / 2 - 0.43), 0.97, 0.08, m.sofa, false, true);
        pillow.rotation.z = side * 0.22;
      }
    }
    for (const xx of [-width / 2 + 0.27, width / 2 - 0.27])
      for (const zz of [-0.33, 0.33])
        box(s, 0.09, 0.28, 0.09, xx, 0.14, zz, m.wood);
    const halfX = Math.abs(Math.cos(rot)) * (width / 2 + 0.02) + Math.abs(Math.sin(rot)) * 0.55;
    const halfZ = Math.abs(Math.sin(rot)) * (width / 2 + 0.02) + Math.abs(Math.cos(rot)) * 0.55;
    obstacles.push({
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ,
      minY: 0,
      maxY: 1.35,
    });
    return s;
  }
  function chair(g, x, y, z, rot = 0, seatMaterial = null) {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = rot;
    g.add(c);
    box(c, 0.56, 0.12, 0.58, 0, 0.48, 0, seatMaterial ?? (g === attic ? m.pillow : m.fabric));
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
  const groundModel = buildGround({
    ground, upper, box, cyl, wall, horizontal, vertical, doorway,
    sofa, chair, plant, materials: m, obstacles, cutWalls,
  });
  // The atrium now aligns with the two-storey glazing.
  windowFront(upper, 1.1, 6.8, 0, 3.2, 0, 7.7);
  windowFront(upper, 8.35, 11.25, 0, 3.2, 7.7, 12);
  vertical(upper, 0, 0, 9, 3.2);
  vertical(upper, 12, 0, 9, 3.2, true);
  horizontal(upper, 9, 0, 12, 3.2, true);
  vertical(upper, 7.7, 0, 4.15, 3.2);
  // The return flight opens into the hall here, so the old partition is removed.
  box(upper, 0.16, 0.8, 1.25, 7.7, 6.0, 4.775, m.wall, true);
  for (const z of [4.15, 5.4])
    box(upper, 0.24, 2.4, 0.09, 7.7, 4.4, z, m.wood);
  box(upper, 0.24, 0.1, 1.37, 7.7, 5.6, 4.775, m.wood);
  box(upper, 1.1, 2.3, 0.07, 8.3, 4.35, 5.31, m.wood, true);
  horizontal(upper, 7.1, 3.1, 3.32, 3.2);
  horizontal(upper, 7.1, 10.95, 12, 3.2);
  doorway(upper, 7.1, 5.3, 6.55, 3.2);
  // The wall-side stair shaft replaces the former rear doorway here.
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
  plant(upper, 10.4, 3.2, 5.0);
  box(upper, 0.55, 2.35, 1.65, 11.6, 4.375, 4.5, m.lightWood, true);
  for (const z of [4.13, 4.87])
    box(upper, 0.025, 0.35, 0.025, 11.3, 4.3, z, m.metal);
  box(upper, 0.08, 0.82, 1.35, 7.82, 5.0, 3.2, m.wood);
  box(upper, 0.03, 0.69, 1.22, 7.87, 5.0, 3.2, m.white);
  box(upper, 0.04, 0.35, 0.44, 7.9, 4.94, 3.0, m.pillow);
  box(upper, 0.05, 0.44, 0.28, 7.92, 5.08, 3.4, m.pot);
  buildUpperCommon({
    upper, ceiling, box, cyl, chair, table, plant, materials: m, obstacles,
  });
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
  const base = box(root, 22, 0.22, 21.95, 8, -0.35, 8.825, mat("#c0c5bf"));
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
        if (parent === ceiling || parent === roof || parent === envelope || parent === groundModel.canopy)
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
  function setView(view, roaming = false, cutaway = view !== "all" && view !== "ground") {
    ground.visible =
      view === "all" || view === "ground" || view === "top" || roaming;
    upper.visible = view === "all" || view === "upper" || roaming;
    attic.visible = view === "all" || view === "attic" || roaming;
    upper.position.y = !roaming && view === "all" ? 2.3 : 0;
    attic.position.y = !roaming && view === "all" ? 4.6 : 0;
    ceiling.visible = roaming;
    // The first-floor ceiling overlaps the second-floor slab. Keep it removed
    // so the slab remains the only surface above the first floor.
    groundModel.canopy.visible = false;
    setRoofVisible(roaming || view === "all");
    for (const w of cutWalls) {
      const scale = !roaming && cutaway ? 0.25 : 1;
      const floorBase = w.floorBase ?? w.base;
      w.mesh.scale.y = scale;
      w.mesh.position.y = floorBase + (w.base - floorBase + w.height / 2) * scale;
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
    groundModel,
  };
}
