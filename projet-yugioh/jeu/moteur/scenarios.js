// Positions de test (complément J1 : T1, T2, T3). Chaque position est construite
// avec le moteur ordinaire ; c'est ensuite une action réelle qui décide du résultat.
import { etatVide, nouvelleCarte, avancer } from './moteur.js';
import { CARTES } from './cartes.js';

// spec : { tour, actif, phase, joueurs: [ {nom, perso, bot, lp, main, m, s, cim, extra, deck} ×2 ] }
export function construire(spec) {
  const s = etatVide({ noms: spec.joueurs.map((j) => j.nom), persos: spec.joueurs.map((j) => j.perso), bots: spec.joueurs.map((j) => !!j.bot), graine: spec.graine || 7 });
  s.tour = spec.tour ?? 3; s.actif = spec.actif ?? 0; s.premier = spec.premier ?? 0; s.phase = spec.phase || 'principale1';
  spec.joueurs.forEach((js, k) => {
    const J = s.j[k];
    J.lp = js.lp ?? 9000;
    for (const ref of js.deck || []) nouvelleCarte(s, ref, k, 'deck');
    for (const ref of js.main || []) nouvelleCarte(s, ref, k, 'main');
    for (const ref of js.cim || []) nouvelleCarte(s, ref, k, 'cim');
    for (const ref of js.extra || []) nouvelleCarte(s, ref, k, 'extra');
    for (const m of js.m || []) {
      const o = typeof m === 'string' ? { ref: m } : m;
      const iid = nouvelleCarte(s, o.ref, k, 'deck');
      J.deck.pop();
      const slot = J.m.indexOf(null); J.m[slot] = iid;
      Object.assign(s.c[iid], { zone: 'm', recto: o.recto ?? true, pos: o.pos || 'atk', tourArrivee: o.tourArrivee ?? s.tour - 1 });
    }
    for (const x of js.s || []) {
      const o = typeof x === 'string' ? { ref: x } : x;
      const iid = nouvelleCarte(s, o.ref, k, 'deck');
      J.deck.pop();
      const slot = J.s.indexOf(null); J.s[slot] = iid;
      Object.assign(s.c[iid], { zone: 's', recto: o.recto ?? false, tourPose: o.tourPose ?? s.tour - 1 });
    }
    if (js.zero) J.zero = { lien: js.zero.lien ?? J.m[js.zero.lienSlot ?? 0], horloge: js.zero.horloge ?? 0, fin: null };
    if (js.portailUtilise) J.portailUtilise = true;
  });
  s.journal.push({ n: 0, tour: s.tour, txt: `Position de test chargée : ${spec.titre || 'sans titre'}.`, vis: 'tous' });
  avancer(s);
  return s;
}

const deckNeutre = (n = 10) => Array(n).fill('X01');

// Le côté « défenseur » de T1/T2 est Kiryu ; l'attaquant est Crow (Pinaki, 1200 ATK).
function baseT1({ humain = 0, mainDef = [], sDef = [], cimDef = ['K16'], extraDef = ['K11', 'K11'] } = {}) {
  const att = { nom: 'Crow', perso: 'CROW', bot: false, lp: 9000, m: [{ ref: 'C07', pos: 'atk' }], deck: deckNeutre() };
  const def = { nom: 'Kiryu', perso: 'KIRYU', bot: false, lp: 1000, main: mainDef, s: sDef, cim: cimDef, extra: extraDef, deck: deckNeutre() };
  // humain = 0 : vous jouez l'attaquant (Crow) ; humain = 1 : vous êtes le défenseur et le bot attaque.
  const joueurs = humain === 0 ? [att, { ...def, bot: true }] : [{ ...def }, { ...att, bot: true }];
  const actif = humain === 0 ? 0 : 1;
  return { joueurs, actif, tour: 4, phase: 'combat' };
}

