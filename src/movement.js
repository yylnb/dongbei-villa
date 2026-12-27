import * as THREE from "three";
import { EYE_HEIGHT, movePlayer } from "./navigation.js";
export { floorHeight as floorAt, canStand, movePlayer } from "./navigation.js";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Walker {
  constructor(camera, canvas, obstacles) {
    this.camera = camera;
    this.canvas = canvas;
    this.obstacles = obstacles;
    this.position = new THREE.Vector3(6.4, 0, 3.1);
    this.yaw = 0;
    this.pitch = 0;
    this.active = false;
    this.third = false;
    this.keys = new Set();
    this.touch = { x: 0, y: 0 };
    this.drag = null;
    this.ray = new THREE.Raycaster();
    window.addEventListener("keydown", (e) => {
      if (!this.active || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
        return;
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "ShiftLeft",
          "ShiftRight",
        ].includes(e.code)
      ) {
        this.keys.add(e.code);
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.clear());
    canvas.addEventListener("pointerdown", (e) => {
      if (!this.active || e.button !== 0) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.active) return;
      const locked = document.pointerLockElement === canvas;
      if (!locked && this.drag?.id !== e.pointerId) return;
      const dx = locked ? e.movementX : e.clientX - this.drag.x,
        dy = locked ? e.movementY : e.clientY - this.drag.y;
      this.yaw -= dx * 0.004;
      this.pitch = clamp(this.pitch - dy * 0.003, -1.1, 1.1);
      if (this.drag) {
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
      }
    });
    const end = () => {
      this.drag = null;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
  }
  clear() {
    this.keys.clear();
    this.touch.x = this.touch.y = 0;
    this.drag = null;
  }
  enter(room) {
    this.clear();
    this.position.fromArray(room.point);
    this.active = true;
    this.third = false;
    this.yaw = Math.atan2(
      room.point[0] - room.look[0],
      room.point[2] - room.look[2],
    );
    this.pitch = clamp(room.pitch ?? 0, -1.1, 1.1);
    this.update(0);
  }
  exit() {
    this.active = false;
    this.clear();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }
  update(dt, scene) {
    if (!this.active) return;
    dt = Math.min(dt, 0.05);
    const key = (k) => (this.keys.has(k) ? 1 : 0);
    let f =
      key("KeyW") +
      key("ArrowUp") -
      key("KeyS") -
      key("ArrowDown") +
      this.touch.y;
    let r =
      key("KeyD") +
      key("ArrowRight") -
      key("KeyA") -
      key("ArrowLeft") +
      this.touch.x;
    let n = Math.max(1, Math.hypot(f, r)),
      speed = (key("ShiftLeft") || key("ShiftRight") ? 2.9 : 1.8) * dt;
    this.position.copy(
      movePlayer(
        this.position,
        ((-Math.sin(this.yaw) * f + Math.cos(this.yaw) * r) / n) * speed,
        ((-Math.cos(this.yaw) * f - Math.sin(this.yaw) * r) / n) * speed,
        this.obstacles,
      ),
    );
    const eye = this.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const direction = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    );
    if (this.third) {
      const back = direction.clone().multiplyScalar(-1);
      let distance = 2;
      if (scene) {
        this.ray.set(eye, back);
        this.ray.far = 2;
        let hits = this.ray.intersectObjects(scene.children, true);
        if (hits.length) distance = Math.max(0.12, hits[0].distance - 0.18);
      }
      this.camera.position.copy(eye).addScaledVector(back, distance);
      this.camera.lookAt(eye.clone().add(direction));
    } else {
      this.camera.position.copy(eye);
      this.camera.lookAt(eye.clone().add(direction));
    }
  }
}
