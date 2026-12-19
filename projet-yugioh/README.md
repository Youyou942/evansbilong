# projet-yugioh

Recherche et prototype d'un jeu de duel original inspiré de Yu-Gi-Oh!, centré sur les écarts entre manga, anime et cartes imprimées. Projet d'Evans.

**Commencer par [`ETAT_DU_PROJET.md`](ETAT_DU_PROJET.md)** : version, décisions, décisions en attente, tests, prochain prompt.

| Dossier | Contenu |
|---|---|
| `reference/` | Documents fournis par Evans (ne pas modifier) |
| `donnees/` | Sources uniques : catalogue de recherche et listes (JSON) |
| `recherche/` | Dossiers Kiryu et Crow, comportements du moteur, jeux existants, sources, exports CSV générés |
| `outils/` | `verifier_listes.py` (vérifie les listes, régénère les CSV) et `spec_etat_zero.py` (tests des règles de défaite) |

```
cd projet-yugioh
python3 outils/verifier_listes.py
python3 outils/spec_etat_zero.py
```

Les noms et textes de cartes servent à la recherche documentaire. Aucun visuel n'est inclus ni généré.
