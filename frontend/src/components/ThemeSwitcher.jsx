import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const ThemeSwitcher = ({ className = '', style = {} }) => {
  const { theme, toggleTheme, isDark } = useTheme();
  const { isTamil } = useLanguage();

  const title = isDark
    ? isTamil
      ? 'ஒளி முறைக்கு மாற்றவும் (Switch to Light Mode)'
      : 'Switch to Light Mode'
    : isTamil
    ? 'இருள் முறைக்கு மாற்றவும் (Switch to Dark Mode)'
    : 'Switch to Dark Mode';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-switcher-btn ${className}`}
      title={title}
      aria-label={title}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '36px',
        borderRadius: 'var(--radius-full)',
        background: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)',
        border: '1px solid var(--border-color)',
        color: isDark ? 'var(--accent-gold)' : '#f59e0b',
        cursor: 'pointer',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        ...style,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.08)';
        e.currentTarget.style.borderColor = 'var(--accent-gold)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
        e.currentTarget.style.borderColor = 'var(--border-color)';
      }}
    >
      {isDark ? (
        <Sun size={17} style={{ transition: 'transform 0.3s ease', transform: 'rotate(0deg)' }} />
      ) : (
        <Moon size={17} style={{ color: 'var(--accent-primary)', transition: 'transform 0.3s ease' }} />
      )}
    </button>
  );
};

export default ThemeSwitcher;
