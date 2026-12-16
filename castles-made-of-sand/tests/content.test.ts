// Le contenu se tient : tout ce qui est référencé existe.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import "../src/engine/game.ts";
import { GOALS } from "../src/engine/scene.ts";
import { EVENTS } from "../src/engine/events.ts";
import { JOBS } from "../src/engine/jobs.ts";
import { DISTRICT, DISTRICTS, placeDef } from "../src/content/districts.ts";
import { NPC, NPCS } from "../src/content/npcs.ts";
import { BUSINESSES } from "../src/content/businesses.ts";
import { RECRUITS, TRAITS } from "../src/content/recruits.ts";
import { PLAYABLE_STANDS, STAND } from "../src/content/stands.ts";
import { BACKGROUNDS, TASKS } from "../src/content/backgrounds.ts";
import { SECRET_TEXT } from "../src/engine/squad.ts";
import { SECRET_LABEL } from "../src/content/events.ts";
import { ENDING } from "../src/engine/endings.ts";
import { newGame } from "../src/engine/state.ts";

function sources(dir: string): string {
  let out = "";
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) out += sources(p);
    else if (f.name.endsWith(".ts")) out += readFileSync(p, "utf8") + "\n";
  }
  return out;
}
const SRC = sources(new URL("../src", import.meta.url).pathname);
const all = (re: RegExp) => [...new Set([...SRC.matchAll(re)].map((m) => m[1]))];

test("chaque objectif de scène référencé est enregistré", () => {
  const used = all(/goal: "([a-z_]+)"/g);
  assert.ok(used.length > 10);
  for (const g of used) assert.ok(GOALS[g], `objectif manquant : ${g}`);
});

test("chaque événement référencé est enregistré", () => {
  const used = [...all(/pushEvent\(gs2?, "([a-z_]+)"/g), ...all(/events\.push\(\{ id: "([a-z_]+)"/g)];
  assert.ok(used.length > 10);
  for (const e of used) assert.ok(EVENTS[e], `événement manquant : ${e}`);
});

test("chaque mission référencée existe et son donneur aussi", () => {
  for (const j of all(/createJob\(gs2?, "([a-z_]+)"/g)) assert.ok(JOBS[j], `mission manquante : ${j}`);
  for (const t of Object.values(JOBS)) assert.ok(NPC[t.giver], `donneur inconnu : ${t.giver}`);
});

test("chaque fin référencée existe", () => {
  for (const e of all(/endGame\(gs2?, "([a-z_]+)"/g)) assert.ok(ENDING[e], `fin manquante : ${e}`);
  for (const e of all(/deathEnding: "([a-z_]+)"/g)) assert.ok(ENDING[e], `fin manquante : ${e}`);
});

test("les quartiers sont reliés dans les deux sens", () => {
  for (const d of DISTRICTS) {
    for (const n of d.neighbors) {
      assert.ok(DISTRICT[n], `${d.id} → ${n} inconnu`);
      assert.ok(DISTRICT[n].neighbors.includes(d.id), `${d.id} → ${n} sans retour`);
    }
  }
  const ids = DISTRICTS.flatMap((d) => d.places.map((p) => p.id));
  assert.equal(new Set(ids).size, ids.length, "lieux en double");
});

test("les personnages ont des horaires et des lieux valides", () => {
  for (const n of NPCS) {
    assert.equal(n.schedule.length, 4, n.id);
    for (const d of n.schedule) if (d) assert.ok(DISTRICT[d], `${n.id} : quartier ${d}`);
    if (n.place) assert.ok(placeDef(n.place), `${n.id} : lieu ${n.place}`);
    if (n.stand) assert.ok(STAND[n.stand], `${n.id} : Stand ${n.stand}`);
  }
});

test("commerces, recrues, Stands, origines, tâches", () => {
  for (const b of BUSINESSES) {
    assert.ok(DISTRICT[b.district], b.id);
    assert.ok(b.price > 0 && b.base > 0, b.id);
  }
  const traits = new Set(TRAITS.map((t) => t.id));
  for (const r of RECRUITS) {
    assert.ok(DISTRICT[r.district], r.id);
    for (const t of r.traits) assert.ok(traits.has(t), `${r.id} : trait ${t}`);
    if (r.stand) assert.ok(STAND[r.stand], `${r.id} : Stand ${r.stand}`);
  }
  assert.equal(PLAYABLE_STANDS.length, 4);
  for (const s of PLAYABLE_STANDS) assert.equal(new Set(s.abilities.map((a) => a.id)).size, s.abilities.length, s.id);
  assert.ok(BACKGROUNDS.length >= 5);
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
});

test("chaque secret a un texte et un nom", () => {
  const gs = newGame({ seed: 1, name: "T", sex: "m", background: "scugnizzo", stand: "smooth_criminal" });
  for (const id of Object.keys(gs.secrets)) {
    assert.ok(SECRET_TEXT[id], `texte : ${id}`);
    assert.ok(SECRET_LABEL[id], `nom : ${id}`);
  }
});

test("organigramme : chaque source et chaque personnage existent, et rien d'inconnu n'est montré", async () => {
  const { ORG, ORG_TEAMS } = await import("../src/content/org.ts");
  const { NPC } = await import("../src/content/npcs.ts");
  const { BACKGROUNDS } = await import("../src/content/backgrounds.ts");
  const { TRAITS } = await import("../src/content/recruits.ts");
  const { BRANCHES } = await import("../src/content/branches.ts");
  const { orgTree } = await import("../src/engine/view.ts");
  const tags = new Set(["*", "passione", "civili", ...Object.keys(NPC), ...BACKGROUNDS.map((b) => b.id), ...TRAITS.map((t) => t.id)]);
  for (const e of ORG) {
    assert.ok(ORG_TEAMS.some((t) => t.id === e.team), `équipe : ${e.team}`);
    if (e.npc) assert.ok(NPC[e.npc], `personnage : ${e.npc}`);
    for (const t of e.told) assert.ok(tags.has(t), `source inconnue pour ${e.id} : ${t}`);
  }
  for (const b of BRANCHES) {
    const gs = newGame({ seed: 3, name: "T", sex: "f", background: "studente", stand: "every_breath", branch: b.id });
    const names = JSON.stringify(orgTree(gs));
    assert.ok(names.includes("Giorno Giovanna"), "tout le monde connaît le Boss");
    assert.ok(names.includes("(toi)"), `le joueur figure dans son équipe (${b.id})`);
    assert.ok(!names.includes("Carne"), "un inconnu n'apparaît pas");
  }
});
