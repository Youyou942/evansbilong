# CASTLES MADE OF SAND — bible de conception

> *« And so castles made of sand fall into the sea, eventually. »* — Jimi Hendrix
>
> Fan game JoJo's Bizarre Adventure, non officiel. Naples, mars 2002, quelques mois après *Purple Haze Feedback*.

Version 1 — décembre 2026. Ce document est la référence du jeu : il dit ce que le joueur peut faire, comment le monde réagit, et pourquoi. Le code suit ce document ; quand le code et ce document divergent, on corrige l'un des deux.

---

## 0. En une phrase

Un jeu de rôle textuel et systémique, sans image : tu entres dans Passione par le bas, tu montes ta propre bande, tu gagnes ou tu perds respect et honneur, tu prends des risques contre des récompenses — et si Giorno te juge dangereux ou indigne, il envoie Fugo.

Le titre suit la tradition du roman *Purple Haze Feedback*, dont tous les Stands portent des titres de Jimi Hendrix. *Castles Made of Sand* : les empires qu'on bâtit vite s'écroulent vite, et le sable mène en Égypte.

---

## 1. Ce que Holy Bloodline nous a appris

Constats tirés du code de la dernière version publiée (bundle de 1,9 Mo, versions V14 à V17). Ce ne sont pas des reproches : c'est la liste de ce qu'on ne refait pas.

| Constat dans Holy Bloodline | Conséquence pour le joueur | Règle pour ce jeu |
|---|---|---|
| Saisie libre analysée par expressions régulières (« je pousse », « je me cache »…) et filtre anti-triche | « Le moteur ne comprend pas cette phrase. » La promesse « fais ce que tu veux » casse à chaque formulation imprévue. | Pas d'analyseur. Toutes les actions possibles sont listées, avec leurs chances et leurs risques. La saisie libre existe en option : Claude choisit l'action valide la plus proche, il n'invente jamais de résultat. |
| Pouvoirs verrouillés derrière un registre et des actes de maîtrise (« Tu ne comprends pas encore… », « comprise mais pas inscrite au registre ») | On a un Stand qu'on ne peut pas utiliser. | Le Stand est entier dès le début. La progression ajoute des usages, elle n'en retire jamais. |
| Beaucoup de systèmes à moitié finis : factions, reliques, carte, campements, liens, maîtrise, toxines, huile, feu, temps arrêté, résurrection ; des Stands « prototype » ou « partiel » | Règles incohérentes d'un Stand à l'autre, d'une scène à l'autre. | Peu de systèmes, chacun complet et branché aux autres. 4 Stands jouables, chacun utile en combat, en discussion, en infiltration et en gestion de la bande. |
| L'effort parti dans les visuels (« Visual Rebirth », triptyques, registre et studio d'images, cadrage des illustrations) | Le cœur du jeu n'a jamais été stabilisé. | Zéro visuel tant que le jeu n'est pas bon. |
| Aucun test automatique du jeu lui-même | Blocages découverts en jouant, corrections au cas par cas. | Moteur déterministe (graine aléatoire), joué par des robots sur des milliers de tours : aucune partie bloquée, chaque fin atteignable. |
| Le joueur ne savait pas toujours quoi faire (« Où tu en es », « pistes » ajoutés tard) | Errance. | Les objectifs, les rumeurs et les menaces sont toujours visibles. Le monde propose des opportunités chaque jour. |

---

## 2. Piliers

1. **Les actions d'abord.** Chaque écran répond à la question « qu'est-ce que je peux faire maintenant, et qu'est-ce que je risque ? ». Chaque action affiche sa chance de réussite et ses conséquences probables.
2. **Risque contre récompense.** Les actes immoraux, même au regard de Passione (drogue, violence contre des civils, trahison), rapportent beaucoup et vite. Leur prix vient plus tard : des témoins parlent, des rumeurs circulent, quelqu'un te dénonce.
3. **Ce qu'on sait de toi.** Ta réputation n'est pas une jauge magique : c'est ce que les gens ont vu, ce qu'ils racontent, et ce qui remonte jusqu'à Giorno. Tu peux acheter des silences, menacer, faire disparaître… et chaque silence acheté est un nouvel acte.
4. **Cohérence avec JoJo.** Giorno avec Gold Experience Requiem ne se bat pas : l'attaquer, c'est ne jamais atteindre la vérité. Les Stands obéissent à des règles. Un humain ordinaire ne voit pas un Stand. Les morts du canon restent morts.
5. **Petit monde, profond.** Huit quartiers de Naples, une trentaine de personnages qui ont un emploi du temps, des intérêts et une mémoire. Plutôt que cent lieux vides.
6. **Testable.** Tout le jeu tourne sans interface, en Node, avec une graine. Les robots jouent, les tests vérifient.

