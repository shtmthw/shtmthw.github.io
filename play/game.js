// The rules, the controls and the text around the scene.
import { LEVELS } from "./levels.js";
import { BALL_RADIUS, BIG_BALL, GRAVITY, SPEED_MAX, SPEED_MIN, STEP, World, aim, ballStart, ready } from "./world.js";
import { knock, setSound, smash, wake } from "./sound.js";
import { Scene } from "./scene.js";

const $ = (selector) => document.querySelector(selector);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const CHARGE = 0.85; // seconds of holding for a full-strength throw
const FLING = 25; // speed of a picture you let go of
const DRAG = 8; // pixels before a press becomes a drag
const MOST_BALLS = 24; // free play tidies up older ones
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Saved choices. Private windows can refuse, and then nothing is kept.
const saved = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // this visit only
  }
};

const ui = {
  canvas: $(".scene"),
  list: $(".index-list"),
  track: $(".index-track"),
  mark: $(".index-mark"),
  name: $(".now-name"),
  what: $(".now-what"),
  note: $(".now-note"),
  choice: $(".now-choice"),
  skip: $(".skip-btn"),
  throwsText: $(".throws-n"),
  throwsBars: $(".throws-bars"),
  field: $(".field"),
  reticle: $(".reticle"),
  fill: $(".reticle-fill"),
  status: $("[role=status]"),
  cover: $(".cover")
};

const best = saved("play-best", {}); // level id -> fewest throws
let scene;
let world;
let at = 0;
let state = "playing"; // playing, watching (last ball is rolling), won, lost
let used = 0;
let extra = 0; // throws won back by breaking pictures
let big = false; // the next ball is a big one
let free = false; // free play: nothing counts, everything can be picked up
let inOne = 0; // letters knocked down by the latest throw
let shown = []; // which letters are marked as down in the name
let sinceThrow = 0;
let sinceWin = 0;
let holding = null; // { power } while a throw is being charged
let pointer = { x: 0, y: 0, on: false };
let press = null; // where a press began, and on what
let drag = null; // "look", "hold" or "pinch"
let walk = 0;
let start = ballStart(0);
let dirty = true;
const keys = new Set();

const level = () => LEVELS[at];
const left = () => level().throws + extra - used;

/* ---------- the line of text under the name ---------- */

// Each tip stays until you have done the thing once.
const TIPS = [
  ["throw", "Point at a letter, hold, and let go to throw. Longer is harder."],
  ["fling", "Drag a picture onto the letters and let go to fling it."],
  ["look", "Drag the empty ground to look around. Scroll or pinch to zoom."]
];
const learned = saved("play-tips", {});
let sayTimer = 0;

function paintNote() {
  if (free) {
    ui.note.textContent = "Nothing counts here. Throw as much as you like, and drag anything.";
    return;
  }
  const tip = TIPS.find(([id]) => !learned[id] && (id !== "fling" || world.intact));
  ui.note.textContent = tip ? tip[1] : level().hint;
}

function learn(id) {
  if (learned[id]) return;
  learned[id] = true;
  save("play-tips", learned);
  if (!sayTimer) paintNote();
}

/** Shows a short message, then goes back to the tip or hint. */
function say(text, seconds = 3.5) {
  clearTimeout(sayTimer);
  ui.note.textContent = text;
  sayTimer = setTimeout(() => {
    sayTimer = 0;
    if (state !== "lost") paintNote();
  }, seconds * 1000);
}

/* ---------- levels ---------- */

