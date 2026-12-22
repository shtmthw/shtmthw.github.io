// The physics side of the game. It knows nothing about drawing, so the same
// file runs in the browser and in Node (see tools/try-levels.mjs).
import RAPIER from "./vendor/rapier.es.js";
import { LETTERS } from "./letters.js";

export const GRAVITY = 18;
export const BALL_RADIUS = 0.5;
export const BALL_START = 14; // how far from the middle of a level you stand
export const STEP = 1 / 60;
export const SPEED_MIN = 17;
export const SPEED_MAX = 31;

export const BIG_BALL = 0.9;
export const HOLD_AT = 11; // how far from the middle a thing hangs while you hold it

const NOTHING = 0; // collision groups: touches nothing, touches everything
const EVERYTHING = 0xffffffff;
const FALLEN_TILT = 0.72; // cosine of about 44 degrees
const FALLEN_DROP = 0.5;

export const ready = () => RAPIER.init();

const quatY = (angle) => ({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) });

/** Where the ball waits before a throw, for a given walk-around angle. */
export const ballStart = (angle, y = 1.6) => ({
  x: Math.sin(angle) * BALL_START,
  y: Math.max(BALL_RADIUS, y),
  z: Math.cos(angle) * BALL_START
});

/** Launch velocity that carries a ball from `from` through `to` at `speed`.
    If the speed can't reach that far, it uses the lowest speed that can. */
export function aim(from, to, speed) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dy = to.y - from.y;
  const flat = Math.max(0.001, Math.hypot(dx, dz));
  const least = Math.sqrt(GRAVITY * (dy + Math.hypot(dy, flat))) * 1.001;
  const v = Math.max(speed, least);
  const v2 = v * v;
  const root = Math.sqrt(Math.max(0, v2 * v2 - GRAVITY * (GRAVITY * flat * flat + 2 * dy * v2)));
  const angle = Math.atan2(v2 - root, GRAVITY * flat); // the lower of the two arcs
  const along = Math.cos(angle) * v;
  return {
    x: (dx / flat) * along,
    y: Math.sin(angle) * v,
    z: (dz / flat) * along,
    time: flat / along
  };
}

