# 5D’s • Premier duel, 37 fiches d’effets et essais du bot

**Complément au premier prompt • 19 décembre 2026 • à joindre au brief de six jours**

## Message à Claude si la première version est déjà en cours

> Continue depuis la dernière version jouable. Commence par montrer « Duel rapide ». Je dois pouvoir choisir mon camp et celui du bot indépendamment, puis lancer un duel complet à 9 000 LP sans choisir 40 cartes, ouvrir de booster ou créer un compte. Le bot joue aussitôt si c’est à lui de commencer. Garde « Rejouer » et « Inverser les camps » sur l’écran de résultat.
>
> Conserve les deux stratégies du brief, main vide et survie à zéro d’un côté, invocations combinées de l’autre. Les références documentaires sont Kiryu manga et Crow manga. Utilise les éléments fournis pour les adaptations et conserve des noms techniques neutres pour les essais si des éléments manquent. Ne remplace pas ces choix par de nouveaux personnages. La variante anime et Paradox restent pour plus tard.
>
> Vérifie chaque carte des listes actives, y compris les exemplaires de la réserve et les éventuels ajouts. Un texte lisible sans comportement programmé ne suffit pas. Si une carte est incomplète, signale-la hors de la liste de test avec la raison. Ne la transforme pas en carte sans effet. Indique séparément combien de références sont recensées, programmées puis testées. Termine par une partie contre le bot dans chaque sens si tu peux exécuter le code. Donne les résultats observés et marque les essais non exécutés.

## Essai à faire avant d’ajouter une carte

| Action | Résultat attendu |
|---|---|
| Ouvrir le jeu | Les deux choix du joueur et du bot sont visibles. La sélection croisée est prête. Un clic suffit pour lancer le premier duel. |
| Changer un choix | Le second choix reste indépendant. Si le moteur le permet, les matchs miroir servent à vérifier les doublons. |
| Laisser commencer le bot | Il pioche ou joue selon le tour, utilise des actions légales et rend la main sans intervention du joueur. Aucun appel à une IA externe. |
| Inspecter une carte | Le texte, les conditions, le coût et les cibles correspondent au comportement exécuté. Si la carte est grisée, une explication est visible. |
| Terminer puis inverser | Le deuxième duel démarre à 9 000 LP de chaque côté. Le premier bot ne garde ni minuteur ni effet actif. |
| Charger T1, T2 ou T3 | Un bouton par situation dans « Tests ». Le clic charge une position avant l’action et le moteur ordinaire décide du résultat. |

**Contrôle par carte.** Pour chaque effet, conserver un essai légal et un essai où une condition manque. Dans chacun, vérifier le coût, la zone finale de la carte, les LP et le journal. Distinguer une carte réellement sans effet d’un effet manquant. Pour déclarer une liste complète, préciser les éventuelles références encore hors liste. Le tableau ci-dessous contient des notes de recherche. Il ne contient aucun script d’effet déjà exécuté.

## Ce que les listes de fans apportent

Comparaison des historiques publics de Fleety91 du 2 décembre 2024 avec les identifiants du CSV. Le nombre d’exemplaires relevé figure dans la colonne « Fan ». Un tiret signifie que le nom et ses alias n’ont pas été retrouvés dans cet historique. Le comptage inclut les cartes de l’Extra Deck. Il ne prouve ni la quantité dans l’œuvre ni l’identité des effets.

