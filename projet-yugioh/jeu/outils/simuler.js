// Parties bot contre bot pour mesurer la terminaison, les durées et les erreurs.
// Usage : node outils/simuler.js [parties par sens] [graine de départ]
import { creerDuel, joueurQuiDecide, jouer } from '../moteur/moteur.js';
import { choisir } from '../moteur/bot.js';

const N = Number(process.argv[2] || 4), G0 = Number(process.argv[3] || 1);
const sens = [['KIRYU', 'CROW'], ['CROW', 'KIRYU'], ['KIRYU', 'KIRYU'], ['CROW', 'CROW']];
const res = [];
const usage = {};
for (const persos of sens) for (let g = 0; g < N; g++) {
  const graine = G0 + g, premier = g % 2;
  const t0 = Date.now();
  let s, erreur = null, decisions = 0;
  try {
    s = creerDuel({ persos, bots: [true, true], premier, graine });
    while (!s.fin && decisions < 6000) { const k = joueurQuiDecide(s); jouer(s, choisir(s, k)); decisions++; }
  } catch (e) { erreur = e.stack.split('\n').slice(0, 3).join(' | '); }
  const r = { persos: persos.join('-'), graine, premier, tours: s?.tour, fin: s?.fin ? (s.fin.egalite ? 'égalité' : s.j[s.fin.gagnant].perso + (s.fin.gagnant === 0 ? '(J1)' : '(J2)')) : 'non terminé',
    cause: s?.fin?.cause, lp: s ? s.j.map((j) => j.lp).join('/') : '', zero: s ? s.j.map((j) => (j.zero ? j.zero.horloge : '-')).join('/') : '', decisions, ms: Date.now() - t0, erreur };
  res.push(r);
  if (s) for (const [ref, u] of Object.entries(s.usage)) for (const [q, n] of Object.entries(u)) { usage[ref] = usage[ref] || {}; usage[ref][q] = (usage[ref][q] || 0) + n; }
  if (!process.env.QUIET) console.log(JSON.stringify(r));
}
const parSens = {};
for (const r of res) { const p = (parSens[r.persos] = parSens[r.persos] || { parties: 0, J1: 0, J2: 0, egalite: 0, tours: [] }); p.parties++; p.tours.push(r.tours); if (r.fin === 'égalité') p.egalite++; else if (r.fin.includes('(J1)')) p.J1++; else if (r.fin.includes('(J2)')) p.J2++; }
console.log('\nRésultats par sens (J1 contre J2) :');
for (const [k, p] of Object.entries(parSens)) console.log(`  ${k} : ${p.parties} parties, J1 ${p.J1}, J2 ${p.J2}, égalités ${p.egalite}, tours médians ${p.tours.sort((a, b) => a - b)[Math.floor(p.tours.length / 2)]}, max ${Math.max(...p.tours)}`);
console.log('\nUtilisation des effets (toutes parties) :');
for (const ref of Object.keys(usage).sort()) console.log(`  ${ref} ${JSON.stringify(usage[ref])}`);
if (process.env.JSON_OUT) (await import('node:fs')).writeFileSync(process.env.JSON_OUT, JSON.stringify({ res, usage, parSens }, null, 1));
const err = res.filter((r) => r.erreur || r.fin === 'non terminé');
console.log(`\n${res.length} parties, ${err.length} en erreur ou non terminées.`);
process.exit(err.length ? 1 : 0);
