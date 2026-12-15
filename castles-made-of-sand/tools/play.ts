// Jouer dans le terminal : node tools/play.ts [graine]
// Chiffre = action · c = carnet · s = sauver (cms-save.json) · l = charger · q = quitter
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { act, load, newGame, options, save } from "../src/engine/game.ts";
import type { GameState } from "../src/engine/types.ts";
import * as V from "../src/engine/view.ts";

const FILE = "cms-save.json";
const arg = process.argv[2];
let gs: GameState = newGame({ seed: arg ? (/^\d+$/.test(arg) ? Number(arg) : arg) : undefined, name: "Tonio", sex: "m", background: "scugnizzo", stand: "smooth_criminal" });
let seen = 0;
const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();

function show(): void {
  for (const e of gs.log.slice(seen)) {
    const who = e.kind === "say" ? `${e.who} : ` : "";
    const mark = e.kind === "title" || e.kind === "beat" ? "\n## " : e.kind === "narr" || e.kind === "say" ? "" : "  · ";
    console.log(`${mark}${who}${e.text}`);
  }
  seen = gs.log.length;
  const sc = V.sceneLines(gs);
  if (sc) console.log(`\n[${sc.title} — ${sc.place}]\n${sc.actors.map((a) => `  ${a}`).join("\n")}${sc.intents.length ? `\n  ${sc.intents.join("\n  ")}` : ""}`);
  console.log(`\n${V.statusLine(gs)}`);
}

function menu(): string[] {
  const ids: string[] = [];
  let group = "";
  for (const o of options(gs)) {
    if (o.group !== group) console.log(`— ${(group = o.group)}`);
    if (o.disabled) {
      console.log(`     ${o.label} (${o.disabled})`);
      continue;
    }
    ids.push(o.id);
    const meta = [o.chance !== undefined ? `${o.chance} %` : "", o.risk ?? "", o.hint ?? ""].filter(Boolean).join(" · ");
    console.log(`  ${String(ids.length).padStart(2)}. ${o.label}${meta ? `  (${meta})` : ""}`);
  }
  return ids;
}

for (;;) {
  show();
  if (gs.mode.kind === "end") {
    const end = V.endingInfo(gs);
    console.log(`\n=== ${end?.title} ===\n${V.summaryLines(gs).join("\n")}`);
    break;
  }
  const ids = menu();
  process.stdout.write("> ");
  const next = await lines.next();
  if (next.done) break;
  const a = String(next.value).trim();
  if (a === "q") break;
  if (a === "c") {
    console.log([...V.repLines(gs).map((r) => `${r.name} ${r.value}`), ...V.threatLines(gs), ...V.squadLines(gs), ...V.jobLines(gs)].join("\n"));
    continue;
  }
  if (a === "s") {
    writeFileSync(FILE, save(gs));
    console.log(`Sauvé dans ${FILE}.`);
    continue;
  }
  if (a === "l") {
    gs = load(readFileSync(FILE, "utf8"));
    seen = Math.max(0, gs.log.length - 20);
    continue;
  }
  const id = ids[Number(a) - 1];
  if (!id) continue;
  const r = act(gs, id);
  if (!r.ok) console.log(`! ${r.error}`);
}
rl.close();
