// The drawing side of the game: paper, ink, one red.
import * as THREE from "./vendor/three.module.min.js";
import { LETTERS } from "./letters.js";
import { BALL_RADIUS, BALL_START, HOLD_AT } from "./world.js";

const DISTANCE = 27; // from the middle of the level to the camera
const SHOTS = "../assets/shots/";
const LOOKS = {
  light: { side: "#8f8f8b", block: "#ffffff", line: 0.13, shadow: 0.2, shade: "#121212" },
  dark: { side: "#8a8a86", block: "#2b2b2a", line: 0.16, shadow: 0.6, shade: "#000000" }
};

/** Reads the "M1 2L3 4Q5 6 7 8" text in letters.js into a three.js path. */
function trace(text, path) {
  for (const [, verb, numbers] of text.matchAll(/([MLQ])([^MLQ]+)/g)) {
    const n = numbers.split(" ").map(Number);
    if (verb === "M") path.moveTo(n[0], n[1]);
    else if (verb === "L") path.lineTo(n[0], n[1]);
    else path.quadraticCurveTo(n[0], n[1], n[2], n[3]);
  }
  return path;
}

/** A red panel with one step of the video pipeline written on it. */
function stepCard({ step, text, width, height }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = Math.round((1024 * height) / width);
  const c = canvas.getContext("2d");
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--red").trim();
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = "#fff";
  c.textBaseline = "top";
  c.font = '700 58px "Archivo", Arial, sans-serif';
  c.fillText(`Step ${step} of 6`, 48, 40);
  let size = 120;
  do c.font = `800 ${size}px "Archivo", Arial, sans-serif`;
  while (c.measureText(text).width > 928 && (size -= 3));
  c.fillText(text, 48, 116);
  return new THREE.CanvasTexture(canvas);
}

