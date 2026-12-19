# ÉTAT DU PROJET — jeu de duel Yu-Gi-Oh! (recherche manga / anime / imprimé)

**Version : v0.2-prototype · étape B (complément J1) · 19 décembre 2026**

Étape A (recherche, v0.1) terminée. Étape B : premier duel jouable contre un bot local, avec les deux listes actives. **Artifact privé « Duel 5D's · prototype »** : https://claude.ai/artifact/Lo6ZtoeQdoWFgzVeCodzuH (source : `jeu/`).
Dépôt : `projet-yugioh/` dans `youyou942/evansbilong`, branche `claude/vibrant-knuth-x4lcvd`.

Ce fichier permet de reprendre le travail sans rien perdre. Il ne remplace aucune décision d'Evans : les décisions validées sont recopiées telles quelles ; tout le reste est marqué **hypothèse** ou **proposition**.

## 1. Fichiers de référence (ne pas modifier)

| Fichier | Contenu |
|---|---|
| `reference/DOSSIER_REFERENCE_Evans_2026-12-19.md` | Le dossier d'Evans, restitué fidèlement |
| `reference/YuGiOh_Inventaire_5Ds_ORIGINAL.csv` | Le CSV fourni, copie octet pour octet (37 lignes K01-K16, C01-C21) |
| `reference/5Ds_Notes_et_tests_J1.md` | Complément J1 d'Evans (Duel rapide, contrôle par carte, trois erreurs, T1-T3), copie exacte |
| `reference/PORTRAITS_INDEX.md` | Carnet visuel « Portraits » : codes, crédits et liens seulement. Le PDF (fan arts de tiers) n'est ni copié ni utilisé |

## 2. Décisions d'Evans (validées, recopiées du dossier)

- 9 000 LP chacun, français, Claude Artifact, 1v1 contre un bot d'abord, salons privés entre amis ensuite.
- Personnages et cartes avant toute réalisation graphique. **Aucune direction artistique à ce stade.**
- Pas de negate. Des pouvoirs extravagants, une riposte possible, aucun tour interminable.
- Aucune fausse illustration, ni personnage de substitution, ni progression obligatoire pour jouer avec un ami.
- Distinguer systématiquement confirmé, supposé, inventé et proposition d'adaptation. Une decklist incomplète n'est jamais présentée comme officielle.

