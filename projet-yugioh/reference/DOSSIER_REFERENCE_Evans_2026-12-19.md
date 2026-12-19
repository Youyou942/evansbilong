<!--
Copie de référence du dossier fourni par Evans dans le premier message de la session (texte collé dans la conversation).
Conservé tel quel. Ne pas modifier ce fichier : les évolutions vont dans ETAT_DU_PROJET.md et dans les fichiers de recherche.
Seule adaptation : mise en forme Markdown (titres, tableaux, citations) restituée à partir du texte collé.
-->

# Yu-Gi-Oh! • Dossier de référence et feuille de route pour Claude

Evans · édition du 19 décembre 2026 · document de travail à conserver entre les sessions

## 1. Ce qu’Evans veut pouvoir faire dès le premier test

« Je veux choisir un duelliste, reconnaître sa façon de gagner dès ma première main et comprendre comment battre son coup le plus injuste. Si je tombe à zéro, je veux pouvoir survivre parce que j’ai préparé le bon piège. Si je joue en face, je veux pouvoir l’anticiper. »

La référence est explicitement Yu-Gi-Oh!, en particulier les différences de règles, de cartes et de personnalités entre les mangas et les séries animées. L’intérêt est de confronter des stratégies issues de périodes différentes. La première question à poser à propos d’une carte est « Dans quelle version et dans quel duel produit-elle cet effet ? »

**Décisions d’Evans** — 9 000 LP chacun, français, Claude Artifact, 1v1 contre un bot en premier, salons privés entre amis ensuite. Personnages et cartes avant toute réalisation graphique. Pas de negate. Des pouvoirs extravagants, une riposte possible, aucun tour interminable. Aucune fausse illustration. Ni personnages de substitution, ni progression obligatoire pour jouer avec un ami.

**Propositions de travail à tester** — commencer les recherches par Kiryu et Crow dans le manga 5D’s. Ils partagent les Synchros et mettent à l’épreuve deux problèmes différents, la survie à zéro et l’enchaînement d’invocations. Viser 40 cartes principales par liste reconstituée, Extra Deck séparé selon les besoins. Cinq cartes en main, premier joueur sans pioche initiale ni attaque au premier tour. Ces choix restent modifiables. Les 30 cartes du premier brouillon ne sont pas une consigne d’Evans.

**Périmètre** — ce dossier distingue l’étude documentaire de Yu-Gi-Oh! du développement d’un moteur original. Pour mettre en scène un personnage existant ou intégrer ses visuels protégés, travailler à partir des éléments fournis par Evans. Sans ces fichiers, poursuivre la recherche, l’import et les tests avec des identifiants neutres. Ne pas remplacer le casting par des créations arbitraires. Un lien documentaire n’est pas un fichier graphique.

## 2. Ce que montrent les jeux existants

Étude de pages publiques, documentation technique et journaux de versions. Aucun essai personnel de partie, aucune mesure de performances. Les liens permettent de vérifier chaque observation.

