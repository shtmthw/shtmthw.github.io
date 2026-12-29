// Eight levels, one per featured project, in the order of the home page.
// Each one is built around what the project does.
import { line } from "./world.js";

// The same screenshots as the home page, from ../assets/shots.
const shot = (file, width, height, title) => ({ file, width, height, title });

const STEPS = [
  "script.md + plan.md",
  "validate, approve",
  "translate, scenes",
  "voice, render, assemble",
  "subtitles, verify, deliver",
  "final-video.mp4"
];

const BLADES = [
  shot("iris-clips", 1375, 868),
  shot("iris-phone-results", 486, 992),
  shot("iris-script", 1375, 868)
];

/** Pictures side by side on a shelf. `rise` lifts each stand a little more. */
function gallery(w, shots, { x = 0, y, z, height, gap = 0.35, rise = 0 }) {
  const widths = shots.map((s) => (height * s.width) / s.height);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (shots.length - 1);
  if (!rise) w.block(total + 0.5, y, 1, { x, z });
  let left = x - total / 2;
  shots.forEach((s, i) => {
    const middle = left + widths[i] / 2;
    const top = y + rise * i;
    if (rise) w.block(widths[i] + gap, top, 1, { x: middle, z });
    w.picture(s, height, { x: middle, y: top, z });
    left += widths[i] + gap;
  });
}

