// The rules, the controls and the text around the scene.
import { LEVELS } from "./levels.js";
import { GRAVITY, SPEED_MAX, SPEED_MIN, STEP, World, aim, ballStart, ready } from "./world.js";
import { knock, setSound, wake } from "./sound.js";
import { Scene } from "./scene.js";

const $ = (selector) => document.querySelector(selector);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const CHARGE = 0.85; // seconds of holding for a full-strength throw
const WALK_LIMIT = 1.35; // about 77 degrees to either side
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
let shown = []; // which letters are marked as down in the name
let sinceThrow = 0;
let sinceWin = 0;
let holding = null; // { power } while a throw is being charged
let pointer = { x: 0, y: 0, on: false };
let walk = 0;
let start = ballStart(0);
let dirty = true;
const keys = new Set();

const level = () => LEVELS[at];

/* ---------- levels ---------- */

function open(next) {
  at = (next + LEVELS.length) % LEVELS.length;
  world?.free();
  world = new World(level());
  scene.load(world);
  state = "playing";
  used = 0;
  sinceThrow = 0;
  sinceWin = 0;
  holding = null;
  walk = 0;
  scene.angle = still.matches ? 0 : -0.35; // swings round to the front
  swinging = true;

  const { name, what, hint, id } = level();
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
  ui.note.textContent = at === 0 && !best.optine ? "Point at a letter, hold, and let go to throw. Longer is harder." : hint;
  ui.choice.hidden = true;
  closeField();
  paintThrows();
  paintIndex();
  if (location.hash.slice(1) !== id) history.replaceState(null, "", `#${id}`);
  dirty = true;
}

let swinging = false;

function paintThrows() {
  const left = level().throws - used;
  ui.throwsText.textContent = `${plural(left, "throw")} left`;
  ui.throwsBars.replaceChildren(
    ...Array.from({ length: level().throws }, (_, i) => {
      const bar = document.createElement("i");
      bar.classList.toggle("is-left", i < left);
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
  state = "lost";
  ui.note.textContent = `Out of throws. ${plural(world.standing, "letter")} still standing.`;
  ui.skip.textContent = `Skip to ${LEVELS[(at + 1) % LEVELS.length].name}`;
  ui.choice.hidden = false;
  ui.status.textContent = ui.note.textContent;
}

/* ---------- throwing ---------- */

const canThrow = () => state === "playing" && used < level().throws && sinceThrow <= 0;
const speedNow = () => SPEED_MIN + (SPEED_MAX - SPEED_MIN) * (holding ? holding.power : 0.35);

function hold() {
  wake();
  if (canThrow()) holding = { power: 0 };
}

function release() {
  if (!holding) return;
  const target = scene.pick(pointer.x, pointer.y);
  world.throwBall(start, aim(start, target, speedNow()));
  holding = null;
  used += 1;
  sinceThrow = 0.45; // a short wait before the next ball
  if (used === level().throws) {
    state = "watching";
    sinceThrow = 0;
  }
  if (at === 0) ui.note.textContent = level().hint;
  paintThrows();
}

ui.canvas.addEventListener("pointermove", (event) => {
  if (!event.isPrimary) return;
  pointer = { x: event.clientX, y: event.clientY, on: event.pointerType === "mouse" || Boolean(holding) };
  dirty = true;
});
ui.canvas.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || !scene) return;
  pointer = { x: event.clientX, y: event.clientY, on: true };
  try {
    ui.canvas.setPointerCapture(event.pointerId);
  } catch {
    // the pointer is already gone
  }
  hold();
});
ui.canvas.addEventListener("pointerup", (event) => {
  if (!event.isPrimary) return;
  release();
  if (event.pointerType !== "mouse") pointer.on = false;
  dirty = true;
});
ui.canvas.addEventListener("pointercancel", () => {
  holding = null;
  pointer.on = false;
  dirty = true;
});
ui.canvas.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse" && !holding) pointer.on = false;
  dirty = true;
});
ui.canvas.addEventListener("contextmenu", (event) => event.preventDefault());

const AIM_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

addEventListener("keydown", (event) => {
  if (!scene || event.ctrlKey || event.metaKey || event.altKey) return;
  const onControl = event.target.closest?.("a, button");
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key in AIM_KEYS && !ui.field.contains(event.target)) {
    event.preventDefault();
    if (!pointer.on) pointer = { x: innerWidth / 2, y: innerHeight * 0.45, on: true };
    keys.add(key);
  } else if (key === "a" || key === "d") {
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
  scene.angle = Math.max(-WALK_LIMIT, Math.min(WALK_LIMIT, scene.angle + amount));
  dirty = true;
}

$(".restart-btn").addEventListener("click", () => scene && open(at));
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

function advance(dt) {
  // The last letter falls in slow motion.
  const slow = state === "won" && sinceWin < 0.9 && !still.matches ? 0.3 : 1;
  owed += dt * slow;
  while (owed >= STEP) {
    owed -= STEP;
    const knocks = world.step();
    knocks.sort((a, b) => b.force - a.force);
    for (const { thing, force } of knocks.slice(0, 3)) {
      knock(force, thing.kind === "ball" ? 0.9 : Math.min(1, (thing.height || thing.h || 1) / 3));
    }
  }

  world.letters.forEach((letter, i) => {
    if (letter.down && !shown[i]) {
      shown[i] = true;
      ui.name.children[i].classList.add("is-down");
    }
  });

  if ((state === "playing" || state === "watching") && !world.standing) win();
  if (state === "watching") {
    sinceThrow += dt;
    if (sinceThrow > 7 || (sinceThrow > 2 && !world.busy)) lose();
  } else if (sinceThrow > 0) {
    sinceThrow -= dt;
  }
  if (state === "won") {
    const before = sinceWin;
    sinceWin += dt;
    const wait = still.matches ? 0.6 : 1.5;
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
  const aiming = armed && pointer.on;
  scene.showArc(start, aiming ? aim(start, scene.pick(pointer.x, pointer.y), speedNow()) : null, GRAVITY);
  ui.reticle.classList.toggle("is-on", pointer.on && !ui.field.classList.contains("is-on"));
  ui.reticle.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
  ui.fill.style.strokeDashoffset = String(1 - (holding ? holding.power : 0));
}

const moving = () => world.movers.length > 0 || world.things.some((t) => t.body.isDynamic() && !t.body.isSleeping());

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
  scene = new Scene(ui.canvas);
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