**Propositions de travail du dossier (modifiables, non validées comme décisions)** : commencer par Kiryu et Crow (manga 5D's) ; 40 cartes en Main, Extra séparé ; main de départ de 5, premier joueur sans pioche ni attaque au tour 1.

## 3. Décisions en attente (à trancher par Evans)

Chaque point a une valeur par défaut **provisoire** utilisée dans la v1. Rien n'est validé tant qu'Evans n'a pas répondu.

| ID | Question | Valeur provisoire v1 |
|---|---|---|
| D1 | Portail Zéro : État Zéro + **Horloge du Néant** (3 crans ; +1 par dégât subi, +1 par fin de tour de Kiryu ; départ du dragon lié = défaite ; 1 fois par duel) ? | oui (invention de prototype) |
| D2 | Dragon Ogre : version A (l'effet adverse se résout, puis +500 ATK, 1 fois par tour) ? | A |
| D3 | « Annuler une attaque » compte-t-il comme un negate ? (Bouclier du Vide) | oui → combat sans destruction ni dégât, 1 fois par tour |
| D4 | Dragon Ogre ×2 dans l'Extra malgré l'unicité narrative ? | ×2 |
| D5 | Général et Shura peuvent-ils annuler les effets de **leurs propres** monstres ? | oui (inconvénient, pas un negate) |
| D6 | Liste renforcée séparée avec les cartes 27PP (OCG) : maintenant ou plus tard ? | plus tard |
| D7 | **Retour Noir** (emprunt anime) accepté comme complément de Crow ? | oui, 2 exemplaires |
| D8 | Transcendance Synchro (morte contre Kiryu) : garder ou remplacer ? | garder 1 |
| D9 | Black Feather : meule « jusqu'à N » au choix plutôt que « tout ou rien » ? | jusqu'à N |
| D10 | **Verrou Pion + Bouclier (nouveau, constaté en partie)** : main vide + Pion au Cimetière = plus aucune pioche ; un Bouclier du Vide face recto annule chaque attaque. En miroir Kiryu, plus rien ne bouge jusqu'au tour 120 (égalité). Contre Crow, la partie finit (Crow perd au deck vide vers le tour 70, ou perce le verrou). Options : (a) garder le manga et l'égalité de sécurité ; (b) Bouclier : 1 fois par tour **et** se détruit après 2 usages ; (c) Pion version imprimée (remplacement facultatif de la pioche, Pion retiré) ; (d) règle générale anti-blocage : après 10 tours sans perte de LP, chaque joueur perd 500 LP par tour | (a), en attente |
| D11 | Black Feather (C14) : bonus manga (+400 **par monstre** envoyé) ou imprimé (un seul +400 si au moins un monstre) ; plafond de 5 cartes de l'imprimé ? | manga, sans plafond (N = dégâts ÷ 400) |

**Remise en question faite à Evans (problème de jeu réel).** Le texte manga de Portail Zéro, combiné à Patriarche, Pion et Reine, rend Kiryu **imbattable** : aucune carte attestée de Crow ne peut le débloquer. C'est un tour interminable sans riposte, donc contraire à ses propres décisions. La règle seule du dossier (« le départ du dragon met fin à la survie ») ne suffit pas, car Patriarche empêche la destruction et Crow n'a rien pour faire partir le dragon. D'où D1 et D7.

**Les trois points critiques du complément J1, tels qu'ils sont programmés et testés**
1. **Portail (K16)** : les LP atteignent réellement 0, puis la survie s'active (T1). Aucune protection préventive.
2. **Black Feather (C14)** : version manga, +400 par **monstre** envoyé ; une Magie envoyée ne compte pas (essai C14). Voir D11.
3. **Annuler l'adversaire ≠ limiter ses propres renforts** : K11, C15, C16 et C19 laissent l'action adverse se résoudre ; K03 et C09 gardent la restriction sur leurs propres renforts (effets désactivés). Détail : `jeu/REGLES.md`.

## 4. Hypothèses de cette session

Détail et justification : registre (`recherche/registre_5Ds_v1.csv`, colonnes « Décision de jeu » et « Motif ») et dossiers personnages.

- H1. Chapitres et effets manga connus par **Yugipedia uniquement** (source secondaire) ; aucun scan vu.
- H2. Bora, Mistral (Gale), Shura, Sirocco : texte **emprunté à l'imprimé** (effet jamais montré dans le manga) ; Mistral traité comme Syntoniseur.
- H3. Pinaka ajoute **1** carte ; Hawk Joe invoque depuis le **Cimetière** ; Black Feather réagit aux dégâts **de Crow**.
- H4. Contrat : « 3 **autres** cartes » ; Chevalier et Sage : au moins 1 carte à défausser.
- H5. Chaîne du Vide : après les dégâts de l'attaque directe, Enfernité **de la main** (japonais, contre « du deck » chez Viz).
- H6. Patriarche : un monstre désigné et affiché par exemplaire.
- H7. Matériaux Synchro génériques (1 Syntoniseur + 1 ou plus).
- H8. Quantités au-delà du minimum prouvé : 27 places choisies chez Kiryu, 26 chez Crow, justifiées une par une dans `donnees/listes_v1.json`.

## 5. Sources réellement ouvertes

Liste complète avec liens : `recherche/01_SOURCES_CONSULTEES.md`. En résumé :
- **Yugipedia** (API, wikitexte complet) : 3 pages personnages et decks, 19 résumés de chapitres (Ride 014 à 044, SP1), 37 fiches de cartes manga, pages imprimées, anime et « Card Appearances » utiles.
- **Neuron (Konami)** : 27 fiches en français (noms officiels et textes) ; 4 recherches en japonais pour le Premium Pack 2027 (revérifiées).
- **EDOPro / Project Ignis** : bases `cards.cdb`, `cards-unofficial.cdb`, `prerelease-27pp.cdb` ; script `c511000793.lua` ; documentation scrapi-book.
- **YGOPRODeck** : 6 listes communautaires lues via l'API.
- **Dueling Nexus** : accueil et wiki.
- **Échecs** : Rogue Duelist (HTTP 429 partout, **non vérifié**) ; `db.yugioh-card.com` sans `www` (injoignable).

## 6. Contenu opérationnel

| Fichier | Rôle |
|---|---|
| `donnees/catalogue_recherche_v1.json` | **Source unique** : 40 entrées (37 du CSV + 2 exclusions du deck passé + 1 complément), versions, preuves, décisions |
| `donnees/listes_v1.json` | **Source unique** des quantités : `KIRYU_M5DS_V1`, `CROW_M5DS_V1`, avec justification par ligne |
| `recherche/registre_5Ds_v1.csv` | Registre exportable (généré) : colonnes du CSV d'Evans + colonnes de la section 4 du dossier ; `;`, UTF-8 BOM, CRLF |
| `recherche/decklists_v1.csv` | Listes chiffrées exportables (générées), Main et Extra séparés |
| `recherche/rapport_verification_v1.txt` | Sortie du script de vérification |
| `recherche/KIRYU_manga5Ds.md` | Inventaire, chronologie, divergences, Portail Zéro, liste, 3 mains, faille, cartes mortes, hypothèses fragiles |
| `recherche/CROW_manga5Ds.md` | Idem pour Crow |
| `recherche/COMPORTEMENTS_MOTEUR.md` | Comportements que le moteur doit gérer (M-A à M-M), reliés aux tests |
| `recherche/JEUX_EXISTANTS.md` | Rogue Duelist (non vérifié), Dueling Nexus, EDOPro (faille de Portail Zéro) |
| `recherche/01_SOURCES_CONSULTEES.md` | Sources et échecs |
| `outils/verifier_listes.py` | Vérifie les listes et régénère les trois exports |
| `outils/spec_etat_zero.py` | Spécification exécutable des règles de défaite proposées (pas le moteur) |

**Listes v1 (propositions de recherche, pas des listes officielles)**
- Kiryu : Main 40 (26 monstres, 3 Magies, 11 Pièges), Extra 2 (Dragon Ogre ×2). 0 complément.
- Crow : Main 40 (26 monstres, 7 Magies, 7 Pièges), Extra 7 (Gram ×2, Nothung ×2, Hawk Joe ×2, Black Feather ×1). 1 complément (Retour Noir ×2).

**Prototype jouable (étape B), dossier `jeu/`**

| Fichier | Rôle |
|---|---|
| `jeu/index.html`, `jeu/ui.js` | Interface sobre : Duel rapide (choix du joueur et du bot indépendants, miroirs permis, qui commence, vitesse du bot, un clic), écran de duel avec inspecteur (texte, conditions, actions ou raison du grisé), journal public et privé, résultat avec Rejouer et Inverser les camps ; onglets Tests (T1 à T3-b), Cartes (statut de chaque carte), Règles |
| `jeu/moteur/moteur.js` | Moteur pur (état JSON) : phases, invocations, Synchro, combat, fenêtres de réponse, déclencheurs, défaites, État Zéro, journal |
| `jeu/moteur/cartes.js` | 37 cartes des listes actives (texte affiché = comportement programmé), 3 exclues (K10, K17, K18), 6 cartes d'essai neutres X01-X06 |
| `jeu/moteur/bot.js` | Bot local sans IA externe : simule chaque action légale sur une copie et évalue la position |
| `jeu/moteur/scenarios.js` | Positions T1, T1-b, T2, T2-b, T2-c, T3, T3-b |
| `jeu/tests/*.test.js` | 98 essais automatiques |
| `jeu/outils/rapport.js` | Génère `jeu/RAPPORT_CARTES.md` (recensées, programmées, testées, essais par carte) |
| `jeu/outils/simuler.js`, `jeu/outils/partie.js` | Parties bot contre bot ; journal complet d'une partie |
| `jeu/REGLES.md` | Règles exécutées et simplifications connues |

## 7. Tests exécutés et résultats

### Étape B (prototype), 19/12/2026

```
cd jeu && node --test tests/*.test.js && node outils/rapport.js
```

| Mesure | Résultat |
|---|---|
| Références recensées (catalogue, hors cartes d'essai) | **40** |
| Dans les deux listes actives | **37** (K01-K09, K11-K16, C01-C22) |
| Programmées | **37 / 37** |
| Testées (essai légal + essai « condition manquante », coût, zone, LP et journal) | **37 / 37** |
| Hors liste, non programmées | 3 : K10 (carte de Jack), K17 et K18 (effet jamais révélé) |
| Essais automatiques | **98 réussis, 0 échec** |

| Position | Résultat observé (moteur et interface) |
|---|---|
| T1 Survivre à zéro | LP à 0, puis Portail banni, Dragon Ogre invoqué, État Zéro lié à l'instance #23, aucun verdict de défaite. Pareil quand le bot attaque. |
| T1-b | Détruire l'exemplaire non lié : rien ; détruire le lié : défaite. |
| T2 / T2-b / T2-c | Une seule défaite, sans dragon. Journal privé du défenseur : « Portail Zéro impossible : main non vide (1 carte). » (la carte n'est pas nommée) ; variantes carte posée et Portail absent. |
| T3 | Le bot fait la Synchro niveau 6 (2600) puis attaque le 2000 : 600 dégâts, victoire. |
| T3-b | Aucune Synchro proposée ; tentative forcée refusée, aucune carte consommée. |

**Parties contre le bot dans l'interface (Chromium, Playwright)** : le côté humain est joué par des clics sur les boutons de l'interface.
- Vous Kiryu contre bot Crow : terminée au tour 13, victoire du bot (Kiryu 0 LP, Crow 7 100).
- « Inverser les camps » depuis l'écran de résultat : nouveau duel à 9 000 / 9 000, tour 1, sans état hérité.
- Vous Crow contre bot Kiryu : terminée au tour 8, victoire de Crow (9 200 contre 0).
- Aucune erreur JavaScript.

**Bot contre bot** (`QUIET=1 node outils/simuler.js 10 100`, 40 parties, 0 erreur) :

| Sens (J1-J2) | J1 | J2 | Égalités | Tours médians | Max |
|---|---|---|---|---|---|
| Kiryu-Crow | 5 | 5 | 0 | 18 | 73 |
| Crow-Kiryu | 5 | 5 | 0 | 16 | 72 |
| Kiryu-Kiryu | 4 | 5 | 1 (tour 120, verrou D10) | 12 | 120 |
| Crow-Crow | 6 | 4 | 0 | 14 | 39 |

Toutes les cartes servent dans ces parties **sauf K16** : le bot n'a jamais déclenché le Portail (main **et** terrain vides à 0 LP, Pièges posés compris, est rare en partie). K16 est couvert par T1, T1-b, T2 et les essais d'Horloge.

**Correction du bot pendant cette étape** : il n'entrait pas en Battle Phase s'il pouvait seulement détruire un monstre en défense (Joe 2600 restait passif face à un monstre posé). Il compte maintenant les destructions ; durée médiane Kiryu-Crow passée de 35 à 18 tours.

**Non exécuté** : partie jouée par une personne (l'essai d'interface est piloté par script) ; essai sur téléphone ; Artifact ouvert dans claude.ai (créé, non relu en ligne).

### Étape A (recherche)

```
python3 outils/verifier_listes.py    # depuis projet-yugioh/
python3 outils/spec_etat_zero.py
```

| Test | Résultat (19/12/2026) |
|---|---|
| `verifier_listes.py` : 37 lignes du CSV traitées, totaux Main = 40 pour les deux listes, ≤ 3 exemplaires, zones Main/Extra, exclusions hors listes, minimum prouvé respecté, justifications présentes, format des CSV | **SUCCÈS, 0 erreur** |
| Niveaux Synchro : chaque Synchro de l'Extra a au moins une combinaison ; les 7 combinaisons montrées dans le manga sont légales | **OK** (Dragon Ogre 12, Gram 5, Nothung 9, Hawk Joe 12, Black Feather 15) |
| `spec_etat_zero.py` : tests de réception 01, 02, 03 (+ variante sans dragon dans l'Extra), 04, 10 et tests T-ZERO-01 à 08 | **14/14 OK** |
| Témoin « manga littéral » (`test_zero_07`) | confirme le verrou sans fin et la faille du renvoi |
| Terminaison (`test_zero_08`) | l'État Zéro finit au plus tard à la 3e fin de tour de Kiryu |

**Non testé** : tout ce qui touche au moteur réel (tests 05 à 09, combats, bot), faute de moteur. Les probabilités d'accès sont des calculs exacts (loi hypergéométrique), pas des simulations de parties.

## 8. Fichiers et informations manquants

- Scans des chapitres concernés (pour passer de « confirmé par source secondaire » à « vu »).
- Visuels utilisables : le carnet « Portraits » reçu contient des fan arts de tiers (références de style uniquement, voir `reference/PORTRAITS_INDEX.md`) ; aucun visuel n'est utilisé ni inventé.
- Pages de Rogue Duelist (429).
- Noms français officiels : Porte-Bouclier, Porte-Lance, Portail Zéro (27PP, OCG seulement), et toutes les cartes non imprimées (Chaîne du Vide, Bouclier du Vide, Jul, Cyclone Noir, Revanche Noire, Flèche Ailes Noires, Union Delta, Attaque Mirage Synchro).
- Réponses d'Evans à D1-D11.

## 9. Anomalies reproductibles

1. **EDOPro, `unofficial/c511000793.lua`** : Portail Zéro manga crée une copie jeton et ne fait perdre que sur l'événement « détruit » ; renvoyé ou banni, le dragon disparaît et le joueur ne peut plus perdre. Reproduit en mode « manga » par `test_zero_07`.
2. **Texte manga littéral de Portail Zéro** : verrou sans fin avec Patriarche + Pion + Reine (`test_zero_07`).
3. **Yugipedia** : les fiches manga de Damascus, Nothung et Hawk Joe donnent la même liste de chapitres (014, 016, 022, 027, 028, 029, 039) ; seuls les usages relevés dans les résumés (ch. 27-29, 39, 44) sont retenus.
4. **Yugipedia** : la fiche manga de Gale ne porte pas « Tuner », la carte imprimée est Syntoniseur.
5. **Traductions** : Chaîne du Vide « depuis la main » (japonais) contre « depuis le deck » (Viz) ; Pinaka « any » (Viz) sans équivalent en japonais.
6. **Accès réseau** : `thronior.itch.io` répond 429 ; `db.yugioh-card.com` sans `www` ne répond pas.
7. **Verrou Pion + Bouclier (D10)** : `node outils/partie.js KIRYU KIRYU 133 0` (dans `jeu/`) va jusqu'au tour 120 ; à partir du tour 100 environ, aucun des deux ne pioche et chaque attaque est absorbée par le Bouclier.

**Limites connues du bot** : dans ses simulations, l'adversaire ne répond jamais ; il lit parfois des informations cachées pendant ses simulations (ordre du deck pour Black Feather, monstre face verso révélé dans une simulation de combat) ; il estime un monstre adverse posé à 1 500 DEF ; il ne cherche qu'un coup à l'avance, sauf pour les cartes qui vident la main de Kiryu (deux coups) ; le plan Synchro de Kiryu (Dragon Ogre) est rarement réalisé.

## 10. Prochain objectif concret

1. Evans joue quelques duels dans l'Artifact et répond à D10 (verrou) et D11 (Black Feather), puis à D1-D9 s'il le souhaite.
2. Améliorer le bot : réponses adverses dans ses simulations, ne plus lire l'information cachée, plan Synchro de Kiryu, viser l'État Zéro.
3. Ensuite seulement : direction artistique (carnet de portraits), variante anime de Kiryu, Paradox.

## 11. Prochain prompt, prêt à copier

> Reprends `projet-yugioh/ETAT_DU_PROJET.md` (v0.2), `reference/5Ds_Notes_et_tests_J1.md` et le dossier `jeu/`. Ne réinitialise rien. Mes réponses : D10 = …, D11 = … (et D1-D9 si je les donne ; sinon garde les valeurs provisoires en les signalant).
>
> Applique ces décisions dans `jeu/moteur/` en gardant les 98 essais verts, et ajoute pour chaque changement un essai légal et un essai où une condition manque. Améliore ensuite le bot : il doit prévoir les réponses adverses dans ses simulations, ne plus lire les cartes cachées, réaliser le plan Synchro de Kiryu et savoir viser l'État Zéro. Relance `node outils/simuler.js 10` et `node outils/rapport.js`, rejoue une partie dans chaque sens dans l'interface, mets à jour l'Artifact « Duel 5D's · prototype » et `ETAT_DU_PROJET.md`. Pas encore de direction artistique.
