import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const LanguageSwitcher = ({ className = '', style = {} }) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`lang-switcher-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: 'rgba(255, 255, 255, 0.06)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-full)',
        padding: '3px',
        position: 'relative',
        userSelect: 'none',
        ...style,
      }}
      title="Switch Language / மொழியை மாற்றவும்"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          paddingLeft: '6px',
          paddingRight: '2px',
          color: 'var(--text-muted)',
        }}
      >
        <Globe size={14} color="var(--accent-secondary)" />
      </div>

      <button
        type="button"
        onClick={() => setLanguage('en')}
        style={{
          border: 'none',
          cursor: 'pointer',
          padding: '4px 10px',
          fontSize: '0.75rem',
          fontWeight: 600,
          borderRadius: 'var(--radius-full)',
          background: language === 'en' ? 'var(--gradient-brand)' : 'transparent',
          color: language === 'en' ? '#fff' : 'var(--text-secondary)',
          boxShadow: language === 'en' ? '0 2px 8px rgba(99, 102, 241, 0.4)' : 'none',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        English
      </button>

      <button
        type="button"
        onClick={() => setLanguage('ta')}
        style={{
          border: 'none',
          cursor: 'pointer',
          padding: '4px 10px',
          fontSize: '0.75rem',
          fontWeight: 600,
          borderRadius: 'var(--radius-full)',
          background: language === 'ta' ? 'var(--gradient-brand)' : 'transparent',
          color: language === 'ta' ? '#fff' : 'var(--text-secondary)',
          boxShadow: language === 'ta' ? '0 2px 8px rgba(99, 102, 241, 0.4)' : 'none',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        தமிழ்
      </button>
    </div>
  );
};

export default LanguageSwitcher;
