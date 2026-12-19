// Affiche le journal public complet d'une partie bot contre bot.
// Usage : node outils/partie.js KIRYU CROW [graine] [premier]
import { creerDuel, joueurQuiDecide, jouer } from '../moteur/moteur.js';
import { choisir } from '../moteur/bot.js';
const [p0 = 'KIRYU', p1 = 'CROW', g = '1', pr = '0'] = process.argv.slice(2);
const s = creerDuel({ persos: [p0, p1], bots: [true, true], premier: Number(pr), graine: Number(g) });
let n = 0;
while (!s.fin && n++ < 6000) jouer(s, choisir(s, joueurQuiDecide(s)));
for (const e of s.journal) if (e.vis === 'tous' || process.env.PRIVE) console.log(`[${e.tour}]${e.vis === 'tous' ? '' : ' (privé J' + (e.vis + 1) + ')'} ${e.txt}`);
