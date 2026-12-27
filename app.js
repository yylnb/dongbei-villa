import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const viewport = document.querySelector("#viewport");
const status = document.querySelector("#status");
const buttons = [...document.querySelectorAll(".control")];

const scene = new THREE.Scene();
scene.background = new THREE.Color("#deddd6");
scene.fog = new THREE.Fog("#deddd6", 22, 48);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(16, 14, 16);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(5, 1.7, 3.8);
controls.minDistance = 7;
controls.maxDistance = 34;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight("#fffdf7", "#7c776d", 2.15));

const sun = new THREE.DirectionalLight("#fff8e9", 3.2);
sun.position.set(-6, 15, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -18;
scene.add(sun);

const root = new THREE.Group();
const ground = new THREE.Group();
const upper = new THREE.Group();
root.add(ground, upper);
scene.add(root);

const palettes = {
  white: new THREE.MeshStandardMaterial({ color: "#f6f5ef", roughness: 0.88 }),
  wall: new THREE.MeshStandardMaterial({ color: "#eeece4", roughness: 0.9 }),
  tile: new THREE.MeshStandardMaterial({ color: "#cbd0c8", roughness: 0.96 }),
  woodFloor: new THREE.MeshStandardMaterial({ color: "#c99e72", roughness: 0.78 }),
  wood: new THREE.MeshStandardMaterial({ color: "#93623f", roughness: 0.85 }),
  woodLight: new THREE.MeshStandardMaterial({ color: "#b47d50", roughness: 0.84 }),
  dark: new THREE.MeshStandardMaterial({ color: "#27312a", roughness: 0.6 }),
  fabric: new THREE.MeshStandardMaterial({ color: "#b97857", roughness: 1 }),
  green: new THREE.MeshStandardMaterial({ color: "#516c4e", roughness: 1 }),
  glass: new THREE.MeshStandardMaterial({
    color: "#84999c",
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.35,
  }),
  metal: new THREE.MeshStandardMaterial({ color: "#4b504c", roughness: 0.32, metalness: 0.8 }),
  terracotta: new THREE.MeshStandardMaterial({ color: "#b6684b", roughness: 0.95 }),
};

function box(parent, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (options.rotation) mesh.rotation.set(...options.rotation);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radius, height, position, material, radial = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function floor(parent, width, depth, y, material) {
  return box(parent, [width, 0.16, depth], [width / 2, y, depth / 2], material, {
    castShadow: false,
  });
}

function wall(parent, x, y, z, width, height, depth, material = palettes.wall) {
  return box(parent, [width, height, depth], [x, y + height / 2, z], material);
}

function beam(parent, x, y, z, width, height, depth, material = palettes.wood) {
  return box(parent, [width, height, depth], [x, y + height / 2, z], material);
}

function plant(parent, x, y, z, scale = 1) {
  cylinder(parent, 0.25 * scale, 0.36 * scale, [x, y + 0.18 * scale, z], palettes.terracotta, 16);
  for (const offset of [
    [-0.18, 0.45, 0.04],
    [0.12, 0.48, 0.08],
    [0.02, 0.65, -0.05],
    [-0.22, 0.7, -0.02],
    [0.2, 0.78, -0.1],
  ]) {
    const leaf = box(
      parent,
      [0.14 * scale, 0.48 * scale, 0.05 * scale],
      [x + offset[0] * scale, y + offset[1] * scale, z + offset[2] * scale],
      palettes.green,
      { rotation: [0.35 * offset[2], offset[0], -0.45] },
    );
    leaf.scale.set(1, 1, 0.75);
  }
}

function chair(parent, x, y, z, rotation = 0, color = palettes.wood) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  box(group, [0.62, 0.08, 0.62], [0, 0.76, 0], color);
  box(group, [0.08, 0.74, 0.08], [-0.24, 0.38, -0.24], color);
  box(group, [0.08, 0.74, 0.08], [0.24, 0.38, -0.24], color);
  box(group, [0.08, 0.74, 0.08], [-0.24, 0.38, 0.24], color);
  box(group, [0.08, 0.74, 0.08], [0.24, 0.38, 0.24], color);
  box(group, [0.62, 0.82, 0.08], [0, 1.16, -0.28], color);
  parent.add(group);
  return group;
}

function table(parent, x, y, z, width, depth, material = palettes.woodLight) {
  box(parent, [width, 0.14, depth], [x, y + 0.82, z], material);
  for (const [dx, dz] of [
    [-width / 2 + 0.18, -depth / 2 + 0.18],
    [width / 2 - 0.18, -depth / 2 + 0.18],
    [-width / 2 + 0.18, depth / 2 - 0.18],
    [width / 2 - 0.18, depth / 2 - 0.18],
  ]) {
    box(parent, [0.1, 0.82, 0.1], [x + dx, y + 0.41, z + dz], palettes.dark);
  }
}

function sofa(parent, x, y, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  box(group, [2.9, 0.42, 0.88], [0, 0.5, 0], palettes.fabric);
  box(group, [2.9, 0.85, 0.18], [0, 0.92, -0.38], palettes.fabric);
  box(group, [0.18, 0.65, 0.94], [-1.36, 0.64, 0], palettes.fabric);
  box(group, [0.18, 0.65, 0.94], [1.36, 0.64, 0], palettes.fabric);
  for (const xOffset of [-0.92, 0, 0.92]) {
    box(group, [0.72, 0.18, 0.12], [xOffset, 0.98, -0.18], palettes.woodLight);
  }
  parent.add(group);
  return group;
}

function bookcase(parent, x, y, z, width, height, depth) {
  box(parent, [width, height, 0.12], [x, y + height / 2, z], palettes.woodLight);
  box(parent, [0.12, height, depth], [x - width / 2, y + height / 2, z], palettes.woodLight);
  box(parent, [0.12, height, depth], [x + width / 2, y + height / 2, z], palettes.woodLight);
  for (let i = 0; i < 3; i += 1) {
    const shelfY = y + 0.55 + i * 0.62;
    box(parent, [width, 0.09, depth], [x, shelfY, z], palettes.woodLight);
    for (let j = 0; j < 4; j += 1) {
      box(
        parent,
        [0.22, 0.32 + (j % 2) * 0.1, 0.04],
        [x - width * 0.34 + j * 0.23, shelfY + 0.18, z - 0.07],
        [palettes.terracotta, palettes.green, palettes.dark, palettes.wood][j],
      );
    }
  }
}

function windowUnit(parent, x, y, z, width, height, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  box(group, [width, height, 0.05], [0, height / 2, 0], palettes.glass, { castShadow: false });
  box(group, [0.08, height + 0.12, 0.12], [-width / 2, height / 2, 0], palettes.wood);
  box(group, [0.08, height + 0.12, 0.12], [width / 2, height / 2, 0], palettes.wood);
  box(group, [width + 0.12, 0.08, 0.12], [0, 0, 0], palettes.wood);
  box(group, [width + 0.12, 0.08, 0.12], [0, height, 0], palettes.wood);
  box(group, [0.06, height, 0.13], [0, height / 2, 0], palettes.wood);
  parent.add(group);
}

function door(parent, x, y, z, width = 0.96, height = 2.25, rotation = 0, material = palettes.wood) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  box(group, [width, height, 0.11], [0, height / 2, 0], material);
  box(group, [width * 0.68, height * 0.36, 0.03], [0, height * 0.68, -0.07], palettes.woodLight);
  cylinder(group, 0.04, 0.08, [width * 0.29, 1.1, -0.1], palettes.metal, 14).rotation.z = Math.PI / 2;
  parent.add(group);
}