| Liste étudiée | Recoupement | Ce qu’il faut en retenir |
|---|---|---|
| [Neo Kalin Kessler (Manga)](https://ygoprodeck.com/deck/neo-kalin-kessler-manga-488277) | 10 références sur 16. Absentes K08, K09, K10, K14, K15 et K16. | On retrouve le dragon mais pas le portail. La liste comprend aussi deux Infernity Barrier. Un import direct ferait perdre la particularité recherchée et réintroduirait des annulations. |
| [Neo Crow Hogan (Manga)](https://ygoprodeck.com/deck/neo-crow-hogan-manga-488274) | 15 références sur 21. Absentes C05, C15, C16 et C19 à C21. | La liste reprend plusieurs Synchros en trois exemplaires. C20 et C21, deux retournements de combat du manga, n’y figurent pas. Une liste de fans n’épuise donc pas les possibilités de la source. |

**Lecture des alias.** Bishop est rapproché de Patriarch, Pinaka de Pinaki, Blackhawk Joe d’Obsidian Hawk Joe et Black Feather de Blackfeather Darkrage Dragon. Ces équivalences permettent de comparer des noms. Elles ne valident pas la transposition automatique des effets.

**Deux contre-exemples utiles.** [Infernity deck Killer](https://ygoprodeck.com/deck/infernity-deck-killer-28015/) est une proposition à 50 cartes. [Crow Hogan 5D’s Anime Themed](https://ygoprodeck.com/deck/crow-hogan-5ds-anime-themed-character-deck-legacy-support-75759/) mélange explicitement anime, manga, Tag Force et supports plus récents. Les garder à part pour éviter de présenter une construction composite comme exclusivement manga.

**Suite du casting.** Une éventuelle variante anime de Kiryu peut prendre pour référence [l’épisode 91 et Infernity Zero](https://yugipedia.com/wiki/Card_Appearances%3AInfernity_Zero), avec ses compteurs. Elle reste distincte du portail. La neuvième référence est [Paradox](https://yugipedia.com/wiki/Paradox) et ses monstres Corrompus. Pour la suite, comparer le film, [Monde Corrompu dans Neuron](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9232&ope=2&request_locale=fr) et [la liste de meecho96](https://ygoprodeck.com/deck/paradox-movie-character-deck-legacy-support-64337) qui ajoute du support ultérieur. Ne pas élargir le premier duel pour y inclure ces variantes.

## Trois erreurs qui changeraient vraiment le duel

**1. Le portail de Kiryu doit laisser le compteur atteindre zéro.** Les [chapitres 32 et 33 recensés pour K16](https://yugipedia.com/wiki/Zero_Gate_of_the_Void_%28manga%29) décrivent une survie conditionnelle à zéro LP. Le compteur descend réellement à zéro avant que la survie se manifeste. Une protection préventive empêcherait ce moment décisif.

**2. Le gain de puissance de Crow n’a pas le même plafond.** Exemple de lecture de C14 avec 1 200 dégâts et trois cartes envoyées, dont deux monstres. Le calcul décrit par la [fiche manga](https://yugipedia.com/wiki/Blackwing_Dragon_Black_Feather_%28manga%29) donne +800 ATK. La [version imprimée](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=11012&ope=2) donne +400 ATK si les mêmes trois cartes sont envoyées. Le résultat varie même quand les trois cartes sont exactement les mêmes.

**3. Annuler une action adverse et limiter son propre renfort sont deux décisions distinctes.** K11, C15, C16 et C19 peuvent empêcher un effet adverse. K15 touche les attaques. K03 et C09 limitent les propres renforts du joueur. K16 change la condition de défaite, ce qui correspond précisément au souhait d’Evans. Ne pas supprimer toutes ces mécaniques en cherchant simplement le mot « negate ». Documenter les adaptations. Par défaut, pour les tests, laisser l’action adverse se résoudre et conserver les restrictions sur ses propres renforts.

## Portée de la recherche

- 37 fiches individuelles consultées sur Yugipedia, à partir des index de [Kiryu](https://yugipedia.com/wiki/Kalin_Kessler_%28manga%29) et de [Crow](https://yugipedia.com/wiki/Crow_Hogan_%28manga%29). Ce sont des sources secondaires. Les planches originales n’ont pas été vérifiées directement.
- 26 rapprochements avec une fiche imprimée de la base officielle Konami Neuron. Les éditions récentes non retenues ont été écartées.
- Pour les onze autres entrées, la comparaison imprimée reste ouverte. Une recherche infructueuse ne prouve pas qu’une carte est exclusive au manga.
- Les numéros indiquent les apparitions **de la carte** relevées sur sa fiche, tous utilisateurs confondus. SP indique un chapitre spécial. Ces apparitions ne prouvent ni le nombre d’exemplaires ni l’appartenance au même deck à chaque période.
- C01, C03, C09 et C10 sont explicitement signalées comme des reconstitutions par les fiches consultées. Pour K14, C14 et C18, comparer les formulations de traduction. Une fiche sans avertissement reste une source secondaire.

## Les trois positions à charger dès le premier essai

Les chiffres ci-dessous sont des données de test originales, en cours de duel. Les duels ordinaires commencent toujours à 9 000 LP. Conserver le même moteur et les mêmes contrôles pour les tests et les parties. Chaque bouton charge une position, puis le jeu attend une action réelle.

### T1 • Survivre à zéro

- Au début du test, le défenseur a 1 000 LP, aucune carte en main, aucun permanent sur son terrain et la ressource de survie au Cimetière. Son protecteur peut entrer en jeu. L’attaquant peut infliger 1 200 dégâts directs.
- Lancer l’attaque. Le journal doit permettre de retrouver les dégâts, le passage à zéro, la survie et l’identifiant unique du protecteur. Aucun verdict de défaite ne doit apparaître, même brièvement. Le joueur doit pouvoir continuer.
- Contrôle complémentaire depuis cet état, détruire une seconde copie sans rompre le lien, puis détruire l’exemplaire lié. Seule cette dernière destruction doit entraîner la défaite. Le bannissement reste une décision de prototype distincte.

### T2 • La carte en trop

- Repartir de T1 avec exactement une carte sans effet en main chez le défenseur. Mêmes LP, même attaque et même ressource au Cimetière.
- Cette fois le défenseur perd, une seule fois, sans apparition du protecteur. Le journal privé explique la condition manquante sans révéler le nom de la carte à l’adversaire.
- Refaire le test avec la main vide et une carte posée sur le terrain, puis avec la main et le terrain vides mais la ressource absente. La défaite doit être identique.

### T3 • Trouver la victoire en deux actions

- Hors premier tour, le joueur actif dispose d’un matériau de niveau 2 avec le rôle requis et d’un matériau de niveau 4 sans ce rôle. Leur puissance individuelle est de 500 et 1 200. La réserve de test permet de les réunir en un attaquant de niveau 6 avec 2 600 de puissance. L’adversaire possède 600 LP et un défenseur en position d’attaque à 2 000, sans autre effet ni réponse.
- Le joueur doit pouvoir choisir la combinaison puis attaquer. Les 600 dégâts de différence suffisent pour finir la partie. Charger aussi ce scénario avec le bot aux commandes. Il doit préférer la victoire à deux attaques perdantes.
- Contre-épreuve, retirer le rôle requis du matériau de niveau 2. La somme reste six mais la combinaison devient illégale. Un essai ne doit consommer aucune carte.

Ces scénarios donnent des résultats attendus. Ils ne constituent pas un rapport d’exécution. Indiquer « non exécuté » tant que le moteur n’a pas été testé.

## Registre par identifiant

Chaque nom ouvre la fiche qui indique les chapitres. L’avant-dernière colonne précise le point de comparaison avec l’imprimé ou l’incertitude à conserver. Les remarques sont des synthèses de recherche, avec une colonne de comparaison distincte pour les quantités de fans.

### Kyosuke Kiryu / Kalin Kessler • Enfernité

| ID | Fiche | Chapitres | Lecture manga | Imprimé ou point à vérifier | Fan |
|---|---|---|---|---|---:|
| K01 | [Infernity Archer](https://yugipedia.com/wiki/Infernity_Archer_%28manga%29) | 17, 18 | L’attaque directe dépend de la main vide. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9859&ope=2&request_locale=en) · Même principe. Vérifier la main au moment pertinent. | 3 |
| K02 | [Infernity Bishop](https://yugipedia.com/wiki/Infernity_Bishop_%28manga%29) | 32, 33 | La fiche décrit une protection depuis le Cimetière à main vide. La durée reste imprécise. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=11923&ope=2&request_locale=en) · Nom anglais Infernity Patriarch. Le bannissement remplace une destruction d’Enfernité. La cible est plus restreinte. | 3 |
| K03 | [Infernity General](https://yugipedia.com/wiki/Infernity_General_%28manga%29) | 14, 18, 19, 32, 33 | Deux petits Enfernité reviennent avec leurs propres effets neutralisés. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9862&ope=2&request_locale=en) · Même restriction. Distinguer une limite imposée à ses propres renforts d’une interruption adverse. | 2 |
| K04 | [Infernity Knight](https://yugipedia.com/wiki/Infernity_Knight_%28manga%29) | 17 | Pour revenir après destruction, le Chevalier engage toute la main. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9710&ope=2&request_locale=en) · Le coût fixé à deux cartes change le résultat avec une main de trois. | 3 |
| K05 | [Infernity Pawn](https://yugipedia.com/wiki/Infernity_Pawn_%28manga%29) | 32, 33 | La main vide et la présence du Pion au Cimetière bloquent la pioche de son propriétaire. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=15885&ope=2&request_locale=en) · La version imprimée offre un remplacement facultatif de la pioche normale et retire le Pion. Différence majeure pour le bot. | 3 |
| K06 | [Infernity Queen](https://yugipedia.com/wiki/Infernity_Queen_%28manga%29) | 32, 33 | La Reine au Cimetière ouvre une attaque directe à un allié si la main est vide. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=20039&ope=2&request_locale=en) · L’imprimé précise le type de ressource à bannir, l’attribut TÉNÈBRES de la cible et la fréquence. | 3 |
| K07 | [Infernity Sage](https://yugipedia.com/wiki/Infernity_Sage_%28manga%29) | 19 | La défausse de toute la main est le seul effet relevé. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=15884&ope=2&request_locale=en) · L’imprimé ajoute un effet qui alimente le Cimetière depuis le Deck. Ne pas l’attribuer au manga. | 3 |
| K08 | [Infernity Shield Bearer](https://yugipedia.com/wiki/Infernity_Shield_Bearer_%28manga%29) | 19 | À main vide, c’est la DEF qui augmente. | Manga uniquement pour cette comparaison. | — |
| K09 | [Infernity Spear Bearer](https://yugipedia.com/wiki/Infernity_Spear_Bearer_%28manga%29) | 19 | À main vide, c’est l’ATK qui augmente. | Manga uniquement pour cette comparaison. | — |
| K10 | [Jeweled Red Dragon Archfiend](https://yugipedia.com/wiki/Jeweled_Red_Dragon_Archfiend_%28manga%29) | 22, 26, 31, 32, 33, 43, 45, 46, 47, 48, 58, 60, 61, 62, 65, SP2 | Cas narratif lié à Jack. Les chapitres listés concernent la carte dans toute la série. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=10842&ope=2&request_locale=en) · Hot Red Dragon Archfiend restreint les attaques différemment. Ne pas compter automatiquement cette carte dans la liste habituelle de Kiryu. | — |
| K11 | [Void Ogre Dragon](https://yugipedia.com/wiki/Void_Ogre_Dragon_%28manga%29) | 19, 26, 31, 32, 33, 34, 40 | L’annulation de Magie ou Piège et le bonus d’ATK appartiennent au dragon. La note de la fiche décrit un bonus limité à la fin du tour. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9970&ope=2&request_locale=en) · Le dragon imprimé classique ne gagne pas ce bonus. | 1 |
| K12 | [Contract With the Void](https://yugipedia.com/wiki/Contract_With_the_Void_%28manga%29) | 32 | Le monstre rappelé fait partie des cartes défaussées lors de cette action. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=15886&ope=2&request_locale=en) · L’imprimé élargit la sélection au Cimetière et à certains Dragons Synchro. Mémoriser la provenance évite une confusion. | 2 |
| K13 | [Void Cauldron](https://yugipedia.com/wiki/Void_Cauldron_%28manga%29) | 17, 18, 19 | La protection contre la destruction par effet dépend de la main vide. Le résumé ne fixe pas de coût détaillé. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=15887&ope=2&request_locale=en) · L’imprimé impose des catégories précises et une ressource à bannir. Il quitte le terrain si la main se remplit. | 2 |
| K14 | [Void Chain](https://yugipedia.com/wiki/Void_Chain) | 18 | Divergence de traduction après une attaque directe. La fiche privilégie un renfort depuis la main, la formulation Viz citée indique le Deck. | **À vérifier** · Source du renfort à confirmer sur la planche. | — |
| K15 | [Void Shield](https://yugipedia.com/wiki/Void_Shield) | 18, 19 | Une main vide permet d’annuler des attaques. Le caractère répétable risque de fermer le combat. | **À vérifier** · Conflit explicite avec le choix zéro negate. | — |
| K16 | [Zero Gate of the Void](https://yugipedia.com/wiki/Zero_Gate_of_the_Void_%28manga%29) | 32, 33 | Depuis le Cimetière, le piège intervient au passage à zéro, main et terrain vides. La défaite est liée à la destruction du dragon invoqué. | Manga uniquement pour cette comparaison. | — |

### Crow Hogan • Aile Noire

| ID | Fiche | Chapitres | Lecture manga | Imprimé ou point à vérifier | Fan |
|---|---|---|---|---|---:|
| C01 | [Blackwing - Bora the Spear](https://yugipedia.com/wiki/Blackwing_-_Bora_the_Spear_%28manga%29) | 44 | Reconstitution. Arrivée facilitée avec un allié et dégâts perçants. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8012&ope=2&request_locale=en) · Le texte imprimé concorde avec la reconstruction. Cela ne prouve pas le texte de la planche. | 1 |
| C02 | [Blackwing - Damascus the Polar Night](https://yugipedia.com/wiki/Blackwing_-_Damascus_the_Polar_Night_%28manga%29) | 14, 16, 22, 27, 28, 29, 39 | La carte quitte la main pour augmenter l’ATK d’un allié. Le résumé ne précise pas la durée. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=10303&ope=2&request_locale=en) · La fiche imprimée indique la fin du tour et autorise les deux tours. | 1 |
| C03 | [Blackwing - Gale the Whirlwind](https://yugipedia.com/wiki/Blackwing_-_Gale_the_Whirlwind_%28manga%29) | 44 | Reconstitution. Arrivée facilitée et réduction des valeurs actuelles de la cible. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8011&ope=2&request_locale=en) · L’imprimé confirme le rôle de Syntoniseur. La fiche manga consultée ne le précise pas dans sa ligne de type. | 1 |
| C04 | [Blackwing - Gladius the Midnight Sun](https://yugipedia.com/wiki/Blackwing_-_Gladius_the_Midnight_Sun_%28manga%29) | 14, 27, 44 | La fiche associe le déploiement depuis la main à une protection au combat sans fréquence indiquée. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9461&ope=2&request_locale=en) · L’imprimé exige un seul allié visible précis et limite la protection à une fois par tour. | 1 |
| C05 | [Blackwing - Jul the New Moon](https://yugipedia.com/wiki/Blackwing_-_Jul_the_New_Moon) | 39, 43 | Syntoniseur de niveau 1. La fiche ne documente aucun effet supplémentaire. | **À vérifier** · Ne pas inventer un effet pour remplir une case vide. | — |
| C06 | [Blackwing - Kris the Crack of Dawn](https://yugipedia.com/wiki/Blackwing_-_Kris_the_Crack_of_Dawn_%28manga%29) | 14, 43 | La protection porte sur la destruction par Magies et Pièges. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9460&ope=2&request_locale=en) · L’imprimé ne protège que de la première destruction de ce type par tour. | 1 |
| C07 | [Blackwing - Pinaka the Waxing Moon](https://yugipedia.com/wiki/Blackwing_-_Pinaka_the_Waxing_Moon_%28manga%29) | 14, 27, 43 | La destruction ramène des Ailes Noires du Cimetière en main. La quantité exacte mérite vérification. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9459&ope=2&request_locale=en) · Nom imprimé Pinaki the Waxing Moon. La recherche se fait dans le Deck en fin de tour sous conditions. | 1 |
| C08 | [Blackwing - Sharnga the Waning Moon](https://yugipedia.com/wiki/Blackwing_-_Sharnga_the_Waning_Moon_%28manga%29) | 14, 27, 44 | Le seuil de 2 000 ATK est vérifié sur le terrain adverse. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9462&ope=2&request_locale=en) · L’imprimé accepte les deux terrains et ajoute une destruction depuis le Cimetière. | 1 |
| C09 | [Blackwing - Shura the Blue Flame](https://yugipedia.com/wiki/Blackwing_-_Shura_the_Blue_Flame_%28manga%29) | 44 | Reconstitution. Un combat victorieux peut amener un renfort du Deck dont les effets sont neutralisés. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8163&ope=2&request_locale=en) · Même restriction sur le renfort imprimé. Elle concerne le propre monstre du joueur. | 1 |
| C10 | [Blackwing - Sirocco the Dawn](https://yugipedia.com/wiki/Blackwing_-_Sirocco_the_Dawn_%28manga%29) | 44 | Reconstitution. L’attaque collective se concentre sur un seul attaquant. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8013&ope=2&request_locale=en) · L’imprimé précise la restriction d’attaque pour le reste du tour. Ne pas extrapoler aux attaques déjà effectuées. | 1 |
| C11 | [Blackwing - Gram the Shining Star](https://yugipedia.com/wiki/Blackwing_-_Gram_the_Shining_Star_%28manga%29) | 14, 27, 28, 29, 43 | La fiche indique un renfort depuis la main une fois par tour. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9464&ope=2&request_locale=en) · L’imprimé le rattache à l’Invocation Synchro et restreint le renfort aux non-Syntoniseurs avec effets neutralisés. | 3 |
| C12 | [Blackwing - Nothung the Starlight](https://yugipedia.com/wiki/Blackwing_-_Nothung_the_Starlight_%28manga%29) | 14, 16, 22, 27, 28, 29, 39 | Les dégâts et la baisse d’ATK sont liés à un retour du Cimetière. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=11649&ope=2&request_locale=en) · L’imprimé élargit le déclenchement aux Invocations Spéciales, touche aussi la DEF et accorde une invocation supplémentaire. | 3 |
| C13 | [Blackwing Tamer - Blackhawk Joe](https://yugipedia.com/wiki/Blackwing_Tamer_-_Obsidian_Hawk_Joe_%28manga%29) | 14, 16, 22, 27, 28, 29, 39 | Le résumé associe un renfort de haut niveau à la redirection des attaques. La zone de départ du renfort est imprécise. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=9463&ope=2&request_locale=en) · Obsidian Hawk Joe précise le Cimetière et élargit la redirection à certains effets ciblés. | 3 |
| C14 | [Blackwing Dragon Black Feather](https://yugipedia.com/wiki/Blackwing_Dragon_Black_Feather_%28manga%29) | 39, 43, 44, 60, 61, 62, 65 | Le nombre de cartes concernées dépend des dégâts. Le gain de puissance dépend du nombre de monstres parmi elles. La formulation Viz diffère sur le caractère facultatif. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=11012&ope=2&request_locale=en) · Blackfeather Darkrage Dragon donne un seul bonus si au moins un monstre est envoyé. Le plafond de cinq cartes appartient à l’imprimé. | 1 |
| C15 | [Black Cyclone](https://yugipedia.com/wiki/Black_Cyclone) | 14 | Annulation de Magie ou Piège. La présence d’un Dresseur change la vitesse d’activation. | **À vérifier** · Conflit direct avec zéro negate. | — |
| C16 | [Black Revenge](https://yugipedia.com/wiki/Black_Revenge) | 44 | Un nouveau combat est permis avec neutralisation du monstre opposé. | **À vérifier** · Distinguer la nouvelle attaque de l’annulation de l’effet adverse. | — |
| C17 | [Synchro Creed](https://yugipedia.com/wiki/Synchro_Creed_%28manga%29) | 27, SP1 | La pioche dépend de la présence d’au moins trois Synchros sur le terrain. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=19743&ope=2&request_locale=en) · L’imprimé donne déjà accès à la pioche avec un seul Synchro et ajoute une seconde carte à partir de trois. | 1 |
| C18 | [Synchro Transcend](https://yugipedia.com/wiki/Synchro_Transcend_%28manga%29) | 27 | La réaction suit l’arrivée d’un Synchro adverse. Deux formulations diffèrent sur l’auteur de cette invocation. | [TCG](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=14347&ope=2&request_locale=en) · L’imprimé cible un Synchro déjà présent et restreint l’activation des effets du nouveau monstre ce tour. | 1 |
| C19 | [Black-Winged Arrow](https://yugipedia.com/wiki/Black-Winged_Arrow) | 14 | Les noms distincts au Cimetière conditionnent l’utilisation depuis la main. L’effet annule celui d’un monstre. | **À vérifier** · Conflit direct avec zéro negate. Quatre copies ne démontrent pas quatre noms. | — |
| C20 | [Blackwing - Delta Union](https://yugipedia.com/wiki/Blackwing_-_Delta_Union) | 29, 44 | Plusieurs retours puis conversion en équipements. Le bonus dépend des exemplaires réellement équipés. | **À vérifier** · Distinguer les exemplaires, même lorsque leurs noms sont identiques. | — |
| C21 | [Synchro Mirage Attack](https://yugipedia.com/wiki/Synchro_Mirage_Attack) | 28, 29, 44 | Permutation de l’ATK et de la DEF adverses pendant un combat entre deux Synchros. | **À vérifier** · Le résumé ne suffit pas à fixer la durée de la permutation. | — |

## À conserver en fin de session

Rapporter en quelques lignes les identifiants dont la version est tranchée, les arbitrages encore ouverts et le résultat observé de T1, T2 et T3. Garder la distinction entre une fiche documentée et un effet qui fonctionne dans le jeu.

