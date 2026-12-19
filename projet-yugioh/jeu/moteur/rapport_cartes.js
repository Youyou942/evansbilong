// Généré par outils/rapport.js — ne pas modifier à la main.
export const RAPPORT = {
 "date": "2026-12-19",
 "recensees": 40,
 "actives": 37,
 "programmees": 37,
 "testees": 37,
 "horsListe": 3,
 "essaisTotal": 98,
 "echecs": 0,
 "essaisEchoues": [],
 "cartes": {
  "K01": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, attaque directe malgré un monstre adverse",
    "condition manquante : 1 carte en main, pas d'attaque directe"
   ]
  },
  "K02": {
   "essais": 3,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, le monstre désigné survit au combat (les dégâts passent)",
    "condition manquante : 1 carte en main, le monstre est détruit",
    "changement de désignation 1 fois par tour en Main Phase"
   ]
  },
  "K03": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : bannie du Cimetière, 2 Enfernité niveau ≤ 3 reviennent effets désactivés",
    "condition manquante : main non vide, ou une seule cible"
   ]
  },
  "K04": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : détruit, défausse toute la main pour revenir",
    "condition manquante : main vide, il reste au Cimetière"
   ]
  },
  "K05": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, aucune pioche au début du tour",
    "condition manquante : 1 carte en main, pioche normale"
   ]
  },
  "K06": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : 1 attaque directe par Reine et par tour",
    "condition manquante : main non vide"
   ]
  },
  "K07": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : défausse toute la main",
    "condition manquante : main déjà vide"
   ]
  },
  "K08": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, +800 DEF",
    "condition manquante : main non vide, DEF d'origine"
   ]
  },
  "K09": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, +800 ATK",
    "condition manquante : main non vide, ATK d'origine"
   ]
  },
  "K12": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : 3 autres cartes, défausse puis invoque un Enfernité défaussé",
    "condition manquante : seulement 2 autres cartes"
   ]
  },
  "K13": {
   "essais": 3,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : Cyclone Noir répond, la carte se résout, puis le Chaudron empêche sa destruction",
    "condition manquante : main non vide, le Bouclier est détruit par Cyclone Noir",
    "C15 condition manquante : sans Dompteur, aucune réponse proposée"
   ]
  },
  "K14": {
   "essais": 3,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : après une attaque directe subie, détruit 1 carte et invoque un Enfernité de la main",
    "légal (échec partiel) : main vide, seule la destruction a lieu",
    "condition manquante : attaque sur un monstre, pas directe"
   ]
  },
  "K15": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : main vide, le combat ne détruit pas et n'inflige aucun dégât",
    "condition manquante : main non vide, aucune option"
   ]
  },
  "K16": {
   "essais": 10,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "T1 (vous attaquez) : LP à 0, survie, dragon lié, aucun verdict",
    "T1 (le bot attaque) : LP à 0, survie, dragon lié, aucun verdict",
    "T1-b : détruire l'exemplaire non lié ne fait pas perdre ; détruire le lié fait perdre",
    "T2 : une seule défaite, sans dragon, raison privée",
    "T2B : une seule défaite, sans dragon, raison privée",
    "T2C : une seule défaite, sans dragon, raison privée",
    "fin de tour de Kiryu = 1 cran ; dégât = 1 cran ; 3 crans = défaite",
    "Retour Noir renvoie le dragon lié : défaite immédiate (T-ZERO-03)",
    "deck épuisé en État Zéro = défaite (T-ZERO-05)",
    "Portail utilisable 1 fois par duel"
   ]
  },
  "K11": {
   "essais": 4,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : Synchro Sage (2) + 3 + 3",
    "condition manquante : niveaux 2 + 3 = 5, aucune Synchro",
    "version A : la Magie/Piège adverse se résout, puis +500 (1 fois par tour)",
    "version A, condition manquante : main non vide, aucun bonus"
   ]
  },
  "C07": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : détruite au combat, ajoute 1 Aile Noire du Cimetière",
    "condition manquante : utilisée comme matériel de Synchro, pas de déclenchement"
   ]
  },
  "C08": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : l'adversaire contrôle un monstre de 2000 ATK",
    "condition manquante : 1900 ATK seulement"
   ]
  },
  "C05": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : Syntoniseur niveau 1, Joe (7) + Jul (1) = Plumenoire (8)",
    "condition manquante : seul sur le terrain, aucun effet et aucune Synchro"
   ]
  },
  "C06": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invocation spéciale, insensible aux Magies/Pièges",
    "condition manquante : aucun Aile Noire"
   ]
  },
  "C04": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invocation spéciale, indestructible au combat (les dégâts passent)",
    "condition manquante : aucun Aile Noire, pas d'invocation spéciale"
   ]
  },
  "C01": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invocation spéciale avec un autre Aile Noire, puis dégâts perçants",
    "condition manquante : seul un autre Bora sur le terrain, invocation refusée"
   ]
  },
  "C03": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invocation avec un autre Aile Noire, puis Dragon Ogre 3000/3000 → 1500/1500",
    "condition manquante : aucun autre Aile Noire"
   ]
  },
  "C02": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : envoyée de la main, +500 ATK jusqu'à la fin du tour",
    "condition manquante : aucun Aile Noire sur le terrain"
   ]
  },
  "C09": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : détruit au combat, invoque un Aile Noire ≤ 1500 du deck, effets désactivés",
    "condition manquante : le combat ne détruit rien"
   ]
  },
  "C10": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invocation normale sans sacrifice, puis cumul d'ATK et seul attaquant",
    "condition manquante : vous contrôlez déjà un monstre, sacrifice exigé ; effet absent en Main Phase 2"
   ]
  },
  "C15": {
   "essais": 3,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : Cyclone Noir répond, la carte se résout, puis le Chaudron empêche sa destruction",
    "condition manquante : main non vide, le Bouclier est détruit par Cyclone Noir",
    "C15 condition manquante : sans Dompteur, aucune réponse proposée"
   ]
  },
  "C16": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : second combat, DEF adverse fixée à l'origine",
    "condition manquante : aucune carte « Aile Noire » en main pour le coût"
   ]
  },
  "C17": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : 3 Synchro sur le terrain (deux camps), pioche 2",
    "condition manquante : 2 Synchro seulement"
   ]
  },
  "C18": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : l'adversaire invoque Gram (5), réponse avec Nothung (6)",
    "condition manquante : Dragon Ogre (8), aucun Synchro niveau 9"
   ]
  },
  "C19": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : depuis la main avec 4 noms « Aile Noire » au Cimetière, valeurs d'origine",
    "condition manquante : 3 noms seulement, pas depuis la main"
   ]
  },
  "C20": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : ranime les Aile Noire détruits ce tour et les équipe (+500 par carte)",
    "condition manquante : aucun Aile Noire détruit ce tour"
   ]
  },
  "C21": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : deux Synchro combattent, ATK/DEF adverses échangées",
    "condition manquante : l'attaquant n'est pas un Synchro"
   ]
  },
  "C22": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : un seul Aile Noire invoqué spécialement, gain de LP et renvoi en main",
    "condition manquante : invocation normale, aucune fenêtre"
   ]
  },
  "C11": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invoque 1 Aile Noire niveau ≤ 4 de la main, 1 fois par tour",
    "condition manquante : aucun Aile Noire niveau ≤ 4 en main"
   ]
  },
  "C12": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : invoquée depuis le Cimetière (Joe) : 800 dégâts et −800 ATK",
    "condition manquante : invocation Synchro, aucun dégât"
   ]
  },
  "C13": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : redirige une attaque vers un autre Aile Noire",
    "condition manquante : rien de niveau 5+ « Aile Noire » au Cimetière (Plumenoire n'en est pas un)"
   ]
  },
  "C14": {
   "essais": 2,
   "echecs": 0,
   "legal": true,
   "manque": true,
   "teste": true,
   "noms": [
    "légal : 2000 dégâts → jusqu'à 5 cartes, +400 par MONSTRE envoyé (la Magie ne compte pas)",
    "condition manquante : 200 dégâts (moins de 400), aucun envoi proposé"
   ]
  }
 }
};