export const SCENARIOS = {
  T1: {
    titre: 'T1 · Survivre à zéro',
    attendu: "Kiryu (1000 LP, main et terrain vides, Portail Zéro au Cimetière, 2 Dragon Ogre dans l'Extra Deck) subit l'attaque directe de Pinaki (1200). Ses LP tombent à 0, le Portail s'active, un dragon lié apparaît avec son numéro ; aucun verdict de défaite. Le duel continue.",
    action: 'Attaquez directement avec Pinaki.',
    creer: (humain = 0) => construire({ titre: 'T1 · Survivre à zéro', ...baseT1({ humain }) }),
  },
  T1B: {
    titre: 'T1-b · Le bon dragon',
    attendu: "Kiryu est en État Zéro avec deux Dragon Ogre : seul le dragon lié compte. Détruire l'autre exemplaire ne fait pas perdre (l'Horloge avance avec les dégâts) ; détruire l'exemplaire lié fait perdre.",
    action: "Damascus sur le premier Joe (3100) puis attaquez le dragon non lié ; ensuite Damascus sur le second Joe et attaquez le dragon lié.",
    creer: (humain = 0) => {
      const s = construire({
        titre: 'T1-b · Le bon dragon', tour: 6, actif: humain === 0 ? 0 : 1, phase: 'principale1',
        joueurs: (() => {
          const crow = { nom: 'Crow', perso: 'CROW', lp: 9000, m: [{ ref: 'C13' }, { ref: 'C13' }], main: ['C02', 'C02'], deck: deckNeutre() };
          const kiryu = { nom: 'Kiryu', perso: 'KIRYU', lp: 0, m: [{ ref: 'K11' }, { ref: 'K11' }], cim: [], extra: [], deck: deckNeutre(), portailUtilise: true, zero: { lienSlot: 0, horloge: 0 } };
          return humain === 0 ? [crow, { ...kiryu, bot: true }] : [kiryu, { ...crow, bot: true }];
        })(),
      });
      const kk = humain === 0 ? 1 : 0;
      s.journal.push({ n: s.journal.length, tour: s.tour, txt: `Kiryu est en État Zéro, lié au Dragon Ogre #${s.j[kk].zero.lien} (zone 1). Le dragon #${s.j[kk].m[1]} n'est pas lié.`, vis: 'tous' });
      return s;
    },
  },
  T2: {
    titre: 'T2 · La carte en trop',
    attendu: "Même position que T1, mais Kiryu garde 1 carte sans effet en main. Il perd une seule fois, sans apparition du dragon. Son journal privé explique la condition manquante sans nommer la carte.",
    action: 'Attaquez directement avec Pinaki.',
    creer: (humain = 0) => construire({ titre: 'T2 · La carte en trop', ...baseT1({ humain, mainDef: ['X01'] }) }),
  },
  T2B: {
    titre: 'T2-b · Une carte posée',
    attendu: 'Main vide, mais une carte posée sur le terrain de Kiryu : défaite identique.',
    action: 'Attaquez directement avec Pinaki.',
    creer: (humain = 0) => construire({ titre: 'T2-b · Une carte posée', ...baseT1({ humain, sDef: [{ ref: 'K16', recto: false }] }) }),
  },
  T2C: {
    titre: 'T2-c · Ressource absente',
    attendu: 'Main et terrain vides, mais aucun Portail au Cimetière : défaite identique.',
    action: 'Attaquez directement avec Pinaki.',
    creer: (humain = 0) => construire({ titre: 'T2-c · Ressource absente', ...baseT1({ humain, cimDef: [] }) }),
  },
  T3: {
    titre: 'T3 · Trouver la victoire en deux actions',
    attendu: "Le joueur actif réunit le Syntoniseur niveau 2 (500) et le matériau niveau 4 (1200) en Synchro niveau 6 (2600), puis attaque le défenseur 2000 : 600 dégâts, l'adversaire (600 LP) perd. Le bot doit préférer cette victoire à deux attaques perdantes.",
    action: 'Invocation Synchro, Battle Phase, puis attaque.',
    creer: (humain = 0, botActif = false) => construire({
      titre: 'T3 · Trouver la victoire en deux actions', tour: 5, actif: 0, phase: 'principale1',
      joueurs: [
        { nom: 'Joueur actif', perso: 'ESSAI', bot: botActif, lp: 9000, m: [{ ref: 'X02' }, { ref: 'X03' }], extra: ['X04'], deck: deckNeutre() },
        { nom: 'Adversaire', perso: 'ESSAI', bot: !botActif, lp: 600, m: [{ ref: 'X05' }], deck: deckNeutre() },
      ],
    }),
  },
  T3B: {
    titre: 'T3-b · Contre-épreuve sans Syntoniseur',
    attendu: "Le matériau niveau 2 n'a pas le rôle de Syntoniseur : la somme reste 6 mais aucune Invocation Synchro n'est proposée, et une tentative forcée est refusée sans consommer de carte.",
    action: 'Vérifiez la liste des actions : aucune Synchro.',
    creer: (humain = 0, botActif = false) => construire({
      titre: 'T3-b · Contre-épreuve', tour: 5, actif: 0, phase: 'principale1',
      joueurs: [
        { nom: 'Joueur actif', perso: 'ESSAI', bot: botActif, lp: 9000, m: [{ ref: 'X06' }, { ref: 'X03' }], extra: ['X04'], deck: deckNeutre() },
        { nom: 'Adversaire', perso: 'ESSAI', bot: !botActif, lp: 600, m: [{ ref: 'X05' }], deck: deckNeutre() },
      ],
    }),
  },
};

export const REFS_ESSAI = Object.keys(CARTES).filter((r) => CARTES[r].essai);