---

## 3. Le cadre

### 3.1 Quand

Le jeu commence le **lundi 4 mars 2002**. La lire a disparu le 28 février : on paie en euros, et tout le monde en parle.

- Printemps 2001 : Giorno Giovanna, avec Bucciarati, Mista, Narancia, Abbacchio et Trish, renverse Diavolo. Bucciarati, Narancia et Abbacchio meurent. Fugo est resté sur le quai, à Venise.
- Quelques mois plus tard (*Purple Haze Feedback*) : Fugo, accompagné de Sheila E et surveillé par Cannolo Murolo, élimine l'ancienne équipe des stupéfiants. Il jure fidélité à Giorno. *(Détails du roman à vérifier : le wiki n'était pas joignable pendant l'écriture. Le jeu n'en dépend pas : il ne fait qu'y renvoyer.)*
- Mars 2002 : Passione est à Giorno. Il a interdit la drogue. Mista est son bras droit. Fugo et Sheila E sont son épée. Murolo est ses yeux. Polnareff, dans la chambre de Coco Jumbo, le conseille. L'ancienne Squadra Esecuzioni (Risotto, Prosciutto, Pesci, Melone, Ghiaccio, Illuso, Formaggio) est morte ; une nouvelle a été formée.

### 3.2 Le code de Giorno

Passione reste une mafia. Le racket, la contrebande, la violence entre gens du milieu : tolérés. Mais Giorno a des lignes rouges, et le jeu les applique comme des lois :

| Règle | Exemples de violation | Gravité |
|---|---|---|
| **Pas de drogue** | vendre, transporter, couvrir un trafic | 5 |
| **On ne touche pas aux innocents** | tuer ou blesser un civil, racketter les pauvres jusqu'à la ruine | 4 |
| **Fidélité à la famille** | trahir un membre, voler la famille, livrer un nom à la police | 5 |
| **Omertà** | parler à la police | 4 |
| **Le tribut à l'heure** | ne pas payer, tricher sur les comptes | 2 |
| **Pas de sang de la famille sans ordre** | tuer un membre de Passione sans autorisation | 5 |
| **Les Flèches appartiennent au Don** | posséder une Flèche, créer des porteurs de Stand | 5 |

### 3.3 La hiérarchie

```
Il Don — Giorno Giovanna (Gold Experience Requiem)
├─ Bras droit — Guido Mista (Sex Pistols)
├─ L'épée — Pannacotta Fugo (Purple Haze) et Sheila E (Voodoo Child)
├─ Les yeux — Cannolo Murolo (All Along the Watchtower)
├─ Le conseil — Jean-Pierre Polnareff, dans Coco Jumbo (Mr. President)
├─ La Squadra Esecuzioni (nouvelle) — Nduja, Calamaro, Granita
└─ Les capi de Naples
   ├─ Ottavio Babà — Quartieri Spagnoli, Toledo (ton premier capo)
   ├─ Regina Limoncello — Porto, Mercato
   ├─ Carmine Struffoli — Forcella, Rione Sanità
   └─ Arturo Pastiera, « il Professore » — Chiaia, Vomero
```

Les rangs du joueur : **Recluta → Soldato → Caposquadra → Capo → Consigliere**.

---

## 4. La boucle de jeu

### 4.1 Le jour

Chaque jour a quatre moments : **Mattina, Pomeriggio, Sera, Notte**. À chaque moment, tu choisis **une activité** : aller quelque part et y faire quelque chose. Certaines activités ouvrent une **scène** (une rencontre jouée coup par coup). Le soleil brille le matin et l'après-midi ; le soir et la nuit, il fait sombre — ce qui change tout face à Purple Haze.