function open(next) {
  at = (next + LEVELS.length) % LEVELS.length;
  world?.free();
  world = new World(level());
  scene.load(world);
  state = "playing";
  used = 0;
  extra = 0;
  big = false;
  inOne = 0;
  sinceThrow = 0;
  sinceWin = 0;
  holding = null;
  press = null;
  drag = null;
  walk = 0;
  clearTimeout(sayTimer);
  sayTimer = 0;
  scene.angle = still.matches ? 0 : -0.35; // swings round to the front
  swinging = true;

  const { name, what, id } = level();
  shown = world.letters.map(() => false);
  ui.name.setAttribute("aria-label", name);
  ui.name.classList.toggle("is-long", name.length > 10);
  ui.name.replaceChildren(
    ...world.letters.map(({ char }) => {
      const span = document.createElement("span");
      span.textContent = char;
      span.setAttribute("aria-hidden", "true");
      return span;
    })
  );
  ui.what.textContent = what;
  paintNote();
  ui.choice.hidden = true;
  closeField();
  paintThrows();
  paintIndex();
  if (location.hash.slice(1) !== id) history.replaceState(null, "", `#${id}`);
  dirty = true;
}

let swinging = false;

function paintThrows() {
  const n = Math.max(0, left());
  ui.throwsText.textContent = free ? "Free play" : `${plural(n, "throw")} left`;
  ui.throwsBars.replaceChildren(
    ...Array.from({ length: free ? 0 : Math.max(level().throws, n) }, (_, i) => {
      const bar = document.createElement("i");
      bar.classList.toggle("is-left", i < n);
      return bar;
    })
  );
}

const links = LEVELS.map(({ id, name }, i) => {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = `#${id}`;
  link.textContent = name;
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (scene) open(i);
  });
  item.append(link);
  ui.list.append(item);
  return link;
});