export class World {
  constructor(level) {
    this.level = level;
    this.physics = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
    this.physics.timestep = STEP;
    this.physics.integrationParameters.numSolverIterations = 8;
    this.time = 0;
    this.things = []; // everything that gets drawn
    this.letters = [];
    this.balls = [];
    this.pictures = [];
    this.held = null;
    this.movers = [];

    const ground = this.physics.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0).setFriction(0.8),
      ground
    );
    level.build(this);
    // Nothing moves until it is touched, unless the level itself moves.
    if (!this.movers.length) this.things.forEach((t) => t.body.isDynamic() && t.body.sleep());
  }

  #add(thing) {
    const p = thing.body.translation();
    const q = thing.body.rotation();
    thing.now = { p: { ...p }, q: { ...q } };
    thing.before = { p: { ...p }, q: { ...q } };
    thing.speed = { x: 0, y: 0, z: 0 };
    this.things.push(thing);
    return thing;
  }

  /** One letter standing on `y`. `size` is world units per em. */
  letter(char, { x = 0, y = 0, z = 0, turn = 0, size = 2.4, depth = 0.5, density = 1 }) {
    const glyph = LETTERS[char];
    const [left, bottom, right, top] = glyph.box;
    const k = size / 1000;
    const middle = (left + right) / 2;
    const width = (right - left) * k;
    const height = (top - bottom) * k;

    const body = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setRotation(quatY(turn))
        .setAngularDamping(0.25)
        .setCanSleep(true)
    );
    let area = 0;
    let footLeft = Infinity;
    let footRight = -Infinity;
    for (const [x0, y0, x1, y1] of glyph.solid) {
      const w = (x1 - x0) * k;
      const h = (y1 - y0) * k;
      area += w * h;
      if (y0 <= bottom + 1) {
        footLeft = Math.min(footLeft, x0);
        footRight = Math.max(footRight, x1);
      }
      this.physics.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2, depth / 2)
          .setTranslation(((x0 + x1) / 2 - middle) * k, ((y0 + y1) / 2 - bottom) * k, 0)
          .setDensity(0)
          .setFriction(0.55)
          .setRestitution(0.08),
        body
      );
    }
    // An unseen flat foot, so round and narrow letters don't rock.
    const foot = Math.max((footRight - footLeft) * k, width * 0.6);
    const footX = Math.max(
      -width / 2 + foot / 2,
      Math.min(width / 2 - foot / 2, ((footLeft + footRight) / 2 - middle) * k)
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(foot / 2, 0.03, depth / 2)
        .setTranslation(footX, 0.03, 0)
        .setDensity(0)
        .setFriction(0.8),
      body
    );
    // A real "p" would tip over sideways. The weight sits above the foot so
    // that every letter can stand on its own until something hits it.
    const mass = area * depth * density;
    body.setAdditionalMassProperties(
      mass,
      { x: footX, y: height * 0.45, z: 0 },
      {
        x: (mass * (height * height + depth * depth)) / 12,
        y: (mass * (width * width + depth * depth)) / 12,
        z: (mass * (width * width + height * height)) / 12
      },
      { x: 0, y: 0, z: 0, w: 1 },
      true
    );

    const thing = this.#add({ kind: "letter", char, body, size, depth, width, height, down: false, startY: y });
    this.letters.push(thing);
    return thing;
  }

  /** A box. `move` is "fixed" (default), "dynamic" or "kinematic". */
  block(w, h, d, { x = 0, y = 0, z = 0, turn = 0, move = "fixed", density = 0.6, look = "block" } = {}) {
    const body = this.physics.createRigidBody(
      this.#desc(move).setTranslation(x, y + h / 2, z).setRotation(quatY(turn))
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setDensity(density).setFriction(0.7).setRestitution(0.05),
      body
    );
    return this.#add({ kind: "block", look, body, w, h, d });
  }

  /** An upright cylinder. */
  drum(radius, h, { x = 0, y = 0, z = 0, move = "fixed", density = 0.6 } = {}) {
    const body = this.physics.createRigidBody(this.#desc(move).setTranslation(x, y + h / 2, z));
    this.physics.createCollider(
      RAPIER.ColliderDesc.cylinder(h / 2, radius).setDensity(density).setFriction(1),
      body
    );
    return this.#add({ kind: "drum", look: "block", body, radius, h });
  }

  /** A screenshot standing upright. It shatters when it is hit hard enough.
      `back` can show a second screenshot on the other side. */
  picture(shot, height, { x = 0, y = 0, z = 0, turn = 0, back = shot, tough = 4.5, depth = 0.2, stand = 0.52, width } = {}) {
    const w = width ?? (height * shot.width) / shot.height;
    const body = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y + height / 2, z).setRotation(quatY(turn)).setAngularDamping(0.2)
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, height / 2, depth / 2).setDensity(0.5).setFriction(0.7).setRestitution(0.05),
      body
    );
    // An unseen stand, so that a thin picture stays up until something hits it.
    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(w * 0.4, 0.04, stand / 2).setTranslation(0, -height / 2 + 0.04, 0).setDensity(0.2).setFriction(0.8),
      body
    );
    const thing = this.#add({ kind: "picture", body, shot, back, w, h: height, d: depth, tough, broken: false });
    this.pictures.push(thing);
    return thing;
  }

  /** Swaps a picture for a grid of pieces that keep its speed and spin. */
  shatter(thing) {
    if (thing.broken) return;
    thing.broken = true;
    const { body, w, h, d } = thing;
    const p = pick(body.translation());
    const q = pick(body.rotation());
    const v = pick(body.linvel());
    const spin = pick(body.angvel());
    this.remove(thing);
    const across = Math.max(2, Math.min(6, Math.round(w / 0.62)));
    const down = Math.max(2, Math.min(5, Math.round(h / 0.62)));
    const pw = w / across;
    const ph = h / down;
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < down; j++) {
        const local = { x: (i + 0.5) * pw - w / 2, y: (j + 0.5) * ph - h / 2, z: 0 };
        const r = turned(local, q);
        const jolt = () => (Math.random() - 0.5) * 2.4;
        const piece = this.physics.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(p.x + r.x, Math.max(ph * 0.2, p.y + r.y), p.z + r.z)
            .setRotation(q)
            .setLinvel(
              v.x + spin.y * r.z - spin.z * r.y + jolt() + r.x * 0.9,
              v.y + spin.z * r.x - spin.x * r.z + jolt() + 1.2,
              v.z + spin.x * r.y - spin.y * r.x + jolt()
            )
            .setAngvel({ x: spin.x + jolt() * 2, y: spin.y + jolt() * 2, z: spin.z + jolt() * 2 })
            .setAngularDamping(0.4)
        );
        this.physics.createCollider(
          RAPIER.ColliderDesc.cuboid(pw / 2 - 0.01, ph / 2 - 0.01, d / 2).setDensity(0.5).setFriction(0.6).setRestitution(0.1),
          piece
        );
        this.#add({
          kind: "piece",
          body: piece,
          shot: thing.shot,
          back: thing.back,
          w: pw,
          h: ph,
          d,
          part: [i / across, j / down, (i + 1) / across, (j + 1) / down]
        });
      }
    }
  }

  remove(thing) {
    this.physics.removeRigidBody(thing.body);
    thing.gone = true;
    this.things.splice(this.things.indexOf(thing), 1);
  }

  /* ----- picking things up ----- */

  #touches(thing, groups) {
    for (let i = 0; i < thing.body.numColliders(); i++) thing.body.collider(i).setCollisionGroups(groups);
  }

  /** Lifts a thing off the ground. While it is held it passes through everything. */
  grab(thing) {
    this.held = { thing, to: { ...thing.now.p }, turn: 0 };
    thing.body.setGravityScale(0, true);
    this.#touches(thing, NOTHING);
  }

  /** Throws the held thing at `target`, or lets it drop if there is none. */
  letGo(target, speed) {
    const { thing } = this.held;
    this.held = null;
    thing.body.setGravityScale(1, true);
    this.#touches(thing, EVERYTHING);
    if (!target) return thing;
    const v = aim(thing.now.p, target, speed);
    thing.body.setLinvel(v, true);
    thing.body.setAngvel({ x: -2.5, y: 0.6, z: 0 }, true);
    thing.speed = { x: v.x, y: v.y, z: v.z };
    thing.flung = true;
    return thing;
  }

  #carry() {
    if (!this.held) return;
    const { thing, to, turn } = this.held;
    const p = thing.body.translation();
    const ease = 0.22;
    thing.body.setTranslation(
      { x: p.x + (to.x - p.x) * ease, y: p.y + (to.y - p.y) * ease, z: p.z + (to.z - p.z) * ease },
      true
    );
    const now = thing.body.rotation();
    const goal = quatY(turn);
    const sign = now.x * goal.x + now.y * goal.y + now.z * goal.z + now.w * goal.w < 0 ? -1 : 1;
    const mix = {};
    let size = 0;
    for (const k of ["x", "y", "z", "w"]) {
      mix[k] = now[k] + (goal[k] * sign - now[k]) * ease;
      size += mix[k] * mix[k];
    }
    for (const k of ["x", "y", "z", "w"]) mix[k] /= Math.sqrt(size);
    thing.body.setRotation(mix, true);
    thing.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    thing.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** Blades around a hub, facing the player. */
  shutter({ x = 0, y = 0, z = 0, radius, blades, width, shots = [] }) {
    const body = this.physics.createRigidBody(this.#desc("kinematic").setTranslation(x, y, z));
    const parts = [];
    for (let i = 0; i < blades; i++) {
      const angle = (i / blades) * Math.PI * 2;
      const half = { x: width / 2, y: radius / 2, z: 0.12 };
      const at = { x: -Math.sin(angle) * (radius / 2), y: Math.cos(angle) * (radius / 2), z: 0 };
      const q = { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
      this.physics.createCollider(
        RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z)
          .setTranslation(at.x, at.y, at.z)
          .setRotation(q)
          .setRestitution(0.4),
        body
      );
      parts.push({ half, at, q, shot: shots[i] });
    }
    return this.#add({ kind: "shutter", look: "block", body, parts });
  }

  #desc(move) {
    if (move === "dynamic") return RAPIER.RigidBodyDesc.dynamic();
    if (move === "kinematic") return RAPIER.RigidBodyDesc.kinematicPositionBased();
    return RAPIER.RigidBodyDesc.fixed();
  }

  /** Runs `fn(time)` every step to steer a kinematic thing. */
  mover(fn) {
    this.movers.push(fn);
  }

  throwBall(from, velocity, radius = BALL_RADIUS) {
    const body = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(from.x, from.y, from.z)
        .setLinvel(velocity.x, velocity.y, velocity.z)
        .setAngularDamping(0.8)
        .setCcdEnabled(true)
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.ball(radius).setDensity(5).setFriction(0.6).setRestitution(0.25),
      body
    );
    const ball = this.#add({ kind: "ball", body, radius });
    ball.speed = { x: velocity.x, y: velocity.y, z: velocity.z };
    this.balls.push(ball);
    return ball;
  }

  /** Advances one step. Returns what was knocked, and which pictures broke. */
  step() {
    this.time += STEP;
    this.#carry();
    this.movers.forEach((fn) => fn(this.time));
    this.physics.step();

    const knocks = [];
    const breaking = [];
    for (const thing of this.things) {
      const { body } = thing;
      const last = thing.before;
      thing.before = thing.now;
      thing.now = last;
      Object.assign(last.p, pick(body.translation()));
      Object.assign(last.q, pick(body.rotation()));
      if (!body.isDynamic() || body.isSleeping()) continue;
      const v = body.linvel();
      const jolt = Math.hypot(v.x - thing.speed.x, v.y - thing.speed.y + GRAVITY * STEP, v.z - thing.speed.z);
      thing.speed = { x: v.x, y: v.y, z: v.z };
      if (this.held?.thing === thing) continue;
      if (jolt > 1.4) knocks.push({ thing, force: jolt });
      if (thing.kind === "picture" && jolt > (thing.flung ? 1.6 : thing.tough)) breaking.push(thing);
    }
    breaking.forEach((thing) => this.shatter(thing));

    for (const letter of this.letters) {
      if (letter.down) continue;
      const q = letter.now.q;
      const upright = 1 - 2 * (q.x * q.x + q.z * q.z);
      if (upright < FALLEN_TILT || letter.now.p.y < letter.startY - FALLEN_DROP) letter.down = true;
    }
    return { knocks, broken: breaking };
  }

  get standing() {
    return this.letters.filter((l) => !l.down).length;
  }

  /** True while something is still falling or rolling into things. */
  get busy() {
    return this.things.some((t) => {
      if (!t.body.isDynamic() || t.body.isSleeping()) return false;
      const p = t.now.p;
      if (t.kind === "piece") return false;
      if (t.kind === "ball" && Math.hypot(p.x, p.z) > BALL_START + 2) return false;
      if (this.movers.length && t.kind === "letter" && !t.down) return false;
      return Math.hypot(t.speed.x, t.speed.y, t.speed.z) > 0.35;
    });
  }

  get intact() {
    return this.pictures.filter((p) => !p.broken).length;
  }

  free() {
    this.physics.free();
  }
}

const pick = (v) => ("w" in v ? { x: v.x, y: v.y, z: v.z, w: v.w } : { x: v.x, y: v.y, z: v.z });

/** `v` turned by the rotation `q`. */
function turned(v, q) {
  const x = 2 * (q.y * v.z - q.z * v.y);
  const y = 2 * (q.z * v.x - q.x * v.z);
  const z = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * x + q.y * z - q.z * y,
    y: v.y + q.w * y + q.z * x - q.x * z,
    z: v.z + q.w * z + q.x * y - q.y * x
  };
}

/** Centres for a word set in one line, with room for each letter to fall. */
export function line(word, size, gap = 0.12) {
  const k = size / 1000;
  const widths = [...word].map((c) => (LETTERS[c].box[2] - LETTERS[c].box[0]) * k);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (word.length - 1);
  let x = -total / 2;
  return [...word].map((char, i) => {
    const at = { char, x: x + widths[i] / 2, width: widths[i], drop: Math.min(0, LETTERS[char].box[1] + 12) * k };
    x += widths[i] + gap;
    return at;
  });
}
