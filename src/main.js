import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildVilla, rooms } from "./world.js";
import { Walker } from "./movement.js";
import {
  createIcons,
  PanelLeft,
  House,
  Camera,
  Settings2,
  ArrowLeft,
  MousePointer2,
  Crosshair,
} from "lucide";
import { createCoordinates } from "./coordinates.js";
import {
  GROUND_WALK_OUTLINE, MAIN_OUTLINE, GROUND_LAYOUT, GROUND_INFILL,
  GROUND_WALLS, GROUND_PLATFORM, wallSegments,
} from "./layout.js";
import { EYE_HEIGHT, STAIR, STAIR_RETURN, STAIR_LANDING, STAIR_HOLE } from "./navigation.js";
const $ = (s) => document.querySelector(s);
const viewport = $("#viewport"),
  scene = new THREE.Scene();
scene.background = new THREE.Color("#dfe8e5");
scene.fog = new THREE.Fog("#dfe8e5", 80, 220);
$("#loading-progress").value = 30;
const camera = new THREE.PerspectiveCamera(45, 1, 0.06, 150);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.setAttribute(
  "aria-label",
  "别墅三维空间，可拖动旋转或在漫游时环顾",
);
renderer.domElement.tabIndex = 0;
viewport.append(renderer.domElement);
scene.add(new THREE.HemisphereLight("#f5faff", "#8b9280", 1.4));
const sun = new THREE.DirectionalLight("#fff8e8", 2.5);
sun.position.set(-3, 17, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -16,
  right: 16,
  top: 16,
  bottom: -16,
  near: 0.5,
  far: 50,
});
sun.shadow.bias = -0.0002;
scene.add(sun);
for (const [x, y, z] of [
  [4, 2.8, 3],
  [10, 2.7, 4],
  [15, 2.7, 5.4],
  [2.2, 2.6, 7.45],
  [0.5, 2.6, 13],
  [1, 2.7, 11.1],
  [1, 2.7, 9.3],
  [9.8, 2.7, 13.8],
  [6, 5.8, 4],
  [10, 5.8, 5],
  [6, 9.4, 2.5],
  [6, 9.2, 7],
  [2, 9.3, 2.5],
]) {
  const light = new THREE.PointLight("#ffecd3", 7, 10, 2);
  light.position.set(x, y - 0.25, z);
  scene.add(light);
}
const villa = buildVilla(scene);
const coordinates = createCoordinates(scene);
$("#loading-progress").value = 85;
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.07;
orbit.minDistance = 2;
orbit.maxDistance = 140;
orbit.maxPolarAngle = Math.PI * 0.49;
const walker = new Walker(camera, renderer.domElement, villa.obstacles);
const avatar = new THREE.Group();
const shirt = new THREE.MeshStandardMaterial({
  color: "#47695c",
  roughness: 1,
});
const trousers = new THREE.MeshStandardMaterial({
  color: "#404a4b",
  roughness: 1,
});
const skin = new THREE.MeshStandardMaterial({ color: "#d5b895", roughness: 1 });
const torso = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.18, 0.35, 4, 10),
  shirt,
);
torso.position.y = 1.13;
torso.scale.z = 0.7;
avatar.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skin);
head.position.y = 1.63;
avatar.add(head);
const limbs = [];
for (const side of [-1, 1]) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.24, 1.37, 0);
  const sleeve = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.4, 4, 8),
    shirt,
  );
  sleeve.position.y = -0.25;
  arm.add(sleeve);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
  hand.position.y = -0.52;
  arm.add(hand);
  const leg = new THREE.Group();
  leg.position.set(side * 0.105, 0.84, 0);
  const limb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.56, 4, 8),
    trousers,
  );
  limb.position.y = -0.34;
  leg.add(limb);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.25), trousers);
  foot.position.set(0, -0.77, -0.055);
  leg.add(foot);
  avatar.add(arm, leg);
  limbs.push({ arm, leg, side });
}
scene.add(avatar);
avatar.visible = false;
let mode = "overview",
  view = "all",
  topFloor = "ground",
  selected = rooms[0],
  transition = null,
  hiddenUI = false,
  travelTimer = null;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
