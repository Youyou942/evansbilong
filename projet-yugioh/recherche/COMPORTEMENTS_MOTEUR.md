# Comportements que le moteur doit gérer — listes v1 (Kiryu, Crow)

Inventaire tiré des 40 cartes des deux listes et des arbitrages v1. Chaque comportement porte un identifiant (M-…), les cartes qui l'exigent et le test associé. Tests du dossier : T-01 à T-10 ; tests de cartes : colonne « Test » du registre.

Ordre de résolution du prototype (dossier § 5) : choix légal → coût → cible → réponses → résolution en ordre inverse → effets déclenchés → **vérification des défaites et des exceptions** → reprise du tour. C'est une convention de prototype, pas la règle officielle.

## A. Identités et états d'une carte

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-A1 | Trois identités : carte, **version d'effet** (manga, imprimé, adaptation), **exemplaire en jeu** (identifiant unique par instance) | toutes ; Dragon Ogre ×2 | T-04 |
| M-A2 | Quatre états par carte : répertoriée, effet programmé, image présente, testée. Une liste avec une carte non programmée est déclarée **incomplète** | toutes | T-09 |
| M-A3 | Étiquettes visibles : « emprunt », « complément », « adaptation zéro negate », « traduction de travail » | Bora, Mistral, Shura, Sirocco, Retour Noir, cartes adaptées | — |
| M-A4 | Un identifiant numérique imprimé ne sélectionne jamais une version manga | toutes | import (étape C) |

## B. États continus « main vide »

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-B1 | Condition « main vide » réévaluée **en continu** ; s'allume et s'éteint sans action du joueur, avec trace au journal | Archer, Patriarche, Pion, Reine, Porte-Bouclier, Porte-Lance, Dragon Ogre, Chaudron, Bouclier, Général | T-BEAR-01 |
| M-B2 | Retour d'une carte en main pendant le tour adverse = extinction immédiate de tous ces effets | Retour Noir sur un Enfernité | T-RET-01 |
| M-B3 | Coût « défausser toute la main » : **au moins 1 carte** ; sinon effet grisé avec cause | Chevalier, Sage | T-KNI-01 |
| M-B4 | Comptage « 3 autres cartes en main » (la carte jouée ne compte pas) | Contrat du Vide | T-CONT-01 |
| M-B5 | Invocation « parmi les cartes défaussées par cet effet » (pas tout le Cimetière) | Contrat du Vide | T-CONT-01 |

## C. Cimetière actif et désignations

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-C1 | Effets continus depuis le Cimetière, sous condition | Patriarche, Pion, Reine | T-BISH-01, T-PAWN-01, T-QUEEN-01 |
| M-C2 | Effet d'ignition depuis le Cimetière avec bannissement de soi | Général | T-GEN-01 |
| M-C3 | Piège activé **depuis le Cimetière**, sur un événement (LP à 0) | Portail Zéro | T-02 |
| M-C4 | **Désignation persistante et visible** : un monstre protégé par Patriarche ; changement 1 fois par tour en Main Phase ou dès que le désigné quitte le terrain ; plusieurs Patriarches = plusieurs monstres, sans cumul sur un même monstre | Patriarche | T-04, T-BISH-01 |
| M-C5 | Attaque directe accordée par une carte du Cimetière : 1 monstre par Reine, choisi à la déclaration, 1 fois par tour | Reine | T-QUEEN-01 |
| M-C6 | Marqueur « effets désactivés » posé sur ses propres monstres (inconvénient, pas un negate) | Général, Shura | T-GEN-01 |

## D. Défaites et exceptions de défaite

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-D1 | Une seule défaite enregistrée ; plus aucune action après le verdict | — | T-01 |
| M-D2 | **État Zéro** : activation si LP à 0, main vide, terrain vide, Portail au Cimetière, Dragon Ogre dans l'Extra ; Portail banni ; 1 fois par duel | Portail Zéro, Dragon Ogre | T-02, T-03 |
| M-D3 | **Lien d'instance** vers l'exemplaire invoqué, affiché à l'écran ; la destruction d'un autre exemplaire ne fait rien | Dragon Ogre | T-04 |
| M-D4 | **Horloge du Néant** : 3 crans ; +1 par dégât subi (combat ou effet, tout montant) ; +1 à chaque fin de tour du joueur en État Zéro ; défaite au 3e cran | Portail Zéro | T-ZERO-01, T-ZERO-02, T-ZERO-08 |
| M-D5 | Départ du dragon lié : **six cas distincts**, chacun journalisé (détruit, renvoyé, banni, contrôle pris, face cachée, matériel) ; v1 : tous = défaite | Portail Zéro ; Retour Noir | T-ZERO-03 |
| M-D6 | Second Portail au Cimetière : ne relance jamais l'État Zéro | Portail Zéro ×2 | T-ZERO-04 |
| M-D7 | Deck épuisé : défaite à la pioche impossible, y compris en État Zéro ; pas de pioche (Pion) = pas de défaite | Pion, Black Feather | T-ZERO-05, T-ZERO-06 |
| M-D8 | **Létal simultané** : exceptions des deux camps évaluées avant le verdict ; sans exception, égalité | Portail Zéro | T-10 |
| M-D9 | LP gagnés en État Zéro : l'état continue (défaite possible à LP > 0, comme au ch. 33) | — | à écrire |
| M-D10 | Interface : un joueur à 0 encore protégé ne voit jamais un écran de défaite définitive | — | T-02 |

