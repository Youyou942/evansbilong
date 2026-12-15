# Castles Made of Sand

Jeu de rôle textuel et systémique, fan-game non commercial de *JoJo's Bizarre Adventure* (Partie 5),
situé à Naples en mars 2002, après *Purple Haze Feedback*. Aucun visuel : seulement des actions,
leurs conséquences, et ce que la ville en retient. *JoJo's Bizarre Adventure* appartient à
Hirohiko Araki et à Shueisha ; ce projet n'est affilié à personne.

Tu es une recrue de Passione. En 90 jours, tu montes en grade, tu montes ta bande, tu prends des
commerces. Tes actes laissent des traces (rumeurs, témoins, réputation) ; si le Don te juge
dangereux, il envoie Fugo. La conception complète est dans [BIBLE.md](BIBLE.md).

## Jouer

- Dans le navigateur : la page construite (`dist/index.html`), publiée comme artefact.
- Dans le terminal : `node tools/play.ts [graine]` (chiffre = action, `c` carnet, `s`/`l` sauver/charger, `q` quitter).

## Développer

Node 22 ou plus récent (exécute le TypeScript directement).

```sh
npm install          # esbuild, pour la page
npm test             # tests du moteur, du contenu, et des bots
npm run check        # vérification des types (tsc)
npm run bots         # rapport d'équilibrage : 5 styles de joueurs × 20 parties
npm run build        # dist/index.html : une seule page, sans ressource externe
```

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/engine` | Moteur déterministe : état, temps, réputation, actes et rumeurs, scènes et combats, bande, économie, le Don et Fugo, fins. |
| `src/content` | Contenu : quartiers, personnages, commerces, recrues, Stands, missions, événements, sujets de conversation. |
| `src/ui` | La page : texte et boutons, carnet, sauvegardes (navigateur, code à copier, espace privé en ligne). |
| `src/sim` | Bots joueurs et invariants, utilisés par les tests et le rapport d'équilibrage. |

Règles du moteur : tout le hasard passe par `gs.rng` (jamais `Math.random`), l'état est du JSON pur
(la sauvegarde est `JSON.stringify`), une même graine et les mêmes actions donnent la même partie.
