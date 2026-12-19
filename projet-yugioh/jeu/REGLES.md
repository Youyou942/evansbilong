# Règles du prototype « Duel 5D's » (v0.2)

Moteur : `moteur/moteur.js`. Tout ce qui est écrit ici est exécuté par le moteur et vérifié par `tests/`.

## Partie

- 9 000 LP chacun. Deck de 40 cartes (listes `KIRYU_M5DS_V1` et `CROW_M5DS_V1`), Extra Deck séparé, main de départ de 5.
- Le premier joueur ne pioche pas et n'attaque pas au tour 1.
- Phases : pioche, Main Phase 1, Battle Phase, Main Phase 2, End Phase. Limite de main de 6 en End Phase (défausse au choix).
- 1 invocation normale ou pose par tour. Niveau 5-6 : 1 sacrifice ; niveau 7 ou plus : 2.
- Synchro : 1 Syntoniseur et au moins 1 non-Syntoniseur face recto, somme exacte des niveaux. Sans rôle de Syntoniseur, aucune Synchro n'est proposée et rien n'est consommé (T3-b).
- Combat : ATK contre ATK (égalité : les deux sont détruits), ATK contre DEF (pas de dégâts sauf perçant). Un monstre posé face verso est révélé quand il est attaqué.
- Pièges et Magies Rapides posés : utilisables à partir du tour suivant.
- Défaite : LP à 0, ou pioche impossible dans un deck vide. Égalité de sécurité au tour 120 (journalisée comme anomalie).

## Zéro negate

Aucune carte n'annule une activation. Chaque effet adverse se résout. Les cartes qui « annulaient » dans le manga sont adaptées :
- K11 Dragon Ogre (version A) : la Magie ou le Piège adverse se résout, puis +500 ATK (1 fois par tour).
- C15 Cyclone Noir : répond à une Magie ou un Piège, qui se résout d'abord, puis la détruit.
- C16 Revanche Noire et C19 Flèche Ailes Noires : remettent des valeurs d'origine au lieu d'annuler un effet.
- K15 Bouclier du Vide (D3) : l'attaque a lieu, mais ne détruit pas et n'inflige aucun dégât (1 fois par tour).
- K03 Général et C09 Shura gardent leur restriction sur **leurs propres** renforts (effets désactivés), car ce n'est pas une annulation adverse.

## État Zéro (K16 Portail Zéro du Vide, invention de prototype D1)

- Les LP atteignent **réellement 0**. Ensuite seulement, si le Portail est au Cimetière, que la main et le terrain sont vides et qu'un Dragon Ogre est dans l'Extra Deck, le Portail est banni et le dragon invoqué. Le joueur est en État Zéro, lié à **cette** instance du dragon.
- Horloge du Néant : +1 par dégât subi, +1 à la fin de chaque tour du joueur en zéro. Défaite au 3e cran, au départ du dragon lié (destruction, renvoi, bannissement) ou si le deck est épuisé. Détruire l'autre exemplaire ne fait pas perdre.
- 1 fois par duel. Si la survie est impossible, la défaite tombe immédiatement et le journal privé du joueur donne la condition manquante sans nommer la carte en main.

## Simplifications connues (à valider)

- Le Chaudron du Vide et le Portail s'appliquent automatiquement (pas de fenêtre).
- Un Bouclier du Vide face recto s'applique à nouveau sans nouvelle activation.
- Flèche, Revanche et Mirage fixent les valeurs ; les autres modifications sont ignorées pendant ce temps. Mirage dure jusqu'à la fin du tour.
- Mistral réduit les valeurs de façon permanente.
- Union Delta : la Synchro équipée va en zone Magie/Piège.
- Pas de chaîne complète : fenêtres de réponse limitées, effets de monstre non chaînables.
- La fenêtre de fin de tour est offerte seulement au joueur non actif.
- Flèche compte les noms « Aile Noire » différents, toutes cartes confondues.
- Pinaki ne peut pas reprendre l'exemplaire qui vient d'être détruit ; un autre exemplaire reste possible (arbitrage de prototype pour éviter une boucle).
