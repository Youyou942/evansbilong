// Moteur de duel du prototype (règles originales simplifiées, voir jeu/REGLES.md).
// Tout l'état est un objet JSON (clonable, sérialisable) : aucune fonction n'y est stockée.
// Les décisions en attente sont des données (s.attente) ; les étapes restantes sont une
// pile de tâches (s.pile). Le même moteur sert aux duels, aux scénarios de test et au bot.

import { CARTES, LISTES, estMonstre } from './cartes.js';

export const LP_DEPART = 9000;
export const MAIN_DEPART = 5;
export const LIMITE_MAIN = 6;
export const CRANS_HORLOGE = 3;
export const LIMITE_TOURS = 120;

const D = (ref) => CARTES[ref];
const adv = (k) => 1 - k;

// ───────────────────────── Hasard reproductible ─────────────────────────
function alea(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function melanger(s, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(alea(s) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// ───────────────────────── Création ─────────────────────────
function joueurVide(nom, perso, bot) {
  return {
    nom, perso, bot: !!bot, lp: LP_DEPART,
    deck: [], main: [], cim: [], banni: [], extra: [],
    m: [null, null, null, null, null], s: [null, null, null, null, null],
    ns: false, zero: null, portailUtilise: false, deckEpuise: false,
    designations: {}, utilise: {}, sirocco: null,
  };
}

export function etatVide({ noms = ['Joueur 1', 'Joueur 2'], persos = ['KIRYU', 'CROW'], bots = [false, true], graine = 1 } = {}) {
  return {
    v: 1, graine, rng: graine >>> 0, tour: 1, actif: 0, premier: 0, phase: 'principale1',
    j: [joueurVide(noms[0], persos[0], bots[0]), joueurVide(noms[1], persos[1], bots[1])],
    c: {}, nid: 1, pile: [], aDeclencher: [], attente: null, chaine: [], combat: null, ncombat: 0,
    journal: [], fin: null, nbActionsTour: 0, usage: {},
  };
}

export function nouvelleCarte(s, ref, k, zone = 'deck') {
  if (!CARTES[ref]) throw new Error('Carte inconnue : ' + ref);
  const iid = s.nid++;
  s.c[iid] = { iid, ref, prop: k, zone, recto: true, pos: 'atk', mods: [], fixe: null, annule: false,
    tourPose: 0, tourArrivee: 0, attaques: 0, posChangee: false, detruitTour: 0, equipeA: null };
  if (zone === 'm' || zone === 's') throw new Error('Utiliser placer() pour le terrain');
  s.j[k][zone].push(iid);
  return iid;
}

export function creerDuel({ persos = ['KIRYU', 'CROW'], noms, bots = [false, true], premier = 0, graine = 1 } = {}) {
  noms = noms || persos.map((p) => LISTES[p].nom);
  const s = etatVide({ noms, persos, bots, graine });
  for (const k of [0, 1]) {
    const L = LISTES[persos[k]];
    for (const [ref, n] of Object.entries(L.main)) for (let i = 0; i < n; i++) nouvelleCarte(s, ref, k, 'deck');
    for (const [ref, n] of Object.entries(L.extra)) for (let i = 0; i < n; i++) nouvelleCarte(s, ref, k, 'extra');
    melanger(s, s.j[k].deck);
  }
  s.actif = premier; s.premier = premier; s.tour = 1; s.phase = 'principale1';
  log(s, `Duel : ${s.j[0].nom} (${LISTES[persos[0]].titre}) contre ${s.j[1].nom} (${LISTES[persos[1]].titre}). ${LP_DEPART} LP chacun.`);
  for (const k of [0, 1]) piocher(s, k, MAIN_DEPART, true);
  log(s, `Tour 1 — ${s.j[premier].nom} commence (pas de pioche ni d'attaque ce tour).`);
  avancer(s);
  return s;
}

// ───────────────────────── Journal ─────────────────────────
// vis : 'tous' ou index du joueur (journal privé).
// Compteur d'utilisation des effets (mesure de couverture dans les parties simulées).
function compter(s, ref, quoi) { const c = (s.usage[ref] = s.usage[ref] || {}); c[quoi] = (c[quoi] || 0) + 1; }
function log(s, txt, vis = 'tous') { s.journal.push({ n: s.journal.length, tour: s.tour, txt, vis }); }
export const nom = (s, iid) => D(s.c[iid].ref).nom;
const nomVu = (s, iid) => (s.c[iid].recto ? nom(s, iid) : 'une carte face verso');

// ───────────────────────── Accès ─────────────────────────
export const carte = (s, iid) => s.c[iid];
export const monstres = (s, k) => s.j[k].m.filter((x) => x != null).map((i) => s.c[i]);
const monstresRecto = (s, k) => monstres(s, k).filter((c) => c.recto);
const magiesPieges = (s, k) => s.j[k].s.filter((x) => x != null).map((i) => s.c[i]);
export const mainVide = (s, k) => s.j[k].main.length === 0;
const zonesLibres = (s, k, z) => s.j[k][z].filter((x) => x == null).length;
const surTerrain = (c) => c && (c.zone === 'm' || c.zone === 's');
const estBF = (c) => !!D(c.ref).bf;
const estSynchro = (c) => D(c.ref).genre === 'synchro';
const estSyntoniseur = (c) => !!D(c.ref).syntoniseur;
const estInfernity = (c) => !!D(c.ref).infernity;
const cimDe = (s, k, ref) => s.j[k].cim.filter((i) => s.c[i].ref === ref);
const utilise = (s, k, cle) => s.j[k].utilise[cle] === s.tour;
const marquer = (s, k, cle) => { s.j[k].utilise[cle] = s.tour; };
const actifPeutVoir = (c, k) => c.recto || c.prop === k;

export function stats(s, c) {
  const d = D(c.ref);
  let atk = d.atk ?? 0, def = d.def ?? 0;
  if (c.zone !== 'm' || !c.recto) return { atk, def };
  if (c.fixe) return { atk: c.fixe.atk, def: c.fixe.def };
  for (const m of c.mods) { atk += m.atk || 0; def += m.def || 0; }
  if (!c.annule) {
    if (c.ref === 'K09' && mainVide(s, c.prop)) atk += 800;
    if (c.ref === 'K08' && mainVide(s, c.prop)) def += 800;
  }
  atk += 500 * equipesDe(s, c.iid).length;
  return { atk: Math.max(0, atk), def: Math.max(0, def) };
}
const equipesDe = (s, iid) => magiesPieges(s, s.c[iid].prop).filter((e) => e.equipeA === iid);

// ───────────────────────── Déplacements ─────────────────────────
function retirer(s, iid) {
  const c = s.c[iid], J = s.j[c.prop];
  if (c.zone === 'm' || c.zone === 's') { const i = J[c.zone].indexOf(iid); if (i >= 0) J[c.zone][i] = null; }
  else { const i = J[c.zone].indexOf(iid); if (i >= 0) J[c.zone].splice(i, 1); }
}
function reinitialiser(c) {
  c.mods = []; c.fixe = null; c.annule = false; c.attaques = 0; c.posChangee = false;
  c.equipeA = null; c.recto = true; c.pos = 'atk';
}
function mettre(s, iid, zone) {
  const c = s.c[iid];
  retirer(s, iid);
  if (zone === 'main' && estMonstre(c.ref) && D(c.ref).genre === 'synchro') zone = 'extra';
  if (zone === 'deck_fond') { zone = 'deck'; s.j[c.prop].deck.unshift(iid); } else s.j[c.prop][zone].push(iid);
  c.zone = zone;
}
function placer(s, iid, zone, { recto = true, pos = 'atk' } = {}) {
  const c = s.c[iid], J = s.j[c.prop];
  const slot = J[zone].indexOf(null);
  if (slot < 0) throw new Error('Zone pleine');
  retirer(s, iid);
  reinitialiser(c);
  J[zone][slot] = iid; c.zone = zone; c.recto = recto; c.pos = pos;
  if (zone === 'm') c.tourArrivee = s.tour; else c.tourPose = s.tour;
  return slot;
}

// Une carte quitte le terrain : la forme du départ compte pour l'État Zéro.
function quitterTerrain(s, iid, dest, maniere) {
  const c = s.c[iid];
  if (!surTerrain(c)) return;
  const k = c.prop;
  for (const e of equipesDe(s, iid)) quitterTerrain(s, e.iid, 'cim', 'envoyé au Cimetière (porteur parti)');
  const etaitRecto = c.recto;
  reinitialiser(c);
  mettre(s, iid, dest);
  for (const [p, cible] of Object.entries(s.j[k].designations)) if (cible === iid) delete s.j[k].designations[p];
  log(s, `${etaitRecto || dest !== 'main' ? nom(s, iid) : 'Une carte'} (#${iid}) de ${s.j[k].nom} : ${maniere}.`);
  const z = s.j[k].zero;
  if (z && z.lien === iid && !z.fin) {
    z.fin = `dragon lié ${maniere}`;
    log(s, `État Zéro de ${s.j[k].nom} rompu : le dragon lié #${iid} a quitté le terrain (${maniere}).`);
  }
}

// ───────────────────────── Pioche, dégâts, LP ─────────────────────────
const pionBloque = (s, k) => mainVide(s, k) && cimDe(s, k, 'K05').length > 0;

function piocher(s, k, n, depart = false) {
  const J = s.j[k];
  for (let i = 0; i < n; i++) {
    if (!depart && pionBloque(s, k)) { log(s, `${J.nom} ne peut pas piocher (Pion Enfernité au Cimetière, main vide).`); return; }
    if (J.deck.length === 0) { J.deckEpuise = true; log(s, `${J.nom} doit piocher mais son deck est vide.`); return; }
    const iid = J.deck.pop();
    mettre(s, iid, 'main');
    log(s, `Vous piochez ${nom(s, iid)}.`, k);
  }
  if (!depart) log(s, `${J.nom} pioche ${n > 1 ? n + ' cartes' : '1 carte'}.`);
}

function infliger(s, k, n, type, src) {
  if (n <= 0) return;
  const J = s.j[k];
  J.lp = Math.max(0, J.lp - n);
  log(s, `${J.nom} subit ${n} dégâts (${type === 'combat' ? 'combat' : 'effet'}${src ? ', ' + nom(s, src) : ''}) → ${J.lp} LP.`);
  if (s.combat && type === 'combat') s.combat.degats[k] += n;
  if (J.zero && !J.zero.fin) {
    J.zero.horloge++;
    log(s, `Horloge du Néant de ${J.nom} : ${J.zero.horloge}/${CRANS_HORLOGE}.`);
  }
  for (const c of monstresRecto(s, k)) {
    if (c.ref === 'C14' && !c.annule && Math.floor(n / 400) > 0 && J.deck.length > 0)
      s.aDeclencher.push({ op: 'declencheur', j: k, kind: 'plumenoire', ctx: { iid: c.iid, n } });
  }
}

function gagnerLP(s, k, n) {
  if (n <= 0) return;
  const J = s.j[k];
  if (J.zero) { log(s, `${J.nom} est en État Zéro : le gain de ${n} LP est sans effet.`); return; }
  J.lp += n;
  log(s, `${J.nom} gagne ${n} LP → ${J.lp} LP.`);
}

// ───────────────────────── Destruction et protections ─────────────────────────
function patriarcheProtege(s, c) {
  const k = c.prop;
  if (!mainVide(s, k)) return false;
  return Object.entries(s.j[k].designations).some(([p, cible]) => cible === c.iid && s.c[p].zone === 'cim');
}

function raisonIndestructible(s, c, cause) {
  const r = raisonIndestructible0(s, c, cause);
  if (r) compter(s, r.startsWith('Bouclier') ? 'K15' : { 'protégé par Patriarche Enfernité': 'K02', 'protégé par Cyclone Noir': 'C15' }[r] || c.ref, 'protection');
  return r;
}
function raisonIndestructible0(s, c, cause) {
  if (patriarcheProtege(s, c)) return 'protégé par Patriarche Enfernité';
  if (!c.annule && c.recto && c.ref === 'C04' && cause.type === 'combat') return 'Gladius ne peut pas être détruit au combat';
  if (!c.annule && c.recto && c.ref === 'C06' && cause.type === 'effet' && ['magie', 'piege'].includes(cause.genre)) return 'Kris ne peut pas être détruite par une Magie ou un Piège';
  if (cause.lien != null) {
    const L = s.chaine[cause.lien];
    if (L && L.protegeBF && L.protecteur === c.prop && estBF(c) && c.zone === 'm') return 'protégé par Cyclone Noir';
  }
  if (cause.type === 'combat' && s.combat && s.combat.bouclier && c.prop === s.combat.defenseur) return 'Bouclier du Vide : ce combat ne le détruit pas';
  return null;
}

function chaudronDisponible(s, k) {
  if (!mainVide(s, k) || utilise(s, k, 'chaudron')) return null;
  return magiesPieges(s, k).find((c) => c.ref === 'K13' && (c.recto || c.tourPose < s.tour)) || null;
}

// cause : { type: 'combat' | 'effet', par, src, genre: 'magie'|'piege'|'monstre', lien }
function detruire(s, iids, cause) {
  let cand = iids.map((i) => s.c[i]).filter(surTerrain);
  cand = cand.filter((c) => {
    const r = raisonIndestructible(s, c, cause);
    if (r) log(s, `${nomVu(s, c.iid)} n'est pas détruit : ${r}.`);
    return !r;
  });
  if (cause.type === 'effet') {
    for (const k of [0, 1]) {
      const groupe = cand.filter((c) => c.prop === k);
      const ch = groupe.length && chaudronDisponible(s, k);
      if (ch) {
        marquer(s, k, 'chaudron'); compter(s, 'K13', 'protection');
        if (!ch.recto) { ch.recto = true; log(s, `${s.j[k].nom} révèle Chaudron du Vide.`); }
        log(s, `Chaudron du Vide : la destruction par effet de ${groupe.map((c) => nomVu(s, c.iid)).join(', ')} n'a pas lieu.`);
        cand = cand.filter((c) => c.prop !== k);
      }
    }
  }
  const detruits = [];
  for (const c of cand) {
    const etaitMonstre = c.zone === 'm', recto = c.recto;
    quitterTerrain(s, c.iid, 'cim', cause.type === 'combat' ? 'détruit au combat' : 'détruit par effet');
    c.detruitTour = s.tour;
    detruits.push(c.iid);
    if (etaitMonstre && recto !== undefined) {
      if (c.ref === 'K04') s.aDeclencher.push({ op: 'declencheur', j: c.prop, kind: 'chevalier', ctx: { iid: c.iid } });
      if (c.ref === 'C07') s.aDeclencher.push({ op: 'declencheur', j: c.prop, kind: 'pinaka', ctx: { iid: c.iid } });
    }
  }
  return detruits;
}

// ───────────────────────── Invocations ─────────────────────────
function invoquerSpecial(s, k, iids, { depuis, annule = false, pos = 'atk', motif = '' } = {}) {
  const faits = [];
  for (const iid of iids) {
    if (zonesLibres(s, k, 'm') === 0) { log(s, `Plus de zone libre : ${nom(s, iid)} n'est pas invoqué.`); continue; }
    placer(s, iid, 'm', { recto: true, pos });
    s.c[iid].annule = annule;
    faits.push(iid);
  }
  if (!faits.length) return faits;
  log(s, `${s.j[k].nom} invoque spécialement ${faits.map((i) => `${nom(s, i)} (#${i})`).join(' et ')}${motif ? ' — ' + motif : ''}${annule ? ' ; effets désactivés' : ''}.`);
  for (const iid of faits) {
    const c = s.c[iid];
    if (c.ref === 'C12' && depuis === 'cim' && !c.annule) s.aDeclencher.push({ op: 'declencheur', j: k, kind: 'nothung', ctx: { iid } });
  }
  const synchros = faits.filter((i) => estSynchro(s.c[i]));
  for (const iid of synchros) s.aDeclencher.push({ op: 'fenetre', j: adv(k), type: 'invocation_synchro', ctx: { iid, joueur: k } });
  if (faits.length === 1 && estBF(s.c[faits[0]])) s.aDeclencher.push({ op: 'fenetre', j: k, type: 'invocation_bf', ctx: { iid: faits[0] } });
  return faits;
}

// ───────────────────────── Défaites et État Zéro ─────────────────────────
function terrainVide(s, k) { return monstres(s, k).length === 0 && magiesPieges(s, k).length === 0; }

export function conditionsPortail(s, k) {
  const J = s.j[k], manque = [];
  if (J.lp > 0) manque.push('vos LP ne sont pas à 0');
  if (J.main.length) manque.push(`main non vide (${J.main.length} carte${J.main.length > 1 ? 's' : ''})`);
  if (!terrainVide(s, k)) manque.push('au moins une carte sur votre terrain');
  if (!cimDe(s, k, 'K16').length) manque.push('aucun Portail Zéro du Vide au Cimetière');
  if (!J.extra.some((i) => s.c[i].ref === 'K11')) manque.push("aucun Dragon Ogre du Néant dans l'Extra Deck");
  if (J.portailUtilise) manque.push('Portail déjà utilisé dans ce duel');
  if (J.zero) manque.push('déjà en État Zéro');
  return manque;
}

function activerPortail(s, k) {
  const J = s.j[k];
  compter(s, 'K16', 'etat_zero');
  const portail = cimDe(s, k, 'K16')[0];
  mettre(s, portail, 'banni');
  J.portailUtilise = true;
  log(s, `${J.nom} : LP à 0, main et terrain vides. Portail Zéro du Vide s'active depuis le Cimetière et est banni.`);
  const ogre = J.extra.find((i) => s.c[i].ref === 'K11');
  J.zero = { lien: ogre, horloge: 0, fin: null };
  invoquerSpecial(s, k, [ogre], { depuis: 'extra', motif: 'Portail Zéro' });
  log(s, `${J.nom} entre en État Zéro, lié au Dragon Ogre du Néant #${ogre}. Horloge du Néant : 0/${CRANS_HORLOGE}.`);
}

function causeDefaite(s, k) {
  const J = s.j[k], z = J.zero;
  if (z) {
    if (z.fin) return z.fin;
    if (z.horloge >= CRANS_HORLOGE) return `Horloge du Néant à ${CRANS_HORLOGE}`;
    const lien = s.c[z.lien];
    if (!lien || lien.zone !== 'm' || !lien.recto || lien.prop !== k) return 'dragon lié absent';
    if (J.deckEpuise) return 'deck épuisé';
    return null;
  }
  if (J.deckEpuise) return 'deck épuisé';
  if (J.lp <= 0) return 'LP à 0';
  return null;
}

export function verifierFin(s) {
  if (s.fin) return;
  // Les exceptions des deux camps sont évaluées AVANT tout verdict (test 10 du dossier).
  for (const k of [0, 1]) if (conditionsPortail(s, k).length === 0) activerPortail(s, k);
  const perdants = [0, 1].map((k) => causeDefaite(s, k));
  if (!perdants[0] && !perdants[1]) return;
  for (const k of [0, 1]) {
    if (perdants[k] === 'LP à 0' && s.j[k].perso === 'KIRYU') {
      const manque = conditionsPortail(s, k);
      log(s, `Portail Zéro impossible : ${manque.join(' ; ')}.`, k);
    }
  }
  if (perdants[0] && perdants[1]) {
    s.fin = { egalite: true, gagnant: null, cause: `${perdants[0]} / ${perdants[1]}` };
    log(s, `ÉGALITÉ : les deux joueurs perdent en même temps (${s.fin.cause}).`);
  } else {
    const p = perdants[0] ? 0 : 1;
    s.fin = { egalite: false, gagnant: adv(p), perdant: p, cause: perdants[p] };
    log(s, `DÉFAITE de ${s.j[p].nom} : ${perdants[p]}. ${s.j[adv(p)].nom} gagne le duel.`);
  }
  s.attente = null; s.pile = []; s.aDeclencher = [];
}

// ───────────────────────── Patriarche : désignations ─────────────────────────
function majDesignations(s) {
  for (const k of [0, 1]) {
    const J = s.j[k];
    for (const p of Object.keys(J.designations)) if (s.c[p].zone !== 'cim') delete J.designations[p];
    if (!mainVide(s, k)) continue;
    for (const p of cimDe(s, k, 'K02')) {
      const cible = J.designations[p];
      if (cible && s.c[cible].zone === 'm' && s.c[cible].recto) continue;
      delete J.designations[p];
      const deja = new Set(Object.values(J.designations));
      const lien = J.zero && !J.zero.fin ? J.zero.lien : null;
      const cands = monstresRecto(s, k).sort((a, b) => (b.iid === lien) - (a.iid === lien) || stats(s, b).atk - stats(s, a).atk);
      const choix = cands.find((c) => !deja.has(c.iid)) || cands[0];
      if (choix) { J.designations[p] = choix.iid; log(s, `Patriarche Enfernité #${p} protège ${nom(s, choix.iid)} (#${choix.iid}).`); }
    }
  }
}

// ───────────────────────── Conditions partagées (légalité ET explications) ─────────────────────────
function peutInvoquerDepuisMain(s, k, c) {
  const ref = c.ref, adversaire = monstresRecto(s, adv(k));
  const bfAutres = monstresRecto(s, k).filter((m) => estBF(m) && m.ref !== ref);
  const bf = monstresRecto(s, k).filter(estBF);
  switch (ref) {
    case 'C01': return bfAutres.length ? null : 'il faut contrôler un autre monstre « Aile Noire » face recto';
    case 'C03': return bfAutres.length ? null : 'il faut contrôler un autre monstre « Aile Noire » face recto';
    case 'C04': case 'C06': return bf.length ? null : 'il faut contrôler un monstre « Aile Noire » face recto';
    case 'C08': return adversaire.some((m) => stats(s, m).atk >= 2000) ? null : "l'adversaire doit contrôler un monstre de 2000 ATK ou plus";
    default: return 'aucune invocation spéciale depuis la main';
  }
}
const nomsBFCim = (s, k) => new Set(s.j[k].cim.map((i) => s.c[i]).filter(estBF).map((c) => c.ref)).size;
const nbSynchrosTerrain = (s) => [0, 1].flatMap((k) => monstresRecto(s, k)).filter(estSynchro).length;
const controleDompteur = (s, k) => monstresRecto(s, k).some((c) => D(c.ref).dompteur);
const reinesDispo = (s, k) => (mainVide(s, k) ? cimDe(s, k, 'K06').length : 0) - (s.j[k].utilise.reinesTour === s.tour ? s.j[k].utilise.reines : 0);

// ───────────────────────── Actions légales ─────────────────────────
const lib = (a, txt) => ((a.lib = txt), a);

function combinaisons(arr, n) {
  const res = [];
  const rec = (i, cur) => {
    if (cur.length === n) return res.push(cur.slice());
    for (let x = i; x < arr.length; x++) { cur.push(arr[x]); rec(x + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return res;
}
function sousEnsembles(arr) {
  const res = [];
  for (let m = 1; m < 1 << arr.length; m++) res.push(arr.filter((_, i) => m & (1 << i)));
  return res;
}
const parRef = (s, iids) => { const vus = new Set(); return iids.filter((i) => { const r = s.c[i].ref; if (vus.has(r)) return false; vus.add(r); return true; }); };

function synchrosPossibles(s, k) {
  const res = [];
  const mats = monstresRecto(s, k);
  const extraRefs = parRef(s, s.j[k].extra);
  if (!extraRefs.length || mats.length < 2) return res;
  const ensembles = sousEnsembles(mats.map((c) => c.iid)).filter((e) => {
    const t = e.filter((i) => estSyntoniseur(s.c[i]));
    return e.length >= 2 && t.length === 1;
  });
  for (const ex of extraRefs) {
    const niv = D(s.c[ex].ref).niveau;
    for (const e of ensembles) {
      if (e.reduce((a, i) => a + D(s.c[i].ref).niveau, 0) !== niv) continue;
      res.push(lib({ t: 'synchro', iid: ex, mats: e }, `Invocation Synchro : ${nom(s, ex)} (niv. ${niv}) avec ${e.map((i) => nom(s, i)).join(' + ')}`));
    }
  }
  return res;
}

function niveauSacrifices(niv) { return niv >= 7 ? 2 : niv >= 5 ? 1 : 0; }

function actionsPrincipales(s, k) {
  const J = s.j[k], acts = [];
  const libresM = zonesLibres(s, k, 'm'), libresS = zonesLibres(s, k, 's');
  // Invocation / pose normale
  if (!J.ns) {
    for (const iid of parRef(s, J.main)) {
      const c = s.c[iid];
      if (D(c.ref).genre !== 'monstre') continue;
      let n = niveauSacrifices(D(c.ref).niveau);
      const siroccoGratuit = c.ref === 'C10' && monstres(s, adv(k)).length > 0 && monstres(s, k).length === 0;
      if (siroccoGratuit) n = 0;
      const tribs = n === 0 ? [[]] : combinaisons(monstres(s, k).map((m) => m.iid), n);
      for (const t of tribs) {
        if (libresM + t.length === 0) continue;
        const suf = t.length ? ` (sacrifie ${t.map((i) => nomVu(s, i)).join(' + ')})` : siroccoGratuit ? ' (sans sacrifice)' : '';
        acts.push(lib({ t: 'normale', iid, pos: 'atk', tributs: t }, `Invocation normale : ${nom(s, iid)}${suf}`));
        acts.push(lib({ t: 'normale', iid, pos: 'set', tributs: t }, `Poser face verso : ${nom(s, iid)}${suf}`));
      }
    }
  }
  // Invocations spéciales depuis la main
  if (libresM) for (const iid of parRef(s, J.main)) {
    const c = s.c[iid];
    if (!['C01', 'C03', 'C04', 'C06', 'C08'].includes(c.ref) || peutInvoquerDepuisMain(s, k, c)) continue;
    acts.push(lib({ t: 'speciale', iid, pos: 'atk' }, `Invocation spéciale : ${nom(s, iid)} en attaque`));
    acts.push(lib({ t: 'speciale', iid, pos: 'def' }, `Invocation spéciale : ${nom(s, iid)} en défense`));
  }
  // Positions
  for (const c of monstres(s, k)) {
    if (!c.recto) { if (c.tourArrivee < s.tour && !c.posChangee) acts.push(lib({ t: 'retourner', iid: c.iid }, `Invocation par retournement : ${nom(s, c.iid)}`)); continue; }
    if (c.tourArrivee < s.tour && !c.posChangee && c.attaques === 0)
      acts.push(lib({ t: 'position', iid: c.iid }, `Passer ${nom(s, c.iid)} en ${c.pos === 'atk' ? 'défense' : 'attaque'}`));
  }
  acts.push(...synchrosPossibles(s, k));
  // Magies / Pièges depuis la main
  for (const iid of parRef(s, J.main)) {
    const c = s.c[iid], d = D(c.ref);
    if (d.genre === 'magie' || d.genre === 'piege') {
      if (libresS) acts.push(lib({ t: 'poser', iid }, `Poser ${nom(s, iid)} face verso`));
      if (d.genre === 'magie' && libresS) acts.push(...activationsMagie(s, k, c, 'ouverte'));
    }
  }
  // Magies normales posées
  for (const c of magiesPieges(s, k)) if (!c.recto && D(c.ref).genre === 'magie' && D(c.ref).sous === 'normale') acts.push(...activationsMagie(s, k, c, 'ouverte'));
  // Effets rapides utilisables dans l'état ouvert de son propre tour
  acts.push(...reponses(s, k, 'ouverte', {}));
  // Effets de monstres (ignition)
  for (const c of monstresRecto(s, k)) acts.push(...effetsIgnition(s, k, c));
  // Général depuis le Cimetière
  for (const iid of parRef(s, cimDe(s, k, 'K03'))) acts.push(...actionsGeneral(s, k, iid));
  // Patriarche : changement de désignation
  if (mainVide(s, k)) for (const p of cimDe(s, k, 'K02')) {
    if (utilise(s, k, 'designation:' + p)) continue;
    for (const c of monstresRecto(s, k)) if (J.designations[p] !== c.iid)
      acts.push(lib({ t: 'designer', iid: Number(p), cible: c.iid }, `Patriarche #${p} : protéger ${nom(s, c.iid)} (#${c.iid}) à la place`));
  }
  return acts;
}

function activationsMagie(s, k, c, fen) {
  const acts = [], iid = c.iid;
  const depuisMain = c.zone === 'main';
  if (depuisMain && zonesLibres(s, k, 's') === 0) return acts;
  if (c.ref === 'K12') {
    const autres = s.j[k].main.filter((i) => i !== iid);
    if (!depuisMain || autres.length < 3) return acts;
    const infer = parRef(s, autres.filter((i) => estInfernity(s.c[i]) && D(s.c[i].ref).genre === 'monstre'));
    acts.push(lib({ t: 'activer', iid, invoque: null }, `Activer Contrat du Vide (défausser ${autres.length} cartes, sans invocation)`));
    for (const i of infer) acts.push(lib({ t: 'activer', iid, invoque: s.c[i].ref }, `Activer Contrat du Vide : défausser ${autres.length} cartes puis invoquer ${nom(s, i)}`));
  }
  if (c.ref === 'C17' && nbSynchrosTerrain(s) >= 3) acts.push(lib({ t: 'activer', iid }, 'Activer Credo Synchro (piocher 2 cartes)'));
  return acts;
}

function effetsIgnition(s, k, c) {
  const acts = [];
  if (c.annule || c.zone !== 'm') return acts;
  const iid = c.iid;
  if (c.ref === 'K07' && s.j[k].main.length > 0) acts.push(lib({ t: 'effet', iid }, `Sage Enfernité : défausser toute votre main (${s.j[k].main.length} carte${s.j[k].main.length > 1 ? 's' : ''})`));
  if (c.ref === 'C03' && !utilise(s, k, 'gale:' + iid))
    for (const m of monstresRecto(s, adv(k))) acts.push(lib({ t: 'effet', iid, cible: m.iid }, `Mistral : diviser par 2 l'ATK et la DEF de ${nom(s, m.iid)}`));
  if (c.ref === 'C10' && s.phase === 'principale1' && !utilise(s, k, 'sirocco:' + iid))
    for (const m of monstresRecto(s, k).filter(estBF)) acts.push(lib({ t: 'effet', iid, cible: m.iid }, `Sirocco : ${nom(s, m.iid)} gagne l'ATK des autres Aile Noire (seul attaquant)`));
  if (c.ref === 'C11' && !utilise(s, k, 'gram:' + iid) && zonesLibres(s, k, 'm'))
    for (const h of parRef(s, s.j[k].main.filter((i) => estBF(s.c[i]) && D(s.c[i].ref).genre === 'monstre' && D(s.c[i].ref).niveau <= 4)))
      acts.push(lib({ t: 'effet', iid, cible: h }, `Gram : invoquer ${nom(s, h)} depuis la main`));
  if (c.ref === 'C13' && !utilise(s, k, 'joe:' + iid) && zonesLibres(s, k, 'm'))
    for (const g of parRef(s, s.j[k].cim.filter((i) => estBF(s.c[i]) && estMonstre(s.c[i].ref) && D(s.c[i].ref).niveau >= 5)))
      acts.push(lib({ t: 'effet', iid, cible: g }, `Joe : invoquer ${nom(s, g)} depuis le Cimetière`));
  return acts;
}

function actionsGeneral(s, k, iid) {
  const acts = [];
  if (!mainVide(s, k) || zonesLibres(s, k, 'm') < 2) return acts;
  const cibles = s.j[k].cim.filter((i) => i !== iid && estInfernity(s.c[i]) && estMonstre(s.c[i].ref) && D(s.c[i].ref).niveau <= 3);
  const vues = new Set();
  for (const [a, b] of combinaisons(cibles, 2)) {
    const cle = [s.c[a].ref, s.c[b].ref].sort().join('+');
    if (vues.has(cle)) continue; vues.add(cle);
    acts.push(lib({ t: 'effet', iid, cibles: [a, b] }, `Général Enfernité (Cimetière) : invoquer ${nom(s, a)} et ${nom(s, b)}, effets désactivés`));
  }
  return acts;
}

// Activations possibles hors état principal : fenêtres de réponse et effets rapides.
function pieceActivable(s, k, c) {
  // Piège posé un tour précédent, Magie Rapide posée un tour précédent ou depuis la main pendant son tour.
  const d = D(c.ref);
  if (c.zone === 's') return !c.recto && c.tourPose < s.tour ? null : c.recto ? 'déjà face recto' : 'posée ce tour : attendez le tour suivant';
  if (c.zone === 'main') {
    if (d.genre === 'magie' && d.sous === 'rapide') return k === s.actif ? (zonesLibres(s, k, 's') ? null : 'aucune zone Magie/Piège libre') : "depuis la main seulement pendant votre tour (posez-la pour le tour adverse)";
    if (c.ref === 'C19') return nomsBFCim(s, k) >= 4 ? (zonesLibres(s, k, 's') ? null : 'aucune zone Magie/Piège libre') : `depuis la main : il faut 4 « Aile Noire » de noms différents au Cimetière (vous en avez ${nomsBFCim(s, k)})`;
    if (d.genre === 'piege') return 'un Piège doit être posé et attendre le tour suivant';
  }
  return 'pas activable ici';
}

function reponses(s, k, type, ctx) {
  const acts = [], J = s.j[k];
  const candidats = [...J.main, ...J.s.filter((x) => x != null)].map((i) => s.c[i]);
  const vus = new Set();
  for (const c of candidats) {
    const cle = c.ref + c.zone + (c.zone === 's' ? c.iid : '');
    if (vus.has(cle)) continue; vus.add(cle);
    const iid = c.iid, ref = c.ref, cb = s.combat;
    if (ref === 'C02' && c.zone === 'main' && ['declaration', 'ouverte'].includes(type))
      for (const m of monstresRecto(s, k).filter(estBF)) acts.push(lib({ t: 'activer', iid, cible: m.iid }, `Damascus (main) : ${nom(s, m.iid)} gagne 500 ATK`));
    if (D(ref).genre === 'monstre') continue;
    if (pieceActivable(s, k, c) && !(ref === 'K15' && c.recto) && !(ref === 'K13' && c.recto)) continue;
    switch (ref) {
      case 'C19':
        if (['declaration', 'apres_combat', 'ouverte', 'fin_tour'].includes(type))
          for (const m of [...monstresRecto(s, k), ...monstresRecto(s, adv(k))]) acts.push(lib({ t: 'activer', iid, cible: m.iid }, `Flèche Ailes Noires${c.zone === 'main' ? ' (depuis la main)' : ''} : ATK/DEF de ${nom(s, m.iid)} fixées à l'origine`));
        break;
      case 'C20': {
        if (!['apres_combat', 'ouverte', 'fin_tour'].includes(type) || !zonesLibres(s, k, 'm')) break;
        const cands = parRef(s, J.cim.filter((i) => estBF(s.c[i]) && estMonstre(s.c[i].ref) && s.c[i].detruitTour === s.tour));
        for (const p of cands) acts.push(lib({ t: 'activer', iid, porteur: s.c[p].ref }, `Union Delta : invoquer les Aile Noire détruits ce tour, porteur ${nom(s, p)}`));
        break;
      }
      case 'K15':
        if (type === 'declaration' && cb && cb.attaquant === adv(k) && mainVide(s, k) && !utilise(s, k, 'bouclier') && !cb.bouclier)
          acts.push(lib({ t: 'activer', iid }, `Bouclier du Vide : ce combat ne détruit pas votre monstre, aucun dégât de combat`));
        if (type === 'ouverte' && !c.recto && c.tourPose < s.tour) acts.push(lib({ t: 'activer', iid }, 'Activer Bouclier du Vide (le révéler)'));
        break;
      case 'K13':
        if (type === 'ouverte' && !c.recto && c.tourPose < s.tour) acts.push(lib({ t: 'activer', iid }, 'Activer Chaudron du Vide (le révéler)'));
        break;
      case 'K14': {
        if (type !== 'apres_combat' || !cb || cb.id !== ctx.combatId || cb.defenseur !== k || !cb.direct || !(cb.degats[k] > 0)) break;
        const cibles = [0, 1].flatMap((p) => [...s.j[p].m, ...s.j[p].s]).filter((x) => x != null && x !== iid);
        const infer = [null, ...parRef(s, J.main.filter((i) => estInfernity(s.c[i]) && D(s.c[i].ref).genre === 'monstre'))];
        for (const t of cibles) for (const h of infer)
          acts.push(lib({ t: 'activer', iid, cible: t, invoque: h }, `Chaîne du Vide : détruire ${actifPeutVoir(s.c[t], k) ? nom(s, t) : 'la carte face verso'} (#${t})${h ? ' et invoquer ' + nom(s, h) : ''}`));
        break;
      }
      case 'C16': {
        if (type !== 'apres_combat' || !cb || cb.id !== ctx.combatId || cb.attaquant !== k || cb.cible == null) break;
        const a = s.c[cb.att], b = s.c[cb.cible];
        if (!a || a.zone !== 'm' || !a.recto || a.pos !== 'atk' || !b || b.zone !== 'm') break;
        for (const h of parRef(s, J.main.filter((i) => i !== iid && estBF(s.c[i]))))
          acts.push(lib({ t: 'activer', iid, cout: h }, `Revanche Noire (coût : ${nom(s, h)}) : ${nom(s, a.iid)} attaque de nouveau ${nomVu(s, b.iid)}, valeurs d'origine`));
        break;
      }
      case 'C21': {
        if (type !== 'declaration' || !cb || cb.cible == null) break;
        const a = s.c[cb.att], b = s.c[cb.cible];
        if (!a || !b || !a.recto || !b.recto || !estSynchro(a) || !estSynchro(b)) break;
        const opp = a.prop === k ? b : a;
        acts.push(lib({ t: 'activer', iid, cible: opp.iid }, `Attaque Mirage Synchro : échanger l'ATK et la DEF de ${nom(s, opp.iid)}`));
        break;
      }
      case 'C15':
        if (type === 'reponse_activation' && controleDompteur(s, k) && ctx.joueur != null)
          acts.push(lib({ t: 'activer', iid, lien: ctx.lien }, `Cyclone Noir en réponse à ${nom(s, ctx.iid)} (protège vos Aile Noire puis la détruit)`));
        break;
      case 'C18':
        if (type === 'invocation_synchro' && ctx.joueur === adv(k)) {
          const niv = D(s.c[ctx.iid].ref).niveau + 1;
          for (const e of parRef(s, J.extra.filter((i) => D(s.c[i].ref).niveau === niv)))
            acts.push(lib({ t: 'activer', iid, extra: e }, `Transcendance Synchro : invoquer ${nom(s, e)} (niv. ${niv})`));
        }
        break;
      case 'C22':
        if (type === 'invocation_bf' && ctx.iid != null)
          for (const m of monstresRecto(s, adv(k))) acts.push(lib({ t: 'activer', iid, cible: m.iid }, `Retour Noir : gagner ${stats(s, m).atk} LP et renvoyer ${nom(s, m.iid)} dans la main`));
        break;
      default: break;
    }
  }
  return acts;
}

function actionsCombat(s, k) {
  const acts = [], J = s.j[k];
  const def = monstres(s, adv(k));
  for (const c of monstresRecto(s, k)) {
    if (c.pos !== 'atk' || c.attaques >= 1) continue;
    if (J.sirocco && J.sirocco.tour === s.tour && J.sirocco.seul !== c.iid) continue;
    const { atk } = stats(s, c);
    for (const d of def) acts.push(lib({ t: 'attaque', iid: c.iid, cible: d.iid }, `Attaquer ${nomVu(s, d.iid)} avec ${nom(s, c.iid)} (${atk})`));
    if (!def.length) acts.push(lib({ t: 'attaque', iid: c.iid, cible: null }, `Attaque directe avec ${nom(s, c.iid)} (${atk})`));
    else if (c.ref === 'K01' && !c.annule && mainVide(s, k)) acts.push(lib({ t: 'attaque', iid: c.iid, cible: null, mode: 'archer' }, `Attaque directe (Archer, main vide) avec ${nom(s, c.iid)} (${atk})`));
    else if (reinesDispo(s, k) > 0) acts.push(lib({ t: 'attaque', iid: c.iid, cible: null, mode: 'reine' }, `Attaque directe (Reine Enfernité) avec ${nom(s, c.iid)} (${atk})`));
  }
  acts.push(...reponses(s, k, 'ouverte', {}).filter((a) => s.c[a.iid].ref !== 'K15' && s.c[a.iid].ref !== 'K13' ? true : true));
  return acts;
}

export function actionsLegales(s) {
  if (s.fin) return [];
  if (s.attente) return s.attente.options;
  const k = s.actif, acts = [];
  if (s.phase === 'principale1' || s.phase === 'principale2') {
    acts.push(...actionsPrincipales(s, k));
    if (s.phase === 'principale1' && s.tour > 1) acts.push(lib({ t: 'combat' }, 'Passer en Battle Phase'));
    acts.push(lib({ t: 'finTour' }, 'Terminer le tour'));
  } else if (s.phase === 'combat') {
    acts.push(...actionsCombat(s, k));
    acts.push(lib({ t: 'principale2' }, 'Passer en Main Phase 2'));
    acts.push(lib({ t: 'finTour' }, 'Terminer le tour'));
  }
  return acts;
}

export const joueurQuiDecide = (s) => (s.fin ? null : s.attente ? s.attente.j : s.actif);

export function cle(a) {
  const o = {};
  for (const k of Object.keys(a).sort()) if (k !== 'lib') o[k] = a[k];
  return JSON.stringify(o);
}

// ───────────────────────── Exécution ─────────────────────────
export function jouer(s, a) {
  if (s.fin) throw new Error('Duel terminé');
  const legales = actionsLegales(s);
  const ok = legales.find((x) => cle(x) === cle(a));
  if (!ok) throw new Error('Action illégale : ' + (a.lib || cle(a)));
  if (s.attente) repondre(s, ok);
  else executer(s, ok);
  avancer(s);
  return s;
}

function executer(s, a) {
  const k = s.actif, J = s.j[k];
  s.nbActionsTour++;
  switch (a.t) {
    case 'normale': {
      compter(s, s.c[a.iid].ref, 'normale');
      for (const t of a.tributs) quitterTerrain(s, t, 'cim', 'sacrifié');
      J.ns = true;
      if (a.pos === 'set') { placer(s, a.iid, 'm', { recto: false, pos: 'def' }); log(s, `${J.nom} pose un monstre face verso.`); log(s, `Vous posez ${nom(s, a.iid)}.`, k); }
      else { placer(s, a.iid, 'm', { recto: true, pos: 'atk' }); log(s, `${J.nom} invoque normalement ${nom(s, a.iid)} (#${a.iid}).`); }
      break;
    }
    case 'speciale': compter(s, s.c[a.iid].ref, 'speciale_main'); invoquerSpecial(s, k, [a.iid], { depuis: 'main', pos: a.pos, motif: 'effet de la carte' }); break;
    case 'retourner': {
      const c = s.c[a.iid]; c.recto = true; c.pos = 'atk'; c.posChangee = true;
      log(s, `${J.nom} retourne ${nom(s, a.iid)} (#${a.iid}) en attaque.`); break;
    }
    case 'position': {
      const c = s.c[a.iid]; c.pos = c.pos === 'atk' ? 'def' : 'atk'; c.posChangee = true;
      log(s, `${nom(s, a.iid)} passe en ${c.pos === 'atk' ? 'attaque' : 'défense'}.`); break;
    }
    case 'synchro': {
      compter(s, s.c[a.iid].ref, 'synchro');
      for (const m of a.mats) quitterTerrain(s, m, 'cim', 'matériel de Synchro');
      invoquerSpecial(s, k, [a.iid], { depuis: 'extra', motif: 'Invocation Synchro' });
      break;
    }
    case 'poser': {
      placer(s, a.iid, 's', { recto: false });
      log(s, `${J.nom} pose une carte face verso.`); log(s, `Vous posez ${nom(s, a.iid)}.`, k);
      break;
    }
    case 'activer': activer(s, k, a); break;
    case 'effet': effetMonstre(s, k, a); break;
    case 'designer': {
      marquer(s, k, 'designation:' + a.iid);
      J.designations[a.iid] = a.cible;
      log(s, `Patriarche Enfernité #${a.iid} protège désormais ${nom(s, a.cible)} (#${a.cible}).`);
      break;
    }
    case 'combat': s.phase = 'combat'; log(s, `${J.nom} entre en Battle Phase.`); break;
    case 'principale2': s.phase = 'principale2'; log(s, `${J.nom} passe en Main Phase 2.`); break;
    case 'attaque': {
      if (a.mode) compter(s, a.mode === 'reine' ? 'K06' : 'K01', 'attaque_directe');
      if (a.mode === 'reine') {
        if (J.utilise.reinesTour !== s.tour) { J.utilise.reinesTour = s.tour; J.utilise.reines = 0; }
        J.utilise.reines++;
      }
      s.pile.push({ op: 'attaque', att: a.iid, cible: a.cible, mode: a.mode || null });
      break;
    }
    case 'finTour': {
      s.phase = 'fin';
      log(s, `${J.nom} termine son tour (End Phase).`);
      programmer(s, [{ op: 'fenetre', j: adv(k), type: 'fin_tour', ctx: {} }, { op: 'finTour2' }]);
      break;
    }
    default: throw new Error('Action inconnue ' + a.t);
  }
}

function programmer(s, taches) { for (let i = taches.length - 1; i >= 0; i--) s.pile.push(taches[i]); }

// Activation d'une Magie, d'un Piège ou de l'effet rapide de Damascus.
function activer(s, k, a) {
  const c = s.c[a.iid], J = s.j[k], d = D(c.ref);
  compter(s, c.ref, 'activation');
  if (c.ref === 'C02') {
    mettre(s, a.iid, 'cim');
    log(s, `${J.nom} envoie Damascus de sa main au Cimetière.`);
    const m = s.c[a.cible];
    if (surTerrain(m) && m.recto) { m.mods.push({ atk: 500, fin: 'tour', src: 'Damascus' }); log(s, `${nom(s, m.iid)} gagne 500 ATK jusqu'à la fin du tour (${stats(s, m).atk}).`); }
    return;
  }
  // Bouclier déjà face recto : application de l'effet continu, pas une nouvelle activation.
  if (c.ref === 'K15' && c.recto) { appliquerBouclier(s, k); return; }
  if (c.zone === 'main') placer(s, a.iid, 's', { recto: true }); else c.recto = true;
  // Coût de Revanche Noire
  if (c.ref === 'C16') { mettre(s, a.cout, 'cim'); log(s, `${J.nom} envoie ${nom(s, a.cout)} de sa main au Cimetière (coût).`); }
  // Contrat : la défausse est un coût payé à l'activation ? Non : elle fait partie de la résolution (texte manga).
  log(s, `${J.nom} active ${d.nom} (#${a.iid}).`);
  const lien = s.chaine.length;
  s.chaine.push({ iid: a.iid, j: k, params: { ...a }, protegeBF: false, protecteur: null, detruireApres: false });
  programmer(s, [
    { op: 'fenetre', j: adv(k), type: 'reponse_activation', ctx: { lien, iid: a.iid, joueur: k } },
    { op: 'resoudre', lien },
    { op: 'apresResolution', lien },
  ]);
}

function appliquerBouclier(s, k) {
  marquer(s, k, 'bouclier');
  if (s.combat) { s.combat.bouclier = true; log(s, `Bouclier du Vide : ce combat ne détruira pas le monstre de ${s.j[k].nom} et ne lui infligera aucun dégât de combat.`); }
}

function resoudre(s, lien) {
  const L = s.chaine[lien], k = L.j, p = L.params, c = s.c[L.iid], J = s.j[k];
  const ref = c.ref;
  const cause = { type: 'effet', par: k, src: L.iid, genre: D(ref).genre, lien };
  switch (ref) {
    case 'K12': {
      const def = J.main.slice();
      for (const i of def) mettre(s, i, 'cim');
      log(s, `Contrat du Vide : ${J.nom} défausse ${def.length} carte${def.length > 1 ? 's' : ''} (${def.map((i) => nom(s, i)).join(', ')}).`);
      if (p.invoque) {
        const cible = def.find((i) => s.c[i].ref === p.invoque && s.c[i].zone === 'cim');
        if (cible) invoquerSpecial(s, k, [cible], { depuis: 'cim', motif: 'Contrat du Vide' });
      }
      break;
    }
    case 'K13': log(s, 'Chaudron du Vide est face recto : sa protection est prête.'); break;
    case 'K15': if (s.combat && s.combat.attaquant === adv(k)) appliquerBouclier(s, k); else log(s, 'Bouclier du Vide est face recto.'); break;
    case 'K14': {
      if (p.cible != null && surTerrain(s.c[p.cible])) detruire(s, [p.cible], cause);
      else log(s, 'Chaîne du Vide : la cible a disparu, aucune destruction.');
      if (p.invoque != null) {
        if (s.c[p.invoque].zone === 'main') invoquerSpecial(s, k, [p.invoque], { depuis: 'main', motif: 'Chaîne du Vide' });
        else log(s, "Chaîne du Vide : le monstre choisi n'est plus dans la main.");
      } else log(s, 'Chaîne du Vide : aucun Enfernité invoqué depuis la main (échec partiel consigné).');
      break;
    }
    case 'C15': {
      const cibleL = s.chaine[p.lien];
      if (cibleL) { cibleL.protegeBF = true; cibleL.protecteur = k; cibleL.detruireApres = true; cibleL.cyclone = L.iid;
        log(s, `Cyclone Noir : ${nom(s, cibleL.iid)} se résoudra, mais ne pourra pas détruire les Aile Noire de ${J.nom}.`); }
      break;
    }
    case 'C16': {
      const cb = s.combat;
      const a = cb && s.c[cb.att], b = cb && cb.cible != null && s.c[cb.cible];
      if (a && b && a.zone === 'm' && b.zone === 'm' && a.recto) s.aDeclencher.push({ op: 'attaque', att: a.iid, cible: b.iid, mode: 'revanche' });
      else log(s, "Revanche Noire : l'un des monstres a quitté le terrain, pas de second combat.");
      break;
    }
    case 'C17': {
      if (nbSynchrosTerrain(s) >= 3) piocher(s, k, 2); else log(s, 'Credo Synchro : moins de 3 Synchro sur le terrain, aucune pioche.');
      break;
    }
    case 'C18': {
      if (s.c[p.extra].zone === 'extra') invoquerSpecial(s, k, [p.extra], { depuis: 'extra', motif: 'Transcendance Synchro' });
      break;
    }
    case 'C19': {
      const m = s.c[p.cible];
      if (m && m.zone === 'm' && m.recto) { m.fixe = { atk: D(m.ref).atk, def: D(m.ref).def, jusqua: 'tour' }; log(s, `Flèche Ailes Noires : ${nom(s, m.iid)} revient à ${m.fixe.atk} ATK / ${m.fixe.def} DEF jusqu'à la fin du tour.`); }
      else log(s, 'Flèche Ailes Noires : la cible a disparu.');
      break;
    }
    case 'C20': {
      const cands = J.cim.filter((i) => estBF(s.c[i]) && estMonstre(s.c[i].ref) && s.c[i].detruitTour === s.tour)
        .sort((x, y) => (s.c[y].ref === p.porteur) - (s.c[x].ref === p.porteur) || D(s.c[y].ref).atk - D(s.c[x].ref).atk);
      const faits = invoquerSpecial(s, k, cands.slice(0, zonesLibres(s, k, 'm')), { depuis: 'cim', motif: 'Union Delta' });
      const porteur = faits.find((i) => s.c[i].ref === p.porteur) ?? faits[0];
      if (porteur == null) { log(s, 'Union Delta : aucun monstre invoqué.'); break; }
      const autres = monstresRecto(s, k).filter((m) => estBF(m) && m.iid !== porteur);
      let n = 0;
      for (const m of autres) {
        if (!zonesLibres(s, k, 's')) { log(s, `Union Delta : plus de zone Magie/Piège, ${nom(s, m.iid)} reste un monstre.`); continue; }
        retirer(s, m.iid); reinitialiser(m);
        const slot = J.s.indexOf(null); J.s[slot] = m.iid; m.zone = 's'; m.recto = true; m.equipeA = porteur; m.tourPose = s.tour; n++;
      }
      log(s, `Union Delta : ${n} carte${n > 1 ? 's' : ''} équipée${n > 1 ? 's' : ''} à ${nom(s, porteur)} (#${porteur}) → ${stats(s, s.c[porteur]).atk} ATK.`);
      break;
    }
    case 'C21': {
      const m = s.c[p.cible];
      if (m && m.zone === 'm' && m.recto) { const st = stats(s, m); m.fixe = { atk: st.def, def: st.atk, jusqua: 'tour' }; log(s, `Attaque Mirage Synchro : ${nom(s, m.iid)} passe à ${st.def} ATK / ${st.atk} DEF jusqu'à la fin du tour.`); }
      break;
    }
    case 'C22': {
      const m = s.c[p.cible];
      if (m && m.zone === 'm' && m.recto) { gagnerLP(s, k, stats(s, m).atk); quitterTerrain(s, m.iid, 'main', 'renvoyé dans la main'); }
      else log(s, 'Retour Noir : la cible a disparu.');
      break;
    }
    default: log(s, `${D(ref).nom} n'a aucun effet de résolution.`);
  }
}

function apresResolution(s, lien) {
  const L = s.chaine[lien];
  if (!L) return;
  const c = s.c[L.iid], d = D(c.ref);
  if (c.zone === 's' && d.sous !== 'continu' && !c.equipeA) mettre(s, L.iid, 'cim');
  if (L.detruireApres && surTerrain(c)) detruire(s, [L.iid], { type: 'effet', par: L.protecteur, src: L.cyclone, genre: 'magie' });
  // Dragon Ogre (version A) : après la résolution d'une Magie/Piège adverse.
  const o = adv(L.j);
  if (mainVide(s, o)) for (const m of monstresRecto(s, o)) {
    if (m.ref !== 'K11' || m.annule || utilise(s, o, 'ogre:' + m.iid)) continue;
    marquer(s, o, 'ogre:' + m.iid);
    m.mods.push({ atk: 500, fin: 'tour', src: 'Ogre' }); compter(s, 'K11', 'bonus_500');
    log(s, `Dragon Ogre du Néant (#${m.iid}) gagne 500 ATK jusqu'à la fin du tour après la résolution de ${d.nom} (${stats(s, m).atk}).`);
  }
  s.chaine.length = lien;
}

function effetMonstre(s, k, a) {
  const c = s.c[a.iid], J = s.j[k];
  compter(s, c.ref, 'effet');
  switch (c.ref) {
    case 'K07': {
      const def = J.main.slice();
      for (const i of def) mettre(s, i, 'cim');
      log(s, `Sage Enfernité : ${J.nom} défausse toute sa main (${def.map((i) => nom(s, i)).join(', ')}).`);
      break;
    }
    case 'K03': {
      mettre(s, a.iid, 'banni');
      log(s, `${J.nom} bannit Général Enfernité de son Cimetière.`);
      invoquerSpecial(s, k, a.cibles.filter((i) => s.c[i].zone === 'cim'), { depuis: 'cim', annule: true, motif: 'Général Enfernité' });
      break;
    }
    case 'C03': {
      marquer(s, k, 'gale:' + a.iid);
      const m = s.c[a.cible], st = stats(s, m);
      m.mods.push({ atk: -(st.atk - Math.floor(st.atk / 2)), def: -(st.def - Math.floor(st.def / 2)), src: 'Mistral' });
      const n = stats(s, m);
      log(s, `Mistral : ${nom(s, m.iid)} passe de ${st.atk}/${st.def} à ${n.atk}/${n.def}.`);
      break;
    }
    case 'C10': {
      marquer(s, k, 'sirocco:' + a.iid);
      const m = s.c[a.cible];
      const bonus = monstresRecto(s, k).filter((x) => estBF(x) && x.iid !== m.iid).reduce((t, x) => t + stats(s, x).atk, 0);
      m.mods.push({ atk: bonus, fin: 'tour', src: 'Sirocco' });
      J.sirocco = { tour: s.tour, seul: m.iid };
      log(s, `Sirocco : ${nom(s, m.iid)} gagne ${bonus} ATK (${stats(s, m).atk}) ; vos autres monstres ne peuvent pas attaquer ce tour.`);
      break;
    }
    case 'C11': marquer(s, k, 'gram:' + a.iid); invoquerSpecial(s, k, [a.cible], { depuis: 'main', motif: 'Gram' }); break;
    case 'C13': marquer(s, k, 'joe:' + a.iid); invoquerSpecial(s, k, [a.cible], { depuis: 'cim', motif: 'Joe' }); break;
    default: throw new Error('Effet de monstre inconnu ' + c.ref);
  }
}

// ───────────────────────── Combat ─────────────────────────
function declarerAttaque(s, t) {
  const a = s.c[t.att], k = a.prop;
  if (t.mode !== 'revanche') a.attaques++;
  const id = ++s.ncombat;
  s.combat = { id, att: t.att, cible: t.cible, direct: t.cible == null, attaquant: k, defenseur: adv(k), bouclier: false, degats: { 0: 0, 1: 0 }, annule: false };
  const txtCible = t.cible == null ? 'directement' : `${nomVu(s, t.cible)} (#${t.cible})`;
  const mode = t.mode === 'reine' ? ' grâce à Reine Enfernité' : t.mode === 'archer' ? " (Archer, main vide)" : t.mode === 'revanche' ? ' (second combat de Revanche Noire)' : '';
  log(s, `${s.j[k].nom} attaque ${txtCible} avec ${nom(s, t.att)} (#${t.att})${mode}.`);
  if (t.mode === 'revanche') {
    const b = s.c[t.cible];
    b.fixe = { atk: D(b.ref).atk, def: D(b.ref).def, jusqua: 'combat', combat: id };
    log(s, `Pendant ce combat, ${nom(s, b.iid)} est fixé à ${b.fixe.atk} ATK / ${b.fixe.def} DEF.`);
  }
  const taches = [];
  const cible = t.cible != null && s.c[t.cible];
  if (cible && cible.recto && cible.ref === 'C13' && !cible.annule && monstresRecto(s, cible.prop).some((m) => estBF(m) && m.iid !== cible.iid))
    taches.push({ op: 'declencheur', j: cible.prop, kind: 'joe', ctx: { combat: id } });
  taches.push({ op: 'fenetres', type: 'declaration', ctx: { combatId: id }, ordre: [adv(k), k], i: 0, passes: 0 });
  taches.push({ op: 'degatsCombat', combat: id });
  taches.push({ op: 'fenetres', type: 'apres_combat', ctx: { combatId: id }, ordre: [adv(k), k], i: 0, passes: 0 });
  taches.push({ op: 'finCombat', combat: id });
  programmer(s, taches);
}

function degatsCombat(s, id) {
  const cb = s.combat;
  if (!cb || cb.id !== id) return;
  const a = s.c[cb.att];
  if (!a || a.zone !== 'm' || !a.recto || a.pos !== 'atk') { cb.annule = true; log(s, "L'attaquant n'est plus en état d'attaquer : le combat n'a pas lieu."); return; }
  if (cb.cible != null) {
    const b = s.c[cb.cible];
    if (!b || b.zone !== 'm' || b.prop !== cb.defenseur) { cb.annule = true; log(s, "La cible a quitté le terrain : l'attaque s'arrête."); return; }
    if (!b.recto) { b.recto = true; log(s, `La carte attaquée est révélée : ${nom(s, b.iid)} (${stats(s, b).atk}/${stats(s, b).def}).`); }
  }
  const A = stats(s, a).atk;
  const bouclier = cb.bouclier;
  const aDetruire = [];
  if (cb.cible == null) {
    if (!bouclier) infliger(s, cb.defenseur, A, 'combat', cb.att);
    else log(s, 'Bouclier du Vide : aucun dégât de combat.');
  } else {
    const b = s.c[cb.cible], sb = stats(s, b);
    if (b.pos === 'atk') {
      log(s, `Calcul : ${A} contre ${sb.atk}.`);
      if (A > sb.atk) { aDetruire.push(b.iid); if (!bouclier) infliger(s, cb.defenseur, A - sb.atk, 'combat', cb.att); }
      else if (A < sb.atk) { aDetruire.push(a.iid); infliger(s, cb.attaquant, sb.atk - A, 'combat', b.iid); }
      else if (A > 0) aDetruire.push(a.iid, b.iid);
    } else {
      log(s, `Calcul : ${A} contre ${sb.def} DEF.`);
      if (A > sb.def) { aDetruire.push(b.iid); if (a.ref === 'C01' && !a.annule && !bouclier) infliger(s, cb.defenseur, A - sb.def, 'combat', cb.att); }
      else if (A < sb.def) infliger(s, cb.attaquant, sb.def - A, 'combat', b.iid);
    }
    if (bouclier && aDetruire.includes(b.iid)) { /* la protection est vérifiée dans detruire() */ }
  }
  const detruits = detruire(s, aDetruire, { type: 'combat' });
  if (cb.cible != null && detruits.includes(cb.cible) && s.c[cb.cible].zone === 'cim' && a.ref === 'C09' && !a.annule && a.zone === 'm')
    s.aDeclencher.push({ op: 'declencheur', j: cb.attaquant, kind: 'shura', ctx: {} });
}

function finCombat(s, id) {
  for (const c of Object.values(s.c)) if (c.fixe && c.fixe.jusqua === 'combat' && c.fixe.combat === id) c.fixe = null;
  if (s.combat && s.combat.id === id) s.combat = null;
}

// ───────────────────────── Fin de tour ─────────────────────────
function finTour2(s) {
  for (const c of Object.values(s.c)) {
    c.mods = c.mods.filter((m) => m.fin !== 'tour');
    if (c.fixe && c.fixe.jusqua === 'tour') c.fixe = null;
  }
  programmer(s, [{ op: 'limiteMain' }, { op: 'horloge' }, { op: 'debutTour' }]);
}

function debutTour(s) {
  if (s.tour >= LIMITE_TOURS) {
    s.fin = { egalite: true, gagnant: null, cause: `limite de ${LIMITE_TOURS} tours (anomalie à signaler)` };
    log(s, `ÉGALITÉ : limite de ${LIMITE_TOURS} tours atteinte. C'est une anomalie à signaler.`);
    return;
  }
  s.tour++;
  s.actif = adv(s.actif);
  s.nbActionsTour = 0;
  const k = s.actif, J = s.j[k];
  J.ns = false;
  for (const c of monstres(s, k)) { c.attaques = 0; c.posChangee = false; }
  log(s, `Tour ${s.tour} — ${J.nom}.`);
  s.phase = 'pioche';
  piocher(s, k, 1);
  s.phase = 'principale1';
}

// ───────────────────────── Fenêtres et déclencheurs ─────────────────────────
const PASSER = { t: 'passer', lib: 'Ne rien activer' };

function optionsDeclencheur(s, t) {
  const k = t.j, J = s.j[k], ctx = t.ctx, opts = [];
  switch (t.kind) {
    case 'chevalier': {
      const c = s.c[ctx.iid];
      if (c.zone !== 'cim' || !J.main.length || !zonesLibres(s, k, 'm')) return { opts: [] };
      opts.push(lib({ t: 'rep', choix: 'oui' }, `Défausser toute votre main (${J.main.length}) pour ressusciter Chevalier Enfernité`));
      opts.push(lib({ t: 'rep', choix: 'non' }, 'Ne pas utiliser Chevalier Enfernité'));
      return { opts, titre: 'Chevalier Enfernité a été détruit.' };
    }
    case 'pinaka': {
      const cands = parRef(s, J.cim.filter((i) => i !== ctx.iid && estBF(s.c[i]) && D(s.c[i].ref).genre === 'monstre'));
      for (const i of cands) opts.push(lib({ t: 'rep', choix: i }, `Ajouter ${nom(s, i)} à votre main`));
      return { opts, titre: 'Pinaki : ajoutez 1 monstre « Aile Noire » de votre Cimetière à votre main.' };
    }
    case 'shura': {
      if (!zonesLibres(s, k, 'm')) return { opts: [] };
      const cands = parRef(s, J.deck.filter((i) => estBF(s.c[i]) && D(s.c[i].ref).genre === 'monstre' && D(s.c[i].ref).atk <= 1500));
      for (const i of cands) opts.push(lib({ t: 'rep', choix: i }, `Invoquer ${nom(s, i)} depuis le deck (effets désactivés)`));
      if (opts.length) opts.push(lib({ t: 'rep', choix: 'non' }, "Ne pas utiliser l'effet de Shura"));
      return { opts, titre: 'Shura a détruit un monstre au combat.' };
    }
    case 'plumenoire': {
      const c = s.c[ctx.iid];
      if (c.zone !== 'm' || !c.recto) return { opts: [] };
      const n = Math.min(Math.floor(ctx.n / 400), J.deck.length);
      for (let x = n; x >= 0; x--) opts.push(lib({ t: 'rep', choix: x }, x ? `Envoyer ${x} carte${x > 1 ? 's' : ''} du dessus du deck au Cimetière` : "N'envoyer aucune carte"));
      return { opts, titre: `Dragon Ragesombre Plumenoire : ${ctx.n} dégâts subis, jusqu'à ${n} carte(s).` };
    }
    case 'joe': {
      const cb = s.combat;
      if (!cb || cb.id !== ctx.combat) return { opts: [] };
      for (const m of monstresRecto(s, k).filter((m) => estBF(m) && m.iid !== cb.cible)) opts.push(lib({ t: 'rep', choix: m.iid }, `Transférer l'attaque sur ${nom(s, m.iid)} (#${m.iid})`));
      opts.push(lib({ t: 'rep', choix: 'non' }, "Laisser l'attaque sur Joe"));
      return { opts, titre: 'Joe est attaqué.' };
    }
    case 'nothung': {
      for (const m of monstresRecto(s, adv(k))) opts.push(lib({ t: 'rep', choix: m.iid }, `${nom(s, m.iid)} perd 800 ATK`));
      return { opts, titre: 'Nothung : choisissez le monstre adverse qui perd 800 ATK.', auto800: true };
    }
    case 'defausse': {
      for (const i of J.main) opts.push(lib({ t: 'rep', choix: i }, `Défausser ${nom(s, i)}`));
      return { opts, titre: `Limite de main (${LIMITE_MAIN}) : défaussez une carte.` };
    }
    default: return { opts: [] };
  }
}

function executerTache(s, t) {
  switch (t.op) {
    case 'attaque': {
      const a = s.c[t.att];
      if (!a || a.zone !== 'm') return;
      declarerAttaque(s, t);
      return;
    }
    case 'degatsCombat': return degatsCombat(s, t.combat);
    case 'finCombat': return finCombat(s, t.combat);
    case 'resoudre': return resoudre(s, t.lien);
    case 'apresResolution': return apresResolution(s, t.lien);
    case 'finTour2': return finTour2(s);
    case 'debutTour': return debutTour(s);
    case 'horloge': {
      const J = s.j[s.actif];
      if (J.zero && !J.zero.fin) { J.zero.horloge++; log(s, `Fin du tour de ${J.nom} en État Zéro : Horloge du Néant ${J.zero.horloge}/${CRANS_HORLOGE}.`); }
      return;
    }
    case 'limiteMain': {
      if (s.j[s.actif].main.length > LIMITE_MAIN) return attendre(s, { op: 'declencheur', j: s.actif, kind: 'defausse', ctx: {} });
      return;
    }
    case 'fenetre': {
      const opts = reponses(s, t.j, t.type, t.ctx);
      if (!opts.length) return;
      s.attente = { j: t.j, tache: t, type: t.type, titre: titreFenetre(s, t), options: [...opts, PASSER] };
      return;
    }
    case 'fenetres': {
      const j = t.ordre[t.i];
      const opts = reponses(s, j, t.type, t.ctx);
      if (!opts.length) { passerFenetres(s, t); return; }
      s.attente = { j, tache: t, type: t.type, titre: titreFenetre(s, t), options: [...opts, PASSER] };
      return;
    }
    case 'declencheur': return attendre(s, t);
    default: throw new Error('Tâche inconnue ' + t.op);
  }
}

function attendre(s, t) {
  const { opts, titre, auto800 } = optionsDeclencheur(s, t);
  if (t.kind === 'nothung' && auto800 && !t.degatsFaits) {
    t.degatsFaits = true;
    infliger(s, adv(t.j), 800, 'effet', t.ctx.iid);
    verifierFin(s);
    if (s.fin) return;
    if (!opts.length) { log(s, "Nothung : aucun monstre adverse face recto, pas de baisse d'ATK."); return; }
    if (opts.length === 1) { repondreDeclencheur(s, t, opts[0]); return; }
  }
  if (!opts.length) return;
  s.attente = { j: t.j, tache: t, type: 'declencheur', titre, options: opts };
}

function passerFenetres(s, t) {
  const n = { ...t, passes: t.passes + 1, i: 1 - t.i };
  if (n.passes >= 2) return;
  s.pile.push(n);
}

function titreFenetre(s, t) {
  const cb = s.combat;
  switch (t.type) {
    case 'declaration': return cb ? `Attaque déclarée : ${nom(s, cb.att)} → ${cb.cible == null ? 'attaque directe' : nomVu(s, cb.cible)}. Réponse ?` : 'Réponse ?';
    case 'apres_combat': return 'Fin du combat. Réponse ?';
    case 'reponse_activation': return `${s.j[t.ctx.joueur].nom} active ${nom(s, t.ctx.iid)}. Réponse ?`;
    case 'invocation_synchro': return `${s.j[t.ctx.joueur].nom} invoque ${nom(s, t.ctx.iid)} par invocation spéciale. Réponse ?`;
    case 'invocation_bf': return `${nom(s, t.ctx.iid)} vient d'être invoqué spécialement seul. Réponse ?`;
    case 'fin_tour': return `End Phase de ${s.j[s.actif].nom}. Réponse ?`;
    default: return 'Réponse ?';
  }
}

function repondre(s, opt) {
  const at = s.attente;
  s.attente = null;
  const t = at.tache;
  if (t.op === 'declencheur') return repondreDeclencheur(s, t, opt);
  if (t.op === 'fenetre') { if (opt.t !== 'passer') activer(s, at.j, opt); return; }
  if (t.op === 'fenetres') {
    if (opt.t === 'passer') return passerFenetres(s, t);
    s.pile.push({ ...t, passes: 0, i: 1 - t.i });
    activer(s, at.j, opt);
  }
}

function repondreDeclencheur(s, t, opt) {
  const k = t.j, J = s.j[k], ch = opt.choix;
  if (!['non', 0].includes(ch)) compter(s, { chevalier: 'K04', pinaka: 'C07', shura: 'C09', plumenoire: 'C14', joe: 'C13', nothung: 'C12', defausse: 'limite' }[t.kind], 'declencheur');
  switch (t.kind) {
    case 'chevalier': {
      if (ch !== 'oui') { log(s, `${J.nom} n'utilise pas Chevalier Enfernité.`); return; }
      const def = J.main.slice();
      for (const i of def) mettre(s, i, 'cim');
      log(s, `${J.nom} défausse toute sa main (${def.length} carte${def.length > 1 ? 's' : ''}) pour Chevalier Enfernité.`);
      invoquerSpecial(s, k, [t.ctx.iid], { depuis: 'cim', motif: 'Chevalier Enfernité' });
      return;
    }
    case 'pinaka': mettre(s, ch, 'main'); log(s, `Pinaki : ${J.nom} ajoute ${nom(s, ch)} de son Cimetière à sa main.`); return;
    case 'shura': {
      if (ch === 'non') return;
      invoquerSpecial(s, k, [ch], { depuis: 'deck', annule: true, motif: 'Shura' });
      melanger(s, J.deck); log(s, `${J.nom} mélange son deck.`);
      return;
    }
    case 'plumenoire': {
      const envoyes = [];
      for (let x = 0; x < ch && J.deck.length; x++) { const i = J.deck.pop(); mettre(s, i, 'cim'); envoyes.push(i); }
      const nm = envoyes.filter((i) => estMonstre(s.c[i].ref)).length;
      const dr = s.c[t.ctx.iid];
      if (envoyes.length) log(s, `Plumenoire : ${J.nom} envoie ${envoyes.map((i) => nom(s, i)).join(', ')} au Cimetière (${nm} monstre${nm > 1 ? 's' : ''}).`);
      if (nm && dr.zone === 'm') { dr.mods.push({ atk: 400 * nm, src: 'Plumenoire' }); log(s, `Dragon Ragesombre Plumenoire gagne ${400 * nm} ATK (${stats(s, dr).atk}).`); }
      return;
    }
    case 'joe': {
      if (ch === 'non' || !s.combat) return;
      s.combat.cible = ch;
      log(s, `Joe transfère l'attaque sur ${nom(s, ch)} (#${ch}).`);
      return;
    }
    case 'nothung': {
      const m = s.c[ch];
      if (m.zone === 'm') { m.mods.push({ atk: -800, src: 'Nothung' }); log(s, `Nothung : ${nom(s, ch)} perd 800 ATK (${stats(s, m).atk}).`); }
      return;
    }
    case 'defausse': mettre(s, ch, 'cim'); log(s, `${J.nom} défausse ${nom(s, ch)} (limite de main).`); s.pile.push({ op: 'limiteMain' }); return;
    default: return;
  }
}

// Fait avancer le duel jusqu'à la prochaine décision.
export function avancer(s) {
  let garde = 0;
  for (;;) {
    if (++garde > 5000) throw new Error('Boucle du moteur');
    if (s.aDeclencher.length) programmer(s, s.aDeclencher.splice(0));
    majDesignations(s);
    verifierFin(s);
    if (s.fin || s.attente) return s;
    if (!s.pile.length) return s;
    executerTache(s, s.pile.pop());
  }
}

// ───────────────────────── Explications pour l'interface ─────────────────────────
// Renvoie les actions possibles avec cette carte, ou les raisons pour lesquelles elle est grisée.
export function diagnostic(s, k, iid) {
  const c = s.c[iid];
  if (!c) return { actions: [], raisons: ['Carte inconnue.'] };
  const acts = (s.attente ? (s.attente.j === k ? s.attente.options : []) : (s.actif === k ? actionsLegales(s) : []))
    .filter((a) => a.iid === iid || (a.iid && s.c[a.iid].ref === c.ref && s.c[a.iid].zone === c.zone && c.zone === 'main') || (a.cible === iid && a.t === 'designer'));
  return { actions: acts, raisons: raisons(s, k, c) };
}

function raisons(s, k, c) {
  const r = [], d = D(c.ref), J = s.j[k];
  if (s.fin) return ['Le duel est terminé.'];
  if (c.prop !== k) {
    if (c.zone === 'm' && c.recto) {
      const st = stats(s, c);
      r.push(`Monstre adverse : ${st.atk} ATK / ${st.def} DEF${c.annule ? ', effets désactivés' : ''}.`);
      if (patriarcheProtege(s, c)) r.push('Protégé par Patriarche Enfernité.');
    }
    return r.length ? r : ['Carte adverse.'];
  }
  const tourOk = s.actif === k && !s.attente;
  if (s.attente && s.attente.j !== k) r.push("L'adversaire doit répondre : attendez.");
  else if (s.attente) r.push('Une décision est en attente : répondez dans le panneau.');
  else if (!tourOk) r.push("Ce n'est pas votre tour : cette carte ne peut servir que dans une fenêtre de réponse.");
  const enMP = s.phase === 'principale1' || s.phase === 'principale2';
  if (c.zone === 'main') {
    if (estMonstre(c.ref)) {
      if (tourOk && !enMP) r.push("Les invocations se font pendant la Main Phase.");
      if (J.ns) r.push('Invocation normale déjà utilisée ce tour.');
      const n = niveauSacrifices(d.niveau);
      if (n && monstres(s, k).length < n && !(c.ref === 'C10' && monstres(s, adv(k)).length && !monstres(s, k).length)) r.push(`Niveau ${d.niveau} : ${n} sacrifice${n > 1 ? 's' : ''} nécessaire${n > 1 ? 's' : ''}.`);
      if (['C01', 'C03', 'C04', 'C06', 'C08'].includes(c.ref)) { const p = peutInvoquerDepuisMain(s, k, c); if (p) r.push('Invocation spéciale impossible : ' + p + '.'); }
      if (c.ref === 'C02') r.push('Damascus : effet rapide utilisable pendant votre Main Phase ou quand une attaque est déclarée, si vous contrôlez un « Aile Noire » face recto.');
      if (!zonesLibres(s, k, 'm')) r.push('Aucune zone Monstre libre.');
    } else {
      if (!zonesLibres(s, k, 's')) r.push('Aucune zone Magie/Piège libre.');
      if (c.ref === 'K12') { const n = J.main.length - 1; if (n < 3) r.push(`Contrat du Vide : il faut au moins 3 autres cartes en main (vous en avez ${n}).`); }
      if (c.ref === 'C17') r.push(`Credo Synchro : il faut 3 monstres Synchro face recto sur le terrain (il y en a ${nbSynchrosTerrain(s)}).`);
      if (c.ref === 'C15') r.push(controleDompteur(s, k) ? "Cyclone Noir : s'active seulement en réponse à l'activation d'une Magie ou d'un Piège." : 'Cyclone Noir : il faut contrôler un « Dompteur Aile Noire » (Joe).');
      if (c.ref === 'C16') r.push("Revanche Noire : seulement à la fin d'un combat où votre monstre a attaqué un monstre adverse.");
      if (c.ref === 'C18') r.push('Transcendance Synchro : seulement quand votre adversaire invoque spécialement un monstre Synchro.');
      if (d.genre === 'piege') { const p = pieceActivable(s, k, c); if (p) r.push(p.charAt(0).toUpperCase() + p.slice(1) + '.'); }
      if (c.ref === 'K16') r.push("Portail Zéro du Vide n'agit que depuis le Cimetière : il faut le défausser (Sage, Contrat, Chevalier).");
      if (tourOk && !enMP) r.push('Poser une carte se fait pendant la Main Phase.');
    }
  } else if (c.zone === 's') {
    const p = pieceActivable(s, k, c);
    if (c.equipeA) r.push(`Équipée à ${nom(s, c.equipeA)} (+500 ATK).`);
    else if (p) r.push(p.charAt(0).toUpperCase() + p.slice(1) + '.');
    if (c.ref === 'K14') r.push('Chaîne du Vide : seulement après les dégâts de combat d\'une attaque directe que vous subissez.');
    if (c.ref === 'K15') r.push(mainVide(s, k) ? (utilise(s, k, 'bouclier') ? 'Bouclier du Vide déjà utilisé ce tour.' : "Bouclier du Vide : s'utilise quand un monstre adverse déclare une attaque.") : 'Bouclier du Vide : votre main doit être vide.');
    if (c.ref === 'K13') r.push(mainVide(s, k) ? (utilise(s, k, 'chaudron') ? 'Chaudron du Vide déjà utilisé ce tour.' : "Chaudron du Vide : s'applique automatiquement à la prochaine destruction par effet.") : 'Chaudron du Vide : votre main doit être vide.');
    if (c.ref === 'K16') r.push("Portail Zéro du Vide n'agit pas depuis le terrain, seulement depuis le Cimetière.");
    if (c.ref === 'C20') r.push('Union Delta : il faut un monstre « Aile Noire » détruit ce tour dans votre Cimetière et une zone Monstre libre.');
    if (c.ref === 'C21') r.push('Attaque Mirage Synchro : seulement quand un de vos Synchro et un Synchro adverse vont combattre.');
    if (c.ref === 'C22') r.push('Retour Noir : seulement quand exactement 1 monstre « Aile Noire » est invoqué spécialement sur votre terrain.');
    if (c.ref === 'C15') r.push(controleDompteur(s, k) ? "Cyclone Noir : en réponse à l'activation d'une Magie ou d'un Piège." : 'Cyclone Noir : il faut contrôler un « Dompteur Aile Noire » (Joe).');
    if (c.ref === 'C18') r.push('Transcendance Synchro : quand votre adversaire invoque spécialement un Synchro, avec un Synchro de niveau +1 dans votre Extra Deck.');
    if (c.ref === 'C16') r.push("Revanche Noire : à la fin d'un combat où votre monstre a attaqué un monstre adverse.");
    if (c.ref === 'C19') r.push('Flèche Ailes Noires : pendant votre Main Phase, à la déclaration d\'une attaque, après un combat ou en End Phase.');
  } else if (c.zone === 'm') {
    const st = stats(s, c);
    r.push(`${st.atk} ATK / ${st.def} DEF, ${c.pos === 'atk' ? 'attaque' : 'défense'}${c.recto ? '' : ', face verso'}${c.annule ? ', effets désactivés' : ''}.`);
    if (patriarcheProtege(s, c)) r.push('Protégé par Patriarche Enfernité.');
    if (s.phase === 'combat' && tourOk) {
      if (c.pos !== 'atk') r.push('En défense : ne peut pas attaquer.');
      else if (c.attaques) r.push('A déjà attaqué ce tour.');
      else if (J.sirocco && J.sirocco.tour === s.tour && J.sirocco.seul !== c.iid) r.push('Sirocco : seul le monstre choisi peut attaquer ce tour.');
    }
    if (s.tour === 1 && s.actif === k) r.push("Premier tour du duel : pas d'attaque.");
    if (c.tourArrivee === s.tour) r.push('Arrivé ce tour : sa position ne peut pas changer.');
    if (c.ref === 'K07') r.push(J.main.length ? 'Sage : effet utilisable pendant votre Main Phase.' : 'Sage : votre main est déjà vide.');
    if (c.ref === 'C03' && utilise(s, k, 'gale:' + c.iid)) r.push('Mistral : effet déjà utilisé ce tour.');
    if (c.ref === 'C10') r.push(utilise(s, k, 'sirocco:' + c.iid) ? 'Sirocco : effet déjà utilisé ce tour.' : 'Sirocco : effet utilisable seulement en Main Phase 1.');
    if (c.ref === 'C11') r.push(utilise(s, k, 'gram:' + c.iid) ? 'Gram : effet déjà utilisé ce tour.' : 'Gram : il faut un « Aile Noire » de niveau 4 ou moins en main et une zone libre.');
    if (c.ref === 'C13') r.push(utilise(s, k, 'joe:' + c.iid) ? 'Joe : effet déjà utilisé ce tour.' : 'Joe : il faut un « Aile Noire » de niveau 5 ou plus au Cimetière et une zone libre.');
    if (c.ref === 'K09' || c.ref === 'K08') r.push(mainVide(s, k) && !c.annule ? 'Bonus de 800 actif (main vide).' : 'Bonus de 800 inactif (main non vide ou effets désactivés).');
    if (c.ref === 'K01') r.push(mainVide(s, k) && !c.annule ? 'Attaque directe possible (main vide).' : 'Attaque directe impossible : main non vide ou effets désactivés.');
    if (c.ref === 'K11') r.push(utilise(s, k, 'ogre:' + c.iid) ? 'Bonus de 500 déjà obtenu ce tour.' : 'Gagne 500 ATK après la résolution d\'une Magie ou d\'un Piège adverse, si votre main est vide.');
    if (J.zero && J.zero.lien === c.iid) r.push(`Dragon lié à l'État Zéro : s'il quitte le terrain, vous perdez. Horloge ${J.zero.horloge}/${CRANS_HORLOGE}.`);
  } else if (c.zone === 'cim') {
    if (c.ref === 'K02') r.push(mainVide(s, k) ? (Object.keys(J.designations).includes(String(c.iid)) ? `Actif : protège ${nom(s, J.designations[c.iid])} (#${J.designations[c.iid]}).` : 'Actif, mais aucun monstre face recto à protéger.') : 'Inactif : votre main doit être vide.');
    if (c.ref === 'K05') r.push(mainVide(s, k) ? 'Actif : vous ne pouvez pas piocher.' : 'Inactif : votre main doit être vide.');
    if (c.ref === 'K06') r.push(mainVide(s, k) ? `Actif : ${Math.max(0, reinesDispo(s, k))} attaque(s) directe(s) de Reine encore disponible(s) ce tour.` : 'Inactif : votre main doit être vide.');
    if (c.ref === 'K03') {
      if (!mainVide(s, k)) r.push('Général : votre main doit être vide.');
      else if (zonesLibres(s, k, 'm') < 2) r.push('Général : il faut 2 zones Monstre libres.');
      else r.push('Général : il faut 2 autres « Enfernité » de niveau 3 ou moins au Cimetière, pendant votre Main Phase.');
    }
    if (c.ref === 'K16') { const m = conditionsPortail(s, k).filter((x) => !x.startsWith('vos LP')); r.push(m.length ? 'Portail prêt seulement si : ' + m.join(' ; ') + ' (et LP à 0).' : 'Portail prêt : il s\'activera si vos LP tombent à 0.'); }
    if (!r.length || r.length === (tourOk ? 0 : 1)) r.push('Aucun effet depuis le Cimetière.');
  } else r.push('Aucune action depuis cette zone.');
  return r;
}

// ───────────────────────── Vue pour l'interface (informations visibles) ─────────────────────────
export function infoCarte(s, iid, pour) {
  const c = s.c[iid];
  const visible = c.recto || c.prop === pour || ['cim', 'banni'].includes(c.zone);
  if (!visible) return { iid, cache: true, zone: c.zone, prop: c.prop, pos: c.pos };
  const d = D(c.ref), st = stats(s, c);
  return { iid, ref: c.ref, nom: d.nom, genre: d.genre, sous: d.sous, niveau: d.niveau, atk: st.atk, def: st.def, atkBase: d.atk, defBase: d.def,
    syntoniseur: !!d.syntoniseur, texte: d.texte, origine: d.origine, zone: c.zone, prop: c.prop, recto: c.recto, pos: c.pos,
    annule: c.annule, fixe: !!c.fixe, equipeA: c.equipeA, lie: s.j[c.prop].zero && s.j[c.prop].zero.lien === iid,
    protege: c.zone === 'm' && patriarcheProtege(s, c) };
}

export { estMonstre };