function stairs(parent, x, y, z, steps = 11, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotation;
  for (let i = 0; i < steps; i += 1) {
    box(
      group,
      [1.35, 0.18 + i * 0.008, 0.42],
      [0, 0.09 + i * 0.22, i * 0.36],
      palettes.wood,
    );
  }
  box(group, [0.08, 2.2, 0.08], [-0.8, 1.2, 1.85], palettes.woodLight);
  box(group, [0.08, 2.2, 0.08], [0.8, 1.2, 1.85], palettes.woodLight);
  for (let i = 0; i < 6; i += 1) {
    box(group, [1.7, 0.05, 0.05], [0, 1.1 + i * 0.22, 0.38 + i * 0.36], palettes.woodLight);
  }
  parent.add(group);
  return group;
}

function buildGround() {
  floor(ground, 12, 8, 0, palettes.tile);
  // Outer shell and visible room dividers.
  wall(ground, 0, 0, 4, 0.18, 2.8, 8);
  wall(ground, 12, 0, 4, 0.18, 2.8, 8);
  wall(ground, 6, 0, 0, 12, 2.8, 0.18);
  wall(ground, 6, 0, 8, 12, 2.8, 0.18);
  wall(ground, 7.25, 0, 2.35, 0.18, 2.8, 4.7);
  wall(ground, 4.5, 0, 6.65, 5.05, 2.8, 0.18);
  wall(ground, 9.7, 0, 6.65, 4.6, 2.8, 0.18);

  // Entry door and windows.
  door(ground, 6, 0, 7.9, 1.1, 2.35, 0, palettes.dark);
  windowUnit(ground, 10.7, 0.75, 7.88, 1.75, 1.75, 0);
  windowUnit(ground, 1.18, 0.75, 0.1, 1.9, 1.65, Math.PI / 2);

  // Living room.
  sofa(ground, 3.35, 0.1, 3.15, Math.PI);
  sofa(ground, 3.35, 0.1, 1.15, 0);
  table(ground, 3.35, 0.1, 2.15, 1.55, 0.8, palettes.dark);
  box(ground, [0.16, 1.6, 3.3], [6.95, 0.1 + 0.8, 3.15], palettes.dark);
  box(ground, [2.6, 1.45, 0.08], [6.9, 1.9, 3.15], palettes.dark);
  box(ground, [2.15, 0.11, 0.32], [6.9, 1.08, 3.15], palettes.woodLight);
  bookcase(ground, 1.06, 0.14, 4.95, 2.05, 2.15, 0.26);
  plant(ground, 1.35, 0.12, 1.0, 1.08);

  // Dining area and kitchen.
  table(ground, 9.4, 0.1, 3.55, 2.25, 1.2, palettes.woodLight);
  chair(ground, 8.25, 0.1, 3.55, Math.PI / 2);
  chair(ground, 10.55, 0.1, 3.55, -Math.PI / 2);
  chair(ground, 9.4, 0.1, 2.8, 0);
  chair(ground, 9.4, 0.1, 4.3, Math.PI);
  box(ground, [4.2, 0.78, 0.65], [9.65, 0.55, 0.63], palettes.woodLight);
  box(ground, [4.2, 0.08, 0.72], [9.65, 1.0, 0.63], palettes.white);
  for (let i = 0; i < 5; i += 1) {
    box(ground, [0.58, 1.35, 0.6], [8.0 + i * 0.8, 1.43, 0.64], palettes.woodLight);
  }
  box(ground, [0.95, 2.2, 0.72], [11.2, 1.18, 0.63], palettes.white);
  box(ground, [4.2, 0.78, 0.65], [9.65, 0.55, 7.18], palettes.woodLight);
  box(ground, [4.2, 0.08, 0.72], [9.65, 1.0, 7.18], palettes.white);
  windowUnit(ground, 9.8, 1.2, 7.92, 3.35, 1.2, 0);

  // Entry / stair core.
  stairs(ground, 1.9, 0.12, 5.25, 11, 0);
  wall(ground, 2.75, 0, 6.65, 0.18, 2.8, 2.2);
  plant(ground, 2.95, 0.12, 7.1, 0.9);
  door(ground, 4.2, 0, 7.9, 0.86, 2.25, 0, palettes.wood);
}

