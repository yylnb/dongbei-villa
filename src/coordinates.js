import * as THREE from "three";

const COLORS = Object.freeze({ x: "#c94f45", y: "#4f855b", z: "#477ba2" });

function label(text, color, size = 0.42) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(250,249,243,.94)";
  context.beginPath();
  context.roundRect(12, 10, 136, 76, 18);
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = 5;
  context.stroke();
  context.fillStyle = color;
  context.font = "600 44px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 80, 49);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sprite.scale.set(size * 1.67, size, 1);
  return sprite;
}

function gridLines() {
  const positions = [];
  for (let x = 0; x <= 20; x += 1) {
    positions.push(18.5, 0.025, x, -2, 0.025, x);
  }
  for (let y = -6; y <= 14; y += 1) {
    positions.push(12 - y, 0.025, -1, 12 - y, 0.025, 20);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: "#74867b",
      transparent: true,
      opacity: 0.22,
      depthTest: true,
      depthWrite: false,
    }),
  );
}

export function createCoordinates(scene) {
  const group = new THREE.Group();
  group.name = "Toggleable XYZ coordinate system";
  group.visible = false;
  scene.add(group);
  group.add(gridLines());
  const negativeY = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(12, 0.04, 0), 6.9, COLORS.y, 0.3, 0.16);
  negativeY.line.material.depthTest = negativeY.cone.material.depthTest = false;
  group.add(negativeY);
  for (const i of [-1, -2, -3, -4, -5, -6]) {
    const text = label(String(i), COLORS.y, 0.34);
    text.position.set(12 - i, 0.31, -0.34);
    group.add(text);
  }
  const negativeLabel = label("-Y", COLORS.y, 0.48);
  negativeLabel.position.set(19.1, 0.3, 0);
  group.add(negativeLabel);

  const origin = new THREE.Vector3(12, 0.04, 0);
  for (const [key, direction, length] of [
    ["x", new THREE.Vector3(0, 0, 1), 20.6],
    ["y", new THREE.Vector3(-1, 0, 0), 14.6],
    ["z", new THREE.Vector3(0, 1, 0), 8.2],
  ]) {
    const arrow = new THREE.ArrowHelper(
      direction,
      origin,
      length,
      COLORS[key],
      0.38,
      0.2,
    );
    arrow.line.material.depthTest = false;
    arrow.cone.material.depthTest = false;
    group.add(arrow);
    const positions = [];
    const count = key === "z" ? 8 : key === "x" ? 20 : 14;
    for (let i = 1; i <= count; i += 1) {
      const tick = 0.045;
      if (key === "x")
        positions.push(12 - tick, 0.04, i, 12 + tick, 0.04, i);
      else if (key === "y")
        positions.push(12 - i, 0.04, -tick, 12 - i, 0.04, tick);
      else
        positions.push(12 - tick, i, 0.04, 12 + tick, i, 0.04);
      if (i % 2 === 0 || (key === "y" && i === 1)) {
        const text = label(String(i), COLORS[key], 0.34);
        if (key === "x") text.position.set(11.55, 0.31, i);
        else if (key === "y") text.position.set(12 - i, 0.31, -0.34);
        else text.position.set(11.55, i, 0.08);
        group.add(text);
      }
    }
    const ticks = new THREE.BufferGeometry();
    ticks.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const tickLines = new THREE.LineSegments(
      ticks,
      new THREE.LineBasicMaterial({ color: COLORS[key], depthTest: false }),
    );
    group.add(tickLines);
    const axisLabel = label(key.toUpperCase(), COLORS[key], 0.58);
    axisLabel.position.copy(origin).addScaledVector(direction, length + 0.3);
    axisLabel.position.y += key === "z" ? 0 : 0.25;
    group.add(axisLabel);
  }

  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    new THREE.MeshBasicMaterial({
      color: "#fffaf1",
      depthTest: false,
      depthWrite: false,
    }),
  );
  marker.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#c94f45", depthTest: false }),
    ),
  );
  marker.visible = false;
  group.add(marker);

  return {
    group,
    marker,
    setVisible(visible) {
      group.visible = visible;
    },
  };
}
