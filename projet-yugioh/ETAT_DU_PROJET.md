# ÉTAT DU PROJET — jeu de duel Yu-Gi-Oh! (recherche manga / anime / imprimé)

**Version : v0.1-recherche · étape A (Prompt 1) terminée · 19 décembre 2026**
Dépôt : `projet-yugioh/` dans `youyou942/evansbilong`, branche `claude/vibrant-knuth-x4lcvd`.

Ce fichier permet de reprendre le travail sans rien perdre. Il ne remplace aucune décision d'Evans : les décisions validées sont recopiées telles quelles ; tout le reste est marqué **hypothèse** ou **proposition**.

## 1. Fichiers de référence (ne pas modifier)

| Fichier | Contenu |
|---|---|
| `reference/DOSSIER_REFERENCE_Evans_2026-12-19.md` | Le dossier d'Evans, restitué fidèlement |
| `reference/YuGiOh_Inventaire_5Ds_ORIGINAL.csv` | Le CSV fourni, copie octet pour octet (37 lignes K01-K16, C01-C21) |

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

**Remise en question faite à Evans (problème de jeu réel).** Le texte manga de Portail Zéro, combiné à Patriarche, Pion et Reine, rend Kiryu **imbattable** : aucune carte attestée de Crow ne peut le débloquer. C'est un tour interminable sans riposte, donc contraire à ses propres décisions. La règle seule du dossier (« le départ du dragon met fin à la survie ») ne suffit pas, car Patriarche empêche la destruction et Crow n'a rien pour faire partir le dragon. D'où D1 et D7.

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

**Aucun code de jeu, aucune interface, aucun média.** Étape B non commencée.

## 7. Tests exécutés et résultats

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
- Portraits et visuels fournis par Evans (aucun reçu ; aucun ne doit être inventé).
- Pages de Rogue Duelist (429).
- Noms français officiels : Porte-Bouclier, Porte-Lance, Portail Zéro (27PP, OCG seulement), et toutes les cartes non imprimées (Chaîne du Vide, Bouclier du Vide, Jul, Cyclone Noir, Revanche Noire, Flèche Ailes Noires, Union Delta, Attaque Mirage Synchro).
- Réponses d'Evans à D1-D9.

## 9. Anomalies reproductibles

1. **EDOPro, `unofficial/c511000793.lua`** : Portail Zéro manga crée une copie jeton et ne fait perdre que sur l'événement « détruit » ; renvoyé ou banni, le dragon disparaît et le joueur ne peut plus perdre. Reproduit en mode « manga » par `test_zero_07`.
2. **Texte manga littéral de Portail Zéro** : verrou sans fin avec Patriarche + Pion + Reine (`test_zero_07`).
3. **Yugipedia** : les fiches manga de Damascus, Nothung et Hawk Joe donnent la même liste de chapitres (014, 016, 022, 027, 028, 029, 039) ; seuls les usages relevés dans les résumés (ch. 27-29, 39, 44) sont retenus.
4. **Yugipedia** : la fiche manga de Gale ne porte pas « Tuner », la carte imprimée est Syntoniseur.
5. **Traductions** : Chaîne du Vide « depuis la main » (japonais) contre « depuis le deck » (Viz) ; Pinaka « any » (Viz) sans équivalent en japonais.
6. **Accès réseau** : `thronior.itch.io` répond 429 ; `db.yugioh-card.com` sans `www` ne répond pas.

## 10. Prochain objectif concret

1. Evans répond à D1-D9 (au moins D1, D3 et D7, qui changent le comportement des deux listes).
2. Étape B : premier duel jouable contre le bot dans un Artifact, avec les deux listes v1 et les règles de défaite de `outils/spec_etat_zero.py` portées telles quelles.

## 11. Prochain prompt, prêt à copier

> Reprends `projet-yugioh/ETAT_DU_PROJET.md`, le dossier de référence et le CSV. Ne réinitialise rien. Mes réponses aux décisions en attente : D1 = …, D2 = …, D3 = …, D4 = …, D5 = …, D6 = …, D7 = …, D8 = …, D9 = … (pour toute décision laissée vide, garde la valeur provisoire v1 en la signalant comme hypothèse).
>
> Exécute le Prompt 2 du dossier : crée un Artifact React en français pour tester un moteur de duel original à 9 000 LP contre un bot local. Utilise les deux listes `KIRYU_M5DS_V1` (survie à main vide) et `CROW_M5DS_V1` (invocations combinées) de `donnees/listes_v1.json`, avec les versions d'effet du catalogue `donnees/catalogue_recherche_v1.json`. Aucun visuel ne m'a été fourni : affiche le nom et les statistiques dans un emplacement sobre, sans image générée, sans inventer de casting. Permets d'inverser les camps.
>
> Sépare le calcul du jeu de l'affichage. Porte les règles de défaite de `outils/spec_etat_zero.py` sans les modifier et garde ses tests verts. Implémente les coûts, cibles, réponses, combats, informations cachées, exceptions de défaite, fin de tour et revanche, en suivant `recherche/COMPORTEMENTS_MOTEUR.md`. Ajoute trois positions de test accessibles en un clic : survie valide, survie impossible, attaque gagnante à préparer. Le bot doit réellement choisir et jouer ses actions. Montre les causes d'inéligibilité des cartes et le journal. Garde une interface minimale. Si une interaction manque, déclare-la plutôt que de présenter un effet fictif (test 09). Exécute les tests disponibles, indique ce qui reste à vérifier, puis mets à jour `ETAT_DU_PROJET.md`.
