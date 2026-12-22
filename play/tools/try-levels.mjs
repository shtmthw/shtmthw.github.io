// Plays every level without a screen, to check that each one stands still on
// its own and can be cleared with the throws it gives.
//   node play/tools/try-levels.mjs [tries] [level id]
import { LEVELS } from "../levels.js";
import { SPEED_MAX, SPEED_MIN, STEP, World, aim, ballStart, ready } from "../world.js";

const tries = Number(process.argv[2] || 40);
await ready();

const run = (world, seconds, stop = () => false) => {
  for (let t = 0; t < seconds && !stop(); t += STEP) world.step();
};

const only = process.argv[3];
for (const level of LEVELS) {
  if (only && level.id !== only) continue;
  const idle = new World(level);
  run(idle, 20);
  const fellAlone = idle.letters.filter((l) => l.down).map((l) => l.char).join("") || 0;
  const brokeAlone = idle.pictures.length - idle.intact;
  idle.free();

  const used = [];
  const left = [];
  let cost = 0;
  for (let k = 0; k < tries; k++) {
    const world = new World(level);
    run(world, 0.5 + Math.random() * 3);
    let n = 0;
    while (n < level.throws && world.standing) {
      // Aims at a letter that is still up, roughly as well as a person would.
      const up = world.letters.filter((l) => !l.down);
      const target = level.id === "automatioagentica" ? up[0] : up[Math.floor(Math.random() * up.length)];
      // Two letters side by side are worth one ball between them.
      const beside = up.find((l) => l !== target && Math.hypot(l.now.p.x - target.now.p.x, l.now.p.y - target.now.p.y, l.now.p.z - target.now.p.z) < 1.7);
      const lean = beside && level.id !== "automatioagentica" ? 0.5 : 0;
      const spread = 0.35;
      const speed = SPEED_MIN + (SPEED_MAX - SPEED_MIN) * (0.5 + Math.random() * 0.5);
      const p = target.now.p;
      const v = target.body.linvel();
      const at = {
        x: p.x + v.x * 0.5 + (lean ? (beside.now.p.x - p.x) * lean : 0) + (Math.random() - 0.5) * spread,
        y: p.y + target.height * (0.5 + Math.random() * 0.35),
        z: p.z + v.z * 0.5
      };
      const from = ballStart(0);
      world.throwBall(from, aim(from, at, speed));
      n++;
      const t0 = performance.now();
      run(world, 1.2);
      run(world, 4, () => !world.busy || !world.standing);
      cost = Math.max(cost, performance.now() - t0);
    }
    if (world.standing) left.push(world.standing);
    else used.push(n);
    world.free();
  }
  const mean = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : "none");
  console.log(
    `${level.name.padEnd(18)} falls alone: ${fellAlone}, ${brokeAlone} pictures  cleared ${used.length}/${tries}` +
      `  best ${used.length ? Math.min(...used) : "none"} of ${level.throws}  average ${mean(used)}  left when lost ${mean(left)}  slowest throw ${cost.toFixed(0)} ms`
  );
}
