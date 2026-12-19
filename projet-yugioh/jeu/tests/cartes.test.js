// Un essai légal et un essai où une condition manque, pour chaque carte des listes actives.
// Chaque essai vérifie, selon la carte : coût, zone finale, LP et journal.
// Le nom de chaque bloc commence par la référence (K01…C22) : outils/rapport.js les compte.
import { describe, test } from 'node:test';
import { pos, faire, trouver, aucune, passer, toutPasser, id, ids, zoneDe, atk, def, journal, assert, actions } from './outils.js';
import { jouer, diagnostic, stats } from '../moteur/moteur.js';

const KIRYU = 'KIRYU', CROW = 'CROW';
const combat = { phase: 'combat' };

// ───────────────────────── Kiryu ─────────────────────────
describe('K01 Archer Enfernité', () => {
  test('légal : main vide, attaque directe malgré un monstre adverse', () => {
    const s = pos({ ...combat, j0: { m: ['K01'] }, j1: { m: ['C04'] } });
    faire(s, (a) => a.t === 'attaque' && a.mode === 'archer');
    toutPasser(s);
    assert.equal(s.j[1].lp, 7000);
    assert.match(journal(s), /Archer, main vide/);
  });
  test('condition manquante : 1 carte en main, pas d\'attaque directe', () => {
    const s = pos({ ...combat, j0: { m: ['K01'], main: ['X01'] }, j1: { m: ['C04'] } });
    aucune(s, (a) => a.t === 'attaque' && a.cible == null);
    assert.ok(diagnostic(s, 0, id(s, 0, 'm', 'K01')).actions.length > 0); // il peut quand même attaquer Gladius
  });
});

describe('K02 Patriarche Enfernité', () => {
  test('légal : main vide, le monstre désigné survit au combat (les dégâts passent)', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K09'], cim: ['K02'] }, j1: { m: ['C13'] } });
    const lance = id(s, 0, 'm', 'K09');
    assert.equal(s.j[0].designations[id(s, 0, 'cim', 'K02')], lance);
    faire(s, (a) => a.t === 'attaque' && a.cible === lance);
    toutPasser(s);
    assert.equal(zoneDe(s, lance), 'm');
    assert.equal(s.j[0].lp, 9000 - (2600 - 1900));
    assert.match(journal(s), /protégé par Patriarche/);
  });
  test('condition manquante : 1 carte en main, le monstre est détruit', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K09'], cim: ['K02'], main: ['X01'] }, j1: { m: ['C13'] } });
    const lance = id(s, 0, 'm', 'K09');
    faire(s, (a) => a.t === 'attaque' && a.cible === lance);
    toutPasser(s);
    assert.equal(zoneDe(s, lance), 'cim');
  });
  test('changement de désignation 1 fois par tour en Main Phase', () => {
    const s = pos({ j0: { m: ['K09', 'K08'], cim: ['K02'] } });
    faire(s, (a) => a.t === 'designer');
    aucune(s, (a) => a.t === 'designer');
  });
});

describe('K03 Général Enfernité', () => {
  test('légal : bannie du Cimetière, 2 Enfernité niveau ≤ 3 reviennent effets désactivés', () => {
    const s = pos({ j0: { cim: ['K03', 'K09', 'K08'] } });
    faire(s, (a) => a.t === 'effet' && a.cibles);
    assert.equal(zoneDe(s, id(s, 0, 'banni', 'K03')), 'banni');
    const lance = id(s, 0, 'm', 'K09');
    assert.ok(s.c[lance].annule);
    assert.equal(atk(s, lance), 1100); // bonus de Porte-Lance désactivé
    assert.match(journal(s), /effets désactivés/);
  });
  test('condition manquante : main non vide, ou une seule cible', () => {
    const s = pos({ j0: { cim: ['K03', 'K09', 'K08'], main: ['X01'] } });
    aucune(s, (a) => a.t === 'effet' && a.cibles);
    const s2 = pos({ j0: { cim: ['K03', 'K09', 'K02'] } });
    aucune(s2, (a) => a.t === 'effet' && a.cibles);
  });
});

describe('K04 Chevalier Enfernité', () => {
  test('légal : détruit, défausse toute la main pour revenir', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K04'], main: ['X01', 'X01'] }, j1: { m: ['C06'] } });
    const ch = id(s, 0, 'm', 'K04');
    faire(s, (a) => a.t === 'attaque' && a.cible === ch);
    assert.equal(s.attente.tache.kind, 'chevalier');
    faire(s, (a) => a.choix === 'oui');
    toutPasser(s);
    assert.equal(zoneDe(s, ch), 'm');
    assert.equal(s.j[0].main.length, 0);
    assert.equal(ids(s, 0, 'cim', 'X01').length, 2);
  });
  test('condition manquante : main vide, il reste au Cimetière', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K04'] }, j1: { m: ['C06'] } });
    const ch = id(s, 0, 'm', 'K04');
    faire(s, (a) => a.t === 'attaque' && a.cible === ch);
    toutPasser(s);
    assert.equal(zoneDe(s, ch), 'cim');
  });
});

