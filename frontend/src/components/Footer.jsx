import React from 'react';
import { Shield, Sparkles, Database, CheckCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer
      style={{
        borderTop: '1px solid var(--border-color)',
        background: 'var(--bg-card)',
        padding: '3rem 0 2rem 0',
        marginTop: 'auto',
      }}
    >
      <div className="container">
        <div className="grid-4" style={{ marginBottom: '2.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'var(--gradient-brand)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Shield size={18} color="#fff" />
              </div>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {t('brand.name', 'SevaSetu')}
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('brand.footerSummary')}
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
              {t('footer.simulatedArch', 'Simulated Architecture')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <li style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Sparkles size={14} color="var(--accent-secondary)" /> {t('footer.engineDesc', 'Python Scikit-Learn Engine')}
              </li>
              <li style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Database size={14} color="var(--accent-emerald)" /> {t('footer.dbDesc', 'MongoDB Citizen Datastore')}
              </li>
              <li style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Shield size={14} color="var(--accent-primary)" /> {t('footer.blockchainDesc', 'Solidity Smart Contracts / Ganache')}
              </li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
              {t('footer.categoriesTitle', 'Scheme Categories')}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <li style={{ marginBottom: '0.4rem' }}>{t('categories.Agriculture')}</li>
              <li style={{ marginBottom: '0.4rem' }}>{t('categories.Education & Skills')}</li>
              <li style={{ marginBottom: '0.4rem' }}>{t('categories.Women & Child Development')}</li>
              <li style={{ marginBottom: '0.4rem' }}>{t('categories.Business & Entrepreneurship')}</li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
              {t('footer.securityTitle', 'Security & Audit')}
            </h4>
            <div
              style={{
                padding: '0.85rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
              }}
            >
              <div style={{ color: 'var(--accent-emerald)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.3rem' }}>
                <CheckCircle size={14} /> {t('footer.zeroPiiTitle', 'Zero PII on Chain')}
              </div>
              {t('footer.zeroPiiDesc')}
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            paddingTop: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          <div>{t('brand.allRights')}</div>
          <div>{t('brand.techStack')}</div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
