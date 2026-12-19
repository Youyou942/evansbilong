// Aides communes aux tests.
import assert from 'node:assert/strict';
import { construire } from '../moteur/scenarios.js';
import { actionsLegales, jouer, stats } from '../moteur/moteur.js';

export const deck = (n = 10) => Array(n).fill('X01');

// Position minimale : joueur 0 actif (perso p0), joueur 1 (perso p1).
export function pos({ j0 = {}, j1 = {}, tour = 5, actif = 0, phase = 'principale1' } = {}) {
  return construire({
    titre: 'test', tour, actif, phase,
    joueurs: [
      { nom: 'A', perso: j0.perso || 'KIRYU', deck: deck(), ...j0 },
      { nom: 'B', perso: j1.perso || 'CROW', deck: deck(), ...j1 },
    ],
  });
}

export const actions = (s) => actionsLegales(s);
export const trouver = (s, pred) => actionsLegales(s).find(pred);
export function faire(s, pred, msg) {
  const a = typeof pred === 'function' ? trouver(s, pred) : pred;
  assert.ok(a, 'action introuvable : ' + (msg || pred.toString()) + '\nActions : ' + actionsLegales(s).map((x) => x.lib).join(' | '));
  jouer(s, a);
  return s;
}
export const passer = (s) => faire(s, (a) => a.t === 'passer', 'passer');
export const refDe = (s, iid) => s.c[iid].ref;
export const zoneDe = (s, iid) => s.c[iid].zone;
export const ids = (s, k, zone, ref) => (zone === 'm' || zone === 's' ? s.j[k][zone].filter((x) => x != null) : s.j[k][zone]).filter((i) => !ref || s.c[i].ref === ref);
export const id = (s, k, zone, ref) => ids(s, k, zone, ref)[0];
export const atk = (s, iid) => stats(s, s.c[iid]).atk;
export const def = (s, iid) => stats(s, s.c[iid]).def;
export const journal = (s) => s.journal.map((e) => e.txt).join('\n');
export const journalPublic = (s) => s.journal.filter((e) => e.vis === 'tous').map((e) => e.txt).join('\n');
export const aucune = (s, pred, msg) => assert.ok(!trouver(s, pred), 'action inattendue : ' + (msg || ''));
export const attente = (s) => s.attente;
// Termine les fenêtres en passant pour tous les joueurs (sauf déclencheurs obligatoires).
export function toutPasser(s, max = 30) {
  let n = 0;
  while (s.attente && n++ < max) {
    const p = s.attente.options.find((o) => o.t === 'passer') || s.attente.options.find((o) => o.choix === 'non') || s.attente.options[0];
    jouer(s, p);
  }
  return s;
}
export { assert };
