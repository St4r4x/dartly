import type { Metric } from '../darts/sessions';
import { type Dart, dartLabel } from '../darts/scoring';

const decimal = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',');
const percent = (rate: number) => `${Math.round(rate * 100)} %`;
/** Au singulier jusqu'à 2 exclu : « 0 touche », « 1,5 touche ». */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${Math.abs(n) >= 2 ? many : one}`;
const darts = (n: number) => count(n, 'fléchette');

/** « Léa », « Léa et Sam », « Léa, Sam et Alex ». */
const list = (names: readonly string[], link = 'et') =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${link} ${names[names.length - 1]}`;

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const shortDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
};

const skills = { singles: 'Simples', doubles: 'Doubles', triples: 'Triples' };
const steps = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
type Skill = keyof typeof skills;
type Step = keyof typeof steps;

const averageOf = (value: string) => `${value} de moyenne`;

type FindingText = readonly [title: string, detail: (value: number) => string];
type FindingTexts = Record<
  'elbow' | 'body' | 'follow-through' | 'consistency',
  Record<'good' | 'watch' | 'fix', FindingText>
>;

/** Constats sur le lancer : un titre, puis une explication d'après la valeur mesurée. */
const findings: FindingTexts = {
  elbow: {
    good: ['Coude stable', (v: number) => `Il ne bouge que de ${v} % de l’avant-bras avant le lâcher.`],
    watch: ['Coude un peu mobile', (v: number) => `Il se déplace de ${v} % de l’avant-bras avant le lâcher.`],
    fix: [
      'Coude qui part vers l’avant',
      (v: number) => `Il se déplace de ${v} % de l’avant-bras avant le lâcher. Garde-le comme un pivot fixe.`,
    ],
  },
  body: {
    good: ['Corps immobile', (v: number) => `L’épaule bouge de ${v} % de l’avant-bras seulement.`],
    watch: ['Léger balancement', (v: number) => `L’épaule bouge de ${v} % de l’avant-bras pendant le geste.`],
    fix: [
      'Corps qui accompagne le lancer',
      (v: number) =>
        `L’épaule bouge de ${v} % de l’avant-bras. Ancre ton pied avant et laisse travailler le bras seul.`,
    ],
  },
  'follow-through': {
    good: ['Geste terminé', (v: number) => `Le bras finit presque tendu, à ${v}°.`],
    watch: ['Fin de geste un peu courte', (v: number) => `Le bras s’arrête à ${v}°. Vise 155° ou plus.`],
    fix: ['Geste coupé', (v: number) => `Le bras s’arrête à ${v}°. Laisse la main finir sa course vers la cible.`],
  },
  consistency: {
    good: ['Lancers réguliers', (v: number) => `Ton angle de lâcher varie de ${decimal(v)}° d’un lancer à l’autre.`],
    watch: [
      'Régularité moyenne',
      (v: number) => `Ton angle de lâcher varie de ${decimal(v)}° d’un lancer à l’autre.`,
    ],
    fix: [
      'Lancers irréguliers',
      (v: number) =>
        `Ton angle de lâcher varie de ${decimal(v)}° d’un lancer à l’autre. Ralentis et refais le même armé.`,
    ],
  },
};

