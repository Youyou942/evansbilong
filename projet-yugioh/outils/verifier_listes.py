#!/usr/bin/env python3
"""Vérifie les listes de recherche et génère les tableaux exportables.

Source unique : donnees/catalogue_recherche_v1.json + donnees/listes_v1.json.
Sorties (régénérées à chaque exécution) :
  recherche/registre_5Ds_v1.csv      registre complet, une ligne par carte
  recherche/decklists_v1.csv         listes chiffrées, Main et Extra séparés
  recherche/rapport_verification_v1.txt  ce que le script affiche

Format CSV identique au fichier fourni par Evans : séparateur « ; »,
UTF-8 avec BOM, fins de ligne CRLF.

Usage : python3 outils/verifier_listes.py   (code de sortie 1 si une vérification échoue)
"""
import csv
import io
import itertools
import json
import math
import re
import sys
import urllib.parse
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
CATALOGUE = RACINE / "donnees" / "catalogue_recherche_v1.json"
LISTES = RACINE / "donnees" / "listes_v1.json"
CSV_ORIGINAL = RACINE / "reference" / "YuGiOh_Inventaire_5Ds_ORIGINAL.csv"
SORTIE_REGISTRE = RACINE / "recherche" / "registre_5Ds_v1.csv"
SORTIE_LISTES = RACINE / "recherche" / "decklists_v1.csv"
SORTIE_RAPPORT = RACINE / "recherche" / "rapport_verification_v1.txt"

# Combinaisons Synchro montrées dans le manga : elles doivent rester légales.
SYNCHRO_ATTESTEES = {
    "KIRYU_M5DS_V1": [("K11", ["K07", "K08", "K09"], "ch. 19")],
    "CROW_M5DS_V1": [
        ("C11", ["C08", "C04"], "ch. 14 et 27"),
        ("C11", ["C05", "C06"], "ch. 43"),
        ("C13", ["C07", "C06"], "ch. 14"),
        ("C12", ["C07", "C02"], "ch. 27"),
        ("C14", ["C05", "C13"], "ch. 39"),
        ("C14", ["C07", "C11"], "ch. 43"),
    ],
}

# Groupes de cartes dont on calcule la probabilité d'accès (loi hypergéométrique).
GROUPES = {
    "KIRYU_M5DS_V1": [
        ("Sage ou Contrat (videurs de main)", ["K07", "K12"]),
        ("Sage, Contrat ou Chevalier", ["K04", "K07", "K12"]),
        ("Sage (seul Syntoniseur)", ["K07"]),
        ("Portail Zéro", ["K16"]),
    ],
    "CROW_M5DS_V1": [
        ("au moins 1 Syntoniseur", ["C07", "C08", "C05", "C03"]),
        ("Retour Noir (complément)", ["C22"]),
        ("Gale/Mistral (réponse au Dragon Ogre)", ["C03"]),
    ],
}

rapport = io.StringIO()
erreurs = []


def dire(texte=""):
    print(texte)
    rapport.write(texte + "\n")


def echec(texte):
    erreurs.append(texte)
    dire("  ÉCHEC : " + texte)


def url_yugipedia(titre):
    return "https://yugipedia.com/wiki/" + urllib.parse.quote(titre.replace(" ", "_"), safe="()_-!:,.'")


def url_neuron(carte):
    if carte.get("cid"):
        return f"https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid={carte['cid']}&request_locale=fr"
    if carte.get("neuron_ja_kw"):
        q = urllib.parse.urlencode({"ope": "1", "sess": "1", "rp": "10", "keyword": carte["neuron_ja_kw"],
                                    "stype": "1", "request_locale": "ja"})
        return "https://www.db.yugioh-card.com/yugiohdb/card_search.action?" + q
    return ""


def urls_chapitres(carte):
    rides = sorted(set(re.findall(r"Ride (\d{3}|SP\d)", carte.get("preuve", ""))))
    return " | ".join(url_yugipedia(f"Yu-Gi-Oh! 5D's - Ride {r}") for r in rides)


def nom_affiche(carte):
    return carte.get("nom_fr") or carte.get("nom_manga_en") or carte["nom_index"]


def proba_au_moins_un(n_deck, k_succes, n_tirage):
    if k_succes <= 0:
        return 0.0
    return 1 - math.comb(n_deck - k_succes, n_tirage) / math.comb(n_deck, n_tirage)


def ecrire_csv(chemin, entetes, lignes):
    chemin.parent.mkdir(parents=True, exist_ok=True)
    with open(chemin, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";", lineterminator="\r\n", quoting=csv.QUOTE_MINIMAL)
        w.writerow(entetes)
        w.writerows(lignes)


