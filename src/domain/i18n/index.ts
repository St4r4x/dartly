import { en } from './en';
import { fr, type Texts } from './fr';

export type { Texts };

export type Language = 'fr' | 'en';

export const TEXTS: Record<Language, Texts> = { fr, en };

/** Chaque langue écrite dans sa langue, pour la retrouver même dans la mauvaise. */
export const LANGUAGES: readonly { value: Language; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
];

const isLanguage = (code: string | null): code is Language => LANGUAGES.some((l) => l.value === code);

/** Première langue connue de l'app parmi celles du téléphone, l'anglais sinon. */
export function pickLanguage(preferred: readonly (string | null)[]): Language {
  return preferred.find(isLanguage) ?? 'en';
}