Ce qui ne prend pas de temps : gérer la bande, consulter le carnet, téléphoner, payer.

### 4.2 La nuit

À la fin de la nuit :
1. Chaque membre de la bande accomplit la tâche que tu lui as donnée. Tu reçois le **rapport de la nuit**.
2. Les rumeurs circulent d'une personne à l'autre.
3. Les capi rivaux, la Squadra et la police agissent.
4. Les blessures guérissent un peu, l'argent tombe, la loyauté bouge.

### 4.3 La semaine

Le dimanche soir :
- **Le tribut** : tu dois remonter une part de ce que tu gagnes à ton capo (ou au Don si tu es capo).
- **Le conseil du Don** : Giorno évalue ce qu'il sait de toi. Promotion, avertissement, enquête… ou ordre d'exécution.
- La loyauté de chaque membre est recalculée ; les ambitieux mécontents peuvent trahir.

### 4.4 Ce que tu poursuis

Il n'y a pas une seule victoire. Le monde propose : monter en grade, devenir le plus riche, être aimé des quartiers, faire tomber un rival, trouver la Flèche, quitter le milieu. Chaque chemin a son prix.

---

## 5. Les systèmes

### 5.1 Le personnage

- **Attributs** (1 à 5) : **Forza** (combat physique), **Astuzia** (discrétion, ruse, mensonge), **Carisma** (persuasion, commandement), **Sangue freddo** (sang-froid : peur, colère, maîtrise du Stand).
- **Santé** : indemne → légèrement blessé → blessé → grièvement blessé → mort. Le docteur de la Sanità soigne, contre de l'argent et sans poser de questions.
- **Esprit** (0 à 10) : l'énergie du Stand. Chaque capacité coûte de l'esprit ; le repos le rend.
- **Argent** en euros.
- **Origine** (au choix) : *Scugnizzo dei Quartieri* (Astuzia), *Pugile di Forcella* (Forza), *Figlio di un capo caduto* (Carisma, une vieille dette), *Studente espulso* (Sangue freddo, comme Fugo), *Ex-galeotto* (contacts en prison, la police te connaît).

### 5.2 Les Stands jouables

Quatre Stands originaux, au choix à la création. Chacun sert partout : combat, discussion, infiltration, gestion. Noms de chansons, comme le veut la tradition.

**SMOOTH CRIMINAL** — *Puissance B · Vitesse A · Portée D (2 m) · Durée C · Précision B · Potentiel C*
Un Stand de corps à corps qui retire le frottement.
- *Rafale* : une volée de coups.
- *Senza attrito* sur une surface : le sol devient glissant. Ceux qui bougent tombent, alliés compris.
- *Senza attrito* sur une arme ou une prise : elle glisse des mains (désarmement), une porte s'ouvre sans bruit, une voiture dérape.
- *Scivolata* : tu glisses d'un coup hors de portée, ou au contact.

**EVERY BREATH YOU TAKE** — *Puissance D · Vitesse C · Portée A · Durée A · Précision A · Potentiel B*
Un Stand d'écoute qui marque le souffle des gens.
- *Marchio* : tu marques une personne près de toi (trois au plus). Tu sais où elle est à chaque moment de la journée, et tu entends ce qu'elle dit d'important : secrets, projets, ce qu'on raconte sur toi.
- *Ascoltare il respiro* : en discussion, tu sais si l'autre ment ou a peur.
- *Trattenere il respiro* : une cible marquée perd son souffle quelques instants (étourdie, sans la tuer).
- Sur tes propres hommes : tu entends venir les trahisons.

**INVISIBLE TOUCH** — *Puissance C · Vitesse B · Portée E (contact) · Durée B · Précision C · Potentiel A*
Ce que tu touches cesse d'être remarqué.
- *Tocco* sur un objet : personne ne le remarque, sauf celui qui le cherche exactement. Cacher une arme, voler, effacer une preuve, **glisser une preuve chez un rival**.
- *Svanire* : toi-même, tu passes inaperçu un court moment (fuir, passer, frapper par surprise).
- *Disarmare* : l'arme que tu touches est oubliée par son porteur.

