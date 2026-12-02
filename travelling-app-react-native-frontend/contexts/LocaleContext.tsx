import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguage, loadAppLanguage, saveAppLanguage } from '../services/localeService';

const dictionary = {
  vi: { language: 'Ngôn ngữ', vietnamese: 'Tiếng Việt', english: 'English', save: 'Lưu thay đổi' },
  en: { language: 'Language', vietnamese: 'Vietnamese', english: 'English', save: 'Save changes' },
};
type Key = keyof typeof dictionary.vi;
type LocaleValue = { language: AppLanguage; ready: boolean; setLanguage: (value: AppLanguage) => Promise<void>; t: (key: Key) => string };
const LocaleContext = createContext<LocaleValue>({ language: 'vi', ready: false, setLanguage: async () => {}, t: (key) => dictionary.vi[key] });

export function LocaleProvider({ children }: React.PropsWithChildren) {
  const [language, setValue] = useState<AppLanguage>('vi'); const [ready, setReady] = useState(false);
  useEffect(() => { loadAppLanguage().then(setValue).finally(() => setReady(true)); }, []);
  const value = useMemo<LocaleValue>(() => ({ language, ready, setLanguage: async (next) => { await saveAppLanguage(next); setValue(next); }, t: (key) => dictionary[language][key] }), [language, ready]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export const useLocale = () => useContext(LocaleContext);
