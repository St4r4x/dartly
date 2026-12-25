# Dartly

Application mobile (iOS et Android) pour progresser aux fléchettes : analyse du lancer par vidéo, exercices, statistiques et programme de la semaine.

<p align="center">
  <img src="docs/captures/aujourdhui.png" width="200" alt="Aujourd’hui : objectif de 45 de moyenne et séance en cours">
  <img src="docs/captures/cricket.png" width="200" alt="Cricket à trois joueurs">
  <img src="docs/captures/finitions.png" width="200" alt="Finitions : trouver le chemin pour 93">
  <img src="docs/captures/progres.png" width="200" alt="Progrès : évolution de la moyenne">
</p>

## Ce que fait l'app

- **Aujourd'hui** : ton objectif (moyenne ou taux de réussite), le chemin parcouru et la prochaine séance. Deux séances sur trois visent l'objectif, les autres ton point faible. Chaque exercice donne une barre à ta portée, calculée sur tes derniers résultats, et ton record à battre. Les séances se font dans l'ordre que tu veux, et un exercice peut être passé. À la fin d'un exercice, l'app enchaîne sur le suivant.
- **Jouer** : un exercice conseillé, 301, 501 et 701 avec sorties conseillées, en solo ou de 2 à 4 joueurs sur le même téléphone, le Cricket (points aux autres, pour soi ou sans points ; ordre libre ou imposé), et onze exercices (doubles, triples, simples) répartis en trois paliers : facile, moyen, difficile. Les **finitions** se travaillent sans fléchettes : l'app donne un reste, tu trouves le chemin jusqu'au double. Une partie ou un exercice interrompu se reprend là où il en était.
- **Lancer** : la posture est détectée sur le téléphone à partir d'une vidéo au ralenti. L'app mesure le coude, l'épaule, la durée du geste et la régularité entre les lancers.
- **Progrès** : l'évolution de la moyenne et des réussites, tes meilleurs numéros et ceux à travailler, tes victoires, et tout l'historique. Les exercices faciles ont leur propre courbe, car leur zone est élargie. Chaque partie s'ouvre pour voir son détail, corriger une volée ou la supprimer.

Les données restent sur le téléphone (SQLite). Il n'y a pas de compte. Depuis « Mon profil », on peut enregistrer une sauvegarde dans un fichier et la restaurer, sans les analyses vidéo : leurs poses ne quittent pas le téléphone.

## Installer sur Android