**BROTHERS IN ARMS** — *Puissance C · Vitesse C · Portée C (10 m) · Durée A · Précision C · Potentiel A*
Un Stand de serment.
- *Giuramento* : un membre de ta bande qui le veut bien jure fidélité. Tant que dure le serment, il partage tes forces (et toi les siennes), et s'il te trahit, le serment le frappe. Trois frères au plus.
- Forcer un serment par la peur est possible. C'est un acte, et il pèse sur l'honneur.
- *Scudo fraterno* : en combat, un coup destiné à l'un des frères est réparti entre vous.
- *Forza condivisa* : chaque frère présent rend toute la bande plus forte.

### 5.3 Réputation et honneur

Ta réputation a plusieurs faces. Aucune n'est « bonne » en soi.

| Axe | Échelle | Ce qui le monte | Ce qu'il ouvre |
|---|---|---|---|
| **Rispetto** (respect) | 0 à 100 | victoires, opérations réussies, générosité, sang-froid face aux puissants | meilleures recrues, commerces qui paient, rivaux qui hésitent |
| **Onore** (honneur) | −100 à +100 | parole tenue, protection des faibles, fidélité, justice envers tes hommes ; la drogue, le sang innocent et la trahison le font chuter | loyauté des hommes honnêtes, confiance du Don, soutien des quartiers |
| **Paura** (peur) | 0 à 100 | cruauté, démonstrations de force | racket facile, témoins qui se taisent ; mais les quartiers te haïssent et les hommes honnêtes partent |
| **Favore** (faveur du Don) | 0 à 100 | missions réussies, tribut payé, discrétion, services rendus à Passione | promotions, protection |
| **Sospetto** (soupçon du Don) | 0 à 100 | violations du code **qui remontent** jusqu'à lui | enquêtes, puis condamnation |
| **Calore** (la police) | 0 à 100 | violence publique, corps retrouvés, trafic | descentes, arrestations |

**La menace.** Chaque dimanche, Giorno compare ta puissance (hommes, porteurs de Stand, argent, commerces, et une Flèche si on le sait) à ce que ton rang justifie, puis il y ajoute le soupçon et retire la faveur. Une bande trop forte pour un soldat loyal inquiète moins qu'une bande trop forte pour un soldat douteux.

**Les surnoms.** Tes actes finissent par te nommer, et le monde t'appelle ainsi : *il Protettore*, *il Macellaio*, *lo Spacciatore*, *l'Infame*, *il Generoso*, *la Volpe*, *il Senza Paura*, *il Fedele*. Les personnages réagissent à ton surnom.

### 5.4 Les actes et les rumeurs

Chaque acte notable laisse une trace : **qui l'a fait, où, quand, qui l'a vu, quelle règle il viole, quelles preuves restent**.

