# Dartly

Application mobile (iOS et Android) pour progresser aux fléchettes : analyse du lancer par vidéo, exercices, statistiques et programme de la semaine.

## Ce que fait l'app

- **Aujourd'hui** : ton objectif (moyenne ou taux de réussite), le chemin parcouru et la prochaine séance. Deux séances sur trois visent l'objectif, les autres ton point faible. Chaque exercice donne une barre à battre, calculée sur tes derniers résultats.
- **Jouer** : 301, 501 et 701 avec sorties conseillées, en solo ou de 2 à 4 joueurs sur le même téléphone, le Cricket (points aux autres, pour soi ou sans points ; ordre libre ou imposé), et sept exercices (doubles, triples, simples). Une partie à plusieurs interrompue se reprend là où elle en était.
- **Lancer** : la posture est détectée sur le téléphone à partir d'une vidéo au ralenti. L'app mesure le coude, l'épaule, la durée du geste et la régularité entre les lancers.
- **Progrès** : l'évolution de la moyenne et des réussites, et l'historique.

Les données restent sur le téléphone (SQLite). Il n'y a pas de compte.

## Démarrer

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
| `src/services` | Le choix et l'analyse d'une vidéo, l'appel au coach |
| `modules/pose-detector` | Le module natif : Apple Vision sur iOS, ML Kit sur Android |
| `server` | Le serveur du coach IA |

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

## Limites connues

- **Seuils à recaler** : les repères de `src/domain/throw/findings.ts` et `TARGET_RATES` dans `src/domain/coaching/level.ts` sont des valeurs de départ, pas des normes validées.
- **Lâcher estimé** : il est placé au pic de vitesse du poignet. Les doigts et la fléchette ne sont pas suivis.
- **Cadence** : sous 100 images par seconde, les durées ne sont pas fiables. L'app prévient.
- **Analyse vidéo jamais essayée sur un téléphone** : l'app tourne sur Android, mais sans essai de la détection de posture sur une vraie vidéo. La partie iOS n'a pas encore été compilée.