Spécification exécutable de M-D1 à M-D8 : `outils/spec_etat_zero.py` (14 tests, voir l'état du projet).

## E. Invocations

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-E1 | Synchro : 1 Syntoniseur + 1 ou plusieurs non-Syntoniseurs, somme exacte des niveaux ; liste des combinaisons valides proposée ; un choix illégal ne consomme rien | tous les Synchro | T-06 |
| M-E2 | Un Synchro peut servir de non-Syntoniseur (Gram, Hawk Joe pour Black Feather) | Black Feather | T-06 |
| M-E3 | Servir de matériel ≠ être détruit | Pinaka | T-PIN-01 |
| M-E4 | Invocation spéciale depuis la main sous condition : un Aile Noire sur **son** terrain ; un monstre adverse à 2000 ATK ou plus | Kris, Gladius, Bora, Mistral ; Sharnga | T-SS-01, T-SS-02 |
| M-E5 | Invocation normale sans sacrifice sous condition | Sirocco | T-SIR-01 |
| M-E6 | Invocations depuis le Cimetière (soi-même, 2 cibles, niveau ≥5, « tous les détruits ce tour ») | Chevalier, Général, Hawk Joe, Union Delta | T-DELTA-01 |
| M-E7 | Invocation depuis l'Extra hors Synchro (réponse ; Portail) | Transcendance Synchro, Portail Zéro | T-06, T-02 |
| M-E8 | Invocation depuis le deck avec effets désactivés | Shura | T-SHURA-01 |
| M-E9 | Événement « exactement 1 Aile Noire invoqué spécialement (et aucun autre) » compté **par événement d'invocation** | Retour Noir | T-RET-01 |
| M-E10 | Déclencheur « invoqué spécialement **depuis le Cimetière** » (pas depuis l'Extra) | Nothung | T-NOT-01 |

## F. Statistiques

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-F1 | Couches de calcul dans un ordre fixe : valeur d'origine → valeurs d'origine **forcées** → moitié / échange → bonus continus → bonus temporaires → équipements | toutes | T-05 |
| M-F2 | « ATK et DEF fixées à leurs valeurs d'origine » (jusqu'à la fin du tour, ou pendant un combat) | Flèche Ailes Noires, Revanche Noire | T-ARROW-01, T-REV-01 |
| M-F3 | Moitié de l'ATK et de la DEF **actuelles** | Mistral | T-GALE-01 |
| M-F4 | Échange ATK/DEF du monstre adverse en combat Synchro contre Synchro ; deux échanges successifs | Attaque Mirage Synchro | T-05 |
| M-F5 | Bonus temporaires (fin du tour) et bonus en plein combat ; la valeur finale est utilisée une seule fois | Dragon Ogre (+500), Damascus | T-05 |
| M-F6 | Bonus égal à la somme des ATK des autres Aile Noire ; interdiction d'attaquer pour les autres | Sirocco | T-SIR-01 |
| M-F7 | Gain d'ATK par carte meulée qui est un monstre | Black Feather | T-BF-01 |

## G. Combat

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-G1 | Attaque directe autorisée malgré des monstres adverses ; condition revérifiée à la déclaration et à la résolution (leçon attribuée à Rogue Duelist, non vérifiée) | Archer, Reine | T-ARCH-01 |
| M-G2 | **Redirection** d'attaque vers un autre Aile Noire ; la nouvelle cible reste affichée jusqu'à la résolution ; cible devenue illégale gérée | Hawk Joe | T-REDIR-01 (à écrire) |
| M-G3 | Dégâts perçants | Bora | T-PIERCE-01 |
| M-G4 | Seconde attaque contre le même monstre (fin de Damage Step) | Revanche Noire | T-REV-01 |
| M-G5 | Indestructible au combat (illimité) ; indestructible par les Magies/Pièges | Gladius, Kris | — |
| M-G6 | « Ce combat ne détruit pas votre monstre et vous ne subissez aucun dégât » (l'attaque a lieu) | Bouclier du Vide | T-SHLD-01 |
| M-G7 | Déclencheur « après avoir subi une attaque directe » | Chaîne du Vide | T-CHAIN-01 |
| M-G8 | Déclencheur « quand ce monstre détruit un monstre au combat et l'envoie au Cimetière » | Shura | T-SHURA-01 |
| M-G9 | Premier joueur : pas d'attaque au premier tour | règle de partie | — |

## H. Réponses, vitesses, fenêtres

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-H1 | Magie **Rapide sous condition** (Dompteur Aile Noire contrôlé) ; sinon non activable | Cyclone Noir | T-CYC-01 |
| M-H2 | Piège **activable depuis la main** sous condition (4 noms différents d'Aile Noire au Cimetière) | Flèche Ailes Noires | T-ARROW-01 |
| M-H3 | Piège posé : pas d'activation le tour où il est posé | tous les Pièges posés | — |
| M-H4 | Effet rapide depuis la main pendant l'un ou l'autre tour | Damascus | T-05 |
| M-H5 | Réponse à l'invocation Synchro adverse | Transcendance Synchro | T-06 |
| M-H6 | Le bot a les mêmes fenêtres de réponse que le joueur | toutes | — |

## I. Politique zéro negate

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-I1 | Aucun effet n'annule une activation ou un effet adverse : un effet activé se résout | toutes | T-OGRE-A |
| M-I2 | **Échec indirect consigné** : cible disparue, destruction empêchée (Chaudron, Patriarche, Cyclone Noir), partie d'effet impossible (Chaîne du Vide sans Enfernité en main) | Chaudron, Patriarche, Cyclone Noir, Chaîne du Vide | T-CAUL-01, T-CYC-01, T-CHAIN-01 |
| M-I3 | Limites « 1 fois par tour, tous exemplaires confondus » | Chaudron, Bouclier, bonus du Dragon Ogre | T-CAUL-01, T-SHLD-01 |
| M-I4 | Bonus **après** résolution d'un effet adverse (Dragon Ogre version A) | Dragon Ogre | T-OGRE-A |
| M-I5 | Protection « ne peut pas être détruit par cet effet » limitée aux Aile Noire, puis destruction de la carte adverse si elle reste sur le terrain | Cyclone Noir | T-CYC-01 |

## J. Pioche, deck, Cimetière

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-J1 | Pioche interdite (toute source), Draw Phase consignée « pas de pioche » | Pion | T-PAWN-01 |
| M-J2 | Pioche de 2 sous condition (Synchro des deux joueurs comptés) | Credo Synchro | T-CREED-01 |
| M-J3 | Meule « jusqu'à N » cartes du dessus, N borné par le deck restant ; choix du joueur ou du bot | Black Feather | T-BF-01 |
| M-J4 | Ajout d'1 carte du Cimetière à la main sur destruction | Pinaka | T-PIN-01 |
| M-J5 | Coût « envoyer 1 carte Aile Noire de la main au Cimetière » (le nom compte : Union Delta est une carte Aile Noire) | Revanche Noire | T-REV-01 |

## K. Équipements et renvois

| ID | Comportement | Cartes | Test |
|---|---|---|---|
| M-K1 | Monstres transformés en cartes d'équipement (+500 chacun) ; perte si le monstre équipé quitte le terrain | Union Delta | T-DELTA-01 |
| M-K2 | Renvoi : un Synchro retourne à l'Extra Deck, un monstre du Main Deck à la main ; gain de LP = ATK **actuelle** de la cible | Retour Noir | T-RET-01, T-ZERO-03 |

## L. Bot (exigences propres à ces deux listes)

| ID | Comportement |
|---|---|
| M-L1 | Kiryu : renoncer parfois à poser sa dernière carte pour garder terrain et main vides (condition du Portail) ; ne pas défausser Pion quand ses ressources sont épuisées sans raison |
| M-L2 | Kiryu : en État Zéro, compter les crans restants et maximiser les dégâts avant le 3e |
| M-L3 | Crow : garder Retour Noir pour le dragon lié ou pour remplir la main de Kiryu ; choisir N pour Black Feather selon le deck restant |
| M-L4 | Les deux : vérifier d'abord la victoire immédiate, puis la survie au tour suivant (dossier § 5) |
| M-L5 | Même graine et mêmes informations visibles = même décision, quel que soit l'ordre caché du deck | T-07 |

## M. Partie et session

| ID | Comportement | Test |
|---|---|---|
| M-M1 | Paramètres visibles : 9000 LP, main de 5, premier joueur sans pioche ni attaque au tour 1 | — |
| M-M2 | Relance pendant le tour du bot : les actions de l'ancienne partie sont ignorées | T-08 |
| M-M3 | Inversion des camps et revanche sans recharger | — |
