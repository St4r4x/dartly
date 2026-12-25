/** Nombre avec une virgule décimale. */
export function decimal(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',');
}

export function percent(rate: number): string {
  return `${Math.round(rate * 100)} %`;
}

const MONTHS = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];

/** « 24 déc. », en heure locale. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** « 24 déc. à 18 h 05 », en heure locale. */
export function dateTime(iso: string): string {
  const date = new Date(iso);
  return `${shortDate(iso)} à ${date.getHours()} h ${String(date.getMinutes()).padStart(2, '0')}`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${Math.abs(count) >= 2 ? pluralForm : singular}`;
}

/** « Léa », « Léa et Sam », « Léa, Sam et Alex ». */
export function listNames(names: readonly string[], link = 'et'): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${link} ${names[names.length - 1]}`;
}

/** Moyenne du Cricket : « 1,5 touche », « 2,3 touches ». */
export function marksAverage(value: number): string {
  return `${decimal(value)} ${value >= 2 ? 'touches' : 'touche'}`;
}