function paintIndex() {
  links.forEach((link, i) => {
    const cleared = best[LEVELS[i].id];
    link.classList.toggle("is-cleared", Boolean(cleared));
    link.setAttribute("aria-label", LEVELS[i].name + (cleared ? `, cleared in ${plural(cleared, "throw")}` : ""));
    if (i === at) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  placeMark();
}

function placeMark() {
  const link = links[at];
  ui.mark.style.width = `${link.offsetWidth}px`;
  ui.mark.style.translate = `${link.offsetLeft}px 0`;
  $(".index").classList.add("is-tracking");
  const { track } = ui;
  if (track.scrollWidth > track.clientWidth) {
    track.scrollTo({
      left: link.offsetLeft - (track.clientWidth - link.offsetWidth) / 2,
      behavior: still.matches ? "auto" : "smooth"
    });
  }
}

/* ---------- winning and losing ---------- */

function win() {
  state = "won";
  sinceWin = 0;
  holding = null;
  const { id } = level();
  if (!best[id] || used < best[id]) best[id] = used;
  save("play-best", best);
}

function openField() {
  const { id, name, what, live } = level();
  const field = ui.field;
  const count = `Cleared in ${plural(used, "throw")}`;
  field.querySelector(".field-count").textContent =
    best[id] < used ? `${count}. Your best is ${best[id]}.` : `${count}.`;
  const heading = field.querySelector(".field-name");
  heading.textContent = name;
  heading.classList.toggle("is-long", name.length > 10);
  field.querySelector(".field-what").textContent = what;

  const link = (href, text) => {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    return a;
  };
  const row = [link(`../#${id}`, "About this project"), link(`https://github.com/shtmthw/${name}`, "Source code")];
  if (live) row.push(link(live, "Live site"));
  field.querySelector(".field-links").replaceChildren(...row);

  const total = field.querySelector(".field-total");
  const all = LEVELS.every((l) => best[l.id]);
  total.hidden = !all;
  if (all) {
    const sum = LEVELS.reduce((n, l) => n + best[l.id], 0);
    total.replaceChildren(
      `All eight are down. Your best round takes ${sum} throws. `,
      link("mailto:mathiwasbaroi@gmail.com", "Email Matthew")
    );
  }
  const next = LEVELS[nextUp()];
  field.querySelector(".next-label").textContent = all ? `Play ${next.name} again` : `Next: ${next.name}`;
  field.inert = false;
  field.classList.add("is-on");
  heading.focus({ preventScroll: true });
  ui.status.textContent = `${name} is down. ${count}.`;
  paintIndex();
}

function closeField() {
  const hadFocus = ui.field.contains(document.activeElement);
  ui.field.classList.remove("is-on");
  ui.field.inert = true;
  if (hadFocus) ui.canvas.focus({ preventScroll: true });
}

/** The next level that is still standing, or simply the next one. */
function nextUp() {
  for (let i = 1; i < LEVELS.length; i++) {
    const k = (at + i) % LEVELS.length;
    if (!best[LEVELS[k].id]) return k;
  }
  return (at + 1) % LEVELS.length;
}

function lose() {
  if (world.intact) {
    // A picture can still be flung, so it isn't over.
    state = "playing";
    say("No balls left, but you can still drag a picture onto the letters.", 60);
    return;
  }
  state = "lost";
  clearTimeout(sayTimer);
  ui.note.textContent = `Out of throws. ${plural(world.standing, "letter")} still standing.`;
  ui.skip.textContent = `Skip to ${LEVELS[(at + 1) % LEVELS.length].name}`;
  ui.choice.hidden = false;
  ui.status.textContent = ui.note.textContent;
}

/* ---------- throwing ---------- */

const canThrow = () => state === "playing" && !drag && (free || left() > 0) && sinceThrow <= 0;
const speedNow = () => SPEED_MIN + (SPEED_MAX - SPEED_MIN) * (holding ? holding.power : 0.35);
const canGrab = (thing) =>
  Boolean(thing) &&
  thing.body.isDynamic() &&
  (free || (thing.kind === "picture" && (state === "playing" || state === "watching")));

function hold() {
  wake();
  if (canThrow()) holding = { power: 0 };
}

/** One throw is spent, by ball or by picture. */
function spend() {
  inOne = 0;
  if (free) return;
  used += 1;
  if (left() <= 0) {
    state = "watching";
    sinceThrow = 0;
  }
  paintThrows();
}

function release() {
  if (!holding) return;
  const target = scene.pick(pointer.x, pointer.y);
  world.throwBall(start, aim(start, target, speedNow()), big ? BIG_BALL : BALL_RADIUS);
  if (world.balls.length > MOST_BALLS) world.remove(world.balls.shift());
  holding = null;
  big = false;
  sinceThrow = free ? 0.15 : 0.45; // a short wait before the next ball
  spend();
  learn("throw");
}

/* ---------- picking things up, and looking around ---------- */

function pickUp(thing) {
  holding = null;
  drag = "hold";
  if (thing.kind === "ball") world.balls = world.balls.filter((ball) => ball !== thing);
  world.grab(thing);
  carry();
}

function carry() {
  if (world.held) Object.assign(world.held, { to: scene.holdPoint(pointer.x, pointer.y), turn: scene.angle });
}

function putDown(throwIt) {
  drag = null;
  if (!world.held) return;
  world.letGo(throwIt ? scene.pick(pointer.x, pointer.y) : null, FLING);
  if (!throwIt) return;
  spend();
  learn("fling");
}

function look(dx, dy) {
  swinging = false;
  scene.angle -= dx * 0.0055;
  scene.lift += dy * 0.004;
  dirty = true;
}

function zoomBy(factor) {
  scene.zoom = Math.max(0.6, Math.min(3, scene.zoom * factor));
  dirty = true;
}

/* ---------- mouse and touch ----------
   Press and hold to throw. Move while pressing, and what you pressed decides:
   a picture is picked up, empty ground turns the view, a letter keeps the aim. */

const fingers = new Map();
const spread = () => {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
};
let pinch = null;

ui.canvas.addEventListener("pointerdown", (event) => {
  if (!scene) return;
  const here = { x: event.clientX, y: event.clientY };
  fingers.set(event.pointerId, here);
  try {
    ui.canvas.setPointerCapture(event.pointerId);
  } catch {
    // the pointer is already gone
  }
  dirty = true;
  if (fingers.size === 2) {
    holding = null;
    press = null;
    putDown(false);
    drag = "pinch";
    pinch = spread();
    pointer.on = false;
    return;
  }
  if (fingers.size > 2) return;
  pointer = { ...here, on: true };
  if (event.button !== 0) {
    drag = "look";
    return;
  }
  press = { ...here, thing: scene.thingAt(here.x, here.y) };
  hold();
});

ui.canvas.addEventListener("pointermove", (event) => {
  if (!scene) return;
  const here = { x: event.clientX, y: event.clientY };
  const before = fingers.get(event.pointerId);
  if (before) fingers.set(event.pointerId, here);
  dirty = true;
  if (drag === "pinch") {
    if (fingers.size < 2) return;
    const now = spread();
    look(now.x - pinch.x, now.y - pinch.y);
    zoomBy(now.wide / pinch.wide);
    pinch = now;
    learn("look");
    return;
  }
  if (!event.isPrimary) return;
  pointer = { ...here, on: event.pointerType === "mouse" || Boolean(before) };
  if (drag === "look" && before) {
    look(here.x - before.x, here.y - before.y);
    learn("look");
    return;
  }
  if (press && !drag && Math.hypot(here.x - press.x, here.y - press.y) > DRAG) {
    const { thing } = press;
    press = null;
    if (canGrab(thing)) pickUp(thing);
    else if (!thing || !thing.body.isDynamic()) {
      holding = null;
      drag = "look";
    }
  }
  if (drag === "hold") carry();
});

function lift(event, cancelled) {
  if (!fingers.delete(event.pointerId)) return;
  dirty = true;
  if (drag === "pinch") {
    if (!fingers.size) drag = null;
    return;
  }
  if (cancelled) holding = null;
  if (drag === "hold") putDown(!cancelled);
  else if (drag === "look") drag = null;
  else release();
  press = null;
  if (event.pointerType !== "mouse") pointer.on = false;
}
ui.canvas.addEventListener("pointerup", (event) => lift(event, false));
ui.canvas.addEventListener("pointercancel", (event) => lift(event, true));
ui.canvas.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse" && !fingers.size) pointer.on = false;
  dirty = true;
});
ui.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
ui.canvas.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    if (!scene) return;
    zoomBy(Math.exp(-event.deltaY * (event.deltaMode ? 0.03 : 0.0012)));
    learn("look");
  },
  { passive: false }
);

