# Dartly

Application pour progresser aux fléchettes : exercices, parties, statistiques, programme de la semaine et, sur Android, analyse du lancer par vidéo. Sur iPhone, elle s'installe depuis le navigateur. En français et en anglais.

**[Installer sur Android](#android)** · **[Installer sur iPhone](#iphone)** · **[Install it (English)](#in-english)**

<p align="center">
  <img src="docs/captures/aujourdhui.png" width="200" alt="Aujourd’hui : objectif de 45 de moyenne et séance en cours">
  <img src="docs/captures/cricket.png" width="200" alt="Cricket à trois joueurs">
  <img src="docs/captures/finitions.png" width="200" alt="Finitions : trouver le chemin pour 93">
  <img src="docs/captures/progres.png" width="200" alt="Progrès : évolution de la moyenne">
</p>

## Installer l'app

Dartly est gratuite et ne demande pas de compte. Elle n'est ni sur le Play Store ni sur l'App Store : elle s'installe depuis cette page.

### Android

Il faut Android 7 ou une version plus récente.

1. Sur le téléphone, [télécharger `dartly.apk`](https://github.com/St4r4x/dartly/releases/latest/download/dartly.apk). Si le navigateur prévient que ce type de fichier peut être dangereux, choisir de le télécharger quand même.
2. Ouvrir le fichier, depuis la notification du téléchargement ou le dossier « Téléchargements ».
3. La première fois, Android refuse les apps qui ne viennent pas du Play Store : toucher « Paramètres », autoriser cette source, puis revenir en arrière.
4. Toucher « Installer ». Si Play Protect affiche un avertissement, c'est parce qu'il ne connaît pas l'app : ouvrir les détails, puis installer quand même.

**Mises à jour** : l'app signale elle-même une nouvelle version sur l'écran « Aujourd'hui ». Il suffit de toucher « Installer » et de confirmer. Les résultats sont gardés.

### iPhone

1. Ouvrir **<https://st4r4x.github.io/dartly/>** dans Safari.
2. Toucher le bouton Partager. Sur les iPhone récents, il est dans le menu « ••• ».
3. Choisir « Sur l'écran d'accueil », puis « Ajouter ».
4. Ouvrir Dartly avec sa nouvelle icône, et seulement comme ça : les résultats entrés dans Safari ne passent pas dans l'app installée.

L'app marche ensuite sans réseau. L'analyse du lancer par vidéo n'existe que sur Android.

**Mises à jour** : il n'y a rien à faire. Une nouvelle version se télécharge pendant l'utilisation et sert à l'ouverture suivante.

### Ordinateur

La même adresse, <https://st4r4x.github.io/dartly/>, marche dans un navigateur récent.

### Garder ses résultats

Ils sont seulement sur le téléphone : supprimer l'app les efface, et iOS peut faire de même avec un site peu utilisé. « Mon profil », puis « Sauvegarde », les enregistre dans un fichier. Ce fichier sert aussi à changer de téléphone, même d'Android à iPhone.

### In English

The app follows your phone's language, English or French. You can change it in “My profile”.

- **Android**: [download `dartly.apk`](https://github.com/St4r4x/dartly/releases/latest/download/dartly.apk), open it, allow installs from this source when Android asks, then tap “Install”. The app tells you when a new version is out.
- **iPhone**: open <https://st4r4x.github.io/dartly/> in Safari, tap Share (in the “•••” menu on recent iPhones), then “Add to Home Screen”. Always open Dartly from its icon: results typed in Safari do not move to the installed app. Video analysis is Android only.

## Ce que fait l'app

- **Aujourd'hui** : ton objectif (moyenne ou taux de réussite), le chemin parcouru et la prochaine séance. Deux séances sur trois visent l'objectif, les autres ton point faible. Chaque exercice donne une barre à ta portée, calculée sur tes derniers résultats, et ton record à battre. Les séances se font dans l'ordre que tu veux, et un exercice peut être passé. À la fin d'un exercice, l'app enchaîne sur le suivant.
- **Jouer** : un exercice conseillé, 301, 501 et 701 avec sorties conseillées, en solo ou de 2 à 8 joueurs sur le même téléphone, chacun pour soi ou en équipes, le Cricket (points aux autres, pour soi ou sans points ; ordre libre ou imposé), et onze exercices (doubles, triples, simples) répartis en trois paliers : facile, moyen, difficile. Les **finitions** se travaillent sans fléchettes : l'app donne un reste, tu trouves le chemin jusqu'au double. Une partie ou un exercice interrompu se reprend là où il en était.
- **Lancer** : la posture est détectée sur le téléphone à partir d'une vidéo au ralenti. L'app mesure le coude, l'épaule, la durée du geste et la régularité entre les lancers.
- **Progrès** : l'évolution de la moyenne et des réussites, tes meilleurs numéros et ceux à travailler, tes victoires, et tout l'historique. Les exercices faciles ont leur propre courbe, car leur zone est élargie. Chaque partie s'ouvre pour voir son détail, corriger une volée ou la supprimer.

L'app suit la langue du téléphone, le français ou l'anglais. On peut en changer dans « Mon profil ».

Les données restent sur le téléphone (SQLite). Il n'y a pas de compte. Depuis « Mon profil », on peut enregistrer une sauvegarde dans un fichier et la restaurer, sans les analyses vidéo : leurs poses ne quittent pas le téléphone.

## Développer

```bash
npm install
npm run web        # aperçu dans le navigateur, sans l'analyse vidéo
npm run build:web  # construit le site dans dist/, avec le mode hors ligne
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
| `src/domain/i18n` | Tous les textes de l'app, en français et en anglais |
| `src/app` | Les écrans (expo-router) |
| `src/components` | Les composants d'interface |
| `src/storage` | La base SQLite et ses migrations |
| `src/services` | Le choix et l'analyse d'une vidéo, l'appel au coach, les fichiers, les mises à jour |
| `modules/pose-detector` | La détection de la posture : Apple Vision sur iOS, ML Kit sur Android |
| `modules/document-creator` | Le choix de l'endroit où enregistrer un fichier, sur Android |
| `public`, `scripts` | La page du site, ses icônes, et de quoi le construire pour marcher hors ligne |
| `server` | Le serveur du coach IA |

## Langues

`src/domain/i18n/fr.ts` contient tous les textes. `en.ts` doit avoir les mêmes entrées, sinon la vérification des types échoue. Un écran les lit avec `useTexts()`, une fonction de `src/domain` les reçoit en paramètre. Rien de ce qui est enregistré ne contient de texte : une donnée s'affiche dans la langue du moment. Seules exceptions : les avis du coach, les prénoms et les nouveautés des versions, qui viennent du titre des PR et ne s'affichent qu'en français.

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

De la même façon, `.github/workflows/web.yml` met en ligne la version web sur GitHub Pages. Les réglages du dépôt doivent avoir, dans Pages, la source « GitHub Actions ». Tous les fichiers du site sont gardés par le navigateur (`scripts/service-worker.js`) : une nouvelle version se télécharge en arrière-plan et remplace l'ancienne d'un bloc à l'ouverture suivante, jamais au milieu d'une partie.

La clé de signature est dans deux secrets du dépôt, `ANDROID_KEYSTORE` (fichier en base64) et `ANDROID_KEYSTORE_PASSWORD`. Sans eux, l'app est compilée mais pas publiée. **Garde une copie de la clé** : Android refuse une mise à jour signée autrement, et il faudrait alors désinstaller l'app.

## Limites connues

- **Seuils à recaler** : les repères de `src/domain/throw/findings.ts` sont des valeurs de départ. Ceux des exercices (`TARGET_RATES` et `STEP_RATES`, dans `src/domain/coaching`) viennent de lancers simulés, pas de vrais joueurs.
- **Lâcher estimé** : il est placé au pic de vitesse du poignet. Les doigts et la fléchette ne sont pas suivis.
- **Cadence** : sous 100 images par seconde, les durées ne sont pas fiables. L'app prévient.
- **Analyse vidéo jamais essayée sur un téléphone** : l'app tourne sur Android, mais sans essai de la détection de posture sur une vraie vidéo. L'app iOS native n'a pas encore été compilée.
- **Un seul onglet** : sur le web, la base ne s'ouvre que dans un onglet à la fois. L'app le dit.