def combinaisons_synchro(cible, main_qte, extra_qte, cat):
    """Énumère 1 Syntoniseur + 1 à 3 non-Syntoniseurs dont la somme des niveaux = niveau de la cible."""
    niveau = cat[cible]["niveau"]
    syntos = [r for r in main_qte if cat[r]["type"] == "Monstre" and cat[r]["syntoniseur"]]
    pool = []  # non-Syntoniseurs disponibles, un élément par exemplaire
    for r, q in list(main_qte.items()) + list(extra_qte.items()):
        c = cat[r]
        if c["type"] == "Monstre" and not c["syntoniseur"] and r != cible and c["niveau"]:
            pool += [r] * q
    trouvees = set()
    for t in syntos:
        reste = niveau - cat[t]["niveau"]
        for taille in (1, 2, 3):
            for combo in itertools.combinations(pool, taille):
                if sum(cat[x]["niveau"] for x in combo) == reste:
                    trouvees.add((t,) + tuple(sorted(combo)))
    return sorted(trouvees)


def main():
    cat_json = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    lst_json = json.loads(LISTES.read_text(encoding="utf-8"))
    cartes = cat_json["cartes"]
    cat = {c["ref"]: c for c in cartes}
    p = lst_json["parametres"]

    dire("RAPPORT DE VÉRIFICATION — " + lst_json["version"] + " / " + cat_json["version"])
    dire("Généré par outils/verifier_listes.py à partir des deux fichiers JSON de donnees/.")
    dire()

    # 1. Catalogue
    dire("1. Catalogue")
    if len(cat) != len(cartes):
        echec("références en double dans le catalogue")
    obligatoires = ["ref", "perso", "variante", "nom_index", "zone", "type", "statut", "min_prouve", "preuve",
                    "effet_manga", "diff_anime", "diff_imprime", "decision_zero_negate", "decision_jeu", "motif", "test"]
    for c in cartes:
        for champ in obligatoires:
            if c.get(champ) in (None, ""):
                echec(f"{c['ref']} : champ « {champ} » vide")
        if c["type"] == "Monstre" and "Synchro" in c["sous_type"] and c["zone"] != "Extra":
            echec(f"{c['ref']} : Synchro hors Extra Deck")
    statuts = {}
    for c in cartes:
        statuts[c["statut"]] = statuts.get(c["statut"], 0) + 1
    dire(f"  {len(cartes)} entrées : " + ", ".join(f"{k} = {v}" for k, v in sorted(statuts.items())))
    originales = list(csv.DictReader(open(CSV_ORIGINAL, encoding="utf-8-sig"), delimiter=";"))
    refs_orig = [r["Référence"] for r in originales]
    manquantes = [r for r in refs_orig if r not in cat]
    if manquantes:
        echec("lignes du CSV d'origine absentes du catalogue : " + ", ".join(manquantes))
    else:
        dire(f"  Les {len(refs_orig)} lignes du CSV fourni (K01-K16, C01-C21) sont toutes traitées.")
    ajouts = [r for r in cat if r not in refs_orig]
    dire("  Lignes ajoutées au registre : " + ", ".join(f"{r} ({cat[r]['statut']})" for r in ajouts))
    dire()

    lignes_listes = []
    qte_par_ref = {}
    justif_par_ref = {}

    # 2. Listes
    for L in lst_json["listes"]:
        lid = L["id"]
        dire(f"2. Liste {lid} — {L['personnage']}")
        dire(f"  Nature : {L['nature']}")
        main_qte, extra_qte = {}, {}
        for zone, dest in (("main", main_qte), ("extra", extra_qte)):
            for e in L[zone]:
                r = e["ref"]
                if r not in cat:
                    echec(f"{lid} : référence inconnue {r}")
                    continue
                c = cat[r]
                attendu = "Main" if zone == "main" else "Extra"
                if c["zone"] != attendu:
                    echec(f"{lid} : {r} placé en {attendu} alors que sa zone est {c['zone']}")
                if c["statut"] == "Exclue":
                    echec(f"{lid} : {r} est exclue mais figure dans la liste")
                if e["qte"] > p["max_exemplaires"]:
                    echec(f"{lid} : {r} dépasse {p['max_exemplaires']} exemplaires")
                if c["statut"] != "Complément" and e["qte"] < c["min_prouve"]:
                    echec(f"{lid} : {r} sous le minimum prouvé")
                if not e.get("justification"):
                    echec(f"{lid} : {r} sans justification")
                if r in dest:
                    echec(f"{lid} : {r} listé deux fois")
                dest[r] = e["qte"]
                qte_par_ref[r] = e["qte"]
                justif_par_ref[r] = e["justification"]
                lignes_listes.append([lid, attendu, r, nom_affiche(c), c.get("nom_manga_en") or "", c.get("nom_imprime") or "",
                                      c["type"] + " " + c["sous_type"], c["niveau"] if c["niveau"] is not None else "",
                                      c["atk"] if c["atk"] is not None else "", c["def"] if c["def"] is not None else "",
                                      e["qte"], c["min_prouve"], max(0, e["qte"] - c["min_prouve"]), c["statut"],
                                      e["justification"]])

        total_main = sum(main_qte.values())
        total_extra = sum(extra_qte.values())
        par_type = {}
        for r, q in main_qte.items():
            par_type[cat[r]["type"]] = par_type.get(cat[r]["type"], 0) + q
        dire(f"  Main Deck : {total_main} cartes ({', '.join(f'{k} {v}' for k, v in sorted(par_type.items()))})")
        dire(f"  Extra Deck : {total_extra} cartes")
        if total_main != p["taille_main_visee"]:
            echec(f"{lid} : Main Deck = {total_main}, attendu {p['taille_main_visee']}")
        else:
            dire(f"  OK : total Main = {p['taille_main_visee']} (cible de travail du dossier)")
        complements = [r for r in main_qte if cat[r]["statut"] == "Complément"]
        if len(complements) != L["complements"]:
            echec(f"{lid} : {len(complements)} complément(s) trouvé(s), {L['complements']} déclaré(s)")
        nb_comp = sum(main_qte[r] for r in complements)
        prouve = sum(min(q, cat[r]["min_prouve"]) for r, q in list(main_qte.items()) + list(extra_qte.items()))
        choisi = sum(q for r, q in list(main_qte.items()) + list(extra_qte.items())) - prouve
        dire(f"  Exemplaires prouvés par le manga : {prouve} ; places choisies pour le jeu : {choisi} "
             f"(dont {nb_comp} exemplaire(s) de complément)")
        dire(f"  Cartes distinctes : {len(main_qte)} en Main, {len(extra_qte)} en Extra")

        # Synchro
        dire("  Synchro (1 Syntoniseur + 1 à 3 non-Syntoniseurs, matériaux génériques) :")
        for r in extra_qte:
            combos = combinaisons_synchro(r, main_qte, extra_qte, cat)
            ex = ["+".join(f"{nom_affiche(cat[x]).split(' - ')[-1]}({cat[x]['niveau']})" for x in co) for co in combos[:4]]
            etat = "OK" if combos else "AUCUNE"
            dire(f"    {nom_affiche(cat[r])} (niv. {cat[r]['niveau']}) : {len(combos)} combinaison(s) {etat} ; ex. {', '.join(ex)}")
            if not combos:
                echec(f"{lid} : aucun moyen d'invoquer {r}")
        for cible, mats, ou in SYNCHRO_ATTESTEES.get(lid, []):
            somme = sum(cat[m]["niveau"] for m in mats)
            ok_syn = sum(1 for m in mats if cat[m]["syntoniseur"]) == 1
            dispo = all(m in main_qte or m in extra_qte for m in mats)
            if somme == cat[cible]["niveau"] and ok_syn and dispo:
                dire(f"    attestée {ou} : {' + '.join(nom_affiche(cat[m]) for m in mats)} = {nom_affiche(cat[cible])} : légale")
            else:
                echec(f"{lid} : combinaison attestée {ou} illégale ({mats} -> {cible})")

        # Probabilités
        dire("  Accès (loi hypergéométrique, deck de " + str(total_main) + ") :")
        dire("    groupe | exemplaires | 5 cartes (1er joueur) | 6 cartes (2nd joueur) | 10 cartes vues")
        for libelle, refs in GROUPES.get(lid, []):
            k = sum(main_qte.get(x, 0) for x in refs)
            vals = [proba_au_moins_un(total_main, k, n) for n in (5, 6, 10)]
            dire(f"    {libelle} | {k} | {vals[0]:.1%} | {vals[1]:.1%} | {vals[2]:.1%}")
        if lid == "CROW_M5DS_V1":
            a = sum(q for r, q in main_qte.items() if cat[r]["type"] == "Monstre" and cat[r]["syntoniseur"])
            b = sum(q for r, q in main_qte.items() if cat[r]["type"] == "Monstre" and not cat[r]["syntoniseur"])
            for n in (5, 6):
                N = total_main
                p_both = 1 - math.comb(N - a, n) / math.comb(N, n) - math.comb(N - b, n) / math.comb(N, n) \
                    + math.comb(N - a - b, n) / math.comb(N, n)
                dire(f"    Syntoniseur ET non-Syntoniseur en main ({n} cartes) : {p_both:.1%}")
        if lid == "KIRYU_M5DS_V1":
            k = main_qte.get("K07", 0) + main_qte.get("K12", 0)
            for n in (5, 6):
                dire(f"    Main de {n} sans Sage ni Contrat : {1 - proba_au_moins_un(total_main, k, n):.1%}")
        dire()

    # 3. Exports
    entetes_orig = list(originales[0].keys())
    orig_par_ref = {r["Référence"]: r for r in originales}
    extra_cols = ["Variante", "Statut", "Résultat de la vérification", "Nom imprimé (OCG/TCG)", "Nom français",
                  "Statut du nom français", "Nom japonais", "Type", "Niveau", "ATK", "DEF", "Preuve",
                  "URL fiche manga (Yugipedia)", "URL chapitres (résumés Yugipedia)", "URL imprimé (Neuron)",
                  "Identifiants EDOPro", "Version retenue", "Décision de jeu", "Motif",
                  "Justification de la quantité", "Statut moteur"]
    lignes_reg = []
    for c in cartes:
        o = orig_par_ref.get(c["ref"], {})
        support = o.get("Support") or ("5D’s anime (emprunt)" if c["statut"] == "Complément" else "5D’s manga")
        source = o.get("Source secondaire") or url_yugipedia(c["yp"])
        point = o.get("Point à vérifier") or ("Ajout : justifier la fonction manquante" if c["statut"] == "Complément"
                                               else "Ajout : séparer passé et présent")
        base = [c["ref"], c["perso"], support, o.get("Nom dans index") or c["nom_index"], source, c["chapitres"], point,
                c["zone"], c["min_prouve"], qte_par_ref.get(c["ref"], 0), c["effet_manga"], c["diff_anime"],
                c["diff_imprime"], c["decision_zero_negate"], c["test"], "Aucun fichier fourni"]
        autres = [c["variante"], c["statut"], c["resultat_verification"], c.get("nom_imprime") or "Aucun (non imprimée)",
                  c.get("nom_fr") or "", c.get("nom_fr_statut") or "", c.get("nom_ja") or "",
                  c["type"] + " " + c["sous_type"], c["niveau"] if c["niveau"] is not None else "",
                  c["atk"] if c["atk"] is not None else "", c["def"] if c["def"] is not None else "", c["preuve"],
                  url_yugipedia(c["yp"]), urls_chapitres(c), url_neuron(c),
                  " ".join(str(i) for i in c.get("edopro", [])), c["version_retenue"], c["decision_jeu"], c["motif"],
                  justif_par_ref.get(c["ref"], "Hors liste"), cat_json["statut_moteur_defaut"]]
        lignes_reg.append(base + autres)
    ecrire_csv(SORTIE_REGISTRE, entetes_orig + extra_cols, lignes_reg)
    ecrire_csv(SORTIE_LISTES, ["Liste", "Zone", "Référence", "Nom français", "Nom manga (EN)", "Nom imprimé",
                               "Type", "Niveau", "ATK", "DEF", "Quantité proposée", "Minimum prouvé",
                               "Places choisies", "Statut", "Justification"], lignes_listes)
    dire("3. Exports")
    dire(f"  {SORTIE_REGISTRE.relative_to(RACINE)} : {len(lignes_reg)} lignes, {len(entetes_orig) + len(extra_cols)} colonnes")
    dire(f"  {SORTIE_LISTES.relative_to(RACINE)} : {len(lignes_listes)} lignes")
    for chemin in (SORTIE_REGISTRE, SORTIE_LISTES):
        brut = chemin.read_bytes()
        ok = brut.startswith(b"\xef\xbb\xbf") and b"\r\n" in brut and b"\n" not in brut.replace(b"\r\n", b"")
        dire(f"  Format {chemin.name} : BOM UTF-8 + CRLF {'OK' if ok else 'NON CONFORME'}")
        if not ok:
            echec(f"format de {chemin.name}")
        relu = list(csv.reader(open(chemin, encoding="utf-8-sig", newline=""), delimiter=";"))
        largeurs = {len(r) for r in relu}
        if len(largeurs) != 1:
            echec(f"{chemin.name} : nombre de colonnes irrégulier {largeurs}")
    dire()
    dire("RÉSULTAT : " + ("SUCCÈS, aucune erreur" if not erreurs else f"{len(erreurs)} ERREUR(S)"))
    SORTIE_RAPPORT.write_text(rapport.getvalue(), encoding="utf-8")
    return 1 if erreurs else 0


if __name__ == "__main__":
    sys.exit(main())
