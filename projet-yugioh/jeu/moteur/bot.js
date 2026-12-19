// Bot local, sans appel externe. Il simule ses actions avec le moteur ordinaire
// (copie de l'état), évalue le résultat et choisit la meilleure option.
// Limites connues (voir ETAT_DU_PROJET.md) : dans ses simulations, l'adversaire ne répond
// jamais ; les monstres adverses face verso sont estimés (DEF 1500), pas lus.
import { actionsLegales, jouer, stats, monstres, mainVide, CRANS_HORLOGE, joueurQuiDecide, conditionsPortail } from './moteur.js';
import { CARTES } from './cartes.js';

const D = (ref) => CARTES[ref];
const adv = (k) => 1 - k;
const clone = (s) => structuredClone(s);
const GAGNE = 1e6;
const TRANSITIONS = new Set(['combat', 'principale2', 'finTour']);

// ───────────────────────── Évaluation ─────────────────────────
// Valeurs durables : les bonus « jusqu'à la fin du tour » ne comptent pas dans la valeur du terrain.
function statsDurables(s, c) {
  const st = stats(s, c);
  if (c.fixe) return st;
  const tmp = c.mods.filter((m) => m.fin === 'tour').reduce((t, m) => t + (m.atk || 0), 0);
  return { atk: Math.max(0, st.atk - tmp), def: st.def };
}

function valeurMonstre(s, c, k) {
  if (!c.recto && c.prop !== k) return 900; // monstre adverse inconnu
  const st = statsDurables(s, c), d = D(c.ref);
  let v = c.pos === 'atk' ? st.atk : Math.max(st.def * 0.8, st.atk * 0.5);
  if (!c.annule) {
    if (c.ref === 'C13') v += 600;
    if (c.ref === 'C11') v += 300;
    if (c.ref === 'C14') v += 400;
    if (c.ref === 'C04') v += 300;
    if (c.ref === 'C06') v += 200;
    if (c.ref === 'K01' && mainVide(s, c.prop)) v += 400;
    if (c.ref === 'K07' && s.j[c.prop].main.length) v += 250;
  }
  if (d.genre === 'synchro') v += 200;
  const J = s.j[c.prop];
  if (J.zero && J.zero.lien === c.iid) v *= 0.5; // le dragon lié est aussi une faiblesse
  if (mainVide(s, c.prop) && Object.entries(J.designations).some(([p, i]) => i === c.iid && s.c[p].zone === 'cim')) v += 700;
  return v;
}

const lpValeur = (s, k) => {
  const J = s.j[k];
  // En État Zéro, la survie est un compte à rebours : elle vaut peu, et chaque cran rapproche la défaite.
  if (J.zero && !J.zero.fin) return 250 * (CRANS_HORLOGE - J.zero.horloge) - 2500;
  return J.lp;
};

function ressources(s, k) {
  const J = s.j[k];
  let v = 0;
  const cim = J.cim.map((i) => s.c[i].ref);
  const n = (r) => cim.filter((x) => x === r).length;
  if (J.perso === 'KIRYU' || J.main.some((i) => D(s.c[i].ref).infernity) || cim.some((r) => D(r).infernity)) {
    if (mainVide(s, k)) {
      v += 700;
      // Pion au Cimetière avec la main vide : plus aucune pioche (verrou contre soi-même).
      if (n('K05') && !(J.zero && !J.zero.fin)) v -= 900;
      v += 450 * Math.min(2, n('K06'));
      v += 550 * Math.min(2, n('K02'));
      if (n('K03') && cim.filter((r) => D(r).infernity && D(r).niveau <= 3).length >= 2) v += 500;
    } else v += J.main.reduce((t, i) => t + (['magie', 'piege'].includes(D(s.c[i].ref).genre) ? 100 : 140), 0);
    if (n('K16') && !J.portailUtilise && J.extra.some((i) => s.c[i].ref === 'K11')) v += 900;
  } else {
    v += J.main.reduce((t, i) => t + (['magie', 'piege'].includes(D(s.c[i].ref).genre) ? 220 : 380), 0);
    v += 40 * new Set(cim.filter((r) => D(r).bf)).size;
  }
  v += 450 * J.s.filter((x) => x != null && !s.c[x].equipeA).length;
  if (J.deck.length < 6) v -= (6 - J.deck.length) * 400;
  return v;
}

