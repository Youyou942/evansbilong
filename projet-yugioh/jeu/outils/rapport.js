// Génère le rapport des cartes à partir des essais automatiques (sortie TAP de node --test).
// Usage : node outils/rapport.js   → écrit moteur/rapport_cartes.js et RAPPORT_CARTES.md
// Une carte est « testée » quand au moins un essai légal ET un essai « condition manquante » la nommant ont réussi.
import { execFileSync } from 'node:child_process';
import { writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { CARTES, LISTES, HORS_LISTE } from '../moteur/cartes.js';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const fichiers = readdirSync(join(racine, 'tests')).filter((f) => f.endsWith('.test.js')).map((f) => join('tests', f));
let tap;
try { tap = execFileSync(process.execPath, ['--test', '--test-reporter=tap', ...fichiers], { cwd: racine, encoding: 'utf8' }); }
catch (e) { tap = e.stdout || ''; }

// Lecture TAP : les sous-essais (indentés) précèdent la ligne de leur suite.
const essais = []; let attente = [];
for (const l of tap.split('\n')) {
  const m = l.match(/^(\s*)(not ok|ok) \d+ - (.*)$/);
  if (!m) continue;
  const ok = m[2] === 'ok', nomE = m[3].replace(/ # .*$/, '');
  if (m[1].length) attente.push({ ok, nom: nomE });
  else { for (const e of attente) essais.push({ ...e, suite: nomE }); if (!attente.length) essais.push({ ok, nom: nomE, suite: nomE }); attente = []; }
}
const echecs = essais.filter((e) => !e.ok);

const actives = new Set();
for (const p of Object.keys(LISTES)) for (const r of [...Object.keys(LISTES[p].main), ...Object.keys(LISTES[p].extra)]) actives.add(r);
const cartes = {};
for (const ref of actives) {
  const lies = essais.filter((e) => new RegExp(`\\b${ref}\\b`).test(e.suite) || new RegExp(`\\b${ref}\\b`).test(e.nom));
  const legal = lies.some((e) => e.ok && /légal|version A :|^T[123]|joué/.test(e.nom));
  const manque = lies.some((e) => e.ok && /condition manquante|^T2|T-ZERO|T1-b|T3-b/.test(e.nom));
  cartes[ref] = { essais: lies.filter((e) => e.ok).length, echecs: lies.filter((e) => !e.ok).length, legal, manque, teste: legal && manque && !lies.some((e) => !e.ok), noms: lies.map((e) => (e.ok ? '' : 'ÉCHEC ') + e.nom) };
}
const recensees = Object.keys(CARTES).filter((r) => !CARTES[r].essai).length + Object.keys(HORS_LISTE).filter((r) => !CARTES[r]).length;
const RAPPORT = {
  date: new Date().toISOString().slice(0, 10),
  recensees, actives: actives.size, programmees: [...actives].filter((r) => CARTES[r] && CARTES[r].texte).length,
  testees: Object.values(cartes).filter((c) => c.teste).length, horsListe: Object.keys(HORS_LISTE).length,
  essaisTotal: essais.length, echecs: echecs.length, essaisEchoues: echecs.map((e) => `${e.suite} › ${e.nom}`), cartes,
};

writeFileSync(join(racine, 'moteur', 'rapport_cartes.js'), `// Généré par outils/rapport.js — ne pas modifier à la main.\nexport const RAPPORT = ${JSON.stringify(RAPPORT, null, 1)};\n`);

const md = [`# Rapport des cartes (généré le ${RAPPORT.date})`, '',
  'Généré par `node outils/rapport.js` à partir des essais automatiques (`node --test tests/*.test.js`). Une carte est **testée** quand un essai légal et un essai « condition manquante » la nommant ont réussi (coût, zone finale, LP et journal vérifiés selon la carte).', '',
  `| Mesure | Valeur |`, `|---|---|`,
  `| Références recensées (catalogue de recherche, hors cartes d'essai) | ${RAPPORT.recensees} |`,
  `| Références dans les deux listes actives | ${RAPPORT.actives} |`,
  `| Programmées (texte affiché = comportement exécuté) | ${RAPPORT.programmees} |`,
  `| Testées (légal + condition manquante) | ${RAPPORT.testees} |`,
  `| Hors liste, non programmées | ${RAPPORT.horsListe} |`,
  `| Essais automatiques / échecs | ${RAPPORT.essaisTotal} / ${RAPPORT.echecs} |`, '',
  '| Réf. | Carte | Statut | Essais |', '|---|---|---|---|',
  ...[...actives].sort().map((r) => `| ${r} | ${CARTES[r].nom} | ${cartes[r].teste ? 'testée' : 'INCOMPLÈTE : ' + (!cartes[r].legal ? 'pas d\'essai légal ' : '') + (!cartes[r].manque ? 'pas d\'essai de condition manquante' : '') + (cartes[r].echecs ? ' échec' : '')} | ${cartes[r].noms.join(' ; ').replace(/\|/g, '/')} |`),
  '', '## Hors liste (signalées, non programmées)', '',
  ...Object.entries(HORS_LISTE).map(([r, h]) => `- **${r} ${h.nom}** : ${h.motif}`), ''];
writeFileSync(join(racine, 'RAPPORT_CARTES.md'), md.join('\n'));
console.log(`recensées ${RAPPORT.recensees} · actives ${RAPPORT.actives} · programmées ${RAPPORT.programmees} · testées ${RAPPORT.testees} · essais ${RAPPORT.essaisTotal} · échecs ${RAPPORT.echecs}`);
for (const [r, c] of Object.entries(cartes)) if (!c.teste) console.log('  incomplète :', r, c);