function buildUpper() {
  floor(upper, 12, 8, 3.05, palettes.woodFloor);
  wall(upper, 0, 3.1, 4, 0.18, 2.7, 8);
  wall(upper, 12, 3.1, 4, 0.18, 2.7, 8);
  wall(upper, 6, 3.1, 0, 12, 2.7, 0.18);
  wall(upper, 6, 3.1, 8, 12, 2.7, 0.18);
  wall(upper, 7.35, 3.1, 4.2, 0.18, 2.7, 5.55);
  wall(upper, 3.7, 3.1, 6.45, 7.3, 2.7, 0.18);

  door(upper, 3.75, 3.1, 6.38, 0.9, 2.25, 0, palettes.wood);
  door(upper, 10.1, 3.1, 6.38, 0.9, 2.25, 0, palettes.wood);
  windowUnit(upper, 10.8, 3.85, 7.9, 1.8, 1.55, 0);
  windowUnit(upper, 1.2, 3.85, 0.08, 1.8, 1.55, Math.PI / 2);

  // Upstairs room seen in the final part of the video.
  box(upper, [0.18, 1.15, 4.0], [10.82, 3.15 + 0.57, 2.35], palettes.woodLight);
  box(upper, [0.18, 0.9, 2.2], [10.82, 3.15 + 1.6, 2.35], palettes.woodLight);
  box(upper, [1.7, 0.24, 2.3], [9.45, 3.18 + 0.55, 2.2], palettes.white);
  box(upper, [1.7, 0.2, 2.3], [9.45, 3.18 + 0.77, 2.2], palettes.woodLight);
  cylinder(upper, 0.78, 0.08, [5.05, 3.18 + 0.8, 2.4], palettes.dark, 36);
  for (let i = 0; i < 4; i += 1) {
    chair(upper, 3.95 + (i % 2) * 2.05, 3.15, 1.45 + Math.floor(i / 2) * 1.65, i % 2 ? Math.PI : 0, palettes.dark);
  }
  plant(upper, 1.15, 3.16, 4.7, 0.9);
  bookcase(upper, 6.55, 3.2, 7.83, 2.35, 1.9, 0.25);
  stairs(upper, 1.9, 3.16, 5.25, 11, 0);
}

buildGround();
buildUpper();

function setVisibility(mode) {
  ground.visible = mode !== "upper";
  upper.visible = mode !== "ground";
  if (mode === "top") {
    camera.position.set(8, 24, 10);
    controls.target.set(6, 0.9, 4);
    controls.maxPolarAngle = Math.PI * 0.49;
    status.textContent = "TOP PLAN";
  } else if (mode === "ground") {
    camera.position.set(15, 10.5, 15);
    controls.target.set(5.8, 1.1, 3.8);
    status.textContent = "GROUND FLOOR";
  } else if (mode === "upper") {
    camera.position.set(15, 10.5, 15);
    controls.target.set(5.8, 4.2, 3.8);
    status.textContent = "UPPER FLOOR";
  } else {
    camera.position.set(16, 14, 16);
    controls.target.set(5.8, 1.9, 3.8);
    status.textContent = "GROUND + UPPER";
  }
  controls.update();
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    buttons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    setVisibility(button.dataset.view);
  });
});

function resize() {
  const { clientWidth, clientHeight } = viewport;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
