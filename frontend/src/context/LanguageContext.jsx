import React, { createContext, useContext, useState, useEffect } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../translations/translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('hs_language') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('hs_language', language);
  }, [language]);

  const t = (path) => {
    const keys = path.split('.');
    const getFrom = (obj) =>
      keys.reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);

    return getFrom(TRANSLATIONS[language]) ?? getFrom(TRANSLATIONS.en) ?? path;
  };

  const currentLanguageObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languages: LANGUAGES,
        speechCode: currentLanguageObj.speechCode,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
