import { type Dart, dartLabel } from '../darts/scoring';
import type { Texts } from './fr';

const decimal = (value: number, digits = 1) => value.toFixed(digits);
const percent = (rate: number) => `${Math.round(rate * 100)}%`;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${Math.abs(n) === 1 ? one : many}`;
const darts = (n: number) => count(n, 'dart');

const list = (names: readonly string[], link = 'and') =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${link} ${names[names.length - 1]}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
};
const pad = (n: number) => String(n).padStart(2, '0');

const skills = { singles: 'Singles', doubles: 'Doubles', triples: 'Trebles' };
const steps = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

const averageOf = (value: string) => `${value} average`;

export const en: Texts = {
  decimal,
  percent,
  list,
  shortDate,
  dateTime: (iso) => {
    const date = new Date(iso);
    return `${shortDate(iso)} at ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  },
  minutes: (n) => `${n} min`,
  outOf: (part, total) => `${part} out of ${total}`,
  average: averageOf,

  darts,
  points: (n) => count(n, 'point'),
  hits: (n) => count(n, 'hit'),
  marks: (n) => count(n, 'mark'),
  legs: (n) => count(n, 'leg'),
  marksAverage: (value) => `${decimal(value)} ${decimal(value) === '1.0' ? 'mark' : 'marks'}`,
  dart: (dart: Dart) => (dart.segment === 0 ? 'Miss' : dartLabel(dart)),
  skills,
  steps,
  levels: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  bust: 'bust',

  hitRate: 'Hit rate',
  hitsLabel: 'Hits',
  averageLabel: 'Average',
  dartsLabel: 'Darts',
  pointsLabel: 'Points',
  undo: 'Undo',
  retry: 'Try again',
  resume: 'Resume',
  drill: 'Drill',
  measure: 'Measure',
  notSaved: 'Could not save',
  done: 'Done',
  toDo: 'To do',

  screens: {
    back: 'Back',
    today: 'Today',
    play: 'Play',
    throw: 'Throw',
    progress: 'Progress',
    game: 'Game',
    match: 'Multiplayer game',
    checkouts: 'Checkouts',
    analysis: 'Throw analysis',
    goal: 'My goal',
    profile: 'My profile',
  },

  drills: {
    'around-20': {
      name: 'Around the 20',
      tagline: 'The 20 and its two neighbours',
      howTo:
        'Eight visits aiming at the 20. The 5 and the 1, right next to it, count too. Try to group your three darts.',
    },
    'half-clock': {
      name: 'Half clock',
      tagline: 'Ten numbers, neighbours included',
      howTo: 'Round the board, every other number. Both neighbours count too. A great warm-up.',
    },
    's20-series': {
      name: 'Straight 20s',
      tagline: '10 visits at the same number',
      howTo:
        'Ten visits at the 20. The whole number counts. Three darts in the 20 already score 60: the base of a good average.',
    },
    clock: {
      name: 'Round the clock',
      tagline: 'Every number, from 1 to 20',
      howTo: 'Three darts per number. The whole number counts: single, double or treble. A great warm-up.',
    },
    'near-doubles': {
      name: 'Closing in on doubles',
      tagline: 'The whole number counts',
      howTo:
        'Two visits at each of the four most useful finishing doubles. Aim at the double, but the whole number counts.',
    },
    'finishing-doubles': {
      name: 'Finishing doubles',
      tagline: 'D20, D16, D10, D8',
      howTo: 'Three visits in a row at each of the four most useful finishing doubles.',
    },
    'doubles-tour': {
      name: 'Round the doubles',
      tagline: 'Every double, then the bull',
      howTo: 'Three darts at every double, from 1 to 20, then three at the red bull.',
    },
    'bobs-27': {
      name: 'Bob’s 27',
      tagline: 'Doubles under pressure',
      howTo:
        'You start with 27 points. Every double you hit scores its value. Miss all three and you lose it. At zero or below, it’s over.',
    },
    'near-triples': {
      name: 'Closing in on trebles',
      tagline: 'The whole number counts',
      howTo:
        'One visit at treble 20, treble 19, then treble 18, three times over. Aim at the treble, but the whole number counts.',
    },
    't20-series': {
      name: 'Treble 20s',
      tagline: '10 visits at the same spot',
      howTo: 'Ten visits at treble 20. Look for the same throw with every dart rather than power.',
    },
    'triples-switch': {
      name: 'Switching trebles',
      tagline: 'T20, T19, T18 in turn',
      howTo: 'One visit at each treble in turn, five times over. Take the time to line yourself up again.',
    },
  },

  plan: {
    session: (n) => `Session ${n}`,
    sessionOn: (n, skill) => `Session ${n}: ${skills[skill].toLowerCase()}`,
    film: 'Film 3 throws',
    game: 'A game of 501',
    skipped: 'Skipped',
    firstMeasure: 'First measure',
    aim: (aim) => `Target: ${aim}`,
    resultAndAim: (result, aim) => `${result}, target ${aim}`,
    reason: {
      goal: (skill) => `Your sessions work on ${skills[skill].toLowerCase()} first.`,
      average: (skill) =>
        `Your sessions work on ${skills[skill].toLowerCase()} first, which raises your average the most.`,
      unknown: (missing) =>
        `Getting to know you: I still need some results (${missing.map((s) => skills[s].toLowerCase()).join(', ')}).`,
      reached: (skill, rate, target) =>
        `You’ve hit every target. ${skills[skill]} has the smallest margin: ${percent(rate)} for a target of ${percent(target)}.`,
      weakest: (skill, rate, target) =>
        `${skills[skill]} come first: ${percent(rate)} hit rate for a target of ${percent(target)}.`,
    },
    step: (skill, step) => `${skills[skill]}, ${steps[step].toLowerCase()} difficulty`,
    nextStep: (rate, onEasyDrills) => `: at ${percent(rate)}${onEasyDrills ? ' on easy drills' : ''}, you move up`,
  },

  today: {
    tellMe: 'Tell me how you play',
    tellMeWhy: 'Your throwing hand and level are used to analyse your throw and build your week.',
    setProfile: 'Set up my profile',
    profile: 'Profile',
    about: (minutes) => `about ${minutes} min`,
    start: 'Start the session',
    carryOn: 'Continue the session',
    skip: (title) => `Skip “${title}”`,
    weekDone: 'Week complete',
    weekDoneText: 'All your sessions are done. The next programme arrives on Monday.',
    level: 'Your level right now',
    week: 'My week',
    refresh: 'Rebuild upcoming sessions from my latest results',
    refreshed: 'Done. Sessions you had started have not changed.',
  },

  goal: {
    describe: (metric, value) => (metric === 'average' ? averageOf(value) : `${value} on ${skills[metric].toLowerCase()}`),
    invite: 'Set yourself a goal',
    inviteText: 'Your sessions will be built to get you there.',
    choose: 'Choose my goal',
    label: 'Goal',
    chartLabel: (value) => `Goal ${value}`,
    reached: 'Goal reached!',
    reachedShort: 'reached',
    now: 'right now',
    noStart: 'Your first session will give your starting point.',
    setOn: (date) => `Set on ${date}`,
    startedFrom: (value) => `You started from ${value}.`,
    startedOn: (value, date) => `Started at ${value}, on ${date}`,
    edit: 'Change goal',
    aimHigher: 'Aim higher',
    help: {
      average: 'Your points per three-dart visit, in games of 301, 501 and 701.',
      doubles: 'The share of darts that hit in doubles drills. This is what finishes your games.',
      triples: 'The share of darts that hit in trebles drills. This is what makes big visits.',
      singles: 'The share of darts that hit the right number in singles drills. Everything else builds on it.',
    },
    noneLeft: 'You’ve gone past every target in the app for this measure. Pick another one.',
    lower: 'Lower the target',
    higher: 'Raise the target',
    target: (value) => `Target ${value}`,
    unknown: 'Your level has not been measured yet.',
    current: (value) => `You’re at ${value}.`,
    question: 'What do you want to improve?',
    effect: (skill) =>
      `Two sessions out of three will work on ${skills[skill].toLowerCase()}. The others will work on your weak spot.`,
    save: 'Set my goal',
    remove: 'Remove goal',
  },

  play: {
    advised: 'Picked for you',
    forGoal: (goal) => `For your goal: ${goal}`,
    forSkill: (skill) => `To improve your ${skills[skill].toLowerCase()}`,
    alone: 'Solo',
    aloneText: 'Get down to zero and finish on a double.',
    together: 'With friends',
    cricketText: 'Close 20 to 15, then the bull',
    x01Text: 'First to reach zero',
    togetherText: '2 to 8 players, on your own or in teams, on this phone.',
    noDarts: 'No darts needed',
    checkoutsText: 'Find the way to the double',
    allDrills: 'All drills',
    skill: 'Skill',
    yourStep: (step) => `Your difficulty: ${steps[step].toLowerCase()}`,
    toResume: 'Pick up where you left off',
    toSave: 'Finished, not saved yet',
  },

  solo: {
    left: (thrown) => `left, after ${darts(thrown)}`,
    volleys: (n) => (n === 1 ? 'visit entered' : 'visits entered'),
    question: (title) => `${title}: carry on?`,
    restart: 'Start over',
  },

  run: {
    unknown: 'This drill does not exist.',
    finished: 'Drill complete',
    out: (target) => `Out on ${target}`,
    bobs27: (points) => `${points === 1 ? 'point' : 'points'} at Bob’s 27`,
    newRecord: (old) => `New record! The old one was ${old}.`,
    aimReached: (aim) => `Target reached: you were aiming for ${aim}.`,
    aimMissed: (aim, missing) => `You were aiming for ${aim}. ${missing} short.`,
    first: 'First measure. It will be your reference next time.',
    save: 'Save',
    fixLast: 'Correct the last visit',
    undoLast: 'Undo the last visit',
    volley: (n, total) => `Visit ${n} of ${total}`,
    aimed: (hits, aim) => `${hits} of ${aim} needed`,
    howMany: 'How many darts hit?',
    howManyIn: (zones) => `How many in the ${list(zones, 'or')}?`,
    aim: (aim, total) => `Target: ${aim} out of ${total}.`,
    record: (record) => `Your record: ${record}.`,
    easier: (name) => `Easier: ${name}`,
    harder: (name) => `Harder: ${name}`,
  },

  save: {
    andContinue: 'Save and continue',
    next: (title, minutes) => `Next: ${title}, ${minutes} min.`,
    andStop: 'Save and stop here',
    failed: 'Your results are still on screen. Try again.',
  },

  x01: {
    toFinish: (start) => `darts to finish ${start}`,
    outOn: (dart) => `Checked out on ${dart}`,
    firstNine: 'First 9',
    checkout: 'Checkout',
    aimReached: (aim) => `Target reached: you were aiming for a ${aim} average.`,
    aimMissed: (aim) => `You were aiming for a ${aim} average.`,
    save: 'Save the game',
    fixLast: 'Correct the last dart',
    remaining: (n) => `${n} left`,
    best: 'Best visit',
    busted: 'Bust: too many points',
    lastVisit: (points) => `Last visit: ${points}`,
    lastVisitDart: (dart) => `Last visit: ${dart}`,
    firstVisit: 'First visit',
    yourTurn: 'Your throw',
    yourTurnAim: (aim) => `Your throw, aim for a ${aim} average`,
  },

  pad: {
    multiplier: 'Multiplier',
    single: 'Single',
    double: 'Double',
    triple: 'Treble',
    miss: 'Miss',
    missOrOther: 'Miss or other',
  },

  checkouts: {
    title: 'Find the way to the double',
    text: 'The app gives you a score, you pick your darts. No board needed, wherever you are.',
    step: 'Difficulty',
    range: (from, to) => `Scores from ${from} to ${to}`,
    knownLabel: 'Known checkouts',
    known: (known, total) => `${known} out of ${total} known`,
    start: (length) => `Start a round of ${length}`,
    how: 'How it works',
    howText: [
      'You have three darts at most, and the last one must be a double or the red bull.',
      'Every valid route is accepted. The app then shows you the one it recommends.',
      'A missed checkout comes back in the round, then over the next days. A known one comes back less and less often.',
    ],
    retry: 'Second try',
    position: (n, total) => `Checkout ${n} of ${total}`,
    same: 'That’s the recommended route.',
    yourAnswer: 'Your answer',
    toFinish: 'To finish',
    path: (label, path) => `${label}: ${path}`,
    seeResult: 'See the result',
    next: 'Next',
    pass: 'Pass',
    submit: 'Check',
    best: ['Nice!', 'It works. The app would rather go:'],
    longer: 'It works',
    longerText: (length) => `There’s a shorter way, in ${darts(length)}:`,
    skipped: ['We’ll see it again', 'The recommended route:'],
    noDouble: ['The double is missing', 'You reach zero, but not on a double. Try this instead:'],
    tooMuch: 'Too many points',
    oneLeft: 'You’d have 1 left, which can’t be finished. Try this instead:',
    over: (points) => `You go over by ${points}. Try this instead:`,
    short: (left) => `${left} left`,
    shortText: 'You need to reach exactly zero. Try this instead:',
    firstTry: 'at the first try',
    knownOfStep: (known, total, step) =>
      `You know ${known} of the ${total} ${steps[step].toLowerCase()} checkouts.`,
    toReview: 'To review',
    again: 'Another round',
    done: 'Finish',
  },

  match: {
    me: 'Me',
    player: (n) => `Player ${n}`,
    playerShort: (n) => `P${n}`,
    players: 'Players',
    playerCount: 'Number of players',
    split: 'Teams',
    teams: (sizes) =>
      sizes.every((n) => n === 1) ? 'None' : sizes.length === 2 ? sizes.join(' v ') : `${sizes.length} teams`,
    teamsHelp: (sizes) =>
      sizes.every((n) => n === 1)
        ? 'Everyone for themselves, with their own score.'
        : `${sizes.length > 2 ? `Teams of ${list([...new Set(sizes)].map(String))}. ` : ''}One score per team. Teams take turns, and so do the players within each team.`,
    team: (n) => (n === 0 ? 'My team' : `Team ${n + 1}`),
    shuffle: 'Shuffle the teams',
    memberResult: (name, result) => `${name}: ${result}`,
    opponents: 'Opponents',
    nameOf: (n) => `Name of player ${n}`,
    sameName: 'Two players have the same name.',
    rules: 'Rules',
    scoring: { 'cut-throat': 'To others', standard: 'To yourself', none: 'No points' },
    scoringHelp: {
      'cut-throat':
        'A number you have closed gives points to everyone who has not closed it. To win, close everything with the fewest points.',
      standard:
        'A number you have closed scores for you as long as an opponent has not closed it. To win, close everything with the most points.',
      none: 'The first to close everything wins.',
    },
    order: 'Order',
    orders: { free: 'Any', 'bull-last': 'Bull last', strict: 'Fixed' },
    orderHelp: {
      free: 'Numbers can be closed in any order.',
      'bull-last': 'The bull only counts once the numbers are closed.',
      strict: '20, 19, 18, 17, 16, 15, then the bull.',
    },
    start: 'Starting score',
    legsToWin: 'Legs to win',
    whoStarts: 'Who throws first?',
    whoStartsLabel: 'Who throws first',
    starterText: 'After that, the first thrower changes every leg.',
    starterTeams: 'After that, the first team changes every leg. Within a team, players throw in the order of the list.',
    willReplace: (names) => `This game will replace the one in progress against ${names}.`,
    begin: 'Start',
    ongoing: 'Game in progress',
    against: (game, names) => `${game} against ${names}`,
    thrown: (n) => count(n, 'dart thrown', 'darts thrown'),
    loseScores: 'The scores of this game will be lost.',
    keep: 'Keep the game',
    abandon: 'Abandon',
    abandonAnyway: 'Abandon anyway',
    turn: (name) => (name === null ? 'Your throw' : `${name} to throw`),
    legWon: (name, many) =>
      name === null ? (many ? 'Your team wins the leg' : 'You win the leg') : `${name} ${many ? 'win' : 'wins'} the leg`,
    visitOf: (name, visit) => `${name}: ${visit}`,
    won: (name, many) =>
      name === null ? (many ? 'Your team wins the game!' : 'You win the game!') : `${name} ${many ? 'win' : 'wins'} the game`,
    rematch: 'Save and play again',
    rematchText: (name) =>
      `Next game, ${name === null ? 'you throw' : `${name} throws`} first. Only your own darts count towards your progress.`,
    legsAndBest: (legs, best) => `${legs}, best visit ${best}`,
    shortAverage: (value) => `Avg. ${decimal(value)}`,
    perVisit: (value) => `${value} per visit`,
    status: (name, remaining, average) => `${name}, ${remaining} left, average ${decimal(average)}`,
    nothing: 'nothing',
    busted: 'bust',
    pointsFor: (points, names) => `${points} to ${names}`,
    you: (many) => (many ? 'your team' : 'you'),
    closed: 'closed',
  },

  gestures: {
    close: 'Close',
    more: 'More info',
    delete: 'Delete',
    skip: 'Skip',
    putBack: 'Put back',
    abandon: 'Abandon',
    play: 'Start',
    playAgain: 'Play again',
    open: 'See details',
    result: 'See the result',
    newGame: 'New game',
    seeProgress: 'See my progress',
    record: 'Best',
    last: 'Last try',
    runs: 'Tries',
    neverPlayed: 'Not tried yet.',
    games: 'Games',
    bestAverage: 'Best average',
    fewestDarts: 'Fewest darts',
    noGames: 'Not played yet.',
    rules: {
      cricket: 'Three hits close a number: a double counts as two, a treble as three. You pick the rules before you play.',
      x01: 'Everyone starts from 301, 501 or 701 and finishes on a double.',
    },
    film: 'Film three throws from the side: the app measures your elbow, your shoulder and your arm speed.',
    deleted: { drill: 'Drill deleted', game: 'Game deleted', analysis: 'Analysis deleted' },
    abandoned: { drill: 'Drill abandoned', game: 'Game abandoned' },
    skipped: (title) => `Skipped “${title}”`,
    restored: (title) => `“${title}” is back in your programme`,
    failed: 'That didn’t work. Try again.',
    holdHint: 'Hold and slide up for the double or treble',
    undoVisit: 'Clear the whole visit',
    tipsTitle: 'Gestures to go faster',
    tips: [
      'Swipe a row to the left to delete or skip it.',
      'Hold your finger on a drill, a game or a result to find out more.',
      'During a game, hold a number, then slide up to its double or treble.',
      'Hold “Undo” to clear the whole visit.',
    ],
    gotIt: 'Got it',
  },

  callouts: {
    bust: 'Too many points, the visit does not count',
    max: 'One hundred and eighty!',
    big: 'Great visit',
    marks: 'marks in one visit',
    leg: 'Leg',
    legFor: (name, many) => (name === null ? (many ? 'Your team takes it' : 'It’s yours') : `It goes to ${name}`),
  },

  progress: {
    titles: {
      average: 'Three-dart average',
      doubles: 'Hit rate on doubles',
      triples: 'Hit rate on trebles',
      singles: 'Hit rate on singles',
      cricket: 'Marks per visit at Cricket',
    },
    easy: (title) => `${title}, easy drills`,
    empty: 'Your games and drills will show up here as you play.',
    history: 'History',
    older: 'Show older ones',
    cricketMatches: 'Your Cricket games',
    matches: 'Your multiplayer games',
    played: () => 'Played',
    won: () => 'Won',
    winRate: 'Win rate',
    easyText: 'Here, the zone that counts is wider. So these results do not count towards your level or your goal.',
    showExact: 'Show medium and hard drills',
    showEasy: 'Show easy drills',
    noAverage: 'Finish a game of 501 to see your first measure.',
    noRate: 'Finish a medium or hard drill of this kind to see your first measure.',
    on: (date) => `on ${date}`,
    chart: (title, n) => `${title}, ${count(n, 'session')}`,
    byNumber: (skill) => `${skills[skill]}, number by number`,
    byNumberEmpty: (min) =>
      `After ${min} darts at the same number, in medium and hard drills, you will see here which ones you hit best.`,
    boardLabel: 'Board coloured by your hit rate on each number',
    boardLegend: (min) => `The greener, the more you hit. Empty: fewer than ${min} darts so far.`,
    toWorkOn: 'To work on',
    bestNumbers: 'Your best',
    less: 'Show less',
    allNumbers: 'Show all numbers',
    boardHint: 'Slide your finger over the board to read each number.',
    numberRate: (target, hits, darts) => `${target}: ${hits} out of ${darts}, ${percent(hits / darts)}`,
    numberMissing: (target, min) => `${target}: fewer than ${min} darts so far`,
  },

  session: {
    unknown: 'This session no longer exists.',
    result: (won, score) => (won ? 'won' : 'lost') + (score ? ` ${score[0]}–${score[1]}` : ''),
    shortPoints: (n) => `${n} pts`,
    marksPerVisit: 'Marks per visit',
    doubleAttempts: 'Darts at double',
    noLog: 'Visit-by-visit details were not saved yet at that date.',
    players: 'Players',
    legsWon: (n) => count(n, 'leg won', 'legs won'),
    visits: 'Visit by visit',
    busted: 'bust',
    fix: 'Typed something wrong? Tap the visit to correct it.',
    volley: (n, target, hits) => `Visit ${n}, ${target}, ${hits}`,
    refused: 'Not possible: with this result, Bob’s 27 would not have ended on that visit.',
    remove: (isDrill) => `Delete this ${isDrill ? 'drill' : 'game'}`,
    removeText: 'This result will no longer count towards your progress, goal or programme. This can’t be undone.',
    keep: (isDrill) => `Keep this ${isDrill ? 'drill' : 'game'}`,
    removeAnyway: 'Delete anyway',
  },

  throw: {
    title: 'See your throw like a coach',
    text: 'Elbow, shoulder, arm speed: film yourself, the app measures.',
    analyzing: (ratio) => `Analysing: ${percent(ratio)}`,
    analyzingLabel: 'Video analysis',
    pick: 'Choose a video',
    film: 'Film without slow motion',
    unavailable: 'Video analysis needs the app installed on an Android phone. You can still look at an example here.',
    denied: 'Access denied',
    deniedText: 'Allow the camera and photos in your phone’s settings.',
    unreadable: 'Unreadable video',
    tipsTitle: 'How to film',
    tips: [
      'Place the phone side-on, on the side of your throwing arm, at shoulder height and 2 metres away.',
      'Use your camera’s slow motion mode (120 or 240 frames per second).',
      'Film three darts in a row, then trim the video to 15 seconds at most.',
    ],
    privacy: 'The video is analysed on your phone and never sent anywhere.',
    mine: 'My analyses',
    none: 'Your first analysis will show up here.',
    throws: (n) => count(n, 'throw'),
    consistency: (score) => `Consistency ${score}`,
    example: 'See an example',
    failures: {
      'arm-not-visible': {
        title: 'Throwing arm hard to see',
        detail:
          'Place the phone side-on, on the side of your throwing arm, at shoulder height and about 2 metres away. Also check your throwing hand in “My profile”.',
      },
      'no-throw': {
        title: 'No throw detected',
        detail: 'Leave one second before and after each throw, and film side-on.',
      },
      'video-too-short': {
        title: 'Video too short',
        detail: 'Film at least one full throw, from aiming to the end of the movement.',
      },
    },
  },

  analysis: {
    unknown: 'This analysis no longer exists.',
    demo: 'Simulated example',
    demoText: 'This player does not exist. The movements are generated to show what an analysis looks like.',
    moments: { cocked: 'Drawn back', release: 'Release', end: 'Follow-through' },
    momentLabel: 'Moment of the throw',
    throwLabel: 'Throw shown',
    throwNumber: (n) => `Throw ${n}`,
    elbowAngle: (degrees) => `Elbow angle: ${degrees}°`,
    others: 'In grey, the other throws.',
    slide: 'Slide your finger along the curve to replay the throw.',
    atRelease: 'At release',
    aroundRelease: (ms) => `${Math.abs(ms)} ms ${ms < 0 ? 'before' : 'after'} release`,
    chart: 'Elbow angle during the throw',
    skeleton: (degrees) => `Player’s posture, elbow at ${degrees} degrees`,
    findingsTitle: 'What I see',
    findingLevels: { good: 'Good', watch: 'Keep an eye on it', fix: 'To fix' },
    metricsTitle: 'Average measures',
    metrics: {
      backswingMs: 'Draw-back time',
      forwardMs: 'Draw-back → release',
      cockedAngle: 'Elbow when drawn back',
      releaseAngle: 'Elbow at release',
      followThroughAngle: 'Elbow at the end',
      peakElbowSpeed: 'Elbow speed',
      elbowDrift: 'Elbow before release',
      bodySway: 'Shoulder before release',
    },
    consistency: 'Consistency',
    metricsText:
      'Elbow and shoulder movements are given in % of forearm length. The release is estimated at the moment the wrist moves fastest. Fingers and dart are not tracked.',
    warnings: {
      'low-fps':
        'Video under 100 frames per second: times and the moment of release are approximate. Film in slow motion.',
      'stretched-time':
        'The movement looks too slow to be real. The video was probably exported in slow motion, so times are wrong.',
      'single-throw': 'Only one throw detected. Film three darts in a row to measure your consistency.',
    },
    findings: {
      elbow: {
        good: ['Steady elbow', (v) => `It moves by only ${v}% of the forearm before release.`],
        watch: ['Slightly mobile elbow', (v) => `It moves by ${v}% of the forearm before release.`],
        fix: ['Elbow drifting forward', (v) => `It moves by ${v}% of the forearm before release. Keep it as a fixed pivot.`],
      },
      body: {
        good: ['Still body', (v) => `The shoulder moves by only ${v}% of the forearm.`],
        watch: ['Slight sway', (v) => `The shoulder moves by ${v}% of the forearm during the throw.`],
        fix: [
          'Body following the throw',
          (v) => `The shoulder moves by ${v}% of the forearm. Anchor your front foot and let the arm work alone.`,
        ],
      },
      'follow-through': {
        good: ['Full follow-through', (v) => `The arm ends almost straight, at ${v}°.`],
        watch: ['Slightly short follow-through', (v) => `The arm stops at ${v}°. Aim for 155° or more.`],
        fix: ['Throw cut short', (v) => `The arm stops at ${v}°. Let the hand finish its way to the board.`],
      },
      consistency: {
        good: ['Consistent throws', (v) => `Your release angle varies by ${decimal(v)}° from throw to throw.`],
        watch: ['Average consistency', (v) => `Your release angle varies by ${decimal(v)}° from throw to throw.`],
        fix: [
          'Inconsistent throws',
          (v) => `Your release angle varies by ${decimal(v)}° from throw to throw. Slow down and repeat the same draw-back.`,
        ],
      },
    },
    coach: 'AI coach’s advice',
    coachText: 'Only the measures above and your statistics are sent. The video stays on your phone.',
    askCoach: 'Ask for advice',
    noCoach: 'The coach server is not set up in this version of the app.',
    coachFailures: {
      unreachable: 'The server is not responding. Check your connection, then try again.',
      'rate-limited': 'Too many requests right now. Try again in an hour.',
      unauthorized: 'The server rejects the app’s token. Check EXPO_PUBLIC_COACH_TOKEN.',
      unavailable: 'The AI coach could not answer. Try again in a moment.',
    },
  },

  board: (target) => `Dartboard, aiming at: ${target}`,

  profile: {
    language: 'Language',
    hand: 'Throwing hand',
    hands: { right: 'Right', left: 'Left' },
    level: 'Level',
    levelText: (singles, doubles, triples) =>
      `Typical for this level: ${percent(singles)} on singles, ${percent(doubles)} on doubles, ${percent(triples)} on trebles. Your level sets the starting difficulty, which then follows your results.`,
    perWeek: 'Sessions per week',
    ok: 'All set',
    autoSaved: 'Every setting is saved right away.',
    notSaved: 'This setting was not saved. Try again.',
  },

  backup: {
    title: 'Backup',
    text: 'A file with your games, drills, goal and programme. Your video analyses are not in it: they stay on this phone.',
    save: 'Back up my data',
    saved: 'Backup saved.',
    restore: 'Restore a backup',
    replaceTitle: 'Replace your data?',
    replaceText: 'Everything on this phone will be replaced by the backup.',
    content: (sessions, lastAt) =>
      count(sessions, 'game or drill', 'games and drills') + (lastAt ? `, up to ${shortDate(lastAt)}` : ''),
    replace: 'Replace my data',
    failed: 'That didn’t work. Try again.',
    failures: {
      'not-a-backup': 'This file is not a Dartly backup.',
      'too-recent': 'This backup comes from a newer version. Update the app, then try again.',
    },
  },

  update: {
    available: (version) => `Version ${version} is available`,
    failed: 'The download failed. Check your connection, then try again.',
    install: 'Install',
    downloading: 'Downloading',
    confirm: 'Android will then ask you to confirm.',
    openPage: 'Open the download page',
  },

  install: {
    iphone: 'Install Dartly on your iPhone',
    iphoneSteps: 'In Safari, tap Share, then “Add to Home Screen”. On recent iPhones, Share is in the “•••” menu.',
    iphoneFirst: 'Do it before you start: your results will not move from Safari to the app.',
    android: 'Dartly is also an Android app',
    androidText: 'It can analyse your throws on video too.',
    download: 'Download the app',
  },

  errors: {
    screen: 'This page can’t be shown',
    screenText: 'Try again. If it keeps happening, some saved data is probably damaged: restore your last backup.',
    app: 'Dartly won’t start',
    appText: 'Try again. If it keeps happening, reinstall the app, then restore your last backup from “My profile”.',
    webText: 'Close any other Dartly tabs and leave private browsing, then try again.',
    loading: 'Dartly is loading',
  },
};