createIcons({
  icons: {
    PanelLeft,
    House,
    Camera,
    Settings2,
    ArrowLeft,
    MousePointer2,
    Crosshair,
  },
  attrs: { "stroke-width": 1.6 },
});
if (matchMedia("(max-width: 1000px), (max-height: 600px)").matches) {
  $("#room-panel").classList.add("closed");
  $("#rooms-toggle").setAttribute("aria-expanded", "false");
}
const labels = rooms.map((room) => {
  let b = document.createElement("button");
  b.className = "room-label";
  b.textContent = room.name;
  b.setAttribute("aria-label", "查看" + room.name);
  b.onclick = () => focusRoom(room);
  $("#labels").append(b);
  return { room, button: b, width: b.offsetWidth, height: b.offsetHeight };
});
const floorViews = ["ground", "upper", "attic"];
const floorNames = ["一层", "二层", "三层"];
const floorPlans = [
  "",
  "M10 10H77V29H10Z M77 8V45 M77 56V71 M36 72H55 M67 72H94 M106 72H116 M16 40V81H36V40",
  "M38 42V83H55V42 M40 42H53 M17 22H33V38H17Z M56 11H69V31H56Z M73 11H83V31H73Z",
];
const groundMiniBounds = {
  minX: Math.min(...GROUND_WALK_OUTLINE.map(([x]) => x)),
  maxX: Math.max(...GROUND_WALK_OUTLINE.map(([x]) => x)),
  minZ: Math.min(...GROUND_WALK_OUTLINE.map(([, z]) => z)),
  maxZ: Math.max(...GROUND_WALK_OUTLINE.map(([, z]) => z)),
};
const groundMiniScale = Math.min(
  108 / (groundMiniBounds.maxX - groundMiniBounds.minX),
  81 / (groundMiniBounds.maxZ - groundMiniBounds.minZ),
);
function miniPoint(x, z, level) {
  return level === 0 ? [
    62 + ((groundMiniBounds.minX + groundMiniBounds.maxX) / 2 - x) * groundMiniScale,
    48.5 - (z - (groundMiniBounds.minZ + groundMiniBounds.maxZ) / 2) * groundMiniScale,
  ]
    : [8 + x * 9, 8 + z * 9];
}
function miniPath(points, level, closed = false) {
  return points.map(([x, z], i) => `${i ? "L" : "M"}${miniPoint(x, z, level).join(" ")}`).join(" ") + (closed ? "Z" : "");
}
function miniRect(rect, level) {
  return miniPath([[rect.minX, rect.minZ], [rect.maxX, rect.minZ], [rect.maxX, rect.maxZ], [rect.minX, rect.maxZ]], level, true);
}
floorPlans[0] = [
  ...GROUND_INFILL.map((area) => miniRect(area, 0)),
  ...GROUND_WALLS.flatMap(wallSegments).map((part) => miniPath(
    part.axis === "x" ? [[part.start, part.at], [part.end, part.at]]
      : [[part.at, part.start], [part.at, part.end]], 0)),
  miniRect(GROUND_PLATFORM, 0),
  miniRect(STAIR, 0),
  miniRect(STAIR_RETURN, 0),
  miniRect(STAIR_LANDING, 0),
  miniRect({ minX: GROUND_LAYOUT.mahjong.x - GROUND_LAYOUT.mahjong.size / 2,
    maxX: GROUND_LAYOUT.mahjong.x + GROUND_LAYOUT.mahjong.size / 2,
    minZ: GROUND_LAYOUT.mahjong.z - GROUND_LAYOUT.mahjong.size / 2,
    maxZ: GROUND_LAYOUT.mahjong.z + GROUND_LAYOUT.mahjong.size / 2 }, 0),
].join(" ");
floorPlans[1] = "M10 10H77V29H10Z M77 8V45 M36 72H38 M56 72H67 M106 72H116 " + miniRect(STAIR_HOLE, 1);
function updateMini(level) {
  level = Math.max(0, Math.min(2, level));
  $("#mini-outline").setAttribute("d", miniPath(level === 0 ? GROUND_WALK_OUTLINE : MAIN_OUTLINE, level, true));
  $("#mini-walls").setAttribute(
    "d",
    floorPlans[Math.max(0, Math.min(2, level))],
  );
  const p = mode === "walk" ? walker.position.toArray() : selected.point;
  const [cx, cy] = miniPoint(p[0], p[2], level);
  $("#mini-dot").setAttribute("cx", String(cx));
  $("#mini-dot").setAttribute("cy", String(cy));
}
$(".panel-heading span").textContent =
  String(rooms.length).padStart(2, "0") + " SPACES";
