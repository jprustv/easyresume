'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { en } from '../locales/en';
import { pt } from '../locales/pt';

type Language = 'en' | 'pt';
type Translations = typeof en;

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode; initialLanguage?: Language }> = ({ children, initialLanguage }) => {
  const getInitialLanguage = (): Language => {
    // Client-side localStorage override
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('resumegen_lang');
        if (saved === 'pt' || saved === 'en') return saved as Language;
      } catch (e) {
        // ignore errors reading localStorage
      }
    }

    // Browser language fallback
    if (typeof navigator !== 'undefined') {
      const browserLang = navigator.language.toLowerCase();
      return browserLang.startsWith('pt') ? 'pt' : 'en';
    }

    // Default
    return 'en';
  };

  const [language, setLanguage] = useState<Language>(() => {
    if (initialLanguage === 'pt' || initialLanguage === 'en') return initialLanguage as Language;
    return getInitialLanguage();
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('resumegen_lang', language);
    } catch (e) {
      // ignore write errors
    }
  }, [language]);

  const translations: Record<Language, Translations> = {
    en,
    pt,
  };

  const t = (path: string): string => {
    const keys = path.split('.');
    let current: any = translations[language];
    
    for (const key of keys) {
      if (current[key] === undefined) {
        console.warn(`Translation missing for key: ${path} in language: ${language}`);
        return path;
      }
      current = current[key];
    }
    
    return current as string;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
