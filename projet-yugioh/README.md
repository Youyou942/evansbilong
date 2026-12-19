# projet-yugioh

Recherche et prototype d'un jeu de duel original inspiré de Yu-Gi-Oh!, centré sur les écarts entre manga, anime et cartes imprimées. Projet d'Evans.

**Commencer par [`ETAT_DU_PROJET.md`](ETAT_DU_PROJET.md)** : version, décisions, décisions en attente, tests, prochain prompt.

| Dossier | Contenu |
|---|---|
| `reference/` | Documents fournis par Evans (ne pas modifier) ; `PORTRAITS_INDEX.md` : codes et sources du carnet visuel, sans images |
| `donnees/` | Sources uniques : catalogue de recherche et listes (JSON) |
| `recherche/` | Dossiers Kiryu et Crow, comportements du moteur, jeux existants, sources, exports CSV générés |
| `jeu/` | **Prototype jouable** : moteur, bot local, interface (Duel rapide, Tests, Cartes, Règles), essais automatiques. Voir `jeu/REGLES.md` et `jeu/RAPPORT_CARTES.md` |
| `outils/` | `verifier_listes.py` (vérifie les listes, régénère les CSV) et `spec_etat_zero.py` (tests des règles de défaite) |

```
cd projet-yugioh
python3 outils/verifier_listes.py
python3 outils/spec_etat_zero.py

cd jeu
node --test tests/*.test.js        # essais par carte, T1 à T3, règles générales
node outils/rapport.js             # régénère RAPPORT_CARTES.md et moteur/rapport_cartes.js
QUIET=1 node outils/simuler.js 10  # parties bot contre bot dans les 4 sens
python3 -m http.server 8000        # puis ouvrir http://localhost:8000/
```

Les noms et textes de cartes servent à la recherche documentaire. Aucun visuel n'est inclus ni généré. Les fan arts du carnet de portraits ne sont pas redistribués.