for (const room of rooms) {
  let b = document.createElement("button");
  b.className = "room-row";
  b.dataset.room = room.id;
  b.innerHTML =
    '<span class="room-number">' +
    String(rooms.indexOf(room) + 1).padStart(2, "0") +
    "</span><span><strong>" +
    room.name +
    "</strong><small>" +
    room.en +
    '</small></span><span class="arrow">↗</span>';
  b.onclick = () => {
    mode === "walk" ? enterRoom(room) : focusRoom(room);
    if (matchMedia("(max-width: 650px)").matches) {
      $("#room-panel").classList.add("closed");
      $("#rooms-toggle").setAttribute("aria-expanded", "false");
    }
  };
  $("#room-list").append(b);
}
function updateUI() {
  document.body.dataset.mode = mode;
  document.body.dataset.view = view;
  $("#room-name").textContent = selected.name;
  $("#room-en").textContent = selected.en;
  $("#room-description").textContent = selected.description;
  $("#perspective").textContent = walker.third ? "第三人称" : "第一人称";
  $("#perspective").setAttribute("aria-pressed", String(walker.third));
  document
    .querySelectorAll("button[data-view]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.view === view)),
    );
  document
    .querySelectorAll("[data-room]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.room === selected.id)),
    );
  $("#mode-title").textContent = mode === "walk" ? "室内漫游" : "空间总览";
  if (mode === "overview")
    $("#location").textContent =
      view === "all"
        ? "三层住宅"
        : floorNames[floorViews.indexOf(view === "top" ? topFloor : view)];
  updateMini(
    mode === "walk"
      ? selected.floor
      : Math.max(0, floorViews.indexOf(view === "top" ? topFloor : view)),
  );
  $("#roof-toggle").setAttribute("aria-pressed", String(villa.roof.visible));
  $("#roof-toggle").disabled =
    mode === "walk" || !["all", "attic"].includes(view);
  $("#coordinates-toggle").setAttribute(
    "aria-pressed",
    String(coordinates.group.visible),
  );
  $("#coordinates-toggle").setAttribute(
    "aria-label",
    coordinates.group.visible ? "隐藏三维坐标" : "显示三维坐标",
  );
  $("#coordinates-toggle").title = coordinates.group.visible
    ? "隐藏三维坐标"
    : "显示三维坐标";
  $("#coordinate-readout").hidden = !coordinates.group.visible;
}
const cameraAspectFit = () => Math.max(1, (view === "all" ? 1.06 : 0.95) / camera.aspect);
function moveCamera(position, target) {
  const center = new THREE.Vector3(...target);
  const fitted = new THREE.Vector3(...position)
    .sub(center)
    .multiplyScalar(cameraAspectFit())
    .add(center);
  transition = {
    from: camera.position.clone(),
    to: fitted,
    start: orbit.target.clone(),
    target: new THREE.Vector3(...target),
    time: reducedMotion ? 0.85 : 0,
  };
}
function overview(next = "all") {
  clearTimeout(travelTimer);
  $("#travel-veil").classList.remove("active");
  const wasWalking = mode === "walk";
  if (next === "top")
    topFloor = floorViews.includes(view)
      ? view
      : view === "top"
        ? topFloor
        : "ground";
  mode = "overview";
  view = next;
  const floorIndex = floorViews.indexOf(view === "top" ? topFloor : view);
  if (floorIndex >= 0 && selected.floor !== floorIndex)
    selected = rooms.find(
      (room) => room.id === ["living", "landing", "attic-landing"][floorIndex],
    );
  walker.exit();
  avatar.visible = false;
  orbit.enabled = true;
  camera.fov = 45;
  camera.up.set(...(view === "top" ? topFloor === "ground" ? [0, 0, 1] : [0, 0, -1] : [0, 1, 0]));
  camera.updateProjectionMatrix();
  villa.setView(view === "top" ? topFloor : view, false,
    view === "top" || view === "upper" || view === "attic");
  orbit.enableRotate = view !== "top";
  orbit.mouseButtons.LEFT =
    view === "top" ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
  const y =
    Math.max(0, floorViews.indexOf(view === "top" ? topFloor : view)) * 3.2;
  const p =
    view === "top"
      ? [topFloor === "ground" ? 8 : 6, (topFloor === "ground" ? 36 : 29) + y, topFloor === "ground" ? 8.826 : 4.51]
      : view === "all"
        ? [31, 27, -26]
        : view === "ground" ? [30, 27, -16] : [20, 15 + y, 22];
  const t = [view === "ground" || view === "all" || (view === "top" && topFloor === "ground") ? 8 : 6, view === "all" ? 6.6 : y + 1, view === "ground" || (view === "top" && topFloor === "ground") ? 8.825 : 4.5];
  if (wasWalking) {
    camera.position
      .fromArray(p)
      .sub(new THREE.Vector3(...t))
      .multiplyScalar(cameraAspectFit())
      .add(new THREE.Vector3(...t));
    orbit.target.fromArray(t);
    transition = null;
  } else moveCamera(p, t);
  $("#help-text").textContent =
    view === "top"
      ? "俯视" +
        floorNames[floorViews.indexOf(topFloor)] +
        " · 拖动平移 · 滚轮缩放"
      : "拖动旋转 · 滚轮缩放 · 右键平移";
  updateUI();
}
function focusRoom(room) {
  selected = room;
  mode = "overview";
  view = floorViews[room.floor];
  walker.exit();
  avatar.visible = false;
  orbit.enabled = true;
  orbit.enableRotate = true;
  orbit.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  camera.fov = 45;
  camera.up.set(0, 1, 0);
  camera.updateProjectionMatrix();
  villa.setView(view);
  const y = room.floor * 3.2;
  moveCamera(
    [room.point[0] + 3.6, y + 6.2, room.point[2] + (room.floor === 0 ? -5 : 5)],
    [room.label[0], y + 1, room.label[2]],
  );
  updateUI();
}
function enterRoom(room = selected) {
  clearTimeout(travelTimer);
  walker.clear();
  $("#travel-veil").classList.add("active");
  travelTimer = setTimeout(
    () => {
      selected = room;
      mode = "walk";
      view = "all";
      transition = null;
      orbit.enabled = false;
      villa.setView("all", true);
      camera.fov = 65;
      camera.up.set(0, 1, 0);
      camera.updateProjectionMatrix();
      walker.enter(room);
      $("#room-panel").classList.add("closed");
      $("#rooms-toggle").setAttribute("aria-expanded", "false");
      $("#help-text").textContent = matchMedia("(pointer: coarse)").matches
        ? "左侧摇杆移动 · 右侧拖动环顾"
        : "WASD / 方向键移动 · 拖动环顾 · Shift 加速 · Esc 总览";
      updateUI();
      renderer.domElement.focus();
      $("#travel-veil").classList.remove("active");
    },
    reducedMotion ? 0 : 180,
  );
}
$("#enter").onclick = () => enterRoom();
$("#return").onclick = () => overview();
$("#home").onclick = () => overview();
document
  .querySelectorAll("button[data-view]")
  .forEach((b) => (b.onclick = () => overview(b.dataset.view)));
