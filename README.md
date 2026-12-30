# Les échos de nos cœurs — Dual N-Back

Dans l'univers de [Lovedoku](https://github.com/vfarcy/Lovedoku), B. et V. feuillettent le carnet de leurs rendez-vous secrets. Ce jeu de mémoire invite à retrouver les positions et les lettres qui reviennent au fil de leurs souvenirs.

Le jeu s'exécute dans le navigateur, sans compte ni serveur applicatif.

## Démarrer

Récupérez le projet complet, puis ouvrez [index.html](index.html) dans un navigateur moderne avec JavaScript activé. Conservez les fichiers CSS et JavaScript à côté de la page : ils sont nécessaires au fonctionnement du jeu. Aucune installation ni compilation n'est nécessaire pour jouer.

La page utilise les polices Cormorant Garamond et Inter, chargées depuis Google Fonts : une connexion Internet permet de les afficher, mais des polices de remplacement sont prévues. La prononciation des lettres dépend de la synthèse vocale du navigateur ; les lettres sont également affichées à l'écran.

## But du jeu

À chaque tour, une case d'une grille de 3 × 3 s'éclaire brièvement et une lettre est affichée et prononcée. Le but est de reconnaître, **séparément**, les positions et les lettres identiques à celles d'il y a **N tours**.

Par exemple, en 2-Back, le troisième tour est comparé au premier, puis le quatrième au deuxième. Une position et une lettre peuvent correspondre au même tour.

## Déroulement d'une partie

1. Choisissez un niveau de **1-Back à 4-Back** et un rythme : doux (3,2 s), normal (2,6 s) ou rapide (2 s) entre les tours. Par défaut, le jeu utilise 2-Back au rythme normal.
2. Cliquez sur **Ouvrir le carnet**. Une partie complète comporte 20 tours.
3. Mémorisez les N premiers tours : aucune comparaison n'est encore possible et les réponses sont ignorées.
4. Dès le tour N + 1, comparez la position et la lettre à celles d'il y a N tours. Signalez chaque correspondance avant le tour suivant. S'il n'y en a pas, ne faites rien.
5. Après le dernier tour, consultez le bilan. Pour arrêter plus tôt, cliquez sur **Refermer le carnet** : aucun bilan n'est affiché et la prochaine ouverture commence une nouvelle partie.

Le niveau et le rythme ne peuvent pas être modifiés pendant une partie. Un guide illustré est également disponible dans la page.

### Exemple en 2-Back

| Tour | Position | Lettre | Réponse |
| --- | --- | --- | --- |
| 1 | Haut gauche | B | Aucune : mémorisation |
| 2 | Centre | V | Aucune : mémorisation |
| 3 | Haut gauche | V | Position : identique au tour 1 |
| 4 | Bas droite | V | Son : lettre identique au tour 2 |

## Commandes

| Action | Clavier | Bouton |
| --- | --- | --- |
| Signaler une position identique | `A` | **Position** |
| Signaler une lettre identique | `L` | **Son** |

Si les deux correspondent, utilisez les deux commandes. Seule la première réponse de chaque type est prise en compte à chaque tour. Le bouton devient vert pour une réponse correcte et rouge pour une fausse alerte.

## Score et bilan

- Chaque correspondance correctement signalée rapporte **1 point**. Deux correspondances signalées au même tour rapportent donc 2 points.
- Une correspondance non signalée est **manquée** ; une réponse sans correspondance est une **fausse alerte**. Ni l'une ni l'autre ne retire de point.
- Ne pas répondre lorsqu'il n'y a pas de correspondance ne compte pas comme erreur.

Le compteur **Retrouvailles** additionne les points pour la position et le son. En 2-Back, il y a 18 tours comparables : le maximum théorique est de 36 points, si les deux types correspondent à chaque tour comparable.

En fin de partie, le bilan présente séparément les résultats de position et de son :

```text
pourcentage = correspondances retrouvées / (retrouvées + manquées) × 100
```

Le pourcentage est arrondi à l'entier. Par exemple, **75 % (3/4, 1 err.)** signifie trois correspondances retrouvées sur quatre, une manquée et une fausse alerte. Les fausses alertes sont affichées séparément : elles ne diminuent ni le score ni le pourcentage. Si une catégorie ne contient aucune correspondance, son pourcentage est fixé à 100 %, même en cas de fausse alerte.

Le message final présente la moyenne des deux pourcentages, arrondie à l'entier.

## Publication GitHub Pages

Le workflow [Déployer le jeu](.github/workflows/deploy.yml) se déclenche à chaque push sur `main`. Il exécute les tests avec Node.js 22, prépare `index.html` et ses fichiers CSS et JavaScript, puis les déploie sur GitHub Pages si les étapes précédentes réussissent.
Un nouveau lancement annule l'exécution précédente du même groupe afin de privilégier la version la plus récente.

Par exemple, pour envoyer les fichiers du jeu :

```sh
git add index.html styles.css game.js services.js app.js
git commit -m "Mettre à jour le jeu"
git push origin main
```

Ajoutez également les autres fichiers modifiés, comme les tests ou le workflow, si nécessaire. Dans les paramètres **Pages** du dépôt, la source doit être réglée sur **GitHub Actions**. Le suivi est disponible dans l'onglet **Actions**, sous « Déployer le jeu » ; le workflow peut aussi y être lancé manuellement.

Après un déploiement réussi, le jeu est accessible à l'adresse <https://vfarcy.github.io/DualNBack/>. Si le workflow est en attente ou échoue, consultez son état dans **Actions** : le site ne sera pas mis à jour tant que le déploiement n'aura pas réussi. Les modifications sur une autre branche ne sont pas publiées tant qu'elles ne sont pas intégrées à `main`.

Le pied de page indique la date et l'heure du build en heure de Paris. Elles sont ajoutées au fichier publié par le workflow ; lors d'une ouverture directe du fichier local, la date du build n'est pas disponible.

## Tests

Avec Node.js 18 ou une version ultérieure, exécutez `node --test` à la racine du projet. Aucune installation de dépendances n'est nécessaire : les tests utilisent les modules intégrés à Node.js.

Ils vérifient notamment le redémarrage rapide, le décompte des réponses et des erreurs, les quatre niveaux et le bilan sans correspondance. Les interactions sont testées avec une interface simulée, sans moteur de navigateur ; le workflow les exécute avant chaque déploiement.

## Structure

- [index.html](index.html) et [styles.css](styles.css) : interface, guide et présentation.
- [game.js](game.js) : règles, déroulement des tours et calcul du bilan.
- [services.js](services.js) : temporisation et synthèse vocale.
- [app.js](app.js) : coordination entre le jeu et l'interface.
- [tests/game.test.js](tests/game.test.js) : tests des règles et des interactions.
- [.github/workflows/deploy.yml](.github/workflows/deploy.yml) : déploiement automatique sur GitHub Pages.
- [README.md](README.md) : présentation et règles.
