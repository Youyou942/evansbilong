#!/usr/bin/env python3
"""Spécification exécutable de l'« État Zéro » proposé pour Portail Zéro du Vide.

CE N'EST PAS LE MOTEUR. C'est un modèle minimal des seules règles de défaite,
écrit pour vérifier, avant tout développement, que la convention proposée :
  - respecte les tests de réception 01 à 04 et 10 du dossier ;
  - termine toujours (pas de partie bloquée) ;
  - distingue destruction, renvoi, bannissement, prise de contrôle,
    retour face cachée et deck épuisé.

Deux modes :
  "manga"   : lecture littérale du texte manga (défaite seulement si le dragon
              est détruit, toutes les autres défaites annulées). Sert de témoin.
  "adapte"  : proposition v1 (Horloge du Néant à 3 crans, départ du dragon lié
              quelle qu'en soit la forme = défaite, deck épuisé = défaite).

Les règles adaptées sont une INVENTION de prototype, pas une règle du manga.

Usage : python3 outils/spec_etat_zero.py   (unittest, code de sortie 1 si échec)
"""
import itertools
import unittest

CRANS_HORLOGE = 3
DEPARTS = ("détruit", "renvoyé", "banni", "contrôle pris", "face cachée", "matériel")


class Duel:
    def __init__(self, mode="adapte"):
        self.mode = mode
        self._ids = itertools.count(1)
        self.j = {}
        self.journal = []
        self.verdict = None  # None, ("victoire", nom) ou ("égalité",)
        for nom in ("Kiryu", "Crow"):
            self.j[nom] = {"lp": 9000, "main": 0, "terrain": {}, "cimetiere": [], "extra": [], "deck": 30,
                           "pioche_interdite": False, "zero": None, "portail_utilise": False}

    # --- préparation ---------------------------------------------------
    def poser(self, joueur, nom, face_recto=True):
        iid = next(self._ids)
        self.j[joueur]["terrain"][iid] = {"nom": nom, "face_recto": face_recto, "controleur": joueur}
        return iid

    # --- événements ----------------------------------------------------
    def degats(self, joueur, montant, source="combat"):
        p = self.j[joueur]
        if montant <= 0:
            return
        p["lp"] = max(0, p["lp"] - montant)
        self.journal.append(f"{joueur} subit {montant} ({source}) -> {p['lp']} LP")
        if p["zero"] and self.mode == "adapte":
            p["zero"]["horloge"] += 1
            self.journal.append(f"Horloge du Néant de {joueur} : {p['zero']['horloge']}/{CRANS_HORLOGE}")

    def degats_simultanes(self, montants):
        for joueur, m in montants.items():
            self.degats(joueur, m)
        self.verifier_defaites()

    def fin_de_tour(self, joueur):
        p = self.j[joueur]
        if p["zero"] and self.mode == "adapte":
            p["zero"]["horloge"] += 1
            self.journal.append(f"Fin du tour de {joueur} en État Zéro : horloge {p['zero']['horloge']}/{CRANS_HORLOGE}")
        self.verifier_defaites()

    def quitter_terrain(self, joueur, iid, maniere):
        assert maniere in DEPARTS
        carte = self.j[joueur]["terrain"][iid]
        if maniere == "face cachée":
            carte["face_recto"] = False
        elif maniere == "contrôle pris":
            carte["controleur"] = "Crow" if joueur == "Kiryu" else "Kiryu"
        else:
            del self.j[joueur]["terrain"][iid]
            if maniere in ("détruit", "matériel"):
                self.j[joueur]["cimetiere"].append(carte["nom"])
        self.journal.append(f"{carte['nom']} #{iid} de {joueur} : {maniere}")
        self.zero_suit_depart(joueur, iid, maniere)
        self.verifier_defaites()

    def piocher(self, joueur):
        p = self.j[joueur]
        if p["pioche_interdite"]:
            self.journal.append(f"{joueur} ne pioche pas (Pion Enfernité)")
            return
        if p["deck"] == 0:
            p["deck_epuise"] = True
            self.journal.append(f"{joueur} doit piocher dans un deck vide")
        else:
            p["deck"] -= 1
            p["main"] += 1
        self.verifier_defaites()

    # --- règles ----------------------------------------------------------
    def zero_suit_depart(self, joueur, iid, maniere):
        z = self.j[joueur]["zero"]
        if not z or z["lien"] != iid:
            return
        if self.mode == "manga":
            if maniere == "détruit":
                z["fin"] = "dragon lié détruit"
        else:
            z["fin"] = f"dragon lié {maniere}"

    def portail_disponible(self, joueur):
        p = self.j[joueur]
        terrain_vide = not any(c["controleur"] == joueur for c in p["terrain"].values())
        return (p["lp"] == 0 and p["main"] == 0 and terrain_vide and "Portail Zéro du Vide" in p["cimetiere"]
                and "Dragon Ogre du Néant" in p["extra"] and not p["portail_utilise"] and p["zero"] is None)

    def activer_portail(self, joueur):
        p = self.j[joueur]
        p["cimetiere"].remove("Portail Zéro du Vide")
        p["portail_utilise"] = True  # la carte est bannie : 1 fois par duel
        p["extra"].remove("Dragon Ogre du Néant")
        iid = self.poser(joueur, "Dragon Ogre du Néant")
        p["zero"] = {"lien": iid, "horloge": 0, "fin": None}
        self.journal.append(f"Portail Zéro : {joueur} entre en État Zéro, lié au dragon #{iid}")

    def perd(self, joueur):
        p = self.j[joueur]
        z = p["zero"]
        if z:
            if z.get("fin"):
                return z["fin"]
            if self.mode == "adapte":
                if z["horloge"] >= CRANS_HORLOGE:
                    return "Horloge du Néant à 3"
                lien = p["terrain"].get(z["lien"])
                if not lien or not lien["face_recto"] or lien["controleur"] != joueur:
                    return "dragon lié absent"
                if p.get("deck_epuise"):
                    return "deck épuisé"
            return None  # mode manga : toutes les autres défaites sont annulées
        if p.get("deck_epuise"):
            return "deck épuisé"
        if p["lp"] == 0:
            return "LP à 0"
        return None

    def verifier_defaites(self):
        if self.verdict:
            return
        # Les exceptions des deux camps sont évaluées AVANT le verdict (test 10).
        for nom in self.j:
            if self.portail_disponible(nom):
                self.activer_portail(nom)
        perdants = {nom: cause for nom in self.j if (cause := self.perd(nom))}
        if len(perdants) == 2:
            self.verdict = ("égalité",)
        elif len(perdants) == 1:
            (nom, cause), = perdants.items()
            gagnant = "Crow" if nom == "Kiryu" else "Kiryu"
            self.verdict = ("victoire", gagnant)
            self.journal.append(f"DÉFAITE de {nom} : {cause}")