$("#perspective").onclick = () => {
  walker.third = !walker.third;
  updateUI();
};
$("#lock-look").onclick = () => {
  if (mode === "walk" && renderer.domElement.requestPointerLock) {
    const request = renderer.domElement.requestPointerLock();
    request?.catch?.(() => {
      $("#help-text").textContent = "请拖动画面环顾";
    });
  }
};
$("#search").addEventListener("input", (e) => {
  const q = e.target.value.trim().toLowerCase();
  document
    .querySelectorAll("[data-room]")
    .forEach((b) => (b.hidden = !b.textContent.toLowerCase().includes(q)));
});
$("#rooms-toggle").onclick = () => {
  $("#room-panel").classList.toggle("closed");
  $("#rooms-toggle").setAttribute(
    "aria-expanded",
    String(!$("#room-panel").classList.contains("closed")),
  );
};
$("#hide-ui").onclick = () => {
  hiddenUI = !hiddenUI;
  document.body.classList.toggle("hide-ui", hiddenUI);
  $("#hide-ui").textContent = hiddenUI ? "显示界面" : "隐藏界面";
};
$("#roof-toggle").onclick = () => {
  villa.setRoofVisible(!villa.roof.visible);
  updateUI();
};
$("#coordinates-toggle").onclick = () => {
  coordinates.setVisible(!coordinates.group.visible);
  updateUI();
};
const coordinateRay = new THREE.Raycaster();
const coordinatePointer = new THREE.Vector2();
let coordinateHit = null;
let coordinatePointerStart = null;
function inspectCoordinate(event) {
  if (!coordinates.group.visible) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  coordinatePointer.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  coordinateRay.setFromCamera(coordinatePointer, camera);
  const hits = coordinateRay.intersectObjects(villa.root.children, true);
  coordinateHit =
    hits.find((hit) => {
      let object = hit.object;
      while (object && object !== villa.root) {
        if (!object.visible) return false;
        object = object.parent;
      }
      return object === villa.root && villa.root.visible;
    }) ?? null;
  if (!coordinateHit) {
    $("#coordinate-value").textContent = "移动到模型表面查看坐标";
    return null;
  }
  const floorRoot = (object) => {
    let current = object;
    while (current.parent && current.parent !== villa.root)
      current = current.parent;
    return current;
  };
  const displayOffset =
    mode === "overview" && view === "all"
      ? floorRoot(coordinateHit.object) === villa.upper
        ? 2.3
        : floorRoot(coordinateHit.object) === villa.attic
          ? 4.6
          : 0
      : 0;
  const x = coordinateHit.point.z;
  const y = 12 - coordinateHit.point.x;
  const z = coordinateHit.point.y - displayOffset;
  $("#coordinate-value").textContent =
    `X ${x.toFixed(1)} m  ·  Y ${y.toFixed(1)} m  ·  Z ${z.toFixed(1)} m`;
  return coordinateHit;
}
renderer.domElement.addEventListener("pointermove", (event) => {
  if (coordinates.group.visible) inspectCoordinate(event);
});
renderer.domElement.addEventListener("pointerdown", (event) => {
  if (coordinates.group.visible)
    coordinatePointerStart = [event.clientX, event.clientY];
});
renderer.domElement.addEventListener("pointerup", (event) => {
  if (!coordinates.group.visible || !coordinatePointerStart) return;
  const moved = Math.hypot(
    event.clientX - coordinatePointerStart[0],
    event.clientY - coordinatePointerStart[1],
  );
  coordinatePointerStart = null;
  if (moved > 6) return;
  const hit = inspectCoordinate(event);
  if (!hit) return;
  coordinates.marker.position.copy(hit.point);
  coordinates.marker.visible = true;
});
function quality(value) {
  const ratio =
    value === "low"
      ? 1
      : value === "medium"
        ? Math.min(devicePixelRatio, 1.5)
        : Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = value !== "low";
  sun.shadow.mapSize.set(
    value === "high" ? 2048 : 1024,
    value === "high" ? 2048 : 1024,
  );
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  $("#quality-status").textContent = {
    low: "节能",
    medium: "均衡",
    high: "精细",
  }[value];
}
$("#quality").onchange = (e) => quality(e.target.value);
quality("medium");
$("#snapshot").onclick = () => {
  renderer.render(scene, camera);
  let a = document.createElement("a");
  a.download = "dongbei-villa.png";
  a.href = renderer.domElement.toDataURL("image/png");
  a.click();
};
window.addEventListener("keydown", (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.code === "Escape") overview();
  if (e.code === "KeyV" && mode === "walk") $("#perspective").click();
  if (e.code === "KeyH") $("#hide-ui").click();
});
const stick = $("#joystick"),
  knob = $("#knob");
