import { act, choices, newGame } from "../src/engine/game.ts";

const seed = Number(process.argv[2] ?? 1);
const steps = Number(process.argv[3] ?? 2000);
const gs = newGame({ seed, name: "Tonio", sex: "m", background: "scugnizzo", stand: "smooth_criminal" });
let h = seed;
const rnd = () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; };
for (let i = 0; i < steps && gs.mode.kind !== "end"; i++) {
  const list = choices(gs).filter((c) => !c.disabled);
  if (!list.length) { console.log("BLOQUÉ", gs.mode, gs.menu); break; }
  const c = list[Math.floor(rnd() * list.length)];
  const r = act(gs, c.id);
  if (!r.ok) { console.log("ERREUR", c.id, r.error); break; }
}
console.log("fin", gs.mode, "jour", gs.day, "phase", gs.phase, "actions", gs.stats.actions, "€", gs.player.money, "rang", gs.player.rank, gs.rep);
console.log(gs.log.slice(-15).map((l) => `[${l.kind}] ${l.who ? l.who + ": " : ""}${l.text}`).join("\n"));