- Ceux qui savent peuvent en parler. Chaque nuit, chaque personne qui sait a une chance de le dire à une personne qu'elle connaît. Les bavards parlent plus, ceux qui ont peur de toi parlent moins, tes hommes loyaux se taisent.
- La rumeur gagne aussi **la rue** d'un quartier, puis les quartiers voisins.
- Elle atteint **le Don** par Murolo (s'il surveille le quartier), par un capo rival qui te dénonce, ou par un de tes hommes qui te vend.
- Elle atteint **la police** par ses indicateurs.
- Ce qui arrive au Don fait monter le **soupçon**, d'autant plus que la source est fiable (un témoin direct pèse plus qu'un ragot, une preuve pèse plus qu'un témoin).

Tu peux agir sur ce qu'on sait : **acheter un silence**, **menacer**, **faire disparaître un témoin** (un nouvel acte, plus grave), **effacer les preuves**, **lancer une contre-rumeur**, ou **découvrir qui sait** (le Stand *Every Breath You Take* le fait mieux que personne). L'écran « Ce qu'on raconte sur toi » montre ce que tu sais de la circulation de tes secrets.

### 5.5 Le Don

Giorno ne se montre presque jamais. Il juge par ce qui lui arrive.

- **Faveur** et **soupçon** changent au fil des rapports.
- Soupçon élevé ou menace forte : **Murolo** commence à te surveiller (les rumeurs remontent plus vite).
- Ensuite vient la **verifica** : Fugo et Sheila E arrivent dans tes quartiers.
- Une violation grave prouvée, ou une menace écrasante : **condanna**. Fugo vient pour te tuer.
- Une audience avec le Don se demande à Mista, et se mérite.
- **L'attaquer** est possible. C'est la fin « Ritorno a zero » : tu n'atteindras jamais la vérité de ton geste. Le jeu ne triche pas avec Gold Experience Requiem.

### 5.6 Fugo

Fugo n'est pas un monstre : c'est un garçon brillant, poli, qui vouvoie, qui raisonne à voix haute, et dont la colère est un puits. Il a laissé ses amis partir sans lui, et il vit avec. Dans ce jeu, il est **l'homme de main de Giorno**, comme dans *Purple Haze Feedback*.

**La verifica (enquête, 3 jours).** Fugo et Sheila E interrogent tes quartiers. Les marques de lèvres de Voodoo Child font parler les lieux et les gens : ce qui a été dit peut ressortir même si le témoin s'est tu. Tu peux coopérer, cacher les preuves avant leur passage, acheter ou effrayer des témoins, fournir un coupable (un de tes hommes : efficace, et infâme), fuir, ou tendre une embuscade. Fugo respecte l'intelligence et la franchise ; il méprise la bêtise et le mensonge maladroit.

**La condanna (exécution).** Fugo vient avec Purple Haze. Les règles :
- Purple Haze frappe fort (portée 5 m). Chaque coup peut briser une des **six capsules** de ses poings.
- Une capsule brisée libère le **virus** : tous ceux qui restent dans la zone sont infectés, alliés et Fugo compris. Un infecté meurt en quelques instants.
- **La lumière du soleil tue le virus.** En plein jour et dehors, il ne vit qu'un instant. À l'intérieur, dans le noir, la nuit, il reste.
- Fugo **annonce** ce qu'il va faire (Purple Haze bave, Fugo compte à voix basse) : tu as un coup pour réagir.
- Fugo refuse d'exposer Sheila E. Si elle est près de toi, il retient le virus.
- **Provoquer Fugo** le rend imprudent : il frappe plus fort, mais risque de s'infecter lui-même.
- Ouvrir des volets, sortir au soleil, glisser hors de portée, disparaître, partager les coups avec un frère : chaque Stand a sa réponse.

**Si tu bats Fugo.** L'épargner peut faire basculer le verdict si ton honneur le permet ; le tuer fait de toi l'homme le plus recherché de Passione, et Mista viendra. Gagner contre Fugo ne te rend pas capable de gagner contre Giorno.

### 5.7 La bande

À partir du rang de Soldato, tu peux recruter. Limite : Soldato 2, Caposquadra 5, Capo 10, Consigliere 15.

Chaque membre a : Forza, Astuzia, Carisma (1 à 5), **Lealtà** (0 à 100), **Ambizione** (0 à 100), **Codice** (−100 à +100 : sa morale ; un homme à +60 quitte un trafiquant, un homme à −40 s'ennuie chez un saint), des **traits** (superstitieux, tête brûlée, lâche, fidèle, avide, pieux, bavard…), parfois un **Stand**, et une **part** des gains.

**Tâches** (une par jour) : *riscuotere* (encaisser), *pattugliare* (protéger un quartier), *sorvegliare* (espionner), *reclutare* (chercher des recrues), *contrabbando* (contrebande au port), *spaccio* (drogue : interdit), *rapina* (braquage), *scorta* (te protéger), *allenamento* (s'entraîner), *riposo* (se soigner), *pulire* (effacer les traces d'un acte), *sabotare* (nuire à un rival).

**Loyauté.** Elle monte avec la paie, le respect, les victoires partagées, la protection que tu leur offres. Elle baisse avec les morts, les humiliations, et l'écart entre ta morale et la leur. Un membre déloyal et ambitieux peut voler, partir chez un rival, te vendre à la Squadra… ou raconter au Don ce qu'il sait.

### 5.8 Territoire et argent

Naples compte huit quartiers, chacun avec ses commerces. Chaque commerce paie le **pizzo** à son protecteur, selon sa prospérité. Tu peux en obtenir par décision de ton capo, en proposant ta protection à ceux qui n'en ont pas, en les reprenant à un rival (dangereux au sein de la famille), ou en les achetant (une façade légale qui blanchit et calme la police).

Ordres de grandeur : un commerce rapporte de 150 à 1 500 € par semaine ; une nuit de contrebande, de 800 à 2 500 € ; une nuit de drogue, de 1 500 à 5 000 €. Devenir capo coûte un don de 80 000 € au Don — comme Bucciarati, devenu capo en remettant au Boss la fortune de Polpo.

### 5.9 Les rivaux

- **Les capi** ont chacun un caractère, des secrets et une ambition. Ils prennent les commerces libres, cherchent la faveur du Don, et dénoncent tes fautes s'ils en profitent. Ils ont aussi leurs propres fautes, que tu peux découvrir, dénoncer ou monnayer.
- **La Squadra Esecuzioni** est l'autre bras armé du Don. Elle méprise les « petits » capi, convoite les faveurs de Fugo et peut recevoir l'ordre de te tuer. On peut l'acheter… pas toujours.
- **La police** : le commissaire Esposito se laisse acheter ; l'ispettrice Cimmino, non.

### 5.10 Les scènes

Une scène est une rencontre jouée coup par coup : un racket, un recrutement, une bagarre, une infiltration, l'arrivée de Fugo.

- Le lieu compte : intérieur ou dehors, soleil ou nuit, foule ou ruelle déserte, et ce qu'il y a autour (volets, étals, escaliers, voitures, l'eau du port).
- Chaque action affiche **sa chance** (de 5 à 95 %).
- Les adversaires **annoncent** leur prochain geste : « Rocco va frapper », « Fugo serre le poing : une capsule va éclater ». Tu as un coup pour y répondre.
- On se bat **pour neutraliser** ou **pour tuer**. Ce n'est pas le même acte.
- La discussion a sa propre jauge : la **tension**. Menacer la fait monter ; trop haut, ça éclate.
- Un humain ordinaire ne voit pas ton Stand : il ne voit que ses effets. Un porteur de Stand le voit, et apprend comment il fonctionne.
- Les témoins présents deviennent des témoins de l'acte.

### 5.11 Missions

Ton capo te confie des **incarichi** : encaisser une dette, retrouver un débiteur, attraper un voleur, escorter une cargaison, punir un affront, démasquer une taupe, protéger une famille, négocier avec des contrebandiers, et parfois tuer. Chaque mission accepte plusieurs approches. Certaines cachent un piège : le paquet à livrer contient de la drogue ; la taupe désignée est innocente ; la famille à protéger doit de l'argent à un capo.

### 5.12 L'intrigue : la Flèche

Le bac à sable a une colonne vertébrale.

- **Semaine 1** — L'initiation. Babà te confie une enveloppe : livre-la, rapporte l'argent. Elle contient plus que prévu. Tu as le choix.
- **Semaine 1-2** — Les premières missions, la première recrue, la première tentation : Babà fait passer de la drogue en secret par son neveu, et il te propose une part.
- **Semaine 2-3** — Une place de caposquadra s'ouvre. Un autre soldat la veut.
- **Semaine 3-5** — Des rumeurs parlent d'une **Flèche** encore en Égypte : l'une de celles que le jeune Diavolo a sorties du sable en 1986, puis vendues à Enya. Le Professore la cherche en secret pour se fabriquer une armée et renverser Giorno. Un contrebandier égyptien du port en sait plus qu'il ne dit.
- **Semaine 5-8** — L'expédition en **Égypte** (Le Caire, la maison de DIO, Louxor, le chantier de fouilles). Hol Horse, mercenaire, se vend au plus offrant ; Boingo et son livre Tohth voient l'avenir. La Speedwagon Foundation veut sceller la Flèche.
- **La Flèche en main** : la rendre à Giorno (faveur immense), la garder et créer tes propres porteurs de Stand (puissance immense, menace immense), la vendre, la détruire. Le complot du Professore éclate : tu peux le dénoncer, le rejoindre, ou le trahir au dernier moment.

### 5.13 Les fins

| Fin | Condition |
|---|---|
| **Consigliere** | faveur et honneur très hauts, service exceptionnel (la Flèche rendue, le complot démasqué) |
| **Capo di Napoli** | devenir capo |
| **Il Re senza corona** | survivre jusqu'au 1er juin, riche et puissant, sans jamais avoir été condamné |
| **Esecuzione** | tué par Fugo, la Squadra ou Mista |
| **Esilio** | fuir Naples (vers l'Égypte, avec ou sans la Flèche) |
| **Galera** | arrêté |
| **Tradito** | vendu ou tué par les tiens |
| **Ritorno a zero** | avoir attaqué Giorno |
| **Castelli di sabbia** | avoir rejoint le complot du Professore jusqu'au bout |
| **Fuori dal giro** | quitter le milieu, honneur intact |
| **Morte in strada** | tué dans une rencontre |

---

## 6. Personnages

### 6.1 Canon

- **Giorno Giovanna** — 16 ans, le Don. Calme, juste, terrifiant. Gold Experience Requiem. Il veut une Naples sans drogue.
- **Guido Mista** — 19 ans, bras droit. Chaleureux, direct, superstitieux : le chiffre 4 porte malheur. Sex Pistols : six petits Stands qui dévient ses balles.
- **Pannacotta Fugo** — 17 ans. QI de 152, entré à l'université à 13 ans, renvoyé pour avoir frappé un professeur. Vouvoie, analyse, compte pour se calmer. Purple Haze : virus mortel, tué par le soleil, qui ne distingue pas amis et ennemis.
- **Sheila E** — partenaire de Fugo depuis *Purple Haze Feedback*. Hait les traîtres. Voodoo Child : ses coups laissent des marques de lèvres qui répètent ce qui a été dit. *(À vérifier dans le roman.)*
- **Cannolo Murolo** — les yeux de Giorno. All Along the Watchtower : un jeu de cartes qui surveille. *(À vérifier dans le roman ; le jeu en fait un réseau de cartes-sentinelles.)*
- **Jean-Pierre Polnareff** — esprit dans la chambre de Coco Jumbo. Il connaît l'histoire des Flèches.
- **Hol Horse** — en Égypte. Emperor : un pistolet-Stand aux balles guidées. « Être le numéro deux, c'est mon style. » Ne frappe jamais une femme.
- **Boingo** — en Égypte. Tohth : une bande dessinée qui prédit l'avenir proche, et ne se trompe jamais.

### 6.2 Originaux

- **Ottavio Babà** — capo des Quartieri Spagnoli. Jovial, paternel, avide, lâche. Pas de Stand. Secret : il fait passer de la drogue par son neveu Nicola.
- **Regina Limoncello** — capo du port. Contrebandière, droite à sa façon, ambitieuse. Stand : **SMOKE ON THE WATER** (un brouillard qui cache les bateaux et aveugle).
- **Carmine Struffoli** — capo de Forcella et de la Sanità. Brutal avec les faibles, fidèle à Giorno. Stand : **IRON MAN** (une peau de fer).
- **Arturo Pastiera, « il Professore »** — capo de Chiaia et du Vomero. Cultivé, joueur, manipulateur ; il prépare un coup d'État. Stand : **PARANOID** (rend une cible méfiante envers ses propres alliés).
- **La Squadra Esecuzioni** — **Nduja** (chef, **RING OF FIRE** : un cercle de flammes, dont la lumière tue aussi le virus de Purple Haze), **Calamaro** (**PAINT IT BLACK** : une encre qui plonge un lieu dans le noir), **Granita** (**TAINTED LOVE** : un poison lent par le toucher, dont elle seule a l'antidote).
- **La police** — le commissaire **Antonio Esposito** (achetable), l'ispettrice **Laura Cimmino** (incorruptible).
- **Les recrues** — Totò Arancino (rapide, superstitieux), Pina Friarielli (ancienne infirmière), Gennaro « 'O Muro » Taralli (une montagne fidèle), Lucia Sfogliatella (pickpocket ambitieuse), Rocco Ragù (ancien boxeur colérique), Enzo Cozze (fils de pêcheur, connaît le port), Mimì Provola (faussaire peureux), Cosimo Zeppola (vieux soldat de Diavolo), Salvo Peperoncino (Stand **FIRESTARTER** : des étincelles, du feu, de la lumière), Stella Cassata (Stand **HEART-SHAPED BOX** : cacher de petits objets dans le corps d'une personne). Plus des recrues générées.
- **Les civils** — Donna Concetta (pizzeria), Padre Raffaele (la Sanità), le dottor Vinicio (médecin sans questions), Zi' Peppe (prêteur sur gages, mémoire du quartier), Mahmoud El-Masri (antiquaire et contrebandier égyptien, au port)…

---

## 7. Lieux

| Quartier | Capo | Caractère | Ce qu'on y trouve |
|---|---|---|---|
| Quartieri Spagnoli | Babà | ruelles serrées, linge aux fenêtres, foule | la trattoria de Babà, la pizzeria de Donna Concetta, Zi' Peppe |
| Toledo | Babà | grande rue commerçante, police présente | boutiques, banque, cafés |
| Spaccanapoli | libre | églises, artisans, étudiants, sous-sols grecs | ateliers de crèches, Napoli sotterranea |
| Forcella | Struffoli | marché dur | étals, entrepôts |
| Rione Sanità | Struffoli | pauvreté, catacombes | Padre Raffaele, le dottor Vinicio |
| Porto | Limoncello | quais, entrepôts, ferries | marché aux poissons, Mahmoud El-Masri |
| Chiaia | Pastiera | riche, boîtes de nuit | casino clandestin, villas |
| Vomero | Pastiera | colline calme, bourgeoise | Castel Sant'Elmo, appartements |
| *Égypte* | — | expédition | Le Caire (souk, maison de DIO, Speedwagon Foundation), Louxor (chantier de 1986) |

---

## 8. Interface, sans visuel

- Trois zones : **l'état** (date, moment, argent, rang, réputation), **le récit** (ce qui vient d'arriver), **les actions** (groupées, avec chance et conséquences).
- Onglets : *Récit*, *Bande*, *Ville*, *Réputation* (dont « Ce qu'on raconte sur toi »), *Carnet* (missions, secrets connus, journal), *Passione* (la hiérarchie).
- Clavier : chiffres pour choisir, `/` pour la saisie libre.
- Saisie libre (option) : Claude lit ta phrase et choisit l'action valide la plus proche. Il ne crée jamais d'action qui n'existe pas.
- Sauvegarde automatique dans le navigateur, sauvegarde dans ton espace Claude si disponible, et code de sauvegarde à copier.
- Journal de test (option) : tes parties sont enregistrées dans ton espace privé pour que Claude puisse les analyser et corriger le jeu.

---

## 9. Technique et tests

- TypeScript sans dépendance à l'exécution. Le moteur (`src/engine`) ne touche jamais au DOM ; le contenu (`src/content`) n'est que des données ; l'interface (`src/ui`) ne fait qu'afficher et transmettre des choix.
- Hasard à graine : une partie se rejoue à l'identique.
- `npm test` : règles unitaires, validation du contenu (toutes les références existent), robots joueurs (aléatoire, honnête, criminel, ambitieux) sur des centaines de parties.
- `npm run play` : jouer dans le terminal.
- `npm run build` : un seul fichier HTML, publié comme artefact.

---

## 10. À vérifier ou à décider

- Détails de *Purple Haze Feedback* (capacités exactes de Voodoo Child et d'All Along the Watchtower, forme « Distortion » de Purple Haze, chronologie exacte) : le wiki JoJo était inaccessible pendant l'écriture. Le jeu reste vague là où le canon est incertain.
- Nombre et destin exact des Flèches : les sources de fans divergent (six Flèches trouvées en 1986, cinq vendues à Enya, deux dont on perd la trace). Le jeu en fait une enquête : les témoignages se contredisent, et c'est voulu.
- Faut-il un deuxième protagoniste jouable (Fugo lui-même, dans un épilogue) ? À décider après les premiers tests.