// Estimation des dégâts qu'un joueur peut infliger avec ses attaquants actuels (sans lire les cartes cachées).
export function potentiel(s, k, ceTour) {
  const o = adv(k), J = s.j[k];
  if (ceTour && (s.actif !== k || s.tour === 1 || !['principale1', 'combat'].includes(s.phase))) return { degats: 0, coups: 0, tues: 0 };
  const att = monstres(s, k).filter((c) => c.recto && c.pos === 'atk' && (!ceTour || c.attaques < 1) &&
    !(ceTour && J.sirocco && J.sirocco.tour === s.tour && J.sirocco.seul !== c.iid))
    .map((c) => ({ c, atk: stats(s, c).atk })).sort((a, b) => b.atk - a.atk);
  let defs = monstres(s, o).map((c) => ({ c, recto: c.recto, pos: c.pos, atk: c.recto ? stats(s, c).atk : 0, def: c.recto ? stats(s, c).def : 1500,
    indes: c.recto && (c.ref === 'C04' || (mainVide(s, o) && Object.entries(s.j[o].designations).some(([p, i]) => i === c.iid && s.c[p].zone === 'cim'))) }));
  let directs = (mainVide(s, k) ? s.j[k].cim.filter((i) => s.c[i].ref === 'K06').length : 0);
  let degats = 0, coups = 0, tues = 0;
  for (const a of att) {
    const archer = a.c.ref === 'K01' && !a.c.annule && mainVide(s, k);
    if (!defs.length || archer || directs > 0) {
      if (defs.length && !archer) directs--;
      degats += a.atk; coups++; continue;
    }
    // meilleure cible battable
    let best = null, bestScore = -1;
    const percant = a.c.ref === 'C01' && !a.c.annule;
    for (const d of defs) {
      let sc = -1;
      if (d.pos === 'atk' && a.atk > d.atk) sc = (d.indes ? 0 : 1000 + d.atk) + (a.atk - d.atk);
      else if (d.pos !== 'atk' && a.atk > d.def) sc = (d.indes ? 0 : 500 + d.def) + (percant ? a.atk - d.def : 0);
      if (sc > 0 && sc > bestScore) { bestScore = sc; best = d; }
    }
    if (!best) continue;
    if (best.pos === 'atk') { degats += a.atk - best.atk; coups++; }
    else if (percant) { degats += a.atk - best.def; coups++; }
    if (!best.indes) { defs = defs.filter((d) => d !== best); tues++; }
  }
  return { degats, coups, tues };
}

const peutTuer = (s, k, p) => {
  const J = s.j[adv(k)];
  if (J.zero && !J.zero.fin) return p.coups >= CRANS_HORLOGE - J.zero.horloge;
  // Portail Zéro prêt (hors LP) : des dégâts létaux ne suffisent pas, ils déclenchent l'État Zéro.
  if (conditionsPortail(s, adv(k)).every((m) => m.startsWith('vos LP'))) return false;
  return p.degats >= J.lp;
};

export function evaluer(s, k) {
  if (s.fin) return s.fin.egalite ? -GAGNE / 2 : s.fin.gagnant === k ? GAGNE : -GAGNE;
  const o = adv(k);
  let v = lpValeur(s, k) - lpValeur(s, o);
  for (const c of monstres(s, k)) v += valeurMonstre(s, c, k);
  for (const c of monstres(s, o)) v -= valeurMonstre(s, c, k);
  v += ressources(s, k) - ressources(s, o);
  const pk = potentiel(s, k, true);
  if (pk.degats || pk.coups) { v += 0.8 * pk.degats + (peutTuer(s, k, pk) ? GAGNE / 4 : 0); }
  const po = potentiel(s, o, false);
  v -= 0.55 * po.degats + (peutTuer(s, o, po) ? 2500 : 0);
  return v;
}

// ───────────────────────── Politiques rapides (sans simulation) ─────────────────────────
const PRIO_AJOUT = ['C06', 'C01', 'C09', 'C04', 'C07', 'C03', 'C02', 'C08', 'C10', 'C05'];
const PRIO_SHURA = ['C07', 'C03', 'C02', 'C04', 'C08', 'C05'];

function rapide(s, j) {
  const at = s.attente, opts = at.options;
  const passer = opts.find((o) => o.t === 'passer');
  if (at.type !== 'declencheur') return passer || opts[0];
  const kind = at.tache.kind;
  const par = (prio) => opts.slice().sort((a, b) => {
    const ia = typeof a.choix === 'number' ? prio.indexOf(s.c[a.choix].ref) : 99, ib = typeof b.choix === 'number' ? prio.indexOf(s.c[b.choix].ref) : 99;
    return (ia < 0 ? 50 : ia) - (ib < 0 ? 50 : ib);
  })[0];
  switch (kind) {
    case 'chevalier': return opts.find((o) => o.choix === 'oui');
    case 'pinaka': return par(PRIO_AJOUT);
    case 'shura': return par(PRIO_SHURA);
    case 'plumenoire': {
      const deck = s.j[j].deck.length;
      return opts.find((o) => deck - o.choix >= 10) || opts[opts.length - 1];
    }
    case 'joe': {
      const glad = opts.find((o) => typeof o.choix === 'number' && s.c[o.choix].ref === 'C04' && s.c[o.choix].pos === 'def');
      return glad || opts.find((o) => o.choix === 'non');
    }
    case 'nothung': return opts.slice().sort((a, b) => stats(s, s.c[b.choix]).atk - stats(s, s.c[a.choix]).atk)[0];
    case 'defausse': return opts.slice().sort((a, b) => valeurEnMain(s, s.c[a.choix]) - valeurEnMain(s, s.c[b.choix]))[0];
    default: return opts[0];
  }
}
const valeurEnMain = (s, c) => { const d = D(c.ref); return d.genre === 'monstre' ? (d.atk || 0) + (d.niveau <= 4 ? 500 : 0) : 900; };