const AIM_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

addEventListener("keydown", (event) => {
  if (!scene || event.ctrlKey || event.metaKey || event.altKey) return;
  const onControl = event.target.closest?.("a, button");
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key in AIM_KEYS && !ui.field.contains(event.target)) {
    event.preventDefault();
    if (!pointer.on) pointer = { x: innerWidth / 2, y: innerHeight * 0.45, on: true };
    keys.add(key);
  } else if ("adws+=-".includes(key)) {
    keys.add(key);
  } else if (key === " " && !onControl) {
    event.preventDefault();
    if (event.repeat || state === "won") return;
    if (!pointer.on) pointer = { x: innerWidth / 2, y: innerHeight * 0.45, on: true };
    hold();
  } else if (key === "r" && !event.repeat) {
    open(at);
  } else if (key === "Escape") {
    holding = null;
    putDown(false);
  }
});
addEventListener("keyup", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
  if (key === " " && holding) release();
});
addEventListener("blur", () => {
  keys.clear();
  walk = 0;
  holding = null;
});

document.querySelectorAll("[data-walk]").forEach((button) => {
  const way = Number(button.dataset.walk);
  const stop = () => {
    walk = 0;
  };
  button.addEventListener("pointerdown", () => {
    walk = way;
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel", "blur"]) button.addEventListener(type, stop);
  // From the keyboard each press is one short walk.
  button.addEventListener("click", (event) => {
    if (event.detail === 0) turnBy(way * 0.2);
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});

function turnBy(amount) {
  swinging = false;
  scene.angle += amount;
  dirty = true;
}

$(".restart-btn").addEventListener("click", () => scene && open(at));
const freeButton = $(".free-btn");
freeButton.addEventListener("click", () => {
  if (!scene) return;
  free = !free;
  freeButton.textContent = free ? "End free play" : "Free play";
  freeButton.setAttribute("aria-pressed", String(free));
  open(at);
});
$(".again-btn").addEventListener("click", () => open(at));
ui.skip.addEventListener("click", () => open(at + 1));
$(".next-btn").addEventListener("click", () => open(nextUp()));
addEventListener("hashchange", () => {
  const i = LEVELS.findIndex((l) => l.id === location.hash.slice(1));
  if (scene && i >= 0 && i !== at) open(i);
});

/* ---------- sound and theme ---------- */

const soundButton = $(".sound-btn");
let sound = saved("play-sound", true);
const paintSound = () => {
  soundButton.textContent = sound ? "Sound on" : "Sound off";
  soundButton.setAttribute("aria-pressed", String(sound));
  setSound(sound);
};
soundButton.addEventListener("click", () => {
  sound = !sound;
  save("play-sound", sound);
  paintSound();
  wake();
  knock(9, 0.4);
});
paintSound();

// The same switch, and the same saved choice, as the home page.
const root = document.documentElement;
root.classList.add("js", "theme-ready");
const themeButton = $(".theme-btn");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const themeNow = () => root.dataset.theme || (systemDark.matches ? "dark" : "light");
const paintTheme = () => {
  const dark = themeNow() === "dark";
  themeButton.textContent = dark ? "Light" : "Dark";
  themeButton.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
  $('meta[name="theme-color"]').setAttribute("content", dark ? "#121212" : "#F4F4F2");
  scene?.setTheme();
  dirty = true;
};
themeButton.addEventListener("click", () => {
  root.dataset.theme = themeNow() === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {
    // this visit only
  }
  paintTheme();
});
systemDark.addEventListener("change", paintTheme);
paintTheme();

/* ---------- the loop ---------- */

let last = 0;
let owed = 0;

/** Every picture gives the throw back, and the last one adds a big ball. */
function broke(pictures) {
  smash();
  if (!still.matches) scene.shake = 0.35;
  if (free || state === "won" || state === "lost") return;
  extra += pictures.length;
  if (!world.intact) {
    big = true;
    extra += 1;
  }
  if (state === "watching" && left() > 0) {
    state = "playing";
    sinceThrow = 0.3;
  }
  if (big) {
    say("Every picture is broken. Here is an extra ball, and it's a big one.", 5);
  } else {
    const { title } = pictures[0].shot;
    say(title ? `"${title}" is in pieces. You get the throw back.` : "You get the throw back.");
  }
  paintThrows();
}

function advance(dt) {
  // The last letter falls in slow motion.
  const slow = state === "won" && sinceWin < 0.9 && !level().linger && !still.matches ? 0.3 : 1;
  owed += dt * slow;
  while (owed >= STEP) {
    owed -= STEP;
    const { knocks, broken } = world.step();
    if (broken.length) broke(broken);
    knocks.sort((a, b) => b.force - a.force);
    for (const { thing, force } of knocks.slice(0, 3)) {
      knock(force, thing.kind === "ball" ? 0.9 : Math.min(1, (thing.height || thing.h || 1) / 3));
    }
  }

  world.letters.forEach((letter, i) => {
    if (letter.down && !shown[i]) {
      shown[i] = true;
      ui.name.children[i].classList.add("is-down");
      inOne += 1;
      if (inOne > 2 && !free) say(`${inOne} letters in one throw.`);
    }
  });

  if (!free && (state === "playing" || state === "watching") && !world.standing) win();
  if (state === "watching") {
    if (!world.held) sinceThrow += dt;
    if (sinceThrow > 7 || (sinceThrow > 2 && !world.busy)) lose();
  } else if (sinceThrow > 0) {
    sinceThrow -= dt;
  }
  if (state === "won") {
    const before = sinceWin;
    sinceWin += dt;
    const wait = level().linger || (still.matches ? 0.6 : 1.5);
    if (before < wait && sinceWin >= wait) openField();
  }
}

function steer(dt) {
  if (swinging) {
    scene.angle *= Math.exp(-dt * 3.2);
    if (Math.abs(scene.angle) < 0.002) {
      scene.angle = 0;
      swinging = false;
    }
    dirty = true;
  }
  const turning = walk + (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
  if (turning) turnBy(turning * dt * 0.9);
  const rising = (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0);
  if (rising) look(0, rising * dt * 160);
  const nearer = (keys.has("+") || keys.has("=") ? 1 : 0) - (keys.has("-") ? 1 : 0);
  if (nearer) zoomBy(Math.exp(nearer * dt * 1.2));
  if (scene.shake) {
    scene.shake = scene.shake < 0.01 ? 0 : scene.shake * Math.exp(-dt * 9);
    dirty = true;
  }

  for (const [key, [x, y]] of Object.entries(AIM_KEYS)) {
    if (!keys.has(key)) continue;
    pointer.x = Math.max(0, Math.min(innerWidth, pointer.x + x * dt * innerWidth * 0.32));
    pointer.y = Math.max(0, Math.min(innerHeight, pointer.y + y * dt * innerHeight * 0.45));
    dirty = true;
  }

  const goal = ui.field.classList.contains("is-on") ? 1 : 0;
  if (scene.aside !== goal) {
    scene.aside = still.matches || Math.abs(goal - scene.aside) < 0.002 ? goal : scene.aside + (goal - scene.aside) * (1 - Math.exp(-dt * 5));
    dirty = true;
  }
  if (holding) {
    holding.power = Math.min(1, holding.power + dt / CHARGE);
    dirty = true;
  }
}

function drawAim() {
  start = ballStart(scene.angle, scene.ballHeight());
  const armed = canThrow();
  scene.waiting.visible = armed;
  scene.waiting.position.copy(start);
  scene.waiting.scale.setScalar((big ? BIG_BALL / BALL_RADIUS : 1) * Math.min(1, 1 / scene.zoom));
  const { held } = world;
  const aiming = held || (armed && pointer.on);
  const from = held ? held.thing.now.p : start;
  scene.showArc(from, aiming ? aim(from, scene.pick(pointer.x, pointer.y), held ? FLING : speedNow()) : null, GRAVITY);
  const looking = drag === "look" || drag === "pinch";
  ui.reticle.classList.toggle("is-on", pointer.on && !looking && !ui.field.classList.contains("is-on"));
  const over = pointer.on && !drag && !holding && canGrab(scene.thingAt(pointer.x, pointer.y));
  ui.canvas.style.cursor = drag ? "grabbing" : over ? "grab" : "";
  ui.reticle.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
  ui.fill.style.strokeDashoffset = String(1 - (holding ? holding.power : 0));
}

const moving = () => Boolean(world.held) || world.movers.length > 0 || world.things.some((t) => t.body.isDynamic() && !t.body.isSleeping());

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  steer(dt);
  const waiting = sinceThrow > 0 || state === "watching" || state === "won";
  const live = moving();
  if (live || waiting) advance(dt);
  if (!live && !waiting && !dirty) return; // nothing changed: let the machine rest
  dirty = false;
  drawAim();
  scene.draw(owed / STEP);
}

addEventListener("resize", () => {
  scene?.resize();
  placeMark();
  dirty = true;
});

try {
  await Promise.all([ready(), document.fonts?.ready]);
  scene = new Scene(ui.canvas, () => {
    dirty = true;
  });
  scene.setTheme();
  open(Math.max(0, LEVELS.findIndex((l) => l.id === location.hash.slice(1))));
  requestAnimationFrame(frame);
  ui.cover.classList.add("is-off");
} catch (error) {
  console.error(error);
  const back = document.createElement("a");
  back.href = "../";
  back.textContent = "Back to the portfolio";
  $(".cover-text").replaceChildren("This game needs WebGL, and it is not available here. ", back);
}

// For tests: step and look at the game from the console.
export const debug = () => ({ scene, world, state, used, open });