def kiryu_pret(mode="adapte", ogres=1, portail=True):
    d = Duel(mode)
    k = d.j["Kiryu"]
    k["lp"] = 1000
    k["extra"] = ["Dragon Ogre du Néant"] * ogres
    if portail:
        k["cimetiere"].append("Portail Zéro du Vide")
    return d


class TestsReception(unittest.TestCase):
    def test_01_letal_sans_condition(self):
        d = Duel()
        d.degats("Crow", 9000)
        d.verifier_defaites()
        self.assertEqual(d.verdict, ("victoire", "Kiryu"))
        nb = len([l for l in d.journal if l.startswith("DÉFAITE")])
        d.verifier_defaites()  # un second contrôle ne produit pas une seconde défaite
        self.assertEqual(nb, len([l for l in d.journal if l.startswith("DÉFAITE")]))

    def test_02_survie_valide(self):
        d = kiryu_pret()
        d.degats("Kiryu", 3000)
        d.verifier_defaites()
        self.assertIsNone(d.verdict)
        self.assertEqual(d.j["Kiryu"]["lp"], 0)
        self.assertIn(d.j["Kiryu"]["zero"]["lien"], d.j["Kiryu"]["terrain"])  # lien visible

    def test_03_trois_defaites_ordinaires(self):
        for cas in ("main", "posée", "sans portail"):
            d = kiryu_pret(portail=(cas != "sans portail"))
            if cas == "main":
                d.j["Kiryu"]["main"] = 1
            if cas == "posée":
                d.poser("Kiryu", "Bouclier du Vide", face_recto=False)
            d.degats("Kiryu", 3000)
            d.verifier_defaites()
            self.assertEqual(d.verdict, ("victoire", "Crow"), cas)

    def test_03b_sans_dragon_dans_l_extra(self):
        d = kiryu_pret(ogres=0)
        d.degats("Kiryu", 3000)
        d.verifier_defaites()
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_04_deux_protecteurs_mauvais_detruit(self):
        d = kiryu_pret(ogres=1)
        d.degats("Kiryu", 3000)
        d.verifier_defaites()
        lie = d.j["Kiryu"]["zero"]["lien"]
        autre = d.poser("Kiryu", "Dragon Ogre du Néant")  # second exemplaire, invoqué par Synchro
        d.quitter_terrain("Kiryu", autre, "détruit")
        self.assertIsNone(d.verdict, "aucun déclenchement parasite")
        d.quitter_terrain("Kiryu", lie, "détruit")
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_10_letal_simultane(self):
        d = kiryu_pret()
        d.j["Crow"]["lp"] = 500
        d.degats_simultanes({"Kiryu": 1000, "Crow": 500})
        self.assertEqual(d.verdict, ("victoire", "Kiryu"), "l'exception de Kiryu est évaluée avant le verdict")
        d2 = kiryu_pret(portail=False)
        d2.j["Crow"]["lp"] = 500
        d2.degats_simultanes({"Kiryu": 1000, "Crow": 500})
        self.assertEqual(d2.verdict, ("égalité",))


