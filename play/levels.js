// Eight levels, one per featured project, in the order of the home page.
// Each one is built around what the project does.
import { line } from "./world.js";

// `view` is where the camera looks (y), how high it stands, and the box that
// has to fit on screen.
export const LEVELS = [
  {
    id: "optine",
    name: "optine",
    what: "Agent harness for the terminal",
    hint: "One row, nothing hidden.",
    throws: 4,
    view: { y: 1.4, up: 4.2, wide: 9.5, tall: 5 },
    build(w) {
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
    what: "Self-hosted social app",
    hint: "A deck of cards. Hit it low.",
    throws: 2,
    view: { y: 2.2, up: 4.6, wide: 11.5, tall: 6.5 },
    build(w) {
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
    what: "Price finder for Bangladesh",
    hint: "Cheapest first. The high ones fall hardest.",
    throws: 6,
    view: { y: 2.4, up: 4.8, wide: 13.5, tall: 7 },
    build(w) {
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
    what: "Footage finder and lead collector",
    hint: "Wait for the shutter to open.",
    throws: 5,
    view: { y: 3.1, up: 5.2, wide: 8.6, tall: 6.6 },
    build(w) {
      const size = 3.8;
      for (const { char, x, width } of line("Iris", size, 0.2)) {
        w.block(width + 0.2, 1.5, 1.4, { x });
        w.letter(char, { x, y: 1.5, size, depth: 0.6, density: 0.55 });
      }
      const shutter = w.shutter({ y: 5.7, z: 2.2, radius: 4.5, blades: 3, width: 1.5 });
      w.mover((t) => {
        const angle = t * 0.9;
        shutter.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) });
      });
    }
  },
  {
    id: "automatioagentica",
    name: "AutomatioAgentica",
    what: "Video production pipeline",
    hint: "One push at the start does the rest.",
    throws: 2,
    view: { y: 0.5, up: 8.5, wide: 12.5, tall: 7 },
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
    }
  },
  {
    id: "eaternity",
    name: "eaternity",
    what: "Food-ordering app",
    hint: "The table never stops turning.",
    throws: 6,
    view: { y: 1.5, up: 5.6, wide: 10.5, tall: 6 },
    build(w) {
      const radius = 3.7;
      const speed = 0.32;
      const table = w.drum(radius + 0.75, 0.9, { move: "kinematic" });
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
    what: "Script to voiceover, filed and sent",
    hint: "Start at the top and let it roll down.",
    throws: 6,
    view: { y: 3.7, up: 6.4, wide: 9, tall: 9.4 },
    build(w) {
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
    what: "Self-hosted shop",
    hint: "Aim ahead of the cart. The letters are heavy.",
    throws: 7,
    view: { y: 2.4, up: 4.4, wide: 14.5, tall: 7 },
    build(w) {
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
      load("heavy", 1, 2.5);
      load("cart2", 3.33, 2.5);

      w.mover((t) => {
        // Eases in from rest, then rolls from side to side.
        const x = Math.sin(t * 0.62) * 3.1 * Math.min(1, t / 3);
        for (const { block, x: px, y, z } of parts) block.body.setNextKinematicTranslation({ x: px + x, y, z });
      });
    }
  }
];
