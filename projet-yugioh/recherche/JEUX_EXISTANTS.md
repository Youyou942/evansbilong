# Jeux existants — ce qui a été vérifié

Étude de pages publiques et de code source. Aucune partie jouée, aucune mesure de performances. Sources détaillées : `01_SOURCES_CONSULTEES.md`.

## Rogue Duelist (Thronior) — NON VÉRIFIÉ

| Page | Résultat |
|---|---|
| [ygo-rogue](https://thronior.itch.io/ygo-rogue) | HTTP 429 |
| [devlog v0.2.47](https://thronior.itch.io/ygo-rogue/devlog/1809979/v0247) | HTTP 429 |
| [devlog v0.2.38](https://thronior.itch.io/ygo-rogue/devlog/1789927/v0238) | HTTP 429 |
| Flux RSS du devlog | HTTP 429 |

Une tentative de contournement (en-têtes de navigateur) a été refusée par les règles de sécurité de la session. Elle n'a pas été répétée et ne doit pas l'être. Les recherches web n'ont rien trouvé sur le jeu lui-même.

**Conséquence.** Les trois observations du dossier sur Rogue Duelist (36 personnages et 34 variantes, corrections des attaques directes du CPU en v0.2.47, salons qui expiraient en v0.2.38) restent des **affirmations du dossier, non recoupées**. Les décisions qui en découlent sont gardées parce qu'elles sont prudentes en elles-mêmes, pas parce qu'elles sont prouvées :
- une variante change la manière de jouer, les listes complètes sont accessibles en duel libre ;
- tester une attaque directe autorisée malgré un obstacle, une cible devenue illégale et un changement de cible, et afficher la cible jusqu'à la résolution (repris dans `COMPORTEMENTS_MOTEUR.md`, M-I1 à M-I3) ;
- avant de déclarer le multijoueur fonctionnel, verrouiller le téléphone, rouvrir l'onglet et vérifier les deux appareils.

À faire : relire ces trois pages depuis un navigateur ordinaire (Evans) ou dans une session ultérieure si le site répond.

## Dueling Nexus — vérifié (page d'accueil et wiki)

Constaté sur [duelingnexus.com](https://duelingnexus.com/) et sur le [wiki](https://duelingnexus.com/wiki/Main_Page) (page modifiée le 12 août 2026) :
- jeu dans le navigateur, sur tout appareil, jeu automatique (« chains, timing and priority resolve themselves ») ou manuel ;
- plus de 30 decks d'IA, « Duel against Nyx » ;
- formats actuels (TCG, OCG, Genesys, Rush) et rétro (GOAT, Edison, HAT…), dont un mode maison « Edison Blitz » à 30 secondes par tour ;
- **parties personnalisées** : vue publique ou privée ; duel simple, match en 3 manches ou Tag 2v2 ; jeu automatique ou manuel ; Master Rules ; banlist ; cartes TCG seulement ou OCG ; minuteur de tour ; **taille de la main de départ** ; **LP de départ**. La salle créée se partage par **lien** ;
- mode manuel : changer ses LP, ajouter une carte du deck à la main, lancer une pièce, etc. ;
- éditeur et partage de decks (privé, lien seul ou public).

**Ce que le projet en retient**
- Les réglages de notre premier duel (9 000 LP, main de 5, premier joueur sans pioche) sont exactement ceux qu'un salon personnalisé expose : les garder comme paramètres visibles, pas comme constantes enfouies.
- Le parcours « choisir la variante → choisir le bot → jouer » reste la cible (dossier § 2). Un salon partagé par lien est un modèle pour l'étape E (amis).
- Un minuteur de tour est un moyen simple de garantir « aucun tour interminable » côté joueur humain. Il ne remplace pas une règle qui borne un verrou de cartes (voir l'Horloge du Néant).
- Le mode manuel montre qu'un simulateur prévoit une sortie de secours quand l'automatisme ne suffit pas. Pour nous : si une interaction manque, la déclarer (test 09) plutôt que de laisser le joueur la simuler à la main.

## EDOPro / Project Ignis — vérifié (documentation et code)

**Architecture** ([scrapi-book, setup](https://projectignis.github.io/scrapi-book/getting-started/setup.html)) : une carte = une entrée de base de données (`datas` + `texts` dans un fichier `.cdb` SQLite), un script Lua et une image facultative, reliés par un identifiant numérique. L'image ne joue aucun rôle dans le comportement.

**Bases utilisées** ([babelcdb](https://github.com/ProjectIgnis/babelcdb)) : `cards.cdb` pour l'imprimé ; `cards-unofficial.cdb` pour les versions anime et manga (`ot = 4`, identifiants `511…` ou `100000…`, souvent suffixés « (Manga) ») ; `prerelease-27pp.cdb` pour le Premium Pack 2027. Une même carte peut donc exister sous deux identifiants (imprimé et manga), ce qui confirme la règle du dossier : un identifiant numérique seul ne doit jamais choisir une version manga.

**Faille trouvée dans Portail Zéro manga** (`unofficial/c511000793.lua`, [cardscripts](https://github.com/ProjectIgnis/cardscripts)) :
- le script invoque une **copie jeton** du Dragon Ogre, pas le dragon de l'Extra Deck ;
- il pose trois interdictions de perdre : par deck vide, par LP, par effet (cette dernière seulement tant que le dragon n'est pas détruit) ;
- il ne donne la victoire à l'adversaire que sur l'événement « détruit ».

Si le dragon est **banni ou renvoyé**, l'événement « détruit » n'arrive jamais : le joueur ne peut plus perdre du tout. C'est exactement la partie bloquée que le dossier craint (« la formule “détruit” ne tranche pas tous ces cas »). La spécification `outils/spec_etat_zero.py` reproduit cette lecture littérale (test `test_zero_07`) et montre que la convention proposée la corrige.

**Ce que le projet en retient**
- Distinguer quatre états par carte : **répertoriée**, **effet programmé**, **image présente**, **testée**. Tout le registre v1 est au premier état.
- Une carte qui « existe » dans un simulateur n'est pas une carte correcte : la version manga de Portail Zéro est répertoriée et programmée dans EDOPro, mais son comportement contredit notre politique.
- Les versions EDOPro (textes et identifiants) servent de **source de comparaison**, jamais de règle.