export class Scene {
  /** `changed` is called when a screenshot has arrived and needs drawing. */
  constructor(canvas, changed) {
    this.canvas = canvas;
    this.changed = changed;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog("#fff", DISTANCE + 8, DISTANCE + 48);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
    this.ray = new THREE.Raycaster();
    this.angle = 0; // how far you have walked around
    this.lift = 0; // how much higher than usual you look from
    this.zoom = 1;
    this.shake = 0;
    this.shots = new Map(); // file name -> material
    this.aside = 0; // 0 centred, 1 moved over for the red field
    this.view = { y: 1, up: 4, wide: 10, tall: 5 };
    this.outlines = new Map();
    this.meshes = new Map();

    // Colours are multiplied by PI because three.js divides matte light by it.
    this.scene.add(new THREE.AmbientLight("#fff", 0.72 * Math.PI));
    const sun = new THREE.DirectionalLight("#fff", 0.34 * Math.PI);
    sun.position.set(-9, 17, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 50 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    this.paint = {
      face: new THREE.MeshBasicMaterial(),
      side: new THREE.MeshLambertMaterial(),
      block: new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      edge: new THREE.LineBasicMaterial(),
      ball: new THREE.MeshLambertMaterial(),
      dot: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55 }),
      column: new THREE.LineBasicMaterial({ transparent: true }),
      shadow: new THREE.ShadowMaterial()
    };

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), this.paint.shadow);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor, this.#columns());

    this.ballShape = new THREE.SphereGeometry(BALL_RADIUS, 40, 28);
    this.waiting = new THREE.Mesh(this.ballShape, this.paint.ball);
    this.scene.add(this.waiting);

    this.arc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), this.paint.dot, 18);
    this.arc.frustumCulled = false;
    this.arc.visible = false;
    this.scene.add(this.arc);

    this.level = new THREE.Group();
    this.scene.add(this.level);
    this.setTheme();
    this.resize();
  }

  /** The home page's 12 columns, laid on the ground. */
  #columns() {
    const wide = 3;
    const gap = 0.8;
    const left = -(12 * wide + 11 * gap) / 2;
    const points = [];
    for (let i = 0; i < 12; i++) {
      const x = left + i * (wide + gap);
      for (const at of [x, x + wide]) points.push(at, 0.004, 40, at, 0.004, -70);
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return new THREE.LineSegments(shape, this.paint.column);
  }

  setTheme() {
    const css = getComputedStyle(document.documentElement);
    const paper = css.getPropertyValue("--paper").trim();
    const ink = css.getPropertyValue("--ink").trim();
    const look = LOOKS[css.colorScheme.includes("dark") ? "dark" : "light"];
    const { paint } = this;
    paint.face.color.set(ink);
    paint.edge.color.set(ink);
    paint.dot.color.set(ink);
    paint.column.color.set(ink);
    paint.column.opacity = look.line;
    paint.side.color.set(look.side);
    paint.block.color.set(look.block);
    paint.ball.color.set(css.getPropertyValue("--red").trim());
    paint.shadow.color.set(look.shade);
    paint.shadow.opacity = look.shadow;
    this.scene.fog.color.set(paper);
    this.renderer.setClearColor(paper);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
  }

  #shot(shot) {
    const key = shot.file || `step-${shot.step}`;
    if (!this.shots.has(key)) {
      const material = new THREE.MeshBasicMaterial({ color: shot.file ? "#8a8a86" : "#fff", fog: false });
      const show = (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        material.map = texture;
        material.color.set("#fff");
        material.needsUpdate = true;
        this.changed();
      };
      this.shots.set(key, material);
      if (shot.file) new THREE.TextureLoader().load(`${SHOTS}${shot.file}.webp`, show);
      else show(stepCard(shot));
    }
    return this.shots.get(key);
  }

  /** A slab with a screenshot, or one `part` of it, on the front and back. */
  #slab(w, h, d, shot, back, [u0, v0, u1, v1] = [0, 0, 1, 1], flip = false) {
    const shape = new THREE.BoxGeometry(w, h, d);
    const uv = shape.attributes.uv;
    for (let i = 16; i < 24; i++) {
      // Vertices 16 to 19 are the front, 20 to 23 the back.
      let u = uv.getX(i);
      let v = uv.getY(i);
      if (flip) [u, v] = [1 - u, 1 - v];
      const [a, b] = i < 20 ? [u0, u1] : [1 - u1, 1 - u0];
      uv.setXY(i, a + (b - a) * u, v0 + (v1 - v0) * v);
    }
    const { side } = this.paint;
    return new THREE.Mesh(shape, [side, side, side, side, this.#shot(shot), this.#shot(back)]);
  }

  #outline(char) {
    if (!this.outlines.has(char)) {
      const shapes = LETTERS[char].shapes.map(([outer, ...holes]) => {
        const shape = trace(outer, new THREE.Shape());
        shape.holes = holes.map((hole) => trace(hole, new THREE.Path()));
        return shape;
      });
      this.outlines.set(char, shapes);
    }
    return this.outlines.get(char);
  }

  #letter({ char, size, depth }) {
    const k = size / 1000;
    const [left, bottom, right] = LETTERS[char].box;
    const shape = new THREE.ExtrudeGeometry(this.#outline(char), { depth: depth / k, bevelEnabled: false, curveSegments: 7 });
    shape.translate(-(left + right) / 2, -bottom, -depth / k / 2);
    shape.scale(k, k, k);
    return new THREE.Mesh(shape, [this.paint.face, this.paint.side]);
  }

  #boxed(shape, angle = 20) {
    const mesh = new THREE.Mesh(shape, this.paint.block);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(shape, angle), this.paint.edge));
    return mesh;
  }

  #make(thing) {
    if (thing.kind === "letter") return this.#letter(thing);
    if (thing.kind === "ball") {
      const ball = new THREE.Mesh(this.ballShape, this.paint.ball);
      ball.scale.setScalar(thing.radius / BALL_RADIUS);
      return ball;
    }
    if (thing.kind === "picture" || thing.kind === "piece") {
      const slab = this.#slab(thing.w, thing.h, thing.d, thing.shot, thing.back, thing.part);
      if (thing.kind === "picture") slab.add(new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), this.paint.edge));
      return slab;
    }
    if (thing.kind === "shutter") {
      const group = new THREE.Group();
      for (const { half, at, q, shot } of thing.parts) {
        // Cropped to fill the blade, and upright when the blade hangs down.
        const crop = Math.min(1, half.x / half.y / (shot.width / shot.height));
        const part = [0.5 - crop / 2, 0, 0.5 + crop / 2, 1];
        const blade = this.#slab(half.x * 2, half.y * 2, half.z * 2, shot, shot, part, true);
        blade.add(new THREE.LineSegments(new THREE.EdgesGeometry(blade.geometry), this.paint.edge));
        blade.position.copy(at);
        blade.position.z += group.children.length * 0.012; // so the ends don't flicker where they cross
        blade.quaternion.copy(q);
        group.add(blade);
      }
      return group;
    }
    if (thing.kind === "drum") {
      const mesh = this.#boxed(new THREE.CylinderGeometry(thing.radius, thing.radius, thing.h, 72));
      const spokes = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const y = thing.h / 2 + 0.004;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        spokes.push(s * 0.8, y, c * 0.8, s * thing.radius, y, c * thing.radius);
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute("position", new THREE.Float32BufferAttribute(spokes, 3));
      mesh.add(new THREE.LineSegments(shape, this.paint.column));
      return mesh;
    }
    if (thing.look === "wheel") {
      const shape = new THREE.CylinderGeometry(thing.w / 2, thing.w / 2, thing.d, 32).rotateX(Math.PI / 2);
      const wheel = this.#boxed(shape);
      const r = thing.w / 2;
      const z = thing.d / 2 + 0.004;
      const cross = new THREE.BufferGeometry();
      cross.setAttribute("position", new THREE.Float32BufferAttribute([-r, 0, z, r, 0, z, 0, -r, z, 0, r, z], 3));
      wheel.add(new THREE.LineSegments(cross, this.paint.edge));
      return wheel;
    }
    return this.#boxed(new THREE.BoxGeometry(thing.w, thing.h, thing.d));
  }

  #place(thing) {
    const mesh = this.#make(thing);
    mesh.traverse((part) => {
      if (!part.isMesh) return;
      part.castShadow = true;
      part.receiveShadow = thing.kind !== "ball";
    });
    mesh.userData.thing = thing;
    this.level.add(mesh);
    this.meshes.set(thing, mesh);
    return mesh;
  }

  load(world) {
    this.level.traverse((part) => {
      if (part.geometry && part.geometry !== this.ballShape) part.geometry.dispose();
    });
    this.level.clear();
    this.meshes.clear();
    this.world = world;
    this.view = world.level.view;
    this.lift = 0;
    this.zoom = 1;
    this.shake = 0;
    world.things.forEach((thing) => this.#place(thing));
    // Screenshots from earlier levels make room for these.
    const used = new Set();
    this.level.traverse((part) => part.isMesh && [part.material].flat().forEach((m) => used.add(m)));
    world.pictures.forEach(({ back }) => used.add(this.#shot(back)));
    for (const [key, material] of this.shots) {
      if (used.has(material)) continue;
      material.map?.dispose();
      material.dispose();
      this.shots.delete(key);
    }
  }

  /** Frames the level between the top row and the text at the bottom. */
  #frame() {
    const { width, height, view, camera, aside } = this;
    const tall = width / height < 0.8;
    const aspect = width / height;
    const fill = tall ? 0.94 : 0.62;
    const room = tall ? 0.42 : 0.6;
    const half = Math.max(view.wide / fill / aspect, view.tall / room) / 2;
    const zoomOut = 1 + aside * (tall ? 0.1 : 0.28);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((half * zoomOut) / DISTANCE / this.zoom));
    camera.aspect = aspect;
    // Looking around keeps the same distance from the middle of the level.
    const usual = Math.atan((view.up - view.y) / DISTANCE);
    const rise = THREE.MathUtils.clamp(usual + this.lift, 0.02, 0.8);
    this.lift = rise - usual;
    const reach = DISTANCE / Math.cos(usual);
    this.away = reach * Math.cos(rise);
    const jog = () => (Math.random() - 0.5) * this.shake;
    camera.position.set(
      Math.sin(this.angle) * this.away + jog(),
      view.y + reach * Math.sin(rise) + jog(),
      Math.cos(this.angle) * this.away
    );
    camera.lookAt(0, view.y, 0);
    const x = tall ? 0 : aside * 0.21 * width;
    const y = tall ? (0.02 + aside * 0.17) * height : 0.04 * height * (1 - aside);
    camera.setViewOffset(width, height, x, y, width, height);
    camera.updateMatrixWorld();
  }

  /** How high the waiting ball floats so that it shows above the text. */
  ballHeight() {
    this.#frame();
    const tall = this.width / this.height < 0.8;
    this.ray.setFromCamera(new THREE.Vector2(0, tall ? -0.3 : -0.52), this.camera);
    const { origin, direction } = this.ray.ray;
    const reach = Math.hypot(direction.x, direction.z);
    const along = (this.away - BALL_START) / reach;
    return Math.min(origin.y + direction.y * along, origin.y - 0.4);
  }

  #look(x, y, wanted) {
    this.#frame();
    this.ray.setFromCamera(new THREE.Vector2((x / this.width) * 2 - 1, 1 - (y / this.height) * 2), this.camera);
    const solid = [];
    for (const [thing, mesh] of this.meshes) if (!thing.gone && wanted(thing)) solid.push(mesh);
    return this.ray.intersectObjects(solid, true).find((h) => h.object.isMesh);
  }

  /** The thing under a point on the screen, if there is one. Loose things
      count from a few pixels away, so the hole in an "o" is still the "o". */
  thingAt(x, y) {
    const at = (px, py) => {
      let part = this.#look(px, py, () => true)?.object;
      while (part && !part.userData.thing) part = part.parent;
      return part?.userData.thing;
    };
    const exact = at(x, y);
    if (exact?.body.isDynamic()) return exact;
    for (const [dx, dy] of [[-16, 0], [16, 0], [0, -16], [0, 16]]) {
      const near = at(x + dx, y + dy);
      if (near?.body.isDynamic()) return near;
    }
    return exact;
  }

  /** Where a held thing hangs: under the pointer, a little below it. */
  holdPoint(x, y) {
    this.#look(x, Math.min(this.height, y + this.height * 0.1), () => false);
    const { origin, direction } = this.ray.ray;
    const along = (this.away - HOLD_AT) / Math.hypot(direction.x, direction.z);
    const point = origin.clone().addScaledVector(direction, along);
    point.y = Math.max(point.y, 0.8);
    return { x: point.x, y: point.y, z: point.z };
  }

  /** The point in the world under a point on the screen. */
  pick(x, y) {
    const held = this.world.held?.thing;
    const hit = this.#look(x, y, (t) => t.kind !== "ball" && t.kind !== "shutter" && t !== held);
    if (hit) return hit.point;
    // Nothing there: aim at the ground, or at the middle of the level.
    const { origin, direction } = this.ray.ray;
    const facing = new THREE.Vector3(Math.sin(this.angle), 0, Math.cos(this.angle));
    const toMiddle = -origin.dot(facing) / direction.dot(facing);
    const toGround = direction.y < 0 ? -origin.y / direction.y : Infinity;
    const point = origin.clone().addScaledVector(direction, Math.min(toMiddle, toGround));
    point.y = Math.max(point.y, BALL_RADIUS * 0.6);
    return point;
  }

  showArc(from, velocity, gravity) {
    this.arc.visible = Boolean(velocity);
    if (!velocity) return;
    const count = this.arc.count;
    const at = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const t = (velocity.time * (i + 1)) / (count + 1);
      at.setPosition(from.x + velocity.x * t, from.y + velocity.y * t - (gravity * t * t) / 2, from.z + velocity.z * t);
      this.arc.setMatrixAt(i, at);
    }
    this.arc.instanceMatrix.needsUpdate = true;
  }

  draw(alpha) {
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (const [thing, mesh] of this.meshes) {
      if (!thing.gone) continue;
      this.level.remove(mesh);
      mesh.traverse((part) => part.geometry !== this.ballShape && part.geometry?.dispose());
      this.meshes.delete(thing);
    }
    const held = this.world.held?.thing;
    for (const thing of this.world.things) {
      const mesh = this.meshes.get(thing) || this.#place(thing);
      const { before, now } = thing;
      mesh.position.copy(before.p).lerp(p.copy(now.p), alpha);
      mesh.quaternion.copy(before.q).slerp(q.copy(now.q), alpha);
      if (thing.kind !== "ball") {
        // In your hand a thing shrinks, so you can still see where it will go.
        const size = mesh.scale.x + ((thing === held ? 0.5 : 1) - mesh.scale.x) * 0.2;
        mesh.scale.setScalar(Math.abs(size - 1) < 0.01 ? 1 : size);
      }
      if (thing.look === "wheel") mesh.rotation.z = -mesh.position.x / (thing.w / 2);
    }
    this.#frame();
    this.renderer.render(this.scene, this.camera);
  }
}
