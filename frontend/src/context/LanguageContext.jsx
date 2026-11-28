import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/translations';
import speechService from '../utils/speechService';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  // Read saved preference from localStorage or default to 'en'
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem('sevasetu_language');
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (newLang) => {
    const validLang = newLang === 'ta' ? 'ta' : 'en';
    // Immediately stop any ongoing audio playback from previous language
    try {
      speechService.stop();
    } catch (e) {
      console.warn('Error stopping speech on language change:', e);
    }
    setLanguageState(validLang);
    try {
      localStorage.setItem('sevasetu_language', validLang);
      document.documentElement.lang = validLang;
    } catch (e) {
      console.error('Failed to save language preference:', e);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ta' : 'en');
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  /**
   * Helper to look up nested translation key (e.g. 'nav.schemes')
   * Optional interpolation with params: { count: 5, age: 24 }
   */
  const t = (keyPath, defaultText = '', params = {}) => {
    if (!keyPath) return defaultText;

    const currentDict = translations[language] || translations.en;
    const fallbackDict = translations.en;

    const resolve = (dict) => {
      const keys = keyPath.split('.');
      let current = dict;
      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = current[k];
        } else {
          return null;
        }
      }
      return current;
    };

    let val = resolve(currentDict);
    if (val === null || val === undefined) {
      val = resolve(fallbackDict);
    }
    if (val === null || val === undefined) {
      val = defaultText || keyPath;
    }

    if (typeof val === 'string' && params && Object.keys(params).length > 0) {
      Object.keys(params).forEach((paramKey) => {
        val = val.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(params[paramKey]));
      });
    }

    return val;
  };

  /**
   * Helper to localize category
   */
  const getCategoryText = (category) => {
    if (!category) return '';
    const dict = translations[language]?.categories || translations.en.categories;
    return dict[category] || category;
  };

  /**
   * Helper to localize benefit type
   */
  const getBenefitTypeText = (benefitType) => {
    if (!benefitType) return '';
    const dict = translations[language]?.benefitTypes || translations.en.benefitTypes;
    return dict[benefitType] || benefitType;
  };

  /**
   * Helper to localize status label
   */
  const getStatusText = (status) => {
    if (!status) return '';
    const dict = translations[language]?.status || translations.en.status;
    return dict[status] || status;
  };

  /**
   * Helper to localize scheme fields (name, department, description)
   */
  const getSchemeDetails = (scheme) => {
    if (!scheme) return { name: '', department: '', description: '', category: '', benefitType: '' };

    const code = scheme.schemeCode;
    const catalog = translations[language]?.schemesCatalog || {};
    const localized = catalog[code];

    return {
      name: localized?.name || scheme.schemeName,
      department: localized?.department || scheme.department,
      description: localized?.description || scheme.description,
      category: getCategoryText(scheme.category),
      benefitType: getBenefitTypeText(scheme.benefitType),
    };
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        isTamil: language === 'ta',
        setLanguage,
        toggleLanguage,
        t,
        getCategoryText,
        getBenefitTypeText,
        getStatusText,
        getSchemeDetails,
      }}
    >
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

export default LanguageContext;
