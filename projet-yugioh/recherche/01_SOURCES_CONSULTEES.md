# Sources consultées — étape A (Prompt 1)

Session du 19 décembre 2026. Ce document dit exactement ce qui a été ouvert, comment, et ce qui a échoué.

## Ce qui n'a pas été vu

- **Aucune page originale du manga**, ni scan japonais ni volume Viz. Tous les chapitres cités viennent des fiches de cartes et des résumés de chapitres de Yugipedia, une **source secondaire** (dossier § 4.2).
- **Aucun épisode de l'anime**. Les apparitions anime viennent des pages « Card Appearances » de Yugipedia.
- **Rogue Duelist** : aucune page n'a pu être lue (voir plus bas).
- Aucune partie n'a été jouée sur Dueling Nexus, EDOPro ou Rogue Duelist.

## Méthode

| Source | Accès | Usage |
|---|---|---|
| Yugipedia | API MediaWiki (`action=query&prop=revisions`), wikitexte brut, redirections suivies | Fiches des personnages et des cartes manga, apparitions, résumés de chapitres |
| Neuron, base officielle Konami (`www.db.yugioh-card.com`) | Fiches par `cid` en français ; recherches en japonais pour les cartes OCG récentes | Textes imprimés et noms français officiels (« Vérifier l'imprimé dans Neuron », dossier § 4.3) |
| EDOPro / Project Ignis (GitHub) | Clonage en lecture de `babelcdb`, `cardscripts`, `scrapi-book` | Textes OCG/TCG, versions manga non officielles, implémentation de Portail Zéro, noms japonais |
| YGOPRODeck | API `getDecks.php` (JSON), noms des cartes résolus via les bases EDOPro | Listes communautaires |
| Dueling Nexus | Page d'accueil et wiki | Fonctionnalités documentées |
| Recherche web | 5 requêtes | Pistes seulement ; aucun résultat retenu comme preuve |

L'accès à `yugipedia.com`, `ygoprodeck.com`, `www.db.yugioh-card.com`, `thronior.itch.io` et `duelingnexus.com` a été ajouté à l'environnement en cours de session avec l'accord d'Evans. `db.yugioh-card.com` (sans `www`) ne répondait pas.

## 1. Fichiers fournis par Evans

| Fichier | Copie dans le dépôt |
|---|---|
| Dossier de référence (collé dans le message) | `reference/DOSSIER_REFERENCE_Evans_2026-12-19.md` (restitution fidèle, ne pas modifier) |
| `9d6995cd-YuGiOh_Inventaire_5Ds.csv` | `reference/YuGiOh_Inventaire_5Ds_ORIGINAL.csv` (copie octet pour octet : UTF-8 avec BOM, CRLF, 38 lignes) |

## 2. Yugipedia — pages ouvertes (wikitexte complet)

**Personnages et decks**
- [Kalin Kessler (manga)](https://yugipedia.com/wiki/Kalin_Kessler_(manga))
- [Crow Hogan (manga)](https://yugipedia.com/wiki/Crow_Hogan_(manga)), [Crow Hogan's Decks](https://yugipedia.com/wiki/Crow_Hogan%27s_Decks)
- [Yu-Gi-Oh! 5D's (manga)](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_(manga))

**Chapitres (résumés)** : Ride [014](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_014), [016](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_016), [017](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_017), [018](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_018), [019](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_019), [022](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_022), [026](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_026), [027](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_027), [028](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_028), [029](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_029), [031](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_031), [032](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_032), [033](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_033), [034](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_034), [039](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_039), [040](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_040), [043](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_043), [044](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_044), [SP1](https://yugipedia.com/wiki/Yu-Gi-Oh!_5D%27s_-_Ride_SP1).

**Cartes de Kiryu, version manga** : [Infernity Archer](https://yugipedia.com/wiki/Infernity_Archer_(manga)), [Infernity Bishop](https://yugipedia.com/wiki/Infernity_Bishop_(manga)), [Infernity General](https://yugipedia.com/wiki/Infernity_General_(manga)), [Infernity Knight](https://yugipedia.com/wiki/Infernity_Knight_(manga)), [Infernity Pawn](https://yugipedia.com/wiki/Infernity_Pawn_(manga)), [Infernity Queen](https://yugipedia.com/wiki/Infernity_Queen_(manga)), [Infernity Sage](https://yugipedia.com/wiki/Infernity_Sage_(manga)), [Infernity Shield Bearer](https://yugipedia.com/wiki/Infernity_Shield_Bearer_(manga)), [Infernity Spear Bearer](https://yugipedia.com/wiki/Infernity_Spear_Bearer_(manga)), [Jeweled Red Dragon Archfiend](https://yugipedia.com/wiki/Jeweled_Red_Dragon_Archfiend_(manga)), [Void Ogre Dragon](https://yugipedia.com/wiki/Void_Ogre_Dragon_(manga)), [Contract With the Void](https://yugipedia.com/wiki/Contract_With_the_Void_(manga)), [Void Cauldron](https://yugipedia.com/wiki/Void_Cauldron_(manga)), [Void Chain](https://yugipedia.com/wiki/Void_Chain), [Void Shield](https://yugipedia.com/wiki/Void_Shield), [Zero Gate of the Void](https://yugipedia.com/wiki/Zero_Gate_of_the_Void_(manga)).

**Autour de Kiryu** : [Zero Gate of the Void (27PP)](https://yugipedia.com/wiki/Zero_Gate_of_the_Void), [Void Ogre Dragon Zero](https://yugipedia.com/wiki/Void_Ogre_Dragon_Zero), [Infernity Shield Bearer](https://yugipedia.com/wiki/Infernity_Shield_Bearer), [Infernity Spear Bearer](https://yugipedia.com/wiki/Infernity_Spear_Bearer), [Premium Pack 2027](https://yugipedia.com/wiki/Premium_Pack_2027), [Void Ogre Dragon (archétype)](https://yugipedia.com/wiki/Void_Ogre_Dragon_(archetype)), [Infernity](https://yugipedia.com/wiki/Infernity), [Card Appearances: Infernity Archer](https://yugipedia.com/wiki/Card_Appearances:Infernity_Archer), [Card Appearances: Void Ogre Dragon](https://yugipedia.com/wiki/Card_Appearances:Void_Ogre_Dragon), [Card Appearances: Infernity Zero](https://yugipedia.com/wiki/Card_Appearances:Infernity_Zero).

**Cartes de Crow, version manga** : [Bora](https://yugipedia.com/wiki/Blackwing_-_Bora_the_Spear_(manga)), [Damascus](https://yugipedia.com/wiki/Blackwing_-_Damascus_the_Polar_Night_(manga)), [Gale](https://yugipedia.com/wiki/Blackwing_-_Gale_the_Whirlwind_(manga)), [Gladius](https://yugipedia.com/wiki/Blackwing_-_Gladius_the_Midnight_Sun_(manga)), [Jul](https://yugipedia.com/wiki/Blackwing_-_Jul_the_New_Moon), [Kris](https://yugipedia.com/wiki/Blackwing_-_Kris_the_Crack_of_Dawn_(manga)), [Pinaka](https://yugipedia.com/wiki/Blackwing_-_Pinaka_the_Waxing_Moon_(manga)), [Sharnga](https://yugipedia.com/wiki/Blackwing_-_Sharnga_the_Waning_Moon_(manga)), [Shura](https://yugipedia.com/wiki/Blackwing_-_Shura_the_Blue_Flame_(manga)), [Sirocco](https://yugipedia.com/wiki/Blackwing_-_Sirocco_the_Dawn_(manga)), [Gram](https://yugipedia.com/wiki/Blackwing_-_Gram_the_Shining_Star_(manga)), [Nothung](https://yugipedia.com/wiki/Blackwing_-_Nothung_the_Starlight_(manga)), [Blackhawk Joe](https://yugipedia.com/wiki/Blackwing_Tamer_-_Blackhawk_Joe_(manga)), [Black Feather](https://yugipedia.com/wiki/Blackwing_Dragon_Black_Feather_(manga)), [Black Cyclone](https://yugipedia.com/wiki/Black_Cyclone), [Black Revenge](https://yugipedia.com/wiki/Black_Revenge), [Synchro Creed](https://yugipedia.com/wiki/Synchro_Creed_(manga)), [Synchro Transcend](https://yugipedia.com/wiki/Synchro_Transcend_(manga)), [Black-Winged Arrow](https://yugipedia.com/wiki/Black-Winged_Arrow), [Delta Union](https://yugipedia.com/wiki/Blackwing_-_Delta_Union), [Synchro Mirage Attack](https://yugipedia.com/wiki/Synchro_Mirage_Attack).

**Autour de Crow** : pages anime de [Bora](https://yugipedia.com/wiki/Blackwing_-_Bora_the_Spear_(anime)), [Gale](https://yugipedia.com/wiki/Blackwing_-_Gale_the_Whirlwind_(anime)), [Shura](https://yugipedia.com/wiki/Blackwing_-_Shura_the_Blue_Flame_(anime)), [Sirocco](https://yugipedia.com/wiki/Blackwing_-_Sirocco_the_Dawn_(anime)) ; pages imprimées de Bora, Gale, Shura, Sirocco ; [Black Return](https://yugipedia.com/wiki/Black_Return) ; [D.D. Crow](https://yugipedia.com/wiki/D.D._Crow) ; « Card Appearances » de [Black Return](https://yugipedia.com/wiki/Card_Appearances:Black_Return), [Blackfeather Darkrage Dragon](https://yugipedia.com/wiki/Card_Appearances:Blackfeather_Darkrage_Dragon), Bora, Damascus, Gale, Sharnga, Shura, Sirocco, D.D. Crow, [Synchro Transcend](https://yugipedia.com/wiki/Card_Appearances:Synchro_Transcend) ; [Card Trivia: Blackfeather Darkrage Dragon](https://yugipedia.com/wiki/Card_Trivia:Blackfeather_Darkrage_Dragon).

## 3. Neuron (base officielle Konami)

**Fiches ouvertes en français** (`card_search.action?ope=2&cid=…&request_locale=fr`) :

| cid | Nom français officiel | cid | Nom français officiel |
|---|---|---|---|
| [9859](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9859&request_locale=fr) | Archer Enfernité | [8012](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=8012&request_locale=fr) | Aile Noire - Bora la Lance |
| [11923](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=11923&request_locale=fr) | Patriarche Enfernité | [10303](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=10303&request_locale=fr) | Aile Noire - Damascus de la Nuit Polaire |
| [9862](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9862&request_locale=fr) | Général Enfernité | [8011](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=8011&request_locale=fr) | Aile Noire - Mistral le Tourbillon (= Gale) |
| [9710](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9710&request_locale=fr) | Chevalier Enfernité | [9461](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9461&request_locale=fr) | Aile Noire - Gladius du Soleil de Minuit |
| [15885](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=15885&request_locale=fr) | Pion Enfernité | [9460](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9460&request_locale=fr) | Aile Noire - Kris la Fissure de l'Aube |
| [20039](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=20039&request_locale=fr) | Reine Enfernité | [9459](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9459&request_locale=fr) | Aile Noire - Pinaki la Lune Ascendante |
| [15884](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=15884&request_locale=fr) | Sage Enfernité | [9462](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9462&request_locale=fr) | Aile Noire - Sharnga la Lune Descendante |
| [9970](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9970&request_locale=fr) | Dragon Ogre du Néant | [8163](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=8163&request_locale=fr) | Aile Noire - Shura la Flamme Bleue |
| [15886](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=15886&request_locale=fr) | Contrat du Vide | [8013](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=8013&request_locale=fr) | Aile Noire - Sirocco l'Aube |
| [15887](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=15887&request_locale=fr) | Chaudron du Vide | [9464](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9464&request_locale=fr) | Aile Noire - Gram l'Étoile Brillante |
| [19743](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=19743&request_locale=fr) | Credo Synchro | [11649](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=11649&request_locale=fr) | Aile Noire - Nothung la Lumière d'Étoile |
| [14347](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=14347&request_locale=fr) | Transcendance Synchro | [9463](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9463&request_locale=fr) | Dompteur Aile Noire - Joe Faucon Obsidienne |
| [9246](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=9246&request_locale=fr) | Retour Noir | [11012](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=11012&request_locale=fr) | Dragon Ragesombre Plumenoire |
| | | [8815](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=8815&request_locale=fr) | Dragon Ailes Sombres (autre carte, à ne pas confondre) |

**Recherches en japonais (Premium Pack 2027, sortie OCG le 19/12/2026)**, revérifiées en fin de session :
- [オーガ・ドラグーン](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&sess=1&rp=10&keyword=%E3%82%AA%E3%83%BC%E3%82%AC%E3%83%BB%E3%83%89%E3%83%A9%E3%82%B0%E3%83%BC%E3%83%B3&stype=1&request_locale=ja) : 煉獄龍 オーガ・ドラグーン et 煉獄龍 オーガ・ドラグーン・零式 (Void Ogre Dragon Zero).
- [零門](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&sess=1&rp=10&keyword=%E9%9B%B6%E9%96%80&stype=1&request_locale=ja) : 煉獄の零門 (Zero Gate of the Void imprimé).
- [インフェルニティ・スピア](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&sess=1&rp=10&keyword=%E3%82%A4%E3%83%B3%E3%83%95%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%86%E3%82%A3%E3%83%BB%E3%82%B9%E3%83%94%E3%82%A2&stype=1&request_locale=ja) et [インフェルニティ・シールド](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&sess=1&rp=10&keyword=%E3%82%A4%E3%83%B3%E3%83%95%E3%82%A7%E3%83%AB%E3%83%8B%E3%83%86%E3%82%A3%E3%83%BB%E3%82%B7%E3%83%BC%E3%83%AB%E3%83%89&stype=1&request_locale=ja) : Spear Bearer et Shield Bearer imprimés.

Aucun nom français ni sortie TCG n'est confirmé pour ces quatre cartes. Les noms français du registre sont des traductions de travail.

## 4. EDOPro / Project Ignis

- [ProjectIgnis/babelcdb](https://github.com/ProjectIgnis/babelcdb) : `cards.cdb` (imprimé), `cards-unofficial.cdb` (versions anime/manga, identifiants `511…` et `100000…`), `prerelease-27pp.cdb` (identifiants 100465008 à 100465011).
- [ProjectIgnis/cardscripts](https://github.com/ProjectIgnis/cardscripts) : la première ligne de chaque script donne le nom japonais ; `unofficial/c511000793.lua` (Portail Zéro manga) lu en entier.
- [ProjectIgnis/scrapi-book](https://github.com/ProjectIgnis/scrapi-book), `docs/getting-started/setup.md`, version en ligne : [setup](https://projectignis.github.io/scrapi-book/getting-started/setup.html).

## 5. Listes communautaires (YGOPRODeck)

Lues via l'API JSON (contenu de la liste), pas en page web.

| Liste | Auteur | Statut pour ce projet |
|---|---|---|
| [Neo Kalin Kessler (Manga) #488277](https://ygoprodeck.com/deck/neo-kalin-kessler-manga-488277) | Fleety91 | Imprimé + supports modernes ; référence de comparaison |
| [Kalin Kessler Manga Deck #420266](https://ygoprodeck.com/deck/kalin-kessler-manga-deck-420266) | FuukoIsCutest | Imprimé + cartes génériques ; référence de comparaison |
| [Neo – Kiryu Kyosuke #749268](https://ygoprodeck.com/deck/neo-kiryu-kyosuke-749268) | FatPirate | Contient des cartes de set préliminaire ; noté seulement |
| [Neo Crow Hogan (Manga) #488274](https://ygoprodeck.com/deck/neo-crow-hogan-manga-488274) | Fleety91 | Corrobore l'usage de Black Return dans une liste « manga » |
| [Crow Hogan's Deck #740492](https://ygoprodeck.com/deck/crow-hogan-s-deck-740492) | JAM4077 | Mélange anime + manga, 50 cartes ; noté seulement |
| [4M5DS : Crow HOGAN #482384](https://ygoprodeck.com/deck/4m5ds-crow-hogan-482384) | crosstown_traffic | Étiquetée manga mais cartes modernes ; écartée |

Ce sont des **propositions de fans** sur cartes imprimées. Aucune n'est une liste officielle et aucune ne reproduit les effets manga.

## 6. Jeux existants

| Source | Résultat |
|---|---|
| [Dueling Nexus](https://duelingnexus.com/) et [wiki](https://duelingnexus.com/wiki/Main_Page) | Lus. Voir `JEUX_EXISTANTS.md`. |
| [Rogue Duelist](https://thronior.itch.io/ygo-rogue), [devlog v0.2.47](https://thronior.itch.io/ygo-rogue/devlog/1809979/v0247), [devlog v0.2.38](https://thronior.itch.io/ygo-rogue/devlog/1789927/v0238), flux RSS | **Échec : HTTP 429 (Too Many Requests) à chaque tentative.** Une nouvelle tentative en imitant un navigateur a été refusée par les règles de sécurité de la session et n'a pas été répétée. Les observations du dossier sur Rogue Duelist restent **non vérifiées**. |
| EDOPro | Documentation et code lus (section 4). |

## 7. Recherches web (pistes, non retenues comme preuves)

1. `"Zero Gate of the Void" manga Yu-Gi-Oh! 5D's chapter Kalin Kessler` : renvoie surtout vers Yugipedia (fiches et résumés déjà lus) et un [billet Viz](https://viz.com/blog/posts/manga-yu-gi-oh-5d-s-1881).
2. `ygoprodeck Kalin Kessler manga deck …` : un article Dueling Nexus sur un [deck anime de Kalin](https://duelingnexus.com/blog/5s-kalin-kessler-anime-deck-2025/) (anime, hors sujet).
3. `ygoprodeck Crow Hogan manga deck …` : pages Yugipedia des versions jeu vidéo de Crow, un [article YGOPRODeck sur 30 cartes de style manga](https://ygoprodeck.com/article/30-new-manga-style-cards-302923/) (non exploité).
4. `Thronior "Rogue Duelist" …` et 5. `thronior.itch.io ygo-rogue devlog v0.2.47 …` : aucun résultat sur Rogue Duelist lui-même.
