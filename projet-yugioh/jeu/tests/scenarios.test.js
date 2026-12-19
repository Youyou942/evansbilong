// Positions T1, T2, T3 du complément J1, État Zéro (K16) et règles générales.
import { describe, test } from 'node:test';
import { SCENARIOS } from '../moteur/scenarios.js';
import { creerDuel, jouer, actionsLegales, joueurQuiDecide, cle, LP_DEPART } from '../moteur/moteur.js';
import { choisir, jouerBot } from '../moteur/bot.js';
import { pos, faire, aucune, toutPasser, id, zoneDe, journal, journalPublic, assert } from './outils.js';

const nbDefaites = (s) => (journal(s).match(/DÉFAITE/g) || []).length;

describe('K16 Portail Zéro du Vide · T1 Survivre à zéro', () => {
  for (const humain of [0, 1]) test(`T1 (${humain === 0 ? 'vous attaquez' : 'le bot attaque'}) : LP à 0, survie, dragon lié, aucun verdict`, () => {
    const s = SCENARIOS.T1.creer(humain);
    if (humain === 0) faire(s, (a) => a.t === 'attaque');
    else jouerBot(s, (k) => k === 1, 10);
    toutPasser(s);
    const kk = humain === 0 ? 1 : 0;
    assert.equal(s.fin, null);
    assert.equal(s.j[kk].lp, 0);
    const z = s.j[kk].zero;
    assert.ok(z && s.c[z.lien].zone === 'm' && s.c[z.lien].ref === 'K11');
    assert.equal(nbDefaites(s), 0);
    const txt = journal(s);
    assert.match(txt, /subit 1200 dégâts/);
    assert.match(txt, /→ 0 LP/);
    assert.match(txt, new RegExp(`lié au Dragon Ogre du Néant #${z.lien}`));
    assert.equal(zoneDe(s, id(s, kk, 'banni', 'K16')), 'banni');
  });
  test('T1-b : détruire l\'exemplaire non lié ne fait pas perdre ; détruire le lié fait perdre', () => {
    const s = SCENARIOS.T1B.creer(0);
    const [lie, autre] = s.j[1].m.filter((x) => x != null);
    assert.equal(s.j[1].zero.lien, lie);
    const [joe, plume] = s.j[0].m.filter((x) => x != null);
    faire(s, (a) => a.t === 'activer' && a.cible === joe);
    faire(s, (a) => a.t === 'combat');
    faire(s, (a) => a.t === 'attaque' && a.iid === joe && a.cible === autre);
    toutPasser(s);
    assert.equal(zoneDe(s, autre), 'cim');
    assert.equal(s.fin, null, 'aucun déclenchement parasite');
    assert.equal(s.j[1].zero.horloge, 1, '100 dégâts de combat = 1 cran');
    // Damascus pendant la Battle Phase (état ouvert de son tour)
    faire(s, (a) => a.t === 'activer' && a.cible === plume);
    faire(s, (a) => a.t === 'attaque' && a.iid === plume && a.cible === lie);
    toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.match(s.fin.cause, /dragon lié/);
    assert.equal(nbDefaites(s), 1);
  });
});

describe('K16 Portail Zéro du Vide · T2 La carte en trop', () => {
  const cas = { T2: /main non vide \(1 carte\)/, T2B: /au moins une carte sur votre terrain/, T2C: /aucun Portail Zéro du Vide au Cimetière/ };
  for (const [nomS, raison] of Object.entries(cas)) test(`${nomS} : une seule défaite, sans dragon, raison privée`, () => {
    const s = SCENARIOS[nomS].creer(0);
    faire(s, (a) => a.t === 'attaque');
    toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.equal(nbDefaites(s), 1);
    assert.equal(s.j[1].zero, null);
    assert.ok(!s.j[1].m.some((x) => x != null), 'aucun dragon invoqué');
    const prive = s.journal.filter((e) => e.vis === 1).map((e) => e.txt).join('\n');
    assert.match(prive, raison);
    assert.doesNotMatch(journalPublic(s), /Essai · monstre sans effet|Portail Zéro impossible/, 'rien de privé dans le journal public');
  });
});

describe('K16 Portail Zéro du Vide · Horloge du Néant', () => {
  const zero = (opts = {}) => {
    const s = SCENARIOS.T1.creer(0);
    faire(s, (a) => a.t === 'attaque'); toutPasser(s);
    return s;
  };
  test('fin de tour de Kiryu = 1 cran ; dégât = 1 cran ; 3 crans = défaite', () => {
    const s = zero();
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.equal(s.actif, 1);
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.equal(s.j[1].zero.horloge, 1);
    assert.equal(s.fin, null);
    // Tour de Crow : Pinaki attaque directement ? Non, le dragon est là : on vérifie le cran de fin de tour suivant.
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.equal(s.j[1].zero.horloge, 2);
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.match(s.fin.cause, /Horloge du Néant à 3/);
  });
  test('Retour Noir renvoie le dragon lié : défaite immédiate (T-ZERO-03)', () => {
    const s = pos({ j0: { perso: 'CROW', m: ['C04'], main: ['C06'], s: ['C22'] }, j1: { perso: 'KIRYU', lp: 0, m: ['K11'], portailUtilise: true, zero: { lienSlot: 0 } } });
    faire(s, (a) => a.t === 'speciale');
    faire(s, (a) => a.t === 'activer' && a.cible === s.j[1].zero.lien);
    toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.match(s.fin.cause, /dragon lié renvoyé/);
  });
  test('deck épuisé en État Zéro = défaite (T-ZERO-05)', () => {
    const s = pos({ actif: 0, phase: 'principale2', j0: { perso: 'CROW' }, j1: { perso: 'KIRYU', lp: 0, m: ['K11'], deck: [], main: ['X01'], zero: { lienSlot: 0 } } });
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.match(s.fin.cause, /deck épuisé/);
  });
  test('Portail utilisable 1 fois par duel', () => {
    const s = pos({ ...{ phase: 'combat' }, j0: { perso: 'CROW', m: ['C06'] }, j1: { perso: 'KIRYU', lp: 1000, cim: ['K16', 'K16'], extra: ['K11', 'K11'] } });
    s.j[1].portailUtilise = true;
    faire(s, (a) => a.t === 'attaque'); toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
  });
});