[Télécharger la dernière version](https://github.com/St4r4x/dartly/releases/latest/download/dartly.apk). Android demande d'autoriser l'installation depuis le navigateur. Ensuite, l'app signale elle-même les nouvelles versions et les installe après confirmation.

## Développer

```bash
npm install
npm run web        # aperçu dans le navigateur, sans l'analyse vidéo
npm run android    # compile et installe l'app (Android Studio requis)
npm run ios        # pareil sur Mac avec Xcode
```

L'analyse vidéo utilise un module natif : elle ne marche pas dans Expo Go. Sans Mac, l'app iOS se compile dans le cloud avec `npx eas-cli@latest build --profile development --platform ios` (compte Expo et compte développeur Apple nécessaires).

### Coach IA (facultatif)

Un petit serveur garde la clé de l'API Claude hors de l'app. Il ne reçoit que des mesures : jamais de vidéo, d'image ni de pose.

```bash
cp server/.env.example server/.env   # clé, modèle et jeton
cp .env.example .env                 # adresse du serveur et même jeton
npm run server
```

Le jeton de l'app peut être extrait par quelqu'un qui possède l'app. Le serveur plafonne donc les demandes à 60 par heure. Avant une publication sur les stores, il faudra de vrais comptes.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/domain` | Toute la logique, en TypeScript pur et testée : scores, exercices, analyse du lancer, programme |
| `src/app` | Les écrans (expo-router) |
| `src/components` | Les composants d'interface |
| `src/storage` | La base SQLite et ses migrations |
| `src/services` | Le choix et l'analyse d'une vidéo, l'appel au coach, les fichiers, les mises à jour |
| `modules/pose-detector` | La détection de la posture : Apple Vision sur iOS, ML Kit sur Android |
| `modules/document-creator` | Le choix de l'endroit où enregistrer un fichier, sur Android |
| `server` | Le serveur du coach IA |

## Difficulté des exercices

- **Paliers** : au palier facile, la zone qui compte est plus large que la zone visée (`counts` dans `src/domain/darts/drills.ts`). Ces exercices entraînent, mais n'entrent pas dans les taux de réussite.
- **Changement de palier** (`src/domain/coaching/steps.ts`) : le niveau déclaré fixe le départ, puis les quatre derniers exercices de chaque compétence décident. Les séances pas encore commencées s'adaptent aussitôt.
- **Barre** (`src/domain/coaching/aims.ts`) : le nombre de touches qu'un joueur dans sa forme habituelle atteint deux fois sur trois.

## Finitions

La logique est dans `src/domain/darts/checkout-quiz.ts`.

- **Réponse** : tout chemin valable en trois fléchettes au plus est accepté. L'app montre ensuite celui de `suggestCheckout`.
- **Répétition** : une sortie ratée revient une fois dans la série, puis le lendemain, ou dès la série suivante si elle est encore ratée. Une sortie trouvée revient de plus en plus tard, jusqu'à 30 jours.
- **Base** : une ligne par sortie déjà demandée (`checkout_reviews`). Ces séries ne comptent pas dans l'historique ni dans le programme, car aucune fléchette n'est lancée.

## Interface

L'interface reprend la cible : ses couleurs, ses zones et ses fléchettes.

- **Couleurs** (`src/constants/theme.ts`) : chaque écran a un ton, passé à `Screen` : vert, rouge, noir ou sisal. Le jaune montre toujours ce qu'il faut viser : la zone, l'objectif ou l'action suivante. Il n'y a donc qu'un bouton jaune par écran.
- **Cible** (`src/components/board`) : une touche ou une fléchette prend la couleur de sa zone avec `zoneColors`.
- **Effets** (`src/components/effects`) : une grosse volée, une volée annulée ou une victoire a droit à une annonce, le reste reste discret. Aucun effet ne retarde la saisie, et les mouvements disparaissent quand le téléphone réduit les animations (`useReducedMotion`, `useDuration`).

## Vérifier

```bash
npm test
npm run typecheck
npm run lint
```

La CI relance ces trois commandes sur chaque PR. Si tout passe, la PR est fusionnée dans `main` automatiquement, en un seul commit. Pour la garder ouverte, crée-la en brouillon.

## Publier

Quand une fusion change l'app, `.github/workflows/release.yml` la compile, la signe et la publie dans les [versions du dépôt](https://github.com/St4r4x/dartly/releases). Il n'y a rien d'autre à faire : `UpdateCard` propose la nouvelle version sur l'écran d'accueil. Le titre de la PR devient la ligne de nouveautés affichée dans l'app.

La clé de signature est dans deux secrets du dépôt, `ANDROID_KEYSTORE` (fichier en base64) et `ANDROID_KEYSTORE_PASSWORD`. Sans eux, l'app est compilée mais pas publiée. **Garde une copie de la clé** : Android refuse une mise à jour signée autrement, et il faudrait alors désinstaller l'app.

## Limites connues

- **Seuils à recaler** : les repères de `src/domain/throw/findings.ts` sont des valeurs de départ. Ceux des exercices (`TARGET_RATES` et `STEP_RATES`, dans `src/domain/coaching`) viennent de lancers simulés, pas de vrais joueurs.
- **Lâcher estimé** : il est placé au pic de vitesse du poignet. Les doigts et la fléchette ne sont pas suivis.
- **Cadence** : sous 100 images par seconde, les durées ne sont pas fiables. L'app prévient.
- **Analyse vidéo jamais essayée sur un téléphone** : l'app tourne sur Android, mais sans essai de la détection de posture sur une vraie vidéo. La partie iOS n'a pas encore été compilée.