// Termine les décisions en attente : le joueur simulé applique la politique rapide, l'adversaire passe.
function derouler(s, k, max = 80) {
  let n = 0;
  while (!s.fin && s.attente && n++ < max) {
    const j = s.attente.j;
    const opt = j === k ? rapide(s, j) : (s.attente.options.find((o) => o.t === 'passer') || rapide(s, j));
    jouer(s, opt);
  }
  return s;
}

function simuler(s, k, a) {
  try { const s2 = clone(s); jouer(s2, a); derouler(s2, k); return s2; } catch (e) { return null; }
}

// ───────────────────────── Choix ─────────────────────────
const VIDEUSES = (s, a) => (a.t === 'effet' && s.c[a.iid].ref === 'K07') || (a.t === 'activer' && s.c[a.iid].ref === 'K12');

function attaqueFaceVerso(s, k, a) {
  const cible = a.cible != null && s.c[a.cible];
  return cible && !cible.recto;
}

export function choisir(s, k) {
  if (s.fin) return null;
  if (s.attente) return choisirReponse(s, k);
  const acts = actionsLegales(s);
  // Référence : en Battle Phase, la valeur de « s'arrêter là » (la menace d'attaque n'est plus qu'une promesse).
  let base = evaluer(s, k);
  if (s.phase === 'combat') { const t2 = acts.find((a) => a.t === 'principale2') || acts.find((a) => a.t === 'finTour'); const s2 = t2 && simuler(s, k, t2); if (s2) base = evaluer(s2, k); }
  const notes = [];
  for (const a of acts) {
    if (TRANSITIONS.has(a.t)) continue;
    let v;
    if (a.t === 'attaque' && attaqueFaceVerso(s, k, a)) v = estimerAttaqueCachee(s, k, a, base);
    else { const s2 = simuler(s, k, a); if (!s2) continue; v = evaluer(s2, k); a._s2 = s2; }
    notes.push({ a, v });
  }
  // Kiryu : poser ou invoquer AVANT de vider sa main (recherche à deux coups limitée aux « videuses »).
  for (const n of notes) {
    if (!n.a._s2 || VIDEUSES(s, n.a) || n.a.t === 'attaque') continue;
    const suite = actionsLegales(n.a._s2).filter((b) => VIDEUSES(n.a._s2, b));
    for (const b of suite) { const s3 = simuler(n.a._s2, k, b); if (s3) n.v = Math.max(n.v, evaluer(s3, k) - 1); }
  }
  for (const n of notes) delete n.a._s2;
  notes.sort((x, y) => y.v - x.v);
  const best = notes[0];
  const seuil = 25;
  if (best && best.v > base + seuil && s.nbActionsTour < 60) return best.a;
  // Aucune action n'améliore la position : changer de phase.
  const t = (x) => acts.find((a) => a.t === x);
  if (s.phase === 'principale1') {
    const p = potentiel(s, k, true);
    if (t('combat') && monstres(s, k).some((c) => c.recto && c.pos === 'atk') && (p.coups > 0 || p.tues > 0 || monstres(s, adv(k)).length === 0)) return t('combat');
    return t('finTour');
  }
  if (s.phase === 'combat') return t('principale2') || t('finTour');
  return t('finTour');
}

function estimerAttaqueCachee(s, k, a, base) {
  const A = stats(s, s.c[a.iid]).atk;
  if (A > 1500) return base + 400;
  if (A < 1500) return base - (1500 - A) - 300;
  return base - 100;
}

function choisirReponse(s, k) {
  const at = s.attente;
  if (at.type === 'declencheur') return rapide(s, k);
  const passer = at.options.find((o) => o.t === 'passer');
  const sp = passer ? simuler(s, k, passer) : null;
  let bestV = sp ? evaluer(sp, k) : -Infinity, best = passer;
  for (const o of at.options) {
    if (o.t === 'passer') continue;
    const s2 = simuler(s, k, o);
    if (!s2) continue;
    const v = evaluer(s2, k) - 150; // coût d'utiliser une carte
    if (v > bestV) { bestV = v; best = o; }
  }
  return best || at.options[0];
}

// Fait jouer le bot tant que c'est à lui de décider (utilisé par les tests et la simulation).
export function jouerBot(s, estBot = (k) => s.j[k].bot, max = 400) {
  let n = 0;
  while (!s.fin && n++ < max) {
    const k = joueurQuiDecide(s);
    if (k == null || !estBot(k)) break;
    jouer(s, choisir(s, k));
  }
  return s;
}
