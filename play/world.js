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

  /** Blades around a hub, facing the player. */
  shutter({ x = 0, y = 0, z = 0, radius, blades, width }) {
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
      parts.push({ half, at, q });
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

  throwBall(from, velocity) {
    const body = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(from.x, from.y, from.z)
        .setLinvel(velocity.x, velocity.y, velocity.z)
        .setAngularDamping(0.8)
        .setCcdEnabled(true)
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.ball(BALL_RADIUS).setDensity(5).setFriction(0.6).setRestitution(0.25),
      body
    );
    const ball = this.#add({ kind: "ball", body });
    ball.speed = { x: velocity.x, y: velocity.y, z: velocity.z };
    this.balls.push(ball);
    return ball;
  }

  /** Advances one step. Returns what was knocked, for the sound. */
  step() {
    this.time += STEP;
    this.movers.forEach((fn) => fn(this.time));
    this.physics.step();

    const knocks = [];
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
      if (jolt > 1.4) knocks.push({ thing, force: jolt });
    }

    for (const letter of this.letters) {
      if (letter.down) continue;
      const q = letter.now.q;
      const upright = 1 - 2 * (q.x * q.x + q.z * q.z);
      if (upright < FALLEN_TILT || letter.now.p.y < letter.startY - FALLEN_DROP) letter.down = true;
    }
    return knocks;
  }

  get standing() {
    return this.letters.filter((l) => !l.down).length;
  }

  /** True while something is still falling or rolling into things. */
  get busy() {
    return this.things.some((t) => {
      if (!t.body.isDynamic() || t.body.isSleeping()) return false;
      const p = t.now.p;
      if (t.kind === "ball" && Math.hypot(p.x, p.z) > BALL_START + 2) return false;
      if (this.movers.length && t.kind === "letter" && !t.down) return false;
      return Math.hypot(t.speed.x, t.speed.y, t.speed.z) > 0.35;
    });
  }

  free() {
    this.physics.free();
  }
}

const pick = (v) => ("w" in v ? { x: v.x, y: v.y, z: v.z, w: v.w } : { x: v.x, y: v.y, z: v.z });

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
