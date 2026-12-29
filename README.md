# À petit feu

Un jeu de cartes sensuel et audacieux pour deux adultes, sur un seul téléphone : confidences, caresses, ordres, interdits et défis, suggérés plutôt que décrits. Réservé aux 18 ans et plus.

HTML, CSS et JavaScript sans dépendance ni étape de construction. Pour l'essayer sur un ordinateur :
`python3 -m http.server`, puis ouvrir `http://localhost:8000` (le double-clic sur `index.html` ne suffit pas, à cause du chargement des cartes).

- `data/cartes.json` : 216 cartes et 56 surprises, en cinq niveaux. Une ligne par carte.
- `js/jeu.js` : le déroulement de la partie. `js/dessins.js` : les pochettes d'allumettes.
- `css/jeu.css` : l'apparence. `assets/fonts/` : polices et licences.

## Ajouter une carte

Copier une ligne de `cartes` et lui donner un `id` nouveau. Champs :

- `niveau` : 1 Étincelle, 2 Braise, 3 Flamme, 4 Flamme bleue, 5 Brasier.
- `type` : `geste`, `confidence`, `duo`, `choix` (avec deux propositions dans `choix`), `des` ou `suite` (trois `etapes`, chacune avec son texte et sa durée en secondes).
- `texte` : `{toi}` est remplacé par le prénom du partenaire. Éviter les accords au masculin ou au féminin, pour que la carte convienne à tous les couples.
- `duree` (facultatif) : minuteur, en secondes.
- `themes` (facultatif) : thèmes du questionnaire secret. Si l'un des deux répond « Pas ce soir », la carte ne sort pas. Toute carte où l'on retire un vêtement porte `tenue`, toute carte où l'on obéit porte `ordres`.

Le mode « Rien que du brûlant » ne tire que les niveaux 4 et 5 (`BRULANT` dans `js/jeu.js`).

## Vos propres cartes

Depuis l'accueil, le couple peut écrire jusqu'à 60 cartes (`@` y remplace le prénom de l'autre). Elles sortent plus tôt que les autres.
Elles restent dans le `localStorage` du téléphone et ne passent pas par le questionnaire secret.

## Vie privée

Les prénoms, les réponses et la partie restent dans l'onglet (`sessionStorage`) et disparaissent à sa fermeture.
Seuls le pense-bête d'une surprise, si on le demande, et les cartes écrites par le couple sont gardés sur le téléphone. Rien n'est envoyé sur Internet.
