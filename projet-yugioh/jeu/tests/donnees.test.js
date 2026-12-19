// Cohérence entre les données du jeu et les fichiers de recherche (étape A).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARTES, LISTES, HORS_LISTE } from '../moteur/cartes.js';

const racine = new URL('../../donnees/', import.meta.url);
const catalogue = JSON.parse(readFileSync(new URL('catalogue_recherche_v1.json', racine)));
const listes = JSON.parse(readFileSync(new URL('listes_v1.json', racine)));

test('niveaux, ATK, DEF et Syntoniseurs identiques au catalogue', () => {
  for (const x of catalogue.cartes) {
    const c = CARTES[x.ref];
    if (!c) { assert.ok(HORS_LISTE[x.ref], `${x.ref} ni programmée ni déclarée hors liste`); continue; }
    if (x.niveau != null) assert.equal(c.niveau, x.niveau, x.ref);
    if (x.atk != null) assert.equal(c.atk, x.atk, x.ref);
    if (x.def != null) assert.equal(c.def, x.def, x.ref);
    assert.equal(!!c.syntoniseur, !!x.syntoniseur, x.ref);
    if (x.nom_fr) assert.equal(c.nom, x.nom_fr, x.ref);
  }
});

test('listes du jeu identiques à donnees/listes_v1.json (40 cartes en Main)', () => {
  for (const L of listes.listes) {
    const perso = L.id.startsWith('KIRYU') ? 'KIRYU' : 'CROW';
    const main = Object.fromEntries(L.main.map((x) => [x.ref, x.qte]));
    const extra = Object.fromEntries(L.extra.map((x) => [x.ref, x.qte]));
    assert.deepEqual(LISTES[perso].main, main, perso);
    assert.deepEqual(LISTES[perso].extra, extra, perso);
    assert.equal(Object.values(main).reduce((a, b) => a + b, 0), 40);
  }
});

test('chaque carte des listes a un texte de jeu et une origine', () => {
  for (const p of ['KIRYU', 'CROW']) for (const ref of [...Object.keys(LISTES[p].main), ...Object.keys(LISTES[p].extra)]) {
    assert.ok(CARTES[ref].texte.length > 20, ref);
    assert.ok(CARTES[ref].origine, ref);
  }
});