class TestsEtatZero(unittest.TestCase):
    def entrer(self, mode="adapte"):
        d = kiryu_pret(mode, ogres=2)
        d.j["Kiryu"]["cimetiere"] += ["Portail Zéro du Vide"]  # second exemplaire
        d.degats("Kiryu", 3000)
        d.verifier_defaites()
        return d

    def test_zero_01_horloge_par_degats(self):
        d = self.entrer()
        for i in range(2):
            d.degats("Kiryu", 100, "Bora, perçant")
            d.verifier_defaites()
            self.assertIsNone(d.verdict)
        d.degats("Kiryu", 800, "Nothung, effet")
        d.verifier_defaites()
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_zero_02_horloge_par_fin_de_tour(self):
        d = self.entrer()
        d.fin_de_tour("Kiryu")
        d.fin_de_tour("Crow")  # la fin de tour de l'adversaire ne compte pas
        d.fin_de_tour("Kiryu")
        self.assertIsNone(d.verdict)
        d.fin_de_tour("Kiryu")
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_zero_03_chaque_depart_fait_perdre(self):
        for maniere in DEPARTS:
            d = self.entrer()
            d.quitter_terrain("Kiryu", d.j["Kiryu"]["zero"]["lien"], maniere)
            self.assertEqual(d.verdict, ("victoire", "Crow"), maniere)

    def test_zero_04_second_portail_ne_relance_pas(self):
        d = self.entrer()
        self.assertIn("Portail Zéro du Vide", d.j["Kiryu"]["cimetiere"])
        self.assertIn("Dragon Ogre du Néant", d.j["Kiryu"]["extra"])
        d.quitter_terrain("Kiryu", d.j["Kiryu"]["zero"]["lien"], "renvoyé")
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_zero_05_deck_epuise(self):
        d = self.entrer()
        d.j["Kiryu"]["deck"] = 0
        d.piocher("Kiryu")
        self.assertEqual(d.verdict, ("victoire", "Crow"))

    def test_zero_06_pion_empeche_la_pioche(self):
        d = self.entrer()
        d.j["Kiryu"]["deck"] = 0
        d.j["Kiryu"]["pioche_interdite"] = True
        d.piocher("Kiryu")
        self.assertIsNone(d.verdict)

    def test_zero_07_temoin_manga_verrou_sans_fin(self):
        """Lecture littérale : 50 tours de dégâts puis le renvoi du dragon ne font jamais perdre Kiryu."""
        d = self.entrer("manga")
        for _ in range(50):
            d.degats("Kiryu", 3000)
            d.fin_de_tour("Kiryu")
        self.assertIsNone(d.verdict)
        d.quitter_terrain("Kiryu", d.j["Kiryu"]["zero"]["lien"], "renvoyé")
        self.assertIsNone(d.verdict, "faille : le dragon renvoyé, Kiryu ne peut plus jamais perdre")

    def test_zero_08_terminaison_garantie(self):
        """Mode adapté : sans aucune action de Crow, l'État Zéro finit au plus tard à la 3e fin de tour de Kiryu."""
        d = self.entrer()
        tours = 0
        while d.verdict is None and tours < 100:
            d.fin_de_tour("Kiryu")
            d.fin_de_tour("Crow")
            tours += 1
        self.assertEqual(tours, CRANS_HORLOGE)
        self.assertEqual(d.verdict, ("victoire", "Crow"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
