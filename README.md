# À petit feu

Un jeu de cartes tendre et sensuel pour deux adultes, sur un seul téléphone : confidences, massages, baisers et défis, sans contenu explicite. Réservé aux 18 ans et plus.

HTML, CSS et JavaScript sans dépendance ni étape de construction. Pour l'essayer sur un ordinateur :
`python3 -m http.server`, puis ouvrir `http://localhost:8000` (le double-clic sur `index.html` ne suffit pas, à cause du chargement des cartes).

- `data/cartes.json` : 144 cartes et 40 surprises, en quatre niveaux. Une ligne par carte.
- `js/jeu.js` : le déroulement de la partie. `js/dessins.js` : les pochettes d'allumettes.
- `css/jeu.css` : l'apparence. `assets/fonts/` : polices et licences.

## Ajouter une carte

Copier une ligne de `cartes` et lui donner un `id` nouveau. Champs :

- `niveau` : 1 Étincelle, 2 Braise, 3 Flamme, 4 Flamme bleue.
- `type` : `geste`, `confidence`, `duo`, `choix` (avec deux propositions dans `choix`) ou `des`.
- `texte` : `{toi}` est remplacé par le prénom du partenaire. Éviter les accords au masculin ou au féminin, pour que la carte convienne à tous les couples.
- `duree` (facultatif) : minuteur, en secondes.
- `themes` (facultatif) : thèmes du questionnaire secret. Si l'un des deux répond « Pas ce soir », la carte ne sort pas.

## Vie privée

Les prénoms, les réponses et la partie restent dans l'onglet (`sessionStorage`) et disparaissent à sa fermeture.
Seul le pense-bête d'une surprise est gardé sur le téléphone, si on le demande. Rien n'est envoyé sur Internet.