let stickId = null;
function stickMove(e) {
  if (e.pointerId !== stickId) return;
  const r = stick.getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2,
    len = Math.hypot(dx, dy),
    scale = Math.min(1, 34 / (len || 1));
  walker.touch.x = (dx * scale) / 34;
  walker.touch.y = (-dy * scale) / 34;
  knob.style.transform = "translate(" + dx * scale + "px," + dy * scale + "px)";
}
stick.addEventListener("pointerdown", (e) => {
  stickId = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  stickMove(e);
});
stick.addEventListener("pointermove", stickMove);
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
  stick.addEventListener(ev, () => {
    stickId = null;
    walker.touch.x = walker.touch.y = 0;
    knob.style.transform = "translate(0,0)";
  });
function resize() {
  const w = viewport.clientWidth,
    h = viewport.clientHeight;
  if (!w || !h) return;
  const previousFit = cameraAspectFit();
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (mode === "overview") {
    camera.position
      .sub(orbit.target)
      .multiplyScalar(cameraAspectFit() / previousFit)
      .add(orbit.target);
    transition = null;
  }
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);
resize();
renderer.domElement.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  $("#loading").hidden = false;
  $("#loading").classList.add("failed");
  $("#loading-title").textContent = "图形连接已中断";
  $("#loading-detail").textContent = "请重新加载页面恢复三维场景。";
});
const clock = new THREE.Clock(),
  v = new THREE.Vector3();
