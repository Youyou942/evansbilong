// Des parties entières jouées par des bots de styles différents : rien ne casse.
import assert from "node:assert/strict";
import { test } from "node:test";
import { playGame, STYLES } from "../src/sim/bots.ts";

for (const style of Object.keys(STYLES)) {
  test(`bots « ${style} » : aucune erreur, aucun blocage`, () => {
    for (let s = 1; s <= 6; s++) {
      const r = playGame(s * 104729, style, 8000, 5);
      assert.equal(r.crash, undefined, `seed ${r.seed} : ${r.crash}`);
      assert.deepEqual(r.errors, [], `seed ${r.seed} : ${r.errors.slice(0, 3).join(" | ")} — ${r.lastActions.join(" ")}`);
      assert.notEqual(r.ending, "en cours", `seed ${r.seed} : partie inachevée au jour ${r.day}`);
    }
  });
}

test("plusieurs fins différentes arrivent", () => {
  const seen = new Set<string>();
  for (const style of Object.keys(STYLES)) for (let s = 1; s <= 8; s++) seen.add(playGame(s * 7919, style, 8000, 0).ending);
  for (const e of ["soldato", "esecuzione", "esilio"]) assert.ok(seen.has(e), `fin jamais vue : ${e} (vues : ${[...seen].join(", ")})`);
});
