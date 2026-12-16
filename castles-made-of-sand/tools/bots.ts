// Rapport des bots : node tools/bots.ts [parties par style] [styles séparés par des virgules]
import { playGame, STYLES, type RunResult } from "../src/sim/bots.ts";

const n = Number(process.argv[2] ?? 40);
const styles = (process.argv[3] ?? Object.keys(STYLES).join(",")).split(",");
const all: RunResult[] = [];
const t0 = Date.now();
for (const st of styles) {
  const rs: RunResult[] = [];
  for (let s = 1; s <= n; s++) rs.push(playGame(s * 7919, st));
  all.push(...rs);
  const endings: Record<string, number> = {};
  for (const r of rs) endings[r.ending] = (endings[r.ending] ?? 0) + 1;
  const avg = (f: (r: RunResult) => number) => Math.round(rs.reduce((a, r) => a + f(r), 0) / rs.length);
  console.log(`\n== ${st} (${rs.length} parties)`);
  console.log("fins :", Object.entries(endings).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
  console.log(`jour moyen ${avg((r) => r.day)} · actions ${avg((r) => r.actions)} · rang ${(rs.reduce((a, r) => a + r.rank, 0) / rs.length).toFixed(2)} · argent ${avg((r) => r.money)} · bande ${avg((r) => r.members)} · commerces ${avg((r) => r.businesses)} · actes ${avg((r) => r.deeds)}`);
  const fugo: Record<string, number> = {};
  for (const r of rs) fugo[r.fugo] = (fugo[r.fugo] ?? 0) + 1;
  console.log("Fugo :", JSON.stringify(fugo));
  const bad = rs.filter((r) => r.errors.length || r.crash);
  for (const r of bad.slice(0, 4)) {
    console.log(`  ! seed ${r.seed} : ${r.crash ?? r.errors.slice(0, 3).join(" | ")}`);
    console.log(`    dernières actions : ${r.lastActions.join(" ")}`);
  }
  if (bad.length) console.log(`  ${bad.length} partie(s) avec problème`);
}
console.log("\n== par branche");
for (const b of [...new Set(all.map((r) => r.branch))]) {
  const rs = all.filter((r) => r.branch === b);
  const endings: Record<string, number> = {};
  for (const r of rs) endings[r.ending] = (endings[r.ending] ?? 0) + 1;
  const avg = (f: (r: RunResult) => number) => Math.round(rs.reduce((a, r) => a + f(r), 0) / rs.length);
  console.log(`${b} (${rs.length}) : ${Object.entries(endings).sort((a, x) => x[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · ")} · jour ${avg((r) => r.day)} · rang ${(rs.reduce((a, r) => a + r.rank, 0) / rs.length).toFixed(2)} · argent ${avg((r) => r.money)}`);
}
const seen = new Set(all.map((r) => r.ending));
console.log(`\nfins vues : ${[...seen].join(", ")}`);
const ev = new Set(all.flatMap((r) => r.events));
console.log(`événements vus : ${[...ev].sort().join(", ")}`);
console.log(`temps : ${((Date.now() - t0) / 1000).toFixed(1)} s`);
