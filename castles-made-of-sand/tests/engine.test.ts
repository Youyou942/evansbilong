// Le moteur : hasard reproductible, sauvegarde, règles de réputation, combats.
import assert from "node:assert/strict";
import { test } from "node:test";
import { act, choices, load, newGame, save } from "../src/engine/game.ts";
import { chance, rollPct } from "../src/engine/rng.ts";
import { addRep } from "../src/engine/rep.ts";
import { commitDeed, spreadRumors } from "../src/engine/deeds.ts";
import { startScene, thug } from "../src/engine/scene.ts";
import { streetPlace } from "../src/engine/world.ts";
import { chooseFor, makeRnd, STYLES } from "../src/sim/bots.ts";
import type { GameState } from "../src/engine/types.ts";

const setup = { seed: 42, name: "Tonio", sex: "m" as const, background: "scugnizzo", stand: "smooth_criminal" };

function playScript(gs: GameState, n: number, seed: number): string[] {
  const rnd = makeRnd(seed);
  const ids: string[] = [];
  for (let i = 0; i < n && gs.mode.kind !== "end"; i++) {
    const list = choices(gs).filter((c) => !c.disabled);
    const c = chooseFor(gs, list, STYLES.onesto, rnd);
    ids.push(c.id);
    assert.ok(act(gs, c.id).ok, c.id);
  }
  return ids;
}

function replay(gs: GameState, ids: string[]): void {
  for (const id of ids) {
    if (gs.mode.kind === "end") break;
    const r = act(gs, id);
    assert.ok(r.ok, `${id} : ${r.error}`);
  }
}

test("le hasard est borné", () => {
  const h = { rng: 7 };
  for (let i = 0; i < 2000; i++) {
    const r = rollPct(h, 50);
    assert.ok(r.roll >= 1 && r.roll <= 100);
  }
  assert.equal(chance(h, 0), false);
  assert.equal(chance(h, 1), true);
});

test("même graine, mêmes choix : même partie", () => {
  const a = newGame(setup);
  const ids = playScript(a, 400, 9);
  const b = newGame(setup);
  replay(b, ids);
  assert.equal(save(a), save(b));
});

test("une sauvegarde reprend exactement là où on l'a laissée", () => {
  const a = newGame(setup);
  const first = playScript(a, 150, 3);
  const snapshot = save(a);
  const then = playScript(a, 150, 4);
  const b = load(snapshot);
  replay(b, then);
  assert.equal(save(a), save(b));
  void first;
});

test("la réputation reste dans ses bornes", () => {
  const gs = newGame(setup);
  addRep(gs, "rispetto", 500, "", true);
  addRep(gs, "onore", -500, "", true);
  assert.equal(gs.rep.rispetto, 100);
  assert.equal(gs.rep.onore, -100);
});

test("tuer un innocent viole le code et pèse lourd", () => {
  const gs = newGame(setup);
  const before = gs.rep.onore;
  const d = commitDeed(gs, { kind: "omicidio", text: "tué un passant", victimType: "civile", witnesses: ["c:quartieri"] });
  assert.equal(d.rule, "innocenti");
  assert.ok(d.severity >= 4);
  assert.ok(gs.rep.onore <= before - 20);
});

test("une rumeur finit par se répandre", () => {
  const gs = newGame(setup);
  const d = commitDeed(gs, { kind: "pestaggio", text: "tabassé un docker", victimType: "criminale", witnesses: ["ciro", "gigi", "c:toledo"], district: "toledo" });
  for (let i = 0; i < 6; i++) spreadRumors(gs);
  assert.ok(d.knownBy.length > 3, `seulement ${d.knownBy.join(", ")}`);
});

test("contre des voyous qui ne veulent pas tuer, on tombe sans mourir", () => {
  const gs = newGame(setup);
  for (let k = 0; k < 20; k++) {
    gs.player.ferite = 0;
    gs.mode = { kind: "city" };
    gs.scene = null;
    gs.events = [];
    startScene(gs, {
      kind: "fight", title: "test", place: streetPlace(gs, "quartieri"), goal: "sfida", allies: false,
      actors: [thug("A", "m", 5, 3, { lethal: false }), thug("B", "m", 5, 3, { lethal: false }), thug("C", "m", 5, 3, { lethal: false, armed: "coltello" })],
    });
    for (let i = 0; i < 60 && gs.scene; i++) {
      const g = choices(gs).find((c) => c.id === "sc:guard") ?? choices(gs).find((c) => !c.disabled)!;
      act(gs, g.id);
    }
    assert.notEqual(gs.mode.kind, "end", "mort contre des voyous non létaux");
  }
});

test("il y a toujours quelque chose à faire, et jamais deux fois la même option", () => {
  const gs = newGame(setup);
  const rnd = makeRnd(5);
  for (let i = 0; i < 1500 && gs.mode.kind !== "end"; i++) {
    const list = choices(gs);
    const ids = list.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, `doublon dans ${gs.mode.kind}`);
    const ok = list.filter((c) => !c.disabled);
    assert.ok(ok.length > 0, `aucune option en mode ${gs.mode.kind}`);
    act(gs, chooseFor(gs, ok, STYLES.caso, rnd).id);
  }
});