describe('T3 · Trouver la victoire en deux actions', () => {
  test('T3 joué : Synchro puis attaque, 600 dégâts, victoire', () => {
    const s = SCENARIOS.T3.creer(0);
    faire(s, (a) => a.t === 'synchro');
    faire(s, (a) => a.t === 'combat');
    faire(s, (a) => a.t === 'attaque' && s.c[a.iid].ref === 'X04');
    toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.equal(s.j[1].lp, 0);
  });
  test('T3 avec le bot aux commandes : il choisit la victoire', () => {
    const s = SCENARIOS.T3.creer(0, true);
    const premiere = choisir(s, 0);
    assert.equal(premiere.t, 'synchro', 'le bot doit d\'abord réunir les matériaux');
    jouerBot(s, (k) => k === 0, 20);
    assert.ok(s.fin && s.fin.gagnant === 0);
    assert.ok(!/Calcul : (500|1200) contre 2000/.test(journal(s)), 'aucune attaque perdante');
  });
  test('T3-b : sans rôle de Syntoniseur, aucune Synchro et une tentative forcée ne consomme rien', () => {
    const s = SCENARIOS.T3B.creer(0);
    aucune(s, (a) => a.t === 'synchro');
    const mats = s.j[0].m.filter((x) => x != null);
    const extra = s.j[0].extra[0];
    const avant = JSON.stringify(s.j);
    assert.throws(() => jouer(s, { t: 'synchro', iid: extra, mats }), /Action illégale/);
    assert.equal(JSON.stringify(s.j), avant, 'aucune carte consommée');
  });
});

describe('Règles générales', () => {
  test('9000 LP, 5 cartes, le premier joueur ne pioche pas et n\'attaque pas', () => {
    const s = creerDuel({ persos: ['KIRYU', 'CROW'], graine: 5 });
    assert.equal(s.j[0].lp, LP_DEPART); assert.equal(LP_DEPART, 9000);
    assert.equal(s.j[0].main.length, 5); assert.equal(s.j[1].main.length, 5);
    aucune(s, (a) => a.t === 'combat');
    assert.equal(s.j[0].deck.length, 35);
  });
  test('une seule invocation normale par tour ; sacrifices exigés', () => {
    const s = pos({ j0: { main: ['K09', 'K08', 'K01'] } });
    aucune(s, (a) => a.t === 'normale' && s.c[a.iid].ref === 'K01');
    faire(s, (a) => a.t === 'normale' && s.c[a.iid].ref === 'K09' && a.pos === 'atk');
    aucune(s, (a) => a.t === 'normale');
  });
  test('limite de main à 6 en End Phase', () => {
    const s = pos({ j0: { main: Array(8).fill('X01') } });
    faire(s, (a) => a.t === 'finTour');
    assert.equal(s.attente.tache.kind, 'defausse');
    faire(s, (a) => a.choix != null); faire(s, (a) => a.choix != null);
    toutPasser(s);
    assert.equal(s.j[0].main.length, 6);
  });
  test('deck vide à la pioche = défaite', () => {
    const s = pos({ phase: 'principale2', j1: { deck: [] } });
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.ok(s.fin && s.fin.gagnant === 0 && s.fin.cause === 'deck épuisé');
  });
  test('duel rapide : chaque combinaison démarre et le bot joue s\'il commence', () => {
    for (const persos of [['KIRYU', 'CROW'], ['CROW', 'KIRYU'], ['KIRYU', 'KIRYU'], ['CROW', 'CROW']]) {
      const s = creerDuel({ persos, bots: [false, true], premier: 1, graine: 9 });
      jouerBot(s, (k) => k === 1);
      assert.ok(s.fin || joueurQuiDecide(s) === 0, persos.join('-'));
    }
  });
  test('Rejouer / inverser : un nouveau duel repart à 9000 LP sans état hérité', () => {
    const a = creerDuel({ persos: ['KIRYU', 'CROW'], graine: 1 });
    jouerBot(a, () => true, 50);
    const b = creerDuel({ persos: ['CROW', 'KIRYU'], graine: 2 });
    assert.equal(b.j[0].lp, 9000); assert.equal(b.j[1].lp, 9000);
    assert.equal(b.tour, 1); assert.equal(b.j[1].zero, null);
  });
  test('les actions proposées sont toutes exécutables (100 décisions aléatoires × 4 duels)', () => {
    for (let g = 1; g <= 4; g++) {
      const s = creerDuel({ persos: g % 2 ? ['KIRYU', 'CROW'] : ['CROW', 'KIRYU'], bots: [true, true], graine: g });
      let x = g * 7919;
      for (let n = 0; n < 100 && !s.fin; n++) {
        const acts = actionsLegales(s);
        x = (x * 1103515245 + 12345) % 2147483648;
        const a = acts[x % acts.length];
        jouer(s, a);
      }
    }
  });
});