| Référence | Ce qui est documenté | Décision pour ce projet |
|---|---|---|
| [Rogue Duelist, Thronior](https://thronior.itch.io/ygo-rogue) | La page annonce 36 personnages et 34 variantes. Le choix associe cartes signatures, paquet et relique. Le joueur ouvre des boosters, compose son deck et affronte des adversaires puis des boss avec malédictions. Le catalogue publié couvre surtout Duel Monsters jusqu’en mai 2005. | Reprendre l’idée qu’une variante modifie la manière de jouer. Donner directement accès aux listes complètes en duel libre. Garder les ouvertures de boosters pour une campagne séparée. Ce catalogue ne couvre pas notre recherche 5D’s. |
| [Rogue Duelist v0.2.47](https://thronior.itch.io/ygo-rogue/devlog/1809979/v0247) | Le développeur corrige notamment les décisions d’attaque directe du CPU et précise la lecture des attaques à l’écran. | Tester une attaque directe autorisée malgré un obstacle, une cible devenue illégale et un changement de cible. Montrer la cible jusqu’à résolution. |
| [Rogue Duelist v0.2.38](https://thronior.itch.io/ygo-rogue/devlog/1789927/v0238) | Des salons pouvaient expirer pendant l’édition du deck ou lorsque l’onglet passait en arrière-plan. | Avant de dire que le multi fonctionne, verrouiller le téléphone, rouvrir l’onglet et vérifier l’état depuis les deux appareils. |
| [Dueling Nexus](https://duelingnexus.com/) et [salons personnalisés](https://duelingnexus.com/wiki/Main_Page) | Jeu dans le navigateur, éditeur, bot et duels à paramètres personnalisés accessibles par lien. | Le parcours doit tenir en trois actions. Choisir la variante, choisir le bot, jouer. Le même écran doit permettre de rejouer en inversant les camps. |
| [EDOPro, Project Ignis](https://projectignis.github.io/scrapi-book/getting-started/setup.html) | Une carte associe une entrée de données, un script et une image grâce à un identifiant. | Distinguer « répertoriée », « effet programmé », « image présente » et « testée ». Un fichier image ne valide aucun effet. |

**Conséquence pratique.** La première dépense de temps doit aller à la vérification des cartes et aux interactions rares. Le nombre de cartes importées est trompeur. Un seul effet manquant peut rendre tout un deck méconnaissable. Le site de Rogue Duelist crédite Thronior. L’usage de Claude pour le développer n’a pas été confirmé par les pages consultées.

## 3. Registre documentaire des huit duellistes

Les noms servent à retrouver les sources et à éviter les confusions entre versions. Les lignes ci-dessous sont des axes de recherche. Le fichier CSV joint indexe les deux premiers inventaires. Il ne prétend pas connaître les quantités d’un deck jamais révélé intégralement.

| Sujet | Ce qu’il faut vérifier en priorité | Erreur à éviter |
|---|---|---|
| [Kyosuke Kiryu / Kalin Kessler](https://yugipedia.com/wiki/Kalin_Kessler_%28manga%29) | Enfernité, main vide, Cimetière, pièges Void, dragon et portail. Séparer passé et présent. | [Infernity Zero](https://yugipedia.com/wiki/Card_Appearances%3AInfernity_Zero) relève d’une autre scène de survie dans l’anime avec compteurs. |
| [Crow Hogan, manga](https://yugipedia.com/wiki/Crow_Hogan_%28manga%29) et [autres versions](https://yugipedia.com/wiki/Crow_Hogan%27s_Decks) | Aile Noire, Syntoniseurs, accès aux Synchros, Synchro Creed et Synchro Transcend. Recouper le nom du dragon selon la traduction. | Confondre [Blackfeather Darkrage Dragon](https://yugipedia.com/wiki/Card_Trivia%3ABlackfeather_Darkrage_Dragon) et Black-Winged Dragon. |
| [Dartz](https://yugipedia.com/wiki/Dartz) | Anime en priorité. Relever les étapes Sceau de l’Orichalque, Deuteros, Tritos, puis les conditions de Shunoros et Geh. Examiner séparément l’infini et sa résolution narrative. | Attribuer une variante manga sans preuve ou traduire automatiquement l’infini en un entier arbitraire. [Neo Dartz](https://ygoprodeck.com/deck/neo-dartz-78334/) est une proposition de fan. |
| [Yami Bakura](https://yugipedia.com/wiki/Yami_Bakura%27s_Decks) | Distinguer l’occultisme de Battle City et les fantômes du [dernier duel du manga](https://yugipedia.com/wiki/Yugi_Mutou_and_Dark_Bakura%27s_Duel_%28manga%29). Examiner Necrosoldier, Accursed Necrotwins, The Narrow Corridor. | Le souvenir des « orques » reste non identifié. Zorc est une hypothèse. Ne pas fusionner toutes les époques d’office. |
| [Johan Andersen / Jesse Anderson possédé par Yubel](https://yugipedia.com/wiki/Yubel%27s_Decks) | Bêtes Cristallines Avancées, Advanced Dark, Rainbow Dark Dragon. Documenter comment les dégâts alimentent le Cimetière. | Mélanger les deux decks employés pendant la possession ou oublier de vérifier ce qui arrive si le terrain disparaît. |
| [Yami Marik](https://yugipedia.com/wiki/Yami_Marik%27s_Decks) | Râ, résurrection et dépenses de LP. Étudier séparément les effets du dieu et le duel des ombres lié à la Baguette. | Un paiement de LP et des dégâts reçus doivent être distingués. |
| [Yugi / Atem](https://yugipedia.com/wiki/Yugi_Muto%27s_Decks) | Étudier Slifer, les Magiciens et les Chapeaux Magiques. Vérifier les scènes une par une. Étudier Exodia dans une autre liste pour mesurer la cohérence. | Ne pas présenter les supports récents comme apparus dans le manga. |
| [Pegasus](https://yugipedia.com/wiki/Pegasus_J._Crawford_%28manga%29) | Toons, Renoncé et Œil du Millénium. Souhait d’Evans pour le pouvoir de lecture de main, permanent dans le premier essai. | Lire une main ne donne pas automatiquement accès à l’ordre du deck ni aux cartes posées. Distinguer chacune de ces permissions. |

### Le cas qui doit servir de référence pour la recherche

**Zero Gate of the Void, chapitres 32 et 33.** La fiche du piège indique une activation depuis le Cimetière au passage à zéro LP, avec main et terrain vides. Le dragon est invoqué. La destruction de ce dragon entraîne la défaite et le texte écarte les autres formes de défaite. Ce dernier détail va plus loin que le résumé habituel de la scène.

**Void Ogre Dragon, version manga.** Le dragon possède lui-même une annulation de Magie ou Piège, liée à la main vide, ainsi qu’un gain de 500 ATK. Ce sont deux cartes et deux fonctions différentes. La survie vient du piège. Écarter les annulations ne nécessite donc pas d’abandonner la survie.

**Arbitrage proposé au prototype.** Garder l’effet adverse intact. Après sa résolution, permettre un gain de puissance limité une fois par tour si la main reste vide. La modification doit être affichée dans le registre. Pour empêcher une partie bloquée, proposer que le départ définitif du monstre lié mette fin à la survie. Le renvoi, le bannissement, la prise de contrôle, le retour face cachée et le deck épuisé doivent chacun avoir leur propre décision. La formule « détruit » ne tranche pas tous ces cas. Ne pas présenter cette convention comme une règle du manga.

### Le second conflit concerne Slifer

Annonce OCG du 7 décembre 2026. Index de recherche selon les traductions anglaises de l’annonce.

| Identifiant | Nom de recherche | Point à contrôler |
|---|---|---|
| VJMP-JP300 | The Three Musketeers of Summoning God | Monstre promotionnel, accès au dieu ou à ses supports. |
| VP26-JP005 | Cards of Counterattack | Magie Rapide, choix entre pioche et recherche. |
| VP26-JP006 | Summon Thunder Blast | Piège Continu, récupération, restriction des réponses et annulation suivie de destruction. Les deux derniers points entrent en conflit avec le format. |

Maintenir une liste historique et une liste renforcée identifiée comme telle. Pour le piège, conserver la récupération comme point de départ. Tester l’effet de pression séparément. La traduction de l’annonce ne vaut pas confirmation d’un nom français ou d’une disponibilité TCG.

## 4. Comment établir chaque decklist

1. **Fixer la période.** Nom japonais, nom international, support, arc, duels concernés. Une variante reste distincte même si 80 % des cartes sont identiques.
2. **Recenser.** Partir de la fiche du personnage, puis ouvrir la fiche individuelle de chaque carte et ses apparitions. Localiser chapitre ou épisode. Distinguer une carte jouée, simplement aperçue, prêtée, imaginée ou évoquée. Un index de wiki reste une source secondaire. Dire si la page originale n’a pas été vue.
3. **Comparer.** Séparer effet manga, anime et imprimé. Vérifier l’imprimé dans Neuron. Ne jamais remplacer en silence un effet de fiction par son équivalent commercial.
4. **Quantifier.** Deux utilisations ne prouvent pas deux exemplaires si la carte a été récupérée. Relever le minimum démontré, puis une colonne distincte pour la quantité proposée. Distinguer Main, Extra et cartes créées en duel.
5. **Compléter.** Examiner deux listes communautaires quand elles existent. Justifier chaque ajout par une fonction manquante. Commencer par les cartes attestées de la même période, puis les autres apparitions pertinentes. Marquer tout emprunt, support moderne ou règle inventée. Aucun ajout générique pour gonfler la puissance.
6. **Éprouver.** Montrer une main ordinaire, une main difficile et un scénario de retour pour chaque liste. Vérifier les niveaux Synchro, les cibles de recherche, les moyens d’envoyer les bonnes cartes au Cimetière et les réponses aux menaces adverses. Retirer les cartes dont aucune condition n’est atteignable.
7. **Publier le résultat de recherche.** Sortir la liste chiffrée, son total et ses incertitudes. Un relevé de 16 références ne vaut pas une liste canonique de 40 cartes. Indiquer combien de places ont été choisies pour le jeu.

**Colonnes du registre final** — variante, carte, zone, quantité observée minimale, quantité proposée, preuve, URL, chapitre ou épisode, version, résumé de l’effet, différence avec l’imprimé, décision de jeu, motif, fichier fourni, test associé et statut.

## 5. Contrat de jeu du premier duel

Chaque joueur doit pouvoir choisir son camp. Le bot respecte les mêmes coûts, informations et fenêtres de réponse. Le joueur voit les actions légales et peut comprendre pourquoi une carte reste grisée. Le journal explique l’origine d’une action, le coût payé, la cible et le résultat.

**Politique zéro negate.** Un effet déjà activé doit pouvoir se résoudre. Interdire également les interdictions globales de réponse et les verrous répétés qui rendent tout le tour adverse inutile. Laisser les réponses qui modifient le terrain, redistribuent des dégâts ou offrent un coût alternatif. Tester aussi le cas où la disparition d’une cible fait échouer indirectement un effet. Consigner ce cas au lieu de déclarer arbitrairement que tout réussit.

**Ordre de résolution proposé.** Choix légal → coût → cible → réponses disponibles → résolution en ordre inverse → effets déclenchés → vérification des défaites et des exceptions → reprise du tour. Consulter le diagramme de timing Konami pour comparer les fenêtres. L’ordre simplifié est une convention de prototype. Aucune animation ne décide qui gagne.

**Bot.** Pour chaque décision, vérifier d’abord la victoire immédiate puis la survie au prochain tour. Évaluer ensuite les ressources, les menaces visibles et les conditions propres au deck. Autoriser le passage même quand une action existe. Un bot qui peut survivre grâce à un terrain vide doit parfois renoncer à poser sa dernière carte. Une IA agressive doit pouvoir choisir entre infliger quelques dégâts et conserver ses matériaux pour dépasser un défenseur au tour suivant.

### Tests de réception

| Test | Mise en situation | Résultat attendu |
|---|---|---|
| 01 | Un dommage létal arrive sans condition spéciale | Une seule défaite, aucun clic encore actif. |
| 02 | Le mécanisme de survie est préparé, main et terrain vides | Le duel continue à zéro. Le lien vers l’instance qui protège est visible. |
| 03 | Refaire 02 avec une carte en main, puis avec une carte posée, puis sans la ressource au Cimetière | Trois défaites ordinaires. |
| 04 | Deux exemplaires du protecteur existent et le mauvais est détruit | Aucun déclenchement parasite. La destruction du bon exemplaire tranche la partie. |
| 05 | Une réponse modifie la puissance pendant un combat | La valeur finale est utilisée une seule fois. L’action adverse reste enregistrée. |
| 06 | Une invocation exige des niveaux et un matériau précis | Les combinaisons valides sont proposées. Un choix illégal ne consomme rien. |
| 07 | L’ordre du deck et la main cachée changent sans modifier les informations visibles | À graine décisionnelle identique, la décision du bot reste identique. |
| 08 | Le duel est relancé pendant le tour du bot | Les actions de l’ancienne partie sont ignorées. |
| 09 | Une carte référencée n’a aucun effet programmé | La liste est déclarée incomplète. Aucun effet fantôme ni victoire simulée. |
| 10 | Les deux duellistes subissent des dégâts létaux simultanés | Évaluer les exceptions des deux côtés avant le verdict. Sans exception, égalité proposée. |

**Mesures proposées.** Une fois les deux listes exécutables, simuler 100 duels par ordre de départ avec graines conservées. Relever victoires, tours, mains sans action utile, accès à la stratégie signature, tours sans décision adverse et blocages. Ne jamais présenter ces objectifs comme des résultats. Si une liste gagne trop, vérifier d’abord l’IA, puis la régularité des mains, puis les réponses disponibles. Modifier la puissance signature en dernier.

## 6. Importer sans perdre les variantes

Utiliser quatre fichiers logiques, même si le premier Artifact les conserve en mémoire dans un seul composant.

| Fichier | Contenu |
|---|---|
| catalogue.json | Identité stable, noms alternatifs, version, provenance, paramètres, référence de comportement et tests. |
| listes.json | Identifiant de variante, quantité par zone, justification des ajouts et liste des fichiers requis. |
| medias.json | Correspondance entre identifiants, fichiers fournis, portrait, miniature et scan complet. |
| session.json | Version du moteur, graine, choix des joueurs, état, journal et décisions de règles. |

**Trois identités à distinguer.** Une carte peut avoir plusieurs versions d’effet. Une version peut avoir plusieurs illustrations. Deux exemplaires en jeu ont chacun un identifiant unique. Remplacer le portrait d’une variante ne modifie ni son effet ni la liste adverse.

**Parcours d’import.** Charger CSV ou JSON → prévisualiser les rapprochements → signaler les doublons, effets absents et variantes ambiguës → associer les fichiers fournis par identifiant → confirmer → sauvegarder une version réversible. Une liste YDK peut servir de point de départ pour les cartes imprimées. Les identifiants numériques seuls ne doivent jamais sélectionner automatiquement une version manga. Conserver les lignes non résolues dans un rapport.

Un effet importé fait référence à une fonction déjà validée du moteur. Ne jamais exécuter de code contenu dans un fichier de données. Une image absente laisse apparaître le nom et les statistiques dans un emplacement sobre. Aucune image générée à la place du fichier manquant. Afficher intégralement un scan fourni à l’inspection.

**Claude Artifacts.** Vérifier les capacités du compte et de la génération d’Artifact. Documentation Anthropic. Prévoir un export local et une réimportation même lorsque le stockage fonctionne. Vérifier la réouverture avant d’annoncer une sauvegarde persistante. Le stockage partagé ne garantit ni confidentialité des mains ni synchronisation fiable.

## 7. Ordre de livraison et vision à long terme

| Étape | Preuve attendue avant de passer à la suivante |
|---|---|
| A · Recherche | Deux inventaires sourcés, deux listes proposées chiffrées, écarts et décisions documentés. |
| B · Premier duel | Partie contre le bot dans les deux sens, vraie fin, revanche, journal, scénario de survie reproductible. Les médias manquants n’empêchent pas les tests. |
| C · Import | Réimporter une variante et ses fichiers fournis sans écraser sa jumelle. Vérifier une carte commune avec deux effets différents. |
| D · Extension | Étudier ensuite Dartz, Bakura, Johan possédé, Marik, Yugi et Pegasus. Pour chaque ajout, documenter comment ce deck menace chaque adversaire et comment ce dernier peut s’en sortir. |
| E · Amis | Deux appareils, salon par lien ou code, pseudo, choix de variante, revanche, reconnexion. Ajouter les amis persistants après le premier duel distant fiable. |
| F · Habillage | Seulement quand les interactions fonctionnent. Baroque, Visual Kei, portraits fournis par variante, médaillons, effets de perte d’âme, cinématiques désactivables. |
| G · Facultatif | Campagne à embranchements, défis, paquets de personnage, reliques et boss. Tag Duel après stabilisation du 1v1. Aucun tournoi prioritaire. |

Dès B, séparer le calcul du jeu de l’affichage. En E, conserver ce calcul côté serveur et transmettre à chacun une vue filtrée. Un lien partagé vers le même Artifact ne constitue pas un salon. Prévoir des numéros d’action, le rejet des doublons et la reprise après déconnexion. Si l’environnement ne fournit pas de serveur adapté, garder le solo dans l’Artifact et porter le moteur dans une application web avec un serveur de parties.

**Pouvoirs et ambiance à conserver pour la suite.** Distinguer ce qui vient d’une carte, du personnage, d’un objet et du mode de duel. L’activation d’un duel des ombres transforme le contexte. Elle ne doit pas consommer une carte par erreur. Les réactions à la baisse des LP et la capture symbolique de l’âme à la fin attendent le verdict réel. Un joueur à zéro encore protégé ne voit jamais une fausse défaite définitive.

## 8. Prompts de travail pour Claude

Utiliser ce document et le CSV dans la même conversation. Envoyer un bloc à la fois. Si une étape est déjà terminée, vérifier les preuves puis reprendre au premier point manquant.

### Prompt 1 · Recherche et listes

> Lis le dossier et le CSV. Le sujet est Yu-Gi-Oh!, particulièrement les écarts entre manga, anime et jeu imprimé. Commence par les sources de Kiryu et Crow dans le manga 5D’s. Ouvre les fiches des cartes et les apparitions individuelles, cherche les chapitres pertinents et précise exactement ce que tu as pu consulter. Si tu n’as pas accès au web, indique les références non vérifiées et avance avec les données fournies.
>
> Complète le registre ligne par ligne. Sépare les cartes observées, les cas ambigus et les compléments. Pour chaque personnage, donne l’inventaire historique puis une proposition de decklist de recherche chiffrée, Main et Extra séparés, avec total vérifié. Justifie chaque quantité non prouvée. Documente les divergences manga, anime et imprimé, les conflits avec zéro negate et les conséquences de chaque arbitrage. Analyse trois mains par liste et montre une faille réellement accessible à l’adversaire. Identifie les cartes mortes et les hypothèses fragiles. Livrer les tableaux exportables et les sources avant toute DA. Termine par la liste des comportements que le moteur doit gérer et par un état de reprise.

### Prompt 2 · Duel minimal jouable

> Reprends les décisions du dossier et crée un Artifact React en français pour tester un moteur de duel original à 9 000 LP contre un bot local. Utilise uniquement les éléments de personnages et les visuels que je fournis pour les adaptations. En leur absence, emploie des identifiants neutres pour les essais techniques, sans inventer de casting. Livre directement un duel complet entre deux configurations de test, l’une axée sur la survie à main vide et l’autre sur les invocations combinées. Permets d’inverser les camps.
>
> Implémente les coûts, cibles, réponses, combats, informations cachées, exceptions de défaite, fin de tour et revanche. Ajoute trois positions de test accessibles en un clic, survie valide, survie impossible et attaque gagnante à préparer. Le bot doit réellement choisir et jouer ses actions. Montre les causes d’inéligibilité des cartes et le journal. Garde une interface minimale. Si une interaction manque, déclare-la plutôt que de présenter un effet fictif. Exécute les tests disponibles et indique ce qui reste à vérifier.

### Prompt 3 · Import et contrôle

> Conserve le moteur. Implémente le parcours d’import de la section 6 avec aperçu et retour arrière. Teste deux variantes homonymes, un doublon, un scan absent, un effet inconnu et un export suivi d’une réimportation. Vérifie que le même duel rejoué conserve les décisions et le verdict. Pour chaque carte distingue présence au catalogue, effet disponible, média disponible et comportement vérifié. Donne le rapport par liste. Ne passe pas encore aux animations.

### Prompt 4 · Bot et équilibrage

> Reproduis les dix situations de la section 5. Corrige les causes de blocage. Lance les simulations seulement si tu peux réellement exécuter le moteur. Fournis les graines des trois situations les plus problématiques, les résultats séparés par ordre de départ et les limites de l’IA. Analyse les défaites évitables avant toute modification des listes. Propose un seul changement à la fois et compare avec les mêmes graines.

### Prompt 5 · Continuer le catalogue

> Reprends le premier sujet non documenté du registre des huit. Recherche ses duels, les différentes versions de ses cartes et les listes communautaires pertinentes. Donne les liens, les différences de sources, le statut de chaque ajout, les quantités et les réponses possibles face aux listes déjà étudiées. Traite les capacités de personnage séparément. N’ajoute de nouveau pouvoir qu’avec un cas où il fonctionne, un cas où il échoue et une riposte possible. Préserve toutes les versions antérieures et les fichiers fournis.

### Prompt 6 · Passer au duel privé

> Conserve le solo et vérifie les capacités d’hébergement disponibles. Implémente le premier salon fiable avec validation des coups par le serveur, vues privées, code d’accès, reprise et revanche. Teste deux sessions indépendantes. Vérifie qu’une main cachée ne transite jamais vers l’autre client sans permission explicite du moteur. Si le déploiement est impossible dans l’Artifact, fournis les sources portables et distingue clairement les tests locaux d’une partie en ligne vérifiée.

### À la fin de chaque session

> Mets à jour ETAT_DU_PROJET.md. Note la version, les fichiers de référence, les décisions d’Evans, tes hypothèses, les sources réellement ouvertes, le contenu opérationnel, les tests exécutés et leurs résultats, les fichiers manquants, les anomalies reproductibles et le prochain objectif concret. Donne le prochain prompt prêt à copier. Ne réinitialise pas le projet et ne remplace jamais une décision validée par une hypothèse silencieuse.

**État initial.** Dossier préparé et deux index secondaires relevés. Aucun scan de chapitre ni portrait reçu pour ce projet. Quantités finales, tests, code et résultats de parties restent à produire. Le prochain objectif est le prompt 1.