let statusTimer = 0,
  stride = 0;
const previousPosition = new THREE.Vector3();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === "walk") {
    avatar.visible = false;
    previousPosition.copy(walker.position);
    walker.update(dt, villa.root);
    avatar.position.copy(walker.position);
    avatar.rotation.y = walker.yaw;
    const travel = previousPosition.distanceTo(walker.position);
    stride += travel * 9;
    for (const limb of limbs) {
      const swing = travel > 0.0001 ? Math.sin(stride) * 0.45 * limb.side : 0;
      limb.arm.rotation.x = swing;
      limb.leg.rotation.x = -swing;
    }
    avatar.visible =
      walker.third &&
      camera.position.distanceTo(
        walker.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0)),
      ) > 0.55;
    statusTimer += dt;
    if (statusTimer > 0.3) {
      statusTimer = 0;
      const elevation = walker.position.y;
      const level = Math.round(elevation / 3.2);
      const floor =
        Math.abs(elevation - level * 3.2) < 0.12
          ? floorNames[level]
          : elevation > 3.2
            ? "二至三层楼梯"
            : "一至二层楼梯";
      $("#location").textContent = floor;
      updateMini(level);
    }
  } else {
    if (transition) {
      transition.time += dt;
      let t = Math.min(1, transition.time / 0.85),
        k = t * t * (3 - 2 * t);
      camera.position.lerpVectors(transition.from, transition.to, k);
      orbit.target.lerpVectors(transition.start, transition.target, k);
      if (t === 1) transition = null;
    }
    orbit.update();
  }
  const occupied = [];
  const orderedLabels = [...labels].sort((a, b) =>
    Number(b.room === selected) - Number(a.room === selected));
  for (const { room, button, width, height } of orderedLabels) {
    let show =
      mode === "overview" &&
      (room.floor !== 2 || !villa.roof.visible) &&
      (view === "all" ||
        room.floor === floorViews.indexOf(view === "top" ? topFloor : view));
    v.fromArray(room.label);
    if (view === "all") v.y += room.floor * 2.3;
    v.project(camera);
    show = show && v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.92;
    if (show) {
      const x = (v.x * 0.5 + 0.5) * viewport.clientWidth;
      const y = (-v.y * 0.5 + 0.5) * viewport.clientHeight;
      const rect = { left: x - width / 2 - 5, right: x + width / 2 + 5,
        top: y - height - 5, bottom: y + 15 };
      show = rect.left >= 0 && rect.right <= viewport.clientWidth && rect.top >= 0 &&
        rect.bottom <= viewport.clientHeight && !occupied.some((other) =>
        rect.left < other.right && rect.right > other.left &&
        rect.top < other.bottom && rect.bottom > other.top);
      if (show) {
        occupied.push(rect);
        button.style.left = x + "px";
        button.style.top = y + "px";
      }
    }
    button.hidden = !show;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
overview();
camera.position.copy(transition.to);
orbit.target.copy(transition.target);
transition = null;
$("#loading").hidden = true;
$("#loading-progress").value = 100;
animate();
// Development-only inspection makes browser checks exercise the real scene.
if (import.meta.env.DEV)
  window.__villa = {
    THREE,
    camera,
    walker,
    villa,
    coordinates,
    renderer,
    rooms,
    get coordinateHit() {
      return coordinateHit;
    },
    get state() {
      return {
        mode,
        view,
        selected: selected.id,
        position: walker.position.toArray(),
        yaw: walker.yaw,
      };
    },
  };