/** Tous les textes de l'app. `en.ts` doit avoir exactement les mêmes entrées. */
export const fr = {
  // Nombres et dates, en heure locale.
  decimal,
  percent,
  list,
  /** « 24 déc. » */
  shortDate,
  /** « 24 déc. à 18 h 05 » */
  dateTime: (iso: string) => {
    const date = new Date(iso);
    return `${shortDate(iso)} à ${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
  },
  minutes: (n: number) => `${n} min`,
  outOf: (part: number, total: number) => `${part} sur ${total}`,
  average: averageOf,

  // Vocabulaire des fléchettes.
  darts,
  points: (n: number) => count(n, 'point'),
  hits: (n: number) => count(n, 'touche'),
  marks: (n: number) => count(n, 'touche'),
  legs: (n: number) => count(n, 'manche'),
  /** Moyenne du Cricket : « 1,5 touche », « 2,3 touches ». */
  marksAverage: (value: number) => `${decimal(value)} ${value >= 2 ? 'touches' : 'touche'}`,
  dart: (dart: Dart) => (dart.segment === 0 ? 'Raté' : dartLabel(dart)),
  skills,
  steps,
  levels: { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Confirmé' },
  bust: 'volée annulée',

  // Libellés communs.
  hitRate: 'Réussite',
  hitsLabel: 'Touchées',
  averageLabel: 'Moyenne',
  dartsLabel: 'Fléchettes',
  pointsLabel: 'Points',
  undo: 'Annuler',
  retry: 'Réessayer',
  resume: 'Reprendre',
  drill: 'Exercice',
  measure: 'Mesure',
  notSaved: 'Enregistrement impossible',
  done: 'Fait',
  toDo: 'À faire',

  screens: {
    back: 'Retour',
    today: 'Aujourd’hui',
    play: 'Jouer',
    throw: 'Lancer',
    progress: 'Progrès',
    game: 'Partie',
    match: 'Partie à plusieurs',
    checkouts: 'Finitions',
    analysis: 'Analyse du lancer',
    goal: 'Mon objectif',
    profile: 'Mon profil',
  },

  drills: {
    'around-20': {
      name: 'Autour du 20',
      tagline: 'Le 20 et ses deux voisins',
      howTo:
        'Huit volées en visant le 20. Le 5 et le 1, juste à côté, comptent aussi. Cherche à grouper tes trois fléchettes.',
    },
    'half-clock': {
      name: 'Petite horloge',
      tagline: 'Dix numéros, voisins compris',
      howTo: 'Le tour de la cible, un numéro sur deux. Les deux voisins comptent aussi. Idéal pour s’échauffer.',
    },
    's20-series': {
      name: 'Série au 20',
      tagline: '10 volées sur le même numéro',
      howTo:
        'Dix volées sur le 20. Tout le numéro compte. Trois fléchettes dans le 20 valent déjà 60 points : c’est la base d’une bonne moyenne.',
    },
    clock: {
      name: 'Tour de l’horloge',
      tagline: 'Tous les numéros, de 1 à 20',
      howTo: 'Trois fléchettes par numéro. Tout le numéro compte : simple, double ou triple. Idéal pour s’échauffer.',
    },
    'near-doubles': {
      name: 'Approche des doubles',
      tagline: 'Tout le numéro compte',
      howTo:
        'Deux volées sur chacun des quatre doubles les plus utiles pour finir une partie. Vise bien le double, mais tout le numéro compte.',
    },
    'finishing-doubles': {
      name: 'Doubles de sortie',
      tagline: 'D20, D16, D10, D8',
      howTo: 'Trois volées de suite sur chacun des quatre doubles les plus utiles pour finir une partie.',
    },
    'doubles-tour': {
      name: 'Tour des doubles',
      tagline: 'Chaque double, puis le bull',
      howTo: 'Trois fléchettes sur chaque double, de 1 à 20, puis trois sur le bull rouge.',
    },
    'bobs-27': {
      name: 'Bob’s 27',
      tagline: 'Les doubles sous pression',
      howTo:
        'Tu pars avec 27 points. Chaque double touché rapporte sa valeur. Si tu rates les trois, tu la perds. À zéro ou moins, c’est fini.',
    },
    'near-triples': {
      name: 'Approche des triples',
      tagline: 'Tout le numéro compte',
      howTo:
        'Une volée sur le triple 20, le triple 19 puis le triple 18, trois fois de suite. Vise bien le triple, mais tout le numéro compte.',
    },
    't20-series': {
      name: 'Série au triple 20',
      tagline: '10 volées au même endroit',
      howTo: 'Dix volées sur le triple 20. Cherche le même geste à chaque fléchette plutôt que la puissance.',
    },
    'triples-switch': {
      name: 'Changement de triple',
      tagline: 'T20, T19, T18 en alternance',
      howTo: 'Une volée sur chaque triple, à tour de rôle, cinq fois de suite. Prends le temps de te réaligner.',
    },
  },

  plan: {
    session: (n: number) => `Séance ${n}`,
    sessionOn: (n: number, skill: Skill) => `Séance ${n} : ${skills[skill].toLowerCase()}`,
    film: 'Filmer 3 lancers',
    game: 'Une partie de 501',
    skipped: 'Passé',
    firstMeasure: 'Première mesure',
    aim: (aim: string) => `Objectif : ${aim}`,
    resultAndAim: (result: string, aim: number) => `${result}, objectif ${aim}`,
    reason: {
      goal: (skill: Skill) => `Tes séances travaillent d’abord les ${skills[skill].toLowerCase()}.`,
      average: (skill: Skill) =>
        `Tes séances travaillent d’abord les ${skills[skill].toLowerCase()}, ce qui fait le plus monter ta moyenne.`,
      unknown: (missing: readonly Skill[]) =>
        `Semaine de repérage : il me manque encore des mesures (${missing.map((s) => skills[s].toLowerCase()).join(', ')}).`,
      reached: (skill: Skill, rate: number, target: number) =>
        `Tous tes objectifs sont atteints. ${skills[skill]} reste la plus petite marge : ${percent(rate)} pour ${percent(target)} visés.`,
      weakest: (skill: Skill, rate: number, target: number) =>
        `Priorité aux ${skills[skill].toLowerCase()} : ${percent(rate)} de réussite pour ${percent(target)} visés.`,
    },
    step: (skill: Skill, step: Step) => `${skills[skill]}, palier ${steps[step].toLowerCase()}`,
    nextStep: (rate: number, onEasyDrills: boolean) =>
      ` : à ${percent(rate)} de réussite${onEasyDrills ? ' aux exercices faciles' : ''}, tu passes au suivant`,
  },

  today: {
    tellMe: 'Dis-moi comment tu joues',
    tellMeWhy: 'Ta main et ton niveau servent à analyser ton lancer et à construire ta semaine.',
    setProfile: 'Régler mon profil',
    profile: 'Profil',
    about: (minutes: number) => `${minutes} min environ`,
    start: 'Commencer la séance',
    carryOn: 'Continuer la séance',
    skip: (title: string) => `Passer « ${title} »`,
    weekDone: 'Semaine terminée',
    weekDoneText: 'Toutes tes séances sont faites. Le prochain programme arrive lundi.',
    level: 'Ton niveau en ce moment',
    week: 'Ma semaine',
    refresh: 'Refaire les séances à venir avec mes derniers résultats',
    refreshed: 'C’est fait. Les séances commencées n’ont pas changé.',
  },

  goal: {
    describe: (metric: Metric, value: string) =>
      metric === 'average' ? averageOf(value) : `${value} aux ${skills[metric].toLowerCase()}`,
    invite: 'Fixe-toi un objectif',
    inviteText: 'Tes séances seront construites pour t’y amener.',
    choose: 'Choisir mon objectif',
    label: 'Objectif',
    chartLabel: (value: string) => `Objectif ${value}`,
    reached: 'Objectif atteint !',
    reachedShort: 'atteint',
    now: 'en ce moment',
    noStart: 'Ta première séance donnera ton point de départ.',
    setOn: (date: string) => `Fixé le ${date}`,
    startedFrom: (value: string) => `Tu partais de ${value}.`,
    startedOn: (value: string, date: string) => `Départ ${value}, le ${date}`,
    edit: 'Modifier l’objectif',
    aimHigher: 'Viser plus haut',
    help: {
      average: 'Tes points par volée de trois fléchettes, dans les parties de 301, 501 et 701.',
      doubles: 'La part de fléchettes réussies dans les exercices de doubles. C’est ce qui te fait finir tes parties.',
      triples: 'La part de fléchettes réussies dans les exercices de triples. C’est ce qui fait les grosses volées.',
      singles:
        'La part de fléchettes qui touchent le bon numéro dans les exercices de simples. C’est la base du reste.',
    },
    noneLeft: 'Tu as dépassé toutes les cibles de l’app sur cette mesure. Choisis-en une autre.',
    lower: 'Baisser la cible',
    higher: 'Monter la cible',
    target: (value: string) => `Cible ${value}`,
    unknown: 'Ton niveau n’est pas encore mesuré.',
    current: (value: string) => `Tu es à ${value}.`,
    question: 'Que veux-tu améliorer ?',
    effect: (skill: Skill) =>
      `Deux séances sur trois travailleront les ${skills[skill].toLowerCase()}. Les autres travailleront ton point faible.`,
    save: 'Valider mon objectif',
    remove: 'Supprimer l’objectif',
  },

  play: {
    advised: 'Conseillé pour toi',
    forGoal: (goal: string) => `Pour ton objectif : ${goal}`,
    forSkill: (skill: Skill) => `Pour progresser aux ${skills[skill].toLowerCase()}`,
    alone: 'Seul',
    aloneText: 'Descendre à zéro et finir sur un double.',
    together: 'À plusieurs',
    cricketText: 'Fermer du 20 au 15, puis le bull',
    x01Text: 'Arriver à zéro en premier',
    togetherText: 'De 2 à 8 joueurs, chacun pour soi ou en équipes, sur ce téléphone.',
    noDarts: 'Sans fléchettes',
    checkoutsText: 'Trouver le chemin jusqu’au double',
    allDrills: 'Tous les exercices',
    skill: 'Compétence',
    yourStep: (step: Step) => `Ton palier : ${steps[step].toLowerCase()}`,
    toResume: 'À reprendre',
    toSave: 'Terminé, à enregistrer',
  },

  solo: {
    /** Après le score restant : « 187 à marquer, après 24 fléchettes ». */
    left: (thrown: number) => `à marquer, après ${darts(thrown)}`,
    /** Après « 3/10 ». */
    volleys: (n: number): string => (n > 1 ? 'volées notées' : 'volée notée'),
    question: (title: string) => `${title} : tu reprends ?`,
    restart: 'Recommencer à zéro',
  },

  run: {
    unknown: 'Cet exercice n’existe pas.',
    finished: 'Exercice terminé',
    out: (target: string) => `Éliminé au ${target}`,
    bobs27: (points: number) => `${points > 1 ? 'points' : 'point'} au Bob’s 27`,
    newRecord: (old: string) => `Nouveau record ! L’ancien était de ${old}.`,
    aimReached: (aim: number) => `Objectif atteint : tu visais ${aim}.`,
    aimMissed: (aim: number, missing: number) => `Tu visais ${aim}. Il t’en manque ${missing}.`,
    first: 'Première mesure. Elle servira de repère la prochaine fois.',
    save: 'Enregistrer',
    fixLast: 'Corriger la dernière volée',
    undoLast: 'Annuler la dernière volée',
    volley: (n: number, total: number) => `Volée ${n} sur ${total}`,
    aimed: (hits: number, aim: number) => `${hits} sur les ${aim} visées`,
    howMany: 'Combien de fléchettes touchées ?',
    howManyIn: (zones: readonly string[]) => `Combien dans ${list(zones.map((z) => `le ${z}`), 'ou')} ?`,
    aim: (aim: number, total: number) => `Objectif : ${aim} sur ${total}.`,
    record: (record: string) => `Ton record : ${record}.`,
    easier: (name: string) => `Plus facile : ${name}`,
    harder: (name: string) => `Plus dur : ${name}`,
  },

  save: {
    andContinue: 'Enregistrer et continuer',
    next: (title: string, minutes: number) => `Ensuite : ${title}, ${minutes} min.`,
    andStop: 'Enregistrer et m’arrêter là',
    failed: 'Tes résultats sont toujours affichés. Réessaie.',
  },

  x01: {
    toFinish: (start: number) => `fléchettes pour finir ${start}`,
    outOn: (dart: string) => `Sortie sur ${dart}`,
    firstNine: '9 premières',
    checkout: 'Sortie',
    aimReached: (aim: number) => `Objectif atteint : tu visais ${aim} de moyenne.`,
    aimMissed: (aim: number) => `Tu visais ${aim} de moyenne.`,
    save: 'Enregistrer la partie',
    fixLast: 'Corriger la dernière fléchette',
    remaining: (n: number) => `Reste ${n}`,
    best: 'Meilleure volée',
    busted: 'Volée annulée : trop de points',
    lastVisit: (points: number) => `Volée précédente : ${points}`,
    lastVisitDart: (dart: string) => `Volée précédente : ${dart}`,
    firstVisit: 'Première volée',
    yourTurn: 'À toi de jouer',
    yourTurnAim: (aim: number) => `À toi de jouer, vise ${aim} de moyenne`,
  },

  pad: {
    multiplier: 'Multiplicateur',
    single: 'Simple',
    double: 'Double',
    triple: 'Triple',
    miss: 'Raté',
    missOrOther: 'Raté ou autre',
  },

  checkouts: {
    title: 'Trouve le chemin jusqu’au double',
    text: 'L’app te donne un reste, tu choisis tes fléchettes. Sans cible, où tu veux.',
    step: 'Palier',
    range: (from: number, to: number) => `Restes de ${from} à ${to}`,
    knownLabel: 'Sorties connues',
    known: (known: number, total: number) => `${known} sur ${total} ${known >= 2 ? 'connues' : 'connue'}`,
    start: (length: number) => `Commencer une série de ${length}`,
    how: 'Comment ça marche',
    howText: [
      'Tu as trois fléchettes au plus, et la dernière doit être un double ou le bull rouge.',
      'Tous les chemins valables sont acceptés. L’app te montre ensuite celui qu’elle conseille.',
      'Une sortie ratée revient dans la série, puis les jours suivants. Une sortie connue revient de moins en moins.',
    ],
    retry: 'Deuxième essai',
    position: (n: number, total: number) => `Sortie ${n} sur ${total}`,
    same: 'C’est le chemin conseillé.',
    yourAnswer: 'Ta réponse',
    toFinish: 'Pour finir',
    path: (label: string, path: string) => `${label} : ${path}`,
    seeResult: 'Voir le résultat',
    next: 'Suivante',
    pass: 'Je passe',
    submit: 'Valider',
    best: ['Bien vu !', 'Ça passe. L’app conseille plutôt :'],
    longer: 'Ça passe',
    longerText: (length: number) => `Il y a plus court, en ${darts(length)} :`,
    skipped: ['On la reverra', 'Le chemin conseillé :'],
    noDouble: ['Il manque le double', 'Tu arrives à zéro, mais pas sur un double. Essaie plutôt :'],
    tooMuch: 'Trop de points',
    oneLeft: 'Il resterait 1, impossible à finir. Essaie plutôt :',
    over: (points: number) => `Tu dépasses de ${points}. Essaie plutôt :`,
    short: (left: number) => `Il resterait ${left}`,
    shortText: 'Il faut arriver pile à zéro. Essaie plutôt :',
    firstTry: 'du premier coup',
    knownOfStep: (known: number, total: number, step: Step) =>
      `Tu connais ${known} des ${total} sorties du palier ${steps[step].toLowerCase()}.`,
    toReview: 'À revoir',
    again: 'Encore une série',
    done: 'Terminer',
  },

  match: {
    me: 'Moi',
    player: (n: number) => `Joueur ${n}`,
    playerShort: (n: number) => `J${n}`,
    players: 'Joueurs',
    playerCount: 'Nombre de joueurs',
    split: 'Équipes',
    /** « Aucune », « 3 contre 2 », « 3 équipes ». */
    teams: (sizes: readonly number[]) =>
      sizes.every((n) => n === 1) ? 'Aucune' : sizes.length === 2 ? sizes.join(' contre ') : `${sizes.length} équipes`,
    teamsHelp: (sizes: readonly number[]) =>
      sizes.every((n) => n === 1)
        ? 'Chacun pour soi, avec son propre score.'
        : `${sizes.length > 2 ? `Équipes de ${list([...new Set(sizes)].map(String))}. ` : ''}Un seul score par équipe. Les équipes jouent à tour de rôle, et chacun lance à son tour dans la sienne.`,
    team: (n: number) => (n === 0 ? 'Mon équipe' : `Équipe ${n + 1}`),
    shuffle: 'Mélanger les équipes',
    memberResult: (name: string, result: string) => `${name} : ${result}`,
    opponents: 'Adversaires',
    nameOf: (n: number) => `Prénom du joueur ${n}`,
    sameName: 'Deux joueurs ont le même prénom.',
    rules: 'Règles',
    scoring: { 'cut-throat': 'Aux autres', standard: 'Pour soi', none: 'Sans points' },
    scoringHelp: {
      'cut-throat':
        'Une cible que tu as fermée donne des points à ceux qui ne l’ont pas fermée. Pour gagner, ferme tout avec le moins de points.',
      standard:
        'Une cible que tu as fermée te rapporte des points tant qu’un adversaire ne l’a pas fermée. Pour gagner, ferme tout avec le plus de points.',
      none: 'Le premier à tout fermer gagne.',
    },
    order: 'Ordre',
    orders: { free: 'Libre', 'bull-last': 'Bull à la fin', strict: 'Imposé' },
    orderHelp: {
      free: 'Les cibles se ferment dans n’importe quel ordre.',
      'bull-last': 'Le bull ne compte qu’une fois les numéros fermés.',
      strict: '20, 19, 18, 17, 16, 15, puis le bull.',
    },
    start: 'Score de départ',
    legsToWin: 'Manches à gagner',
    whoStarts: 'Qui commence ?',
    whoStartsLabel: 'Qui commence',
    starterText: 'Le premier lanceur change ensuite à chaque manche.',
    starterTeams: 'L’équipe qui commence change ensuite à chaque manche. Dans une équipe, on lance dans l’ordre de la liste.',
    willReplace: (names: string) => `Cette partie remplacera celle en cours contre ${names}.`,
    begin: 'Commencer',
    ongoing: 'Partie en cours',
    against: (game: string, names: string) => `${game} contre ${names}`,
    thrown: (n: number) => count(n, 'fléchette lancée', 'fléchettes lancées'),
    loseScores: 'Les scores de cette partie seront perdus.',
    keep: 'Garder la partie',
    abandon: 'Abandonner',
    abandonAnyway: 'Abandonner quand même',
    turn: (name: string | null) => (name === null ? 'À toi de jouer' : `À ${name} de jouer`),
    /** `name` est null pour le propriétaire du téléphone ou son équipe. `many` : une équipe. */
    legWon: (name: string | null, many: boolean) =>
      name === null ? (many ? 'Ton équipe gagne la manche' : 'Tu gagnes la manche') : `${name} ${many ? 'gagnent' : 'gagne'} la manche`,
    visitOf: (name: string, visit: string) => `${name} : ${visit}`,
    won: (name: string | null, many: boolean) =>
      name === null ? (many ? 'Ton équipe gagne la partie\u00a0!' : 'Tu gagnes la partie\u00a0!') : `${name} ${many ? 'gagnent' : 'gagne'} la partie`,
    rematch: 'Enregistrer et prendre la revanche',
    rematchText: (name: string | null) =>
      `À la revanche, ${name === null ? 'tu lances' : `${name} lance`} en premier. Seules tes fléchettes comptent dans tes progrès.`,
    legsAndBest: (legs: string, best: number) => `${legs}, meilleure volée ${best}`,
    shortAverage: (value: number) => `Moy. ${decimal(value)}`,
    perVisit: (value: string) => `${value} par volée`,
    status: (name: string, remaining: number, average: number) =>
      `${name}, reste ${remaining}, moyenne ${decimal(average)}`,
    nothing: 'rien',
    busted: 'volée annulée',
    pointsFor: (points: string, names: string) => `${points} pour ${names}`,
    you: (many: boolean): string => (many ? 'ton équipe' : 'toi'),
    closed: 'fermé',
  },

  /** Fiches ouvertes par un appui long, lignes qui glissent, messages avec « Annuler ». */
  gestures: {
    close: 'Fermer',
    more: 'Plus d’infos',
    delete: 'Supprimer',
    skip: 'Passer',
    putBack: 'Remettre',
    abandon: 'Abandonner',
    play: 'Commencer',
    playAgain: 'Rejouer',
    open: 'Voir le détail',
    result: 'Voir le résultat',
    newGame: 'Nouvelle partie',
    seeProgress: 'Voir mes progrès',
    record: 'Record',
    last: 'Dernier essai',
    runs: 'Essais',
    neverPlayed: 'Pas encore essayé.',
    games: 'Parties',
    bestAverage: 'Meilleure moyenne',
    fewestDarts: 'Le moins de fléchettes',
    noGames: 'Pas encore joué.',
    rules: {
      cricket: 'Trois touches ferment un numéro : un double en vaut deux, un triple trois. Les règles se choisissent avant de jouer.',
      x01: 'Chacun part de 301, 501 ou 701 et finit sur un double.',
    },
    film: 'Filme trois lancers de profil : l’app mesure ton coude, ton épaule et la vitesse de ton bras.',
    deleted: { drill: 'Exercice supprimé', game: 'Partie supprimée', analysis: 'Analyse supprimée' },
    abandoned: { drill: 'Exercice abandonné', game: 'Partie abandonnée' },
    skipped: (title: string) => `« ${title} » est passé`,
    restored: (title: string) => `« ${title} » est remis au programme`,
    failed: 'Ça n’a pas marché. Réessaie.',
    holdHint: 'Garde le doigt dessus et monte pour le double ou le triple',
    undoVisit: 'Effacer toute la volée',
    tipsTitle: 'Des gestes pour aller plus vite',
    tips: [
      'Glisse une ligne vers la gauche pour la supprimer ou la passer.',
      'Garde le doigt sur un exercice, une partie ou un résultat pour en savoir plus.',
      'En partie, garde le doigt sur un numéro puis monte vers le double ou le triple.',
      'Garde le doigt sur « Annuler » pour effacer toute la volée.',
    ],
    gotIt: 'Compris',
  },

  callouts: {
    bust: 'Trop de points, la volée est annulée',
    max: 'Cent quatre-vingts !',
    big: 'Belle volée',
    marks: 'touches en une volée',
    leg: 'Manche',
    legFor: (name: string | null, many: boolean) =>
      `Elle est pour ${name ?? (many ? 'ton équipe' : 'toi')}`,
  },

  progress: {
    titles: {
      average: 'Moyenne sur 3 fléchettes',
      doubles: 'Réussite aux doubles',
      triples: 'Réussite aux triples',
      singles: 'Réussite aux simples',
      cricket: 'Touches par volée au Cricket',
    },
    easy: (title: string) => `${title}, exercices faciles`,
    empty: 'Tes parties et tes exercices s’ajouteront ici au fil des séances.',
    history: 'Historique',
    older: 'Voir les plus anciennes',
    cricketMatches: 'Tes parties de Cricket',
    matches: 'Tes parties à plusieurs',
    played: (n: number): string => (n > 1 ? 'Jouées' : 'Jouée'),
    won: (n: number): string => (n > 1 ? 'Gagnées' : 'Gagnée'),
    winRate: 'Victoires',
    easyText:
      'Ici, la zone qui compte est plus large. Ces résultats n’entrent donc pas dans ton niveau ni dans ton objectif.',
    showExact: 'Voir les exercices moyens et difficiles',
    showEasy: 'Voir les exercices faciles',
    noAverage: 'Termine une partie de 501 pour voir ta première mesure.',
    noRate: 'Termine un exercice moyen ou difficile de cette catégorie pour voir ta première mesure.',
    on: (date: string) => `le ${date}`,
    chart: (title: string, n: number) => `${title}, ${count(n, 'session')}`,
    byNumber: (skill: Skill) => `${skills[skill]}, numéro par numéro`,
    byNumberEmpty: (min: number) =>
      `À partir de ${min} fléchettes sur un même numéro, dans les exercices moyens et difficiles, tu verras ici lesquels tu réussis le mieux.`,
    boardLabel: 'Cible colorée selon ta réussite sur chaque numéro',
    boardLegend: (min: number) => `Plus c’est vert, plus tu touches. Case vide : pas encore ${min} fléchettes.`,
    toWorkOn: 'À travailler',
    bestNumbers: 'Tes meilleurs',
    less: 'Réduire',
    allNumbers: 'Voir tous les numéros',
    boardHint: 'Promène le doigt sur la cible pour lire chaque numéro.',
    numberRate: (target: string, hits: number, darts: number) => `${target} : ${hits} sur ${darts}, ${percent(hits / darts)}`,
    numberMissing: (target: string, min: number) => `${target} : pas encore ${min} fléchettes`,
  },

  session: {
    unknown: 'Cette session n’existe plus.',
    result: (won: boolean, score: readonly [number, number] | null) =>
      (won ? 'gagné' : 'perdu') + (score ? ` ${score[0]} à ${score[1]}` : ''),
    shortPoints: (n: number) => `${n} pts`,
    marksPerVisit: 'Touches par volée',
    doubleAttempts: 'Essais au double',
    noLog: 'Le détail volée par volée n’était pas encore enregistré à cette date.',
    players: 'Joueurs',
    legsWon: (n: number) => count(n, 'manche gagnée', 'manches gagnées'),
    visits: 'Volée par volée',
    busted: 'annulée',
    fix: 'Une erreur de saisie ? Touche la volée pour la corriger.',
    volley: (n: number, target: string, hits: string) => `Volée ${n}, ${target}, ${hits}`,
    refused: 'Impossible : avec ce résultat, le Bob’s 27 ne se serait pas arrêté à cette volée-là.',
    remove: (isDrill: boolean) => `Supprimer ${isDrill ? 'cet exercice' : 'cette partie'}`,
    removeText: 'Le résultat ne comptera plus dans tes progrès, ton objectif et ton programme. C’est définitif.',
    keep: (isDrill: boolean) => `Garder ${isDrill ? 'cet exercice' : 'cette partie'}`,
    removeAnyway: 'Supprimer quand même',
  },

  throw: {
    title: 'Regarde ton geste comme un coach',
    text: 'Coude, épaule, vitesse du bras : filme-toi, l’app mesure.',
    analyzing: (ratio: number) => `Analyse en cours : ${percent(ratio)}`,
    analyzingLabel: 'Analyse de la vidéo',
    pick: 'Choisir une vidéo',
    film: 'Filmer sans ralenti',
    unavailable:
      'L’analyse vidéo demande l’app installée sur un téléphone Android. Ici, tu peux quand même voir un exemple.',
    denied: 'Accès refusé',
    deniedText: 'Autorise l’appareil photo et les photos dans les réglages du téléphone.',
    unreadable: 'Vidéo illisible',
    tipsTitle: 'Bien filmer',
    tips: [
      'Pose le téléphone de profil, du côté de ton bras lanceur, à hauteur d’épaule et à 2 mètres.',
      'Utilise le mode ralenti de ton appareil photo (120 ou 240 images par seconde).',
      'Filme trois fléchettes d’affilée, puis raccourcis la vidéo à 15 secondes au plus.',
    ],
    privacy: 'La vidéo est analysée sur ton téléphone et n’est jamais envoyée.',
    mine: 'Mes analyses',
    none: 'Ta première analyse apparaîtra ici.',
    throws: (n: number) => count(n, 'lancer'),
    consistency: (score: number) => `Régularité ${score}`,
    example: 'Voir un exemple',
    failures: {
      'arm-not-visible': {
        title: 'Bras lanceur mal visible',
        detail:
          'Place le téléphone de profil, du côté de ton bras lanceur, à hauteur d’épaule et à environ 2 mètres. Vérifie aussi ta main dans les réglages.',
      },
      'no-throw': {
        title: 'Aucun lancer détecté',
        detail: 'Garde une seconde avant et après chaque lancer, et filme bien de profil.',
      },
      'video-too-short': {
        title: 'Vidéo trop courte',
        detail: 'Filme au moins un lancer complet, de la visée à la fin du geste.',
      },
    },
  },

  analysis: {
    unknown: 'Cette analyse n’existe plus.',
    demo: 'Exemple simulé',
    demoText: 'Ce joueur n’existe pas. Ses mouvements sont générés pour montrer à quoi ressemble une analyse.',
    moments: { cocked: 'Armé', release: 'Lâcher', end: 'Fin du geste' },
    momentLabel: 'Moment du geste',
    throwLabel: 'Lancer affiché',
    throwNumber: (n: number) => `Lancer ${n}`,
    elbowAngle: (degrees: number) => `Angle du coude : ${degrees}°`,
    others: 'En gris, les autres lancers.',
    slide: 'Glisse le doigt sur la courbe pour revoir le geste.',
    atRelease: 'Au lâcher',
    aroundRelease: (ms: number) => `${Math.abs(ms)} ms ${ms < 0 ? 'avant' : 'après'} le lâcher`,
    chart: 'Angle du coude au fil du geste',
    skeleton: (degrees: number) => `Posture du joueur, coude à ${degrees} degrés`,
    findingsTitle: 'Ce que je vois',
    findingLevels: { good: 'Bien', watch: 'À surveiller', fix: 'À corriger' },
    metricsTitle: 'Mesures moyennes',
    metrics: {
      backswingMs: 'Durée de l’armé',
      forwardMs: 'Armé → lâcher',
      cockedAngle: 'Coude à l’armé',
      releaseAngle: 'Coude au lâcher',
      followThroughAngle: 'Coude en fin de geste',
      peakElbowSpeed: 'Vitesse du coude',
      elbowDrift: 'Coude avant le lâcher',
      bodySway: 'Épaule avant le lâcher',
    },
    consistency: 'Régularité',
    metricsText:
      'Les déplacements du coude et de l’épaule sont en % de la longueur de l’avant-bras. Le lâcher est estimé au moment où le poignet va le plus vite. Les doigts et la fléchette ne sont pas suivis.',
    warnings: {
      'low-fps':
        'Vidéo à moins de 100 images par seconde : les durées et l’instant du lâcher sont approximatifs. Filme en mode ralenti.',
      'stretched-time':
        'Le geste paraît trop lent pour être réel. La vidéo a sans doute été exportée au ralenti : les durées sont faussées.',
      'single-throw': 'Un seul lancer détecté. Filme trois fléchettes d’affilée pour mesurer ta régularité.',
    },
    findings,
    coach: 'Avis du coach IA',
    coachText: 'Seules les mesures ci-dessus et tes statistiques sont envoyées. La vidéo reste sur ton téléphone.',
    askCoach: 'Demander un avis',
    noCoach: 'Le serveur du coach n’est pas configuré dans cette version de l’app.',
    coachFailures: {
      unreachable: 'Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.',
      'rate-limited': 'Trop de demandes en ce moment. Réessaie dans une heure.',
      unauthorized: 'Le serveur refuse le jeton de l’app. Vérifie EXPO_PUBLIC_COACH_TOKEN.',
      unavailable: 'Le coach IA n’a pas pu répondre. Réessaie dans un instant.',
    },
  },

  board: (target: string) => `Cible, zone visée : ${target}`,

  profile: {
    language: 'Langue',
    hand: 'Main qui lance',
    hands: { right: 'Droite', left: 'Gauche' },
    level: 'Niveau',
    levelText: (singles: number, doubles: number, triples: number) =>
      `Repères de ce niveau : ${percent(singles)} aux simples, ${percent(doubles)} aux doubles, ${percent(triples)} aux triples. Ton niveau fixe la difficulté de départ, puis elle suit tes résultats.`,
    perWeek: 'Séances par semaine',
    ok: 'C’est bon',
    autoSaved: 'Chaque réglage est gardé tout de suite.',
    notSaved: 'Ce réglage n’est pas gardé. Réessaie.',
  },

  backup: {
    title: 'Sauvegarde',
    text: 'Un fichier avec tes parties, tes exercices, ton objectif et ton programme. Tes analyses vidéo n’y sont pas : elles restent sur ce téléphone.',
    save: 'Sauvegarder mes données',
    saved: 'Sauvegarde enregistrée.',
    restore: 'Restaurer une sauvegarde',
    replaceTitle: 'Remplacer tes données ?',
    replaceText: 'Tout ce qui est sur ce téléphone sera remplacé par la sauvegarde.',
    content: (sessions: number, lastAt: string | null) =>
      count(sessions, 'partie ou exercice', 'parties et exercices') + (lastAt ? `, jusqu’au ${shortDate(lastAt)}` : ''),
    replace: 'Remplacer mes données',
    failed: 'Ça n’a pas marché. Réessaie.',
    failures: {
      'not-a-backup': 'Ce fichier n’est pas une sauvegarde Dartly.',
      'too-recent': 'Cette sauvegarde vient d’une version plus récente. Mets l’app à jour, puis réessaie.',
    },
  },

  update: {
    available: (version: string) => `Version ${version} disponible`,
    failed: 'Le téléchargement a échoué. Vérifie ta connexion, puis réessaie.',
    install: 'Installer',
    downloading: 'Téléchargement',
    confirm: 'Android te demandera ensuite de confirmer.',
    openPage: 'Ouvrir la page de téléchargement',
  },

  /** Version web seulement. */
  install: {
    iphone: 'Installe Dartly sur ton iPhone',
    iphoneSteps:
      'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». Sur les iPhone récents, Partager est dans le menu « ••• ».',
    iphoneFirst: 'Fais-le avant de commencer : tes résultats ne passeront pas de Safari à l’app.',
    android: 'Dartly existe en app Android',
    androidText: 'Elle analyse aussi tes lancers en vidéo.',
    download: 'Télécharger l’app',
  },

  errors: {
    screen: 'Cette page ne s’affiche pas',
    screenText:
      'Réessaie. Si ça continue, une donnée enregistrée est sans doute abîmée : restaure ta dernière sauvegarde.',
    app: 'Dartly ne démarre pas',
    appText:
      'Réessaie. Si ça continue, réinstalle l’app, puis restaure ta dernière sauvegarde depuis « Mon profil ».',
    webText: 'Ferme les autres onglets de Dartly et quitte la navigation privée, puis réessaie.',
    loading: 'Dartly se charge',
  },
};

export type Texts = typeof fr;