describe('K05 Pion Enfernité', () => {
  test('légal : main vide, aucune pioche au début du tour', () => {
    const s = pos({ actif: 1, phase: 'principale2', j0: { cim: ['K05'] }, j1: {} });
    const avant = s.j[0].deck.length;
    faire(s, (a) => a.t === 'finTour');
    toutPasser(s);
    assert.equal(s.actif, 0);
    assert.equal(s.j[0].deck.length, avant);
    assert.equal(s.j[0].main.length, 0);
    assert.match(journal(s), /ne peut pas piocher \(Pion/);
  });
  test('condition manquante : 1 carte en main, pioche normale', () => {
    const s = pos({ actif: 1, phase: 'principale2', j0: { cim: ['K05'], main: ['X01'] }, j1: {} });
    faire(s, (a) => a.t === 'finTour');
    toutPasser(s);
    assert.equal(s.j[0].main.length, 2);
  });
});

describe('K06 Reine Enfernité', () => {
  test('légal : 1 attaque directe par Reine et par tour', () => {
    const s = pos({ ...combat, j0: { m: ['K09', 'K08'], cim: ['K06'] }, j1: { m: ['C13'] } });
    faire(s, (a) => a.t === 'attaque' && a.mode === 'reine' && s.c[a.iid].ref === 'K09');
    toutPasser(s);
    assert.equal(s.j[1].lp, 9000 - 1900);
    aucune(s, (a) => a.t === 'attaque' && a.mode === 'reine');
  });
  test('condition manquante : main non vide', () => {
    const s = pos({ ...combat, j0: { m: ['K09'], cim: ['K06'], main: ['X01'] }, j1: { m: ['C13'] } });
    aucune(s, (a) => a.t === 'attaque' && a.mode === 'reine');
  });
});

describe('K07 Sage Enfernité', () => {
  test('légal : défausse toute la main', () => {
    const s = pos({ j0: { m: ['K07'], main: ['K16', 'K06', 'K02'] } });
    faire(s, (a) => a.t === 'effet' && s.c[a.iid].ref === 'K07');
    assert.equal(s.j[0].main.length, 0);
    assert.equal(s.j[0].cim.length, 3);
  });
  test('condition manquante : main déjà vide', () => {
    const s = pos({ j0: { m: ['K07'] } });
    aucune(s, (a) => a.t === 'effet');
    assert.match(diagnostic(s, 0, id(s, 0, 'm', 'K07')).raisons.join(' '), /déjà vide/);
  });
});

describe('K08 Porte-Bouclier Enfernité', () => {
  test('légal : main vide, +800 DEF', () => { const s = pos({ j0: { m: ['K08'] } }); assert.equal(def(s, id(s, 0, 'm', 'K08')), 1900); });
  test('condition manquante : main non vide, DEF d\'origine', () => { const s = pos({ j0: { m: ['K08'], main: ['X01'] } }); assert.equal(def(s, id(s, 0, 'm', 'K08')), 1100); });
});

describe('K09 Porte-Lance Enfernité', () => {
  test('légal : main vide, +800 ATK', () => { const s = pos({ j0: { m: ['K09'] } }); assert.equal(atk(s, id(s, 0, 'm', 'K09')), 1900); });
  test('condition manquante : main non vide, ATK d\'origine', () => { const s = pos({ j0: { m: ['K09'], main: ['X01'] } }); assert.equal(atk(s, id(s, 0, 'm', 'K09')), 1100); });
});

describe('K11 Dragon Ogre du Néant', () => {
  test('légal : Synchro Sage (2) + 3 + 3', () => {
    const s = pos({ j0: { m: ['K07', 'K09', 'K08'], extra: ['K11'] } });
    faire(s, (a) => a.t === 'synchro');
    assert.equal(s.c[id(s, 0, 'm', 'K11')].zone, 'm');
    assert.equal(s.j[0].cim.length, 3);
  });
  test('condition manquante : niveaux 2 + 3 = 5, aucune Synchro', () => {
    const s = pos({ j0: { m: ['K07', 'K09'], extra: ['K11'] } });
    aucune(s, (a) => a.t === 'synchro');
  });
  test('version A : la Magie/Piège adverse se résout, puis +500 (1 fois par tour)', () => {
    const s = pos({ actif: 1, j0: { m: ['K11'] }, j1: { perso: CROW, m: ['C06'], s: ['C19', 'C19'] } });
    const ogre = id(s, 0, 'm', 'K11');
    faire(s, (a) => a.t === 'activer' && a.cible === ogre);
    toutPasser(s);
    assert.match(journal(s), /revient à 3000 ATK/);
    assert.match(journal(s), /gagne 500 ATK jusqu'à la fin du tour après la résolution/);
    // Flèche fixe les valeurs d'origine : le bonus s'ajoute aux modificateurs mais la valeur fixée prime ce tour.
    faire(s, (a) => a.t === 'activer' && a.cible === ogre);
    toutPasser(s);
    assert.equal((journal(s).match(/gagne 500 ATK jusqu'à la fin du tour après/g) || []).length, 1, 'second déclenchement refusé');
  });
  test('version A, condition manquante : main non vide, aucun bonus', () => {
    const s = pos({ actif: 1, j0: { m: ['K11'], main: ['X01'] }, j1: { perso: CROW, m: ['C06'], s: ['C19'] } });
    faire(s, (a) => a.t === 'activer' && a.cible === id(s, 1, 'm', 'C06'));
    toutPasser(s);
    assert.doesNotMatch(journal(s), /gagne 500 ATK/);
  });
});

describe('K12 Contrat du Vide', () => {
  test('légal : 3 autres cartes, défausse puis invoque un Enfernité défaussé', () => {
    const s = pos({ j0: { main: ['K12', 'K01', 'K06', 'K16'] } });
    faire(s, (a) => a.t === 'activer' && a.invoque === 'K01');
    toutPasser(s);
    assert.equal(s.j[0].main.length, 0);
    assert.equal(zoneDe(s, id(s, 0, 'm', 'K01')), 'm');
    assert.ok(id(s, 0, 'cim', 'K12') && id(s, 0, 'cim', 'K16') && id(s, 0, 'cim', 'K06'));
  });
  test('condition manquante : seulement 2 autres cartes', () => {
    const s = pos({ j0: { main: ['K12', 'K01', 'K06'] } });
    aucune(s, (a) => a.t === 'activer');
    assert.match(diagnostic(s, 0, id(s, 0, 'main', 'K12')).raisons.join(' '), /3 autres cartes/);
  });
});

describe('K13 Chaudron du Vide + C15 Cyclone Noir', () => {
  test('légal : Cyclone Noir répond, la carte se résout, puis le Chaudron empêche sa destruction', () => {
    const s = pos({ j0: { s: ['K15', 'K13'] }, j1: { perso: CROW, m: ['C13'], s: ['C15'] } });
    const bouclier = id(s, 0, 's', 'K15');
    faire(s, (a) => a.t === 'activer' && a.iid === bouclier);
    assert.equal(s.attente.j, 1);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C15');
    toutPasser(s);
    assert.equal(zoneDe(s, bouclier), 's');
    assert.equal(zoneDe(s, id(s, 1, 'cim', 'C15')), 'cim');
    assert.match(journal(s), /Chaudron du Vide : la destruction par effet/);
  });
  test('condition manquante : main non vide, le Bouclier est détruit par Cyclone Noir', () => {
    const s = pos({ j0: { s: ['K15', 'K13'], main: ['X01'] }, j1: { perso: CROW, m: ['C13'], s: ['C15'] } });
    const bouclier = id(s, 0, 's', 'K15');
    faire(s, (a) => a.t === 'activer' && a.iid === bouclier);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C15');
    toutPasser(s);
    assert.equal(zoneDe(s, bouclier), 'cim');
  });
  test('C15 condition manquante : sans Dompteur, aucune réponse proposée', () => {
    const s = pos({ j0: { s: ['K15'] }, j1: { perso: CROW, m: ['C06'], s: ['C15'] } });
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'K15');
    assert.equal(s.attente, null);
  });
});

describe('K14 Chaîne du Vide', () => {
  test('légal : après une attaque directe subie, détruit 1 carte et invoque un Enfernité de la main', () => {
    const s = pos({ ...combat, actif: 1, j0: { s: ['K14'], main: ['K09'] }, j1: { perso: CROW, m: ['C06'] } });
    faire(s, (a) => a.t === 'attaque');
    toutPasserSauf(s, 0);
    const kris = id(s, 1, 'm', 'C06');
    faire(s, (a) => a.t === 'activer' && a.cible === kris && a.invoque);
    toutPasser(s);
    assert.equal(s.j[0].lp, 9000 - 1900);
    assert.equal(zoneDe(s, kris), 'm', 'Kris résiste aux Pièges');
    assert.equal(zoneDe(s, id(s, 0, 'm', 'K09')), 'm');
    assert.equal(zoneDe(s, id(s, 0, 'cim', 'K14')), 'cim');
  });
  test('légal (échec partiel) : main vide, seule la destruction a lieu', () => {
    const s = pos({ ...combat, actif: 1, j0: { s: ['K14'] }, j1: { perso: CROW, m: ['C07'] } });
    faire(s, (a) => a.t === 'attaque');
    toutPasserSauf(s, 0);
    faire(s, (a) => a.t === 'activer' && a.cible === id(s, 1, 'm', 'C07'));
    toutPasser(s);
    assert.equal(zoneDe(s, id(s, 1, 'cim', 'C07')), 'cim');
    assert.match(journal(s), /échec partiel consigné/);
  });
  test('condition manquante : attaque sur un monstre, pas directe', () => {
    const s = pos({ ...combat, actif: 1, j0: { s: ['K14'], m: ['K04'] }, j1: { perso: CROW, m: ['C06'] } });
    faire(s, (a) => a.t === 'attaque');
    while (s.attente) { assert.ok(!s.attente.options.some((o) => o.t === 'activer' && s.c[o.iid].ref === 'K14')); toutPasser(s, 1); }
  });
});

function toutPasserSauf(s, k) {
  let n = 0;
  while (s.attente && s.attente.j !== k && n++ < 20) toutPasser(s, 1);
  while (s.attente && s.attente.j === k && s.attente.type !== 'declencheur' && !s.attente.options.some((o) => o.t === 'activer') && n++ < 20) toutPasser(s, 1);
}

describe('K15 Bouclier du Vide', () => {
  test('légal : main vide, le combat ne détruit pas et n\'inflige aucun dégât', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K09'], s: ['K15'] }, j1: { perso: CROW, m: ['C13'] } });
    const lance = id(s, 0, 'm', 'K09');
    faire(s, (a) => a.t === 'attaque' && a.cible === lance);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'K15');
    toutPasser(s);
    assert.equal(zoneDe(s, lance), 'm');
    assert.equal(s.j[0].lp, 9000);
    assert.equal(zoneDe(s, id(s, 0, 's', 'K15')), 's', 'continu : reste sur le terrain');
  });
  test('condition manquante : main non vide, aucune option', () => {
    const s = pos({ ...combat, actif: 1, j0: { m: ['K09'], s: ['K15'], main: ['X01'] }, j1: { perso: CROW, m: ['C13'] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    assert.ok(!s.attente || !s.attente.options.some((o) => o.t === 'activer'));
  });
});

// K16 : voir tests/scenarios.test.js (T1, T1-b, T2, État Zéro et Horloge).

// ───────────────────────── Crow ─────────────────────────
describe('C01 Bora la Lance', () => {
  test('légal : invocation spéciale avec un autre Aile Noire, puis dégâts perçants', () => {
    const s = pos({ j0: { perso: CROW, m: ['C06'], main: ['C01'] }, j1: { perso: KIRYU, m: [{ ref: 'K08', pos: 'def' }], main: ['X01'] } });
    faire(s, (a) => a.t === 'speciale' && a.pos === 'atk');
    faire(s, (a) => a.t === 'combat');
    faire(s, (a) => a.t === 'attaque' && s.c[a.iid].ref === 'C01');
    toutPasser(s);
    assert.equal(s.j[1].lp, 9000 - (1700 - 1100));
  });
  test('condition manquante : seul un autre Bora sur le terrain, invocation refusée', () => {
    const s = pos({ j0: { perso: CROW, m: ['C01'], main: ['C01'] } });
    aucune(s, (a) => a.t === 'speciale');
    assert.match(diagnostic(s, 0, id(s, 0, 'main', 'C01')).raisons.join(' '), /autre monstre « Aile Noire »/);
  });
});

describe('C02 Damascus', () => {
  test('légal : envoyée de la main, +500 ATK jusqu\'à la fin du tour', () => {
    const s = pos({ j0: { perso: CROW, m: ['C06'], main: ['C02'] } });
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C02');
    assert.equal(atk(s, id(s, 0, 'm', 'C06')), 2400);
    assert.equal(zoneDe(s, id(s, 0, 'cim', 'C02')), 'cim');
    faire(s, (a) => a.t === 'finTour'); toutPasser(s);
    assert.equal(atk(s, id(s, 0, 'm', 'C06')), 1900);
  });
  test('condition manquante : aucun Aile Noire sur le terrain', () => {
    const s = pos({ j0: { perso: CROW, main: ['C02'] } });
    aucune(s, (a) => a.t === 'activer');
  });
});

describe('C03 Mistral le Tourbillon', () => {
  test('légal : invocation avec un autre Aile Noire, puis Dragon Ogre 3000/3000 → 1500/1500', () => {
    const s = pos({ j0: { perso: CROW, m: ['C06'], main: ['C03'] }, j1: { perso: KIRYU, m: ['K11'] } });
    faire(s, (a) => a.t === 'speciale' && a.pos === 'atk');
    const ogre = id(s, 1, 'm', 'K11');
    faire(s, (a) => a.t === 'effet' && a.cible === ogre);
    assert.deepEqual(stats(s, s.c[ogre]), { atk: 1500, def: 1500 });
    aucune(s, (a) => a.t === 'effet' && s.c[a.iid].ref === 'C03', '1 fois par tour');
  });
  test('condition manquante : aucun autre Aile Noire', () => {
    const s = pos({ j0: { perso: CROW, main: ['C03'] } });
    aucune(s, (a) => a.t === 'speciale');
  });
});

describe('C04 Gladius', () => {
  test('légal : invocation spéciale, indestructible au combat (les dégâts passent)', () => {
    const s = pos({ ...combat, actif: 1, j0: { perso: CROW, m: ['C04'] }, j1: { perso: KIRYU, m: ['K01'], main: ['X01'] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    toutPasser(s);
    assert.equal(zoneDe(s, id(s, 0, 'm', 'C04')), 'm');
    assert.equal(s.j[0].lp, 9000 - 1200);
    const s2 = pos({ j0: { perso: CROW, m: ['C07'], main: ['C04'] } });
    faire(s2, (a) => a.t === 'speciale');
  });
  test('condition manquante : aucun Aile Noire, pas d\'invocation spéciale', () => {
    const s = pos({ j0: { perso: CROW, main: ['C04'] } });
    aucune(s, (a) => a.t === 'speciale');
  });
});

describe('C05 Jul la Nouvelle Lune', () => {
  test('légal : Syntoniseur niveau 1, Joe (7) + Jul (1) = Plumenoire (8)', () => {
    const s = pos({ j0: { perso: CROW, m: ['C13', 'C05'], extra: ['C14'] } });
    faire(s, (a) => a.t === 'synchro');
    assert.equal(zoneDe(s, id(s, 0, 'm', 'C14')), 'm');
  });
  test('condition manquante : seul sur le terrain, aucun effet et aucune Synchro', () => {
    const s = pos({ j0: { perso: CROW, m: ['C05'], extra: ['C11'] } });
    aucune(s, (a) => a.t === 'synchro' || a.t === 'effet');
  });
});

describe('C06 Kris', () => {
  test('légal : invocation spéciale, insensible aux Magies/Pièges', () => {
    const s = pos({ j0: { perso: CROW, m: ['C07'], main: ['C06'] } });
    faire(s, (a) => a.t === 'speciale');
    assert.equal(zoneDe(s, id(s, 0, 'm', 'C06')), 'm');
    // la résistance aux Pièges est vérifiée dans K14.
  });
  test('condition manquante : aucun Aile Noire', () => {
    const s = pos({ j0: { perso: CROW, main: ['C06'] } });
    aucune(s, (a) => a.t === 'speciale');
  });
});

describe('C07 Pinaki', () => {
  test('légal : détruite au combat, ajoute 1 Aile Noire du Cimetière', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C07'], cim: ['C06'] }, j1: { perso: KIRYU, m: ['K01'], main: ['X01'] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    toutPasserSauf(s, 0);
    assert.equal(s.attente.tache.kind, 'pinaka');
    faire(s, (a) => s.c[a.choix]?.ref === 'C06');
    assert.equal(zoneDe(s, id(s, 0, 'main', 'C06')), 'main');
  });
  test('condition manquante : utilisée comme matériel de Synchro, pas de déclenchement', () => {
    const s = pos({ j0: { perso: CROW, m: ['C07', 'C06'], cim: ['C01'], extra: ['C13'] } });
    faire(s, (a) => a.t === 'synchro');
    assert.equal(s.attente, null);
    assert.equal(s.j[0].main.length, 0);
  });
});

describe('C08 Sharnga', () => {
  test('légal : l\'adversaire contrôle un monstre de 2000 ATK', () => {
    const s = pos({ j0: { perso: CROW, main: ['C08'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'speciale');
  });
  test('condition manquante : 1900 ATK seulement', () => {
    const s = pos({ j0: { perso: CROW, main: ['C08'] }, j1: { perso: KIRYU, m: ['K09'] } });
    aucune(s, (a) => a.t === 'speciale');
  });
});

describe('C09 Shura', () => {
  test('légal : détruit au combat, invoque un Aile Noire ≤ 1500 du deck, effets désactivés', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C09'], deck: ['X01', 'C07', 'X01'] }, j1: { perso: KIRYU, m: ['K04'], main: ['X01'] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    toutPasserSauf(s, 0);
    faire(s, (a) => s.c[a.choix]?.ref === 'C07');
    const p = id(s, 0, 'm', 'C07');
    assert.ok(s.c[p].annule);
    assert.equal(s.j[0].deck.length, 2);
  });
  test('condition manquante : le combat ne détruit rien', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C09'], deck: ['C07'] }, j1: { perso: KIRYU, m: [{ ref: 'K08', pos: 'def' }] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    toutPasser(s);
    assert.equal(s.j[0].deck.length, 1);
  });
});

describe('C10 Sirocco', () => {
  test('légal : invocation normale sans sacrifice, puis cumul d\'ATK et seul attaquant', () => {
    const s = pos({ j0: { perso: CROW, main: ['C10'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'normale' && a.pos === 'atk' && a.tributs.length === 0);
    const s2 = pos({ j0: { perso: CROW, m: ['C06', 'C10', 'C04'] }, j1: { perso: KIRYU, m: ['K01'] } });
    const kris = id(s2, 0, 'm', 'C06');
    faire(s2, (a) => a.t === 'effet' && a.cible === kris);
    assert.equal(atk(s2, kris), 1900 + 2000 + 800);
    faire(s2, (a) => a.t === 'combat');
    assert.ok(actions(s2).filter((a) => a.t === 'attaque').every((a) => a.iid === kris));
  });
  test('condition manquante : vous contrôlez déjà un monstre, sacrifice exigé ; effet absent en Main Phase 2', () => {
    const s = pos({ j0: { perso: CROW, main: ['C10'], m: ['C05'] }, j1: { perso: KIRYU, m: ['K01'] } });
    aucune(s, (a) => a.t === 'normale' && a.tributs.length === 0);
    const s2 = pos({ phase: 'principale2', j0: { perso: CROW, m: ['C06', 'C10'] } });
    aucune(s2, (a) => a.t === 'effet');
  });
});

describe('C11 Gram', () => {
  test('légal : invoque 1 Aile Noire niveau ≤ 4 de la main, 1 fois par tour', () => {
    const s = pos({ j0: { perso: CROW, m: ['C11'], main: ['C06', 'C10', 'C04'] } });
    assert.ok(!trouver(s, (a) => a.t === 'effet' && s.c[a.cible]?.ref === 'C10'), 'Sirocco niveau 5 refusé');
    faire(s, (a) => a.t === 'effet' && s.c[a.cible]?.ref === 'C06');
    aucune(s, (a) => a.t === 'effet' && s.c[a.iid].ref === 'C11');
  });
  test('condition manquante : aucun Aile Noire niveau ≤ 4 en main', () => {
    const s = pos({ j0: { perso: CROW, m: ['C11'], main: ['C10'] } });
    aucune(s, (a) => a.t === 'effet');
  });
});

describe('C12 Nothung', () => {
  test('légal : invoquée depuis le Cimetière (Joe) : 800 dégâts et −800 ATK', () => {
    const s = pos({ j0: { perso: CROW, m: ['C13'], cim: ['C12'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'effet' && s.c[a.cible]?.ref === 'C12');
    assert.equal(s.j[1].lp, 8200);
    assert.equal(atk(s, id(s, 1, 'm', 'K01')), 1200);
  });
  test('condition manquante : invocation Synchro, aucun dégât', () => {
    const s = pos({ j0: { perso: CROW, m: ['C07', 'C04'], extra: ['C12'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'synchro' && s.c[a.iid].ref === 'C12');
    assert.equal(s.j[1].lp, 9000);
  });
});

describe('C13 Joe', () => {
  test('légal : redirige une attaque vers un autre Aile Noire', () => {
    const s = pos({ ...combat, actif: 1, j0: { perso: CROW, m: ['C13', { ref: 'C04', pos: 'def' }] }, j1: { perso: KIRYU, m: ['K01'], main: ['X01'] } });
    faire(s, (a) => a.t === 'attaque' && s.c[a.cible]?.ref === 'C13');
    assert.equal(s.attente.tache.kind, 'joe');
    faire(s, (a) => s.c[a.choix]?.ref === 'C04');
    toutPasser(s);
    assert.equal(zoneDe(s, id(s, 0, 'm', 'C04')), 'm');
    assert.equal(s.j[0].lp, 9000);
    assert.match(journal(s), /transfère l'attaque/);
  });
  test('condition manquante : rien de niveau 5+ « Aile Noire » au Cimetière (Plumenoire n\'en est pas un)', () => {
    const s = pos({ j0: { perso: CROW, m: ['C13'], cim: ['C14', 'C06'] } });
    aucune(s, (a) => a.t === 'effet');
  });
});

describe('C14 Dragon Ragesombre Plumenoire', () => {
  test('légal : 2000 dégâts → jusqu\'à 5 cartes, +400 par MONSTRE envoyé (la Magie ne compte pas)', () => {
    const s = pos({ ...combat, actif: 1, j0: { perso: CROW, m: ['C14'], deck: ['X01', 'C15', 'C06', 'C07', 'X01', 'X01'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'attaque' && a.mode === 'archer');
    toutPasserSauf(s, 0);
    assert.equal(s.attente.tache.kind, 'plumenoire');
    assert.equal(s.attente.options[0].choix, 5);
    faire(s, (a) => a.choix === 5);
    toutPasser(s);
    assert.equal(atk(s, id(s, 0, 'm', 'C14')), 2800 + 400 * 4);
    assert.equal(s.j[0].deck.length, 1);
  });
  test('condition manquante : 200 dégâts (moins de 400), aucun envoi proposé', () => {
    const s = pos({ ...combat, actif: 1, j0: { perso: CROW, m: ['C14', 'C07'], deck: ['X01'] }, j1: { perso: KIRYU, m: ['K04'], main: ['X01'] } });
    faire(s, (a) => a.t === 'attaque' && s.c[a.cible]?.ref === 'C07');
    toutPasser(s);
    assert.equal(s.j[0].lp, 8800);
    assert.ok(!s.journal.some((e) => /Plumenoire :/.test(e.txt)));
  });
});

describe('C16 Revanche Noire', () => {
  test('légal : second combat, DEF adverse fixée à l\'origine', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C06'], main: ['C05', 'C16'] }, j1: { perso: KIRYU, m: [{ ref: 'K08', pos: 'def' }] } });
    // Porte-Bouclier : main vide → 1900 DEF ; Kris 1900 : égalité, rien n'est détruit.
    const pb = id(s, 1, 'm', 'K08');
    faire(s, (a) => a.t === 'attaque' && a.cible === pb);
    toutPasserSauf(s, 0);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C16');
    toutPasser(s);
    assert.equal(zoneDe(s, pb), 'cim');
    assert.equal(zoneDe(s, id(s, 0, 'cim', 'C05')), 'cim', 'coût payé');
  });
  test('condition manquante : aucune carte « Aile Noire » en main pour le coût', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C06'], main: ['C16'] }, j1: { perso: KIRYU, m: [{ ref: 'K08', pos: 'def' }] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    while (s.attente) { assert.ok(!s.attente.options.some((o) => o.t === 'activer' && s.c[o.iid].ref === 'C16')); toutPasser(s, 1); }
  });
});

describe('C17 Credo Synchro', () => {
  test('légal : 3 Synchro sur le terrain (deux camps), pioche 2', () => {
    const s = pos({ j0: { perso: CROW, m: ['C11', 'C13'], main: ['C17'] }, j1: { perso: KIRYU, m: ['K11'] } });
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C17');
    toutPasser(s);
    assert.equal(s.j[0].main.length, 2);
  });
  test('condition manquante : 2 Synchro seulement', () => {
    const s = pos({ j0: { perso: CROW, m: ['C11', 'C13'], main: ['C17'] } });
    aucune(s, (a) => a.t === 'activer');
  });
});

describe('C18 Transcendance Synchro', () => {
  test('légal : l\'adversaire invoque Gram (5), réponse avec Nothung (6)', () => {
    const s = pos({ actif: 1, j0: { perso: CROW, s: ['C18'], extra: ['C12'] }, j1: { perso: CROW, m: ['C08', 'C04'], extra: ['C11'] } });
    faire(s, (a) => a.t === 'synchro');
    assert.equal(s.attente.j, 0);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C18');
    toutPasser(s);
    assert.equal(zoneDe(s, id(s, 0, 'm', 'C12')), 'm');
  });
  test('condition manquante : Dragon Ogre (8), aucun Synchro niveau 9', () => {
    const s = pos({ actif: 1, j0: { perso: CROW, s: ['C18'], extra: ['C12', 'C13', 'C14'] }, j1: { perso: KIRYU, m: ['K07', 'K09', 'K08'], extra: ['K11'] } });
    faire(s, (a) => a.t === 'synchro');
    assert.equal(s.attente, null);
  });
});

describe('C19 Flèche Ailes Noires', () => {
  test('légal : depuis la main avec 4 noms « Aile Noire » au Cimetière, valeurs d\'origine', () => {
    const s = pos({ j0: { perso: CROW, main: ['C19'], cim: ['C01', 'C02', 'C03', 'C04'] }, j1: { perso: KIRYU, m: ['K09'] } });
    const lance = id(s, 1, 'm', 'K09');
    assert.equal(atk(s, lance), 1900);
    faire(s, (a) => a.t === 'activer' && a.cible === lance);
    toutPasser(s);
    assert.equal(atk(s, lance), 1100);
    assert.equal(zoneDe(s, id(s, 0, 'cim', 'C19')), 'cim');
  });
  test('condition manquante : 3 noms seulement, pas depuis la main', () => {
    const s = pos({ j0: { perso: CROW, main: ['C19'], cim: ['C01', 'C02', 'C03', 'C03'] }, j1: { perso: KIRYU, m: ['K09'] } });
    aucune(s, (a) => a.t === 'activer');
  });
});

describe('C20 Union Delta', () => {
  test('légal : ranime les Aile Noire détruits ce tour et les équipe (+500 par carte)', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C07', 'C06'], s: ['C20'] }, j1: { perso: KIRYU, m: ['K01'], main: ['X01'] } });
    const p = id(s, 0, 'm', 'C07');
    faire(s, (a) => a.t === 'attaque' && a.iid === p);
    let n = 0;
    while (s.attente && n++ < 10) {
      const o = s.attente.options.find((x) => x.t === 'activer' && s.c[x.iid].ref === 'C20');
      if (o) { jouer(s, o); break; }
      const pin = s.attente.options.find((x) => x.choix != null);
      jouer(s, s.attente.tache.kind === 'pinaka' ? pin : s.attente.options.find((x) => x.t === 'passer') || s.attente.options[0]);
    }
    toutPasser(s);
    assert.equal(zoneDe(s, p), 'm');
    assert.equal(atk(s, p), 1200 + 500);
    assert.equal(s.c[id(s, 0, 's', 'C06')].equipeA, p);
  });
  test('condition manquante : aucun Aile Noire détruit ce tour', () => {
    const s = pos({ j0: { perso: CROW, m: ['C06'], s: ['C20'], cim: ['C07'] } });
    aucune(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C20');
  });
});

describe('C21 Attaque Mirage Synchro', () => {
  test('légal : deux Synchro combattent, ATK/DEF adverses échangées', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C13'], s: ['C21'] }, j1: { perso: CROW, m: ['C11'] } });
    const gram = id(s, 1, 'm', 'C11');
    faire(s, (a) => a.t === 'attaque' && a.cible === gram);
    toutPasserSauf(s, 0);
    faire(s, (a) => a.t === 'activer' && s.c[a.iid].ref === 'C21');
    toutPasser(s);
    assert.match(journal(s), /passe à 1500 ATK \/ 2200 DEF/);
    assert.equal(s.j[1].lp, 9000 - (2600 - 1500));
  });
  test('condition manquante : l\'attaquant n\'est pas un Synchro', () => {
    const s = pos({ ...combat, j0: { perso: CROW, m: ['C06'], s: ['C21'] }, j1: { perso: CROW, m: ['C11'] } });
    faire(s, (a) => a.t === 'attaque' && a.cible != null);
    while (s.attente) { assert.ok(!s.attente.options.some((o) => o.t === 'activer' && s.c[o.iid].ref === 'C21')); toutPasser(s, 1); }
  });
});

describe('C22 Retour Noir', () => {
  test('légal : un seul Aile Noire invoqué spécialement, gain de LP et renvoi en main', () => {
    const s = pos({ j0: { perso: CROW, m: ['C01'], main: ['C06'], s: ['C22'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'speciale');
    const archer = id(s, 1, 'm', 'K01');
    faire(s, (a) => a.t === 'activer' && a.cible === archer);
    toutPasser(s);
    assert.equal(s.j[0].lp, 11000);
    assert.equal(zoneDe(s, archer), 'main');
  });
  test('condition manquante : invocation normale, aucune fenêtre', () => {
    const s = pos({ j0: { perso: CROW, main: ['C06'], s: ['C22'] }, j1: { perso: KIRYU, m: ['K01'] } });
    faire(s, (a) => a.t === 'normale' && a.pos === 'atk');
    assert.equal(s.attente, null);
  });
});
