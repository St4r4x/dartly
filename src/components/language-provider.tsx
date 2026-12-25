import { useLocales } from 'expo-localization';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { type PropsWithChildren, useEffect, useState } from 'react';

import { type Language, pickLanguage } from '@/domain/i18n';
import { LanguageContext } from '@/hooks/use-language';
import { getLanguage, saveLanguage } from '@/storage/language';

/** Un choix illisible ne doit pas empêcher l'app de s'ouvrir. */
const readChoice = (db: SQLiteDatabase): Promise<Language | null> => getLanguage(db).catch(() => null);

/** N'affiche rien tant que la langue n'est pas lue, pour ne pas en changer sous les yeux du joueur. */
export function LanguageProvider({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const phone = pickLanguage(useLocales().map((l) => l.languageCode));
  const [chosen, setChosen] = useState<Language | null>();
  const language = chosen ?? phone;

  const reload = () => readChoice(db).then(setChosen);
  useEffect(() => {
    readChoice(db).then(setChosen);
  }, [db]);

  // Sur le web, c'est ce que lisent les lecteurs d'écran et la traduction automatique.
  useEffect(() => {
    if (process.env.EXPO_OS === 'web') document.documentElement.lang = language;
  }, [language]);

  if (chosen === undefined) return null;
  const choose = async (next: Language) => {
    setChosen(next);
    await saveLanguage(db, next);
  };
  return <LanguageContext value={{ language, choose, reload }}>{children}</LanguageContext>;
}