// `view` is where the camera looks (y), how high it stands, and the box that
// has to fit on screen.
export const LEVELS = [
  {
    id: "optine",
    name: "optine",
    what: "Terminal agent harness for hosted and local models that checks every command before it runs",
    hint: "One row, nothing hidden.",
    throws: 4,
    view: { y: 2.6, up: 4.8, wide: 10.5, tall: 6.6 },
    build(w) {
      gallery(
        w,
        [
          shot("optine-launcher", 1510, 964, "Launcher with the command palette"),
          shot("optine-session", 1518, 1331, "Fixing a failing test"),
          shot("optine-review-diff", 1518, 1331, "Secure Mode review of a staged change")
        ],
        { y: 3.3, z: -5, height: 2.7 }
      );
      const size = 2.7;
      for (const { char, x, width, drop } of line("optine", size)) {
        // Each letter has its own stand, so a "p" can hang below the line.
        w.block(width + 0.12, 0.9 + drop, 1.3, { x });
        w.letter(char, { x, y: 0.9 + drop, size });
      }
    }
  },
  {
    id: "jessdek",
    name: "jessDek",
    live: "https://jessdek.me",
    what: "Private chat app with post-quantum end-to-end encryption and a card deck for meeting people",
    hint: "A deck of cards. Hit it low.",
    throws: 2,
    view: { y: 3.5, up: 5.2, wide: 12, tall: 8.4 },
    build(w) {
      gallery(
        w,
        [
          shot("jessdek-card", 739, 1600, "The card studio"),
          shot("jessdek-discover", 1600, 1000, "The Discover deck"),
          shot("jessdek-chat", 1600, 1000, "A group chat with replies and reactions"),
          shot("jessdek-phone", 739, 1600, "A direct chat on a phone")
        ],
        { y: 5, z: -5, height: 2.8 }
      );
      const size = 2.6;
      const spots = line("jessDek", size, 0.16);
      const card = (width, height, depth, at) =>
        w.block(width, height, depth, { ...at, move: "dynamic", density: 0.45, look: "card" });
      const low = 1.45;
      const thin = 0.12;
      const left = spots[0].x - spots[0].width / 2;
      const right = spots.at(-1).x + spots.at(-1).width / 2;
      const bays = 4;
      const bay = (right - left) / bays;
      for (let i = 0; i <= bays; i++) card(thin, low, 1.2, { x: left + bay * i });
      for (let i = 0; i < bays; i++) card(bay - 0.03, thin, 1.3, { x: left + bay * (i + 0.5), y: low });
      for (const { char, x, width, drop } of spots) {
        const y = low + thin;
        const high = 1.15 + drop;
        const reach = Math.max(0.5, width * 0.72);
        card(thin, high, 1, { x: x - reach / 2, y });
        card(thin, high, 1, { x: x + reach / 2, y });
        card(width + 0.08, thin, 1.1, { x, y: y + high });
        w.letter(char, { x, y: y + high + thin, size, density: 0.8 });
      }
    }
  },
  {
    id: "ponnokhoj",
    name: "ponnoKhoj",
    what: "Price comparison for Bangladesh across local shops, online stores and evidence-backed AI estimates",
    hint: "Cheapest first. The high ones fall hardest.",
    throws: 6,
    view: { y: 3.7, up: 5.6, wide: 13.5, tall: 8.8 },
    build(w) {
      gallery(
        w,
        [
          shot("ponnokhoj-home", 1268, 900, "Search a product and pick a location"),
          shot("ponnokhoj-local", 1268, 1192, "Local shops, cheapest first"),
          shot("ponnokhoj-online-prices", 1268, 1309, "Online prices from five shops"),
          shot("ponnokhoj-ai", 1268, 1128, "AI estimate with cited evidence")
        ],
        { y: 2.6, z: -5, height: 2.7, rise: 1 }
      );
      const size = 2.5;
      line("ponnoKhoj", size, 0.1).forEach(({ char, x, width }, i) => {
        const high = 0.5 + i * 0.36;
        w.block(width + 0.04, high, 0.95, { x, move: "dynamic", density: 0.35 });
        w.letter(char, { x, y: high, size });
      });
    }
  },
  {
    id: "iris",
    name: "Iris",
    live: "https://iris.anon14none.dpdns.org/",
    what: "AI footage finder that turns a script into licence-checked, ready-cut clips, plus a lead finder",
    hint: "Wait for the shutter to open.",
    throws: 5,
    view: { y: 3.1, up: 5.2, wide: 10.5, tall: 6.8 },
    build(w) {
      [
        shot("iris-form", 1375, 868, "The request form and request list"),
        shot("iris-results", 1375, 868, "A finished request")
      ].forEach((s, i) => {
        const side = i ? 1 : -1;
        w.block(3.9, 1.1, 1, { x: side * 5.3, z: -2.6, turn: -side * 0.35 });
        w.picture(s, 2.3, { x: side * 5.3, y: 1.1, z: -2.6, turn: -side * 0.35 });
      });
      const size = 3.8;
      for (const { char, x, width } of line("Iris", size, 0.2)) {
        w.block(width + 0.2, 1.5, 1.4, { x });
        w.letter(char, { x, y: 1.5, size, depth: 0.6, density: 0.55 });
      }
      const shutter = w.shutter({ y: 5.7, z: 2.2, radius: 4.5, blades: 3, width: 1.7, shots: BLADES });
      w.mover((t) => {
        const angle = t * 0.9;
        shutter.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) });
      });
    }
  },
  {
    id: "automatioagentica",
    name: "AutomatioAgentica",
    what: "Agent-driven pipeline that turns a script into finished videos in English and Hindi",
    hint: "One push at the start does the rest.",
    throws: 2,
    linger: 4.5, // the big ones fall last, so give them time
    view: { y: 2, up: 8.6, wide: 13.5, tall: 10 },
    build(w) {
      // The word stands like dominoes. It starts facing the player, swings
      // out to the right, and straightens up again at the far end.
      const word = [..."AutomatioAgentica"];
      const gap = 0.88;
      let x = -4.6;
      let z = 5.6;
      word.forEach((char, i) => {
        const heading = 0.1 + 1.05 * Math.sin(Math.PI * (i / (word.length - 1)) ** 0.8);
        w.letter(char, { x, z, turn: -heading, size: 2.5, depth: 0.23 });
        x += Math.sin(heading) * gap;
        z -= Math.cos(heading) * gap;
      });
      // This project has no screenshots, so its six pipeline steps finish the
      // chain: each one is bigger than the one that knocks it over.
      z -= 0.15;
      STEPS.forEach((text, i) => {
        const high = 2.1 * 1.23 ** i;
        const wide = 2.8 + i * 0.7;
        w.picture({ step: i + 1, text, width: wide, height: high }, high, { x, z, depth: 0.24, stand: 0.24, tough: 9 });
        z -= high * 0.52;
      });
    }
  },
  {
    id: "eaternity",
    name: "eaternity",
    what: "Full food-ordering system: menu, Stripe checkout, order tracking and a kitchen admin page",
    hint: "The table never stops turning.",
    throws: 6,
    view: { y: 2.9, up: 7, wide: 11, tall: 8.6 },
    build(w) {
      const radius = 3.7;
      const speed = 0.32;
      const table = w.drum(radius + 0.75, 0.9, { move: "kinematic" });
      const menu = shot("eaternity-menu", 1600, 1000, "The menu, grouped by category");
      const cart = shot("eaternity-cart", 1600, 1000, "The cart with a running total");
      const admin = shot("eaternity-admin", 1600, 1000, "Admin orders");
      // One in the middle of the table, with the cart on its back.
      w.picture(menu, 2.5, { y: 0.9, back: cart });
      gallery(w, [cart, admin], { y: 3.6, z: -7, height: 2.9 });
      [..."eaternity"].forEach((char, i, all) => {
        const angle = (i / all.length) * Math.PI * 2 - 0.9;
        w.letter(char, { x: Math.sin(angle) * radius, y: 0.9, z: Math.cos(angle) * radius, turn: angle, size: 2.7 });
      });
      w.mover((t) => {
        const angle = -t * speed;
        table.body.setNextKinematicRotation({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) });
      });
    }
  },
  {
    id: "scriptcast",
    name: "Scriptcast",
    what: "One run turns a script into a voiceover, files it in Google Drive and sends the link",
    hint: "Start at the top and let it roll down.",
    throws: 6,
    view: { y: 3.7, up: 6.4, wide: 11.5, tall: 9.4 },
    build(w) {
      [
        shot("scriptcast-macos", 533, 614, "A finished run on macOS"),
        shot("scriptcast-linux", 680, 940, "The same run on Linux")
      ].forEach((s, i) => {
        const side = i ? 1 : -1;
        w.block(3, 2.2, 1, { x: side * 4.7, z: 0.4, turn: -side * 0.3 });
        w.picture(s, 3.3, { x: side * 4.7, y: 2.2, z: 0.4, turn: -side * 0.3 });
      });
      const size = 2.2;
      const rise = 1.5;
      const depth = 1.7;
      ["Sc", "ri", "pt", "ca", "st"].forEach((pair, i) => {
        const level = 4 - i;
        const high = 0.35 + level * rise;
        const z = 3.2 - level * depth;
        w.block(5.4, high, depth, { z });
        // The pairs step to the right as they come down.
        line(pair, size, 0.16).forEach(({ char, x }) => {
          w.letter(char, { x: x + (i - 2) * 0.55, y: high, z: z + 0.4, size });
        });
      });
    }
  },
  {
    id: "cart2heavy",
    name: "cart2heavy",
    what: "Self-hosted shop with customer, admin and logistics roles in one order pipeline",
    hint: "Aim ahead of the cart. The letters are heavy.",
    throws: 7,
    view: { y: 3.6, up: 5, wide: 14.5, tall: 8.6 },
    build(w) {
      gallery(
        w,
        [
          shot("cart2heavy-logistics", 1280, 800, "Logistics queue"),
          shot("cart2heavy-home", 1280, 800, "The storefront"),
          shot("cart2heavy-admin", 1280, 800, "Admin dashboard")
        ],
        { y: 5.2, z: -5, height: 2.7 }
      );
      const parts = [];
      const part = (width, height, depth, at) => {
        const block = w.block(width, height, depth, { ...at, move: "kinematic" });
        parts.push({ block, x: at.x ?? 0, y: (at.y ?? 0) + height / 2, z: at.z ?? 0 });
      };
      const wide = 7.9;
      part(wide, 0.3, 1.7, { y: 0.7 });
      part(wide, 0.18, 1.7, { y: 3.15 });
      for (const side of [-1, 1]) part(0.18, 2.15, 1.7, { x: side * (wide / 2 - 0.09), y: 1 });
      for (const side of [-1, 1]) for (const face of [-0.72, 0.72]) part(0.7, 0.7, 0.3, { x: side * 2.7, z: face, look: "wheel" });

      const load = (word, y, size) => {
        for (const { char, x } of line(word, size, 0.1)) {
          const letter = w.letter(char, { x, y, size, depth: 0.6, density: 1.3 });
          letter.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        }
      };
      load("cart2", 3.33, 2.5);
      load("heavy", 1, 2.5);

      w.mover((t) => {
        // Eases in from rest, then rolls from side to side.
        const x = Math.sin(t * 0.62) * 3.1 * Math.min(1, t / 3);
        for (const { block, x: px, y, z } of parts) block.body.setNextKinematicTranslation({ x: px + x, y, z });
      });
    }
  }
];
