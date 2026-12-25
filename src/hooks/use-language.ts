import { getLocales } from 'expo-localization';
import { createContext, use } from 'react';

import { type Language, pickLanguage, TEXTS, type Texts } from '@/domain/i18n';

type LanguageState = {
  language: Language;
  choose: (language: Language) => Promise<void>;
  /** Relit le choix enregistré, après la restauration d'une sauvegarde. */
  reload: () => Promise<void>;
};

/** Fourni par `LanguageProvider`. */
export const LanguageContext = createContext<LanguageState | null>(null);

export function useLanguage(): LanguageState {
  const state = use(LanguageContext);
  if (!state) throw new Error('useLanguage outside LanguageProvider');
  return state;
}

/** Textes dans la langue du joueur, ou celle du téléphone tant que la base n'est pas ouverte. */
export function useTexts(): Texts {
  return TEXTS[use(LanguageContext)?.language ?? pickLanguage(getLocales().map((l) => l.languageCode))];
}
