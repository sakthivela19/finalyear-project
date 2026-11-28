import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Sparkles, Database, Lock, CheckCircle2, ArrowRight, Compass, Users, IndianRupee, FileCheck, Layers } from 'lucide-react';
import api from '../services/api';
import SchemeCard from '../components/SchemeCard';
import EligibilityModal from '../components/EligibilityModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Home = () => {
  const [featuredSchemes, setFeaturedSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const res = await api.get('/schemes');
        if (res.data.success) {
          setFeaturedSchemes(res.data.schemes.slice(0, 3));
        }
      } catch (err) {
        console.error('Error fetching schemes:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, []);

  const handleViewDetails = (scheme) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { message: 'Please login or register to view full scheme details, eligibility criteria, and benefits.' } });
    } else {
      setSelectedScheme(scheme);
    }
  };

  const handleApply = (scheme) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { message: 'Please login or register to apply for this government scheme.' } });
    } else {
      setSelectedScheme(scheme);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section
        style={{
          padding: '5rem 0 4rem 0',
          position: 'relative',
          overflow: 'hidden',
          textAlign: 'center',
        }}
      >
        <div className="container" style={{ maxWidth: '920px' }}>
          <div
            className="badge badge-indigo"
            style={{
              marginBottom: '1.5rem',
              padding: '0.4rem 1rem',
              fontSize: '0.85rem',
              gap: '0.5rem',
            }}
          >
            <Sparkles size={14} /> {t('home.badge')}
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              marginBottom: '1.5rem',
            }}
          >
            {t('home.heroTitle1')}{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 50%, #10b981 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {t('home.heroTitleHighlight')}
            </span>{' '}
            {t('home.heroTitle2')}
          </h1>

          <p
            style={{
              fontSize: 'clamp(1rem, 2vw, 1.25rem)',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              marginBottom: '2.5rem',
            }}
          >
            {t('home.heroSubtitle')}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
              marginBottom: '3.5rem',
            }}
          >
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="btn btn-primary btn-lg">
              {isAuthenticated ? t('home.goToDashboard') : t('home.loginToCheck')} <ArrowRight size={18} />
            </Link>
            <Link to={isAuthenticated ? '/schemes' : '/login'} className="btn btn-secondary btn-lg">
              <Compass size={18} /> {isAuthenticated ? t('home.browseAllSchemes') : t('home.loginToView')}
            </Link>
          </div>

          {/* Quick Stats Strip */}
          <div
            className="glass-card grid-3"
            style={{
              padding: '1.5rem',
              textAlign: 'center',
              maxWidth: '800px',
              margin: '0 auto',
            }}
          >
            <div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-secondary)' }}>
                14+
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('home.statSchemesActive')}</div>
            </div>
            <div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>
                ₹50 Lakhs+
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('home.statMaxAid')}</div>
            </div>
            <div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                100%
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('home.statAuditTrail')}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Pillars Architecture Section */}
      <section style={{ padding: '4rem 0', background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 3rem auto' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>
              {t('home.pillarsTitle')}
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>
              {t('home.pillarsSubtitle')}
            </p>
          </div>

          <div className="grid-4">
            <div className="glass-card">
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <Shield size={24} color="var(--accent-primary)" />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{t('home.pillar1Title')}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {t('home.pillar1Desc')}
              </p>
            </div>

            <div className="glass-card">
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(6, 182, 212, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <FileCheck size={24} color="var(--accent-secondary)" />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{t('home.pillar2Title')}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {t('home.pillar2Desc')}
              </p>
            </div>

            <div className="glass-card">
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <Sparkles size={24} color="var(--accent-emerald)" />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{t('home.pillar3Title')}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {t('home.pillar3Desc')}
              </p>
            </div>

            <div className="glass-card">
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <Layers size={24} color="var(--accent-gold)" />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{t('home.pillar4Title')}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {t('home.pillar4Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Schemes Section */}
      <section style={{ padding: '4.5rem 0' }}>
        <div className="container">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginBottom: '2.5rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div className="badge badge-emerald" style={{ marginBottom: '0.5rem' }}>
                {t('home.featuredBadge')}
              </div>
              <h2 style={{ fontSize: '2rem' }}>{t('home.featuredTitle')}</h2>
            </div>
            <Link to={isAuthenticated ? '/schemes' : '/login'} className="btn btn-secondary">
              {isAuthenticated ? t('home.viewAllSchemes') : t('home.loginToView')} <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              {t('home.loadingSchemes')}
            </div>
          ) : (
            <div className="grid-3">
              {featuredSchemes.map((scheme) => (
                <SchemeCard
                  key={scheme._id}
                  scheme={scheme}
                  matchScore={85}
                  onViewDetails={handleViewDetails}
                  onApply={handleApply}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Modal View (Only accessible for authenticated citizens) */}
      {selectedScheme && isAuthenticated && (
        <EligibilityModal
          scheme={selectedScheme}
          matchScore={85}
          onClose={() => setSelectedScheme(null)}
          onApplicationSubmitted={() => {
            setTimeout(() => {
              setSelectedScheme(null);
              navigate('/applications');
            }, 1500);
          }}
        />
      )}
    </div>
  );
};

export default Home;
