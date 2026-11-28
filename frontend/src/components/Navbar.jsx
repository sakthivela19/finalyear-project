import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeSwitcher from './ThemeSwitcher';
import UserAvatar from './UserAvatar';
import NotificationBell from './NotificationBell';
import {
  Shield,
  Sparkles,
  User,
  LogOut,
  CheckCircle2,
  LayoutDashboard,
  Compass,
  FileText,
  ShieldCheck,
  Layers,
  ArrowLeftRight,
  Bookmark,
  ShieldAlert,
  Users,
  BarChart3,
} from 'lucide-react';
import { useSavedSchemes } from '../context/SavedSchemesContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { t, isTamil } = useLanguage();
  const { savedCount } = useSavedSchemes();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    const confirmText = isTamil
      ? 'நீங்கள் நிச்சயமாக வெளியேற விரும்புகிறீர்களா?'
      : 'Are you sure you want to sign out?';
    if (window.confirm(confirmText)) {
      logout();
      navigate('/login');
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header
      style={{
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--navbar-bg)',
        backdropFilter: 'blur(20px)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '74px',
          gap: '1rem',
        }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: 'var(--text-primary)',
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
            }}
          >
            <Shield size={20} color="#fff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                {t('brand.name', 'SevaSetu')}
              </span>
              <span className="badge badge-indigo" style={{ fontSize: '0.62rem', padding: '0.12rem 0.4rem' }}>
                {t('brand.tagline', 'AI + Web3')}
              </span>
            </div>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1 }}>
              {t('brand.subtitle', 'Gov Scheme Recommendation & Verification Portal')}
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        {/* Navigation Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '1.15rem' }}>
          {user?.role === 'admin' ? (
            /* ADMIN-ONLY NAVIGATION BAR */
            <>
              <Link
                to="/admin?tab=overview"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color:
                    location.pathname === '/admin' &&
                    (!location.search || location.search.includes('tab=overview'))
                      ? 'var(--accent-secondary)'
                      : 'var(--text-secondary)',
                }}
              >
                <BarChart3 size={15} />
                {t('admin.tabs.overview', 'Overview')}
              </Link>

              <Link
                to="/admin?tab=applications"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color:
                    location.pathname === '/admin' && location.search.includes('tab=applications')
                      ? 'var(--accent-secondary)'
                      : 'var(--text-secondary)',
                }}
              >
                <FileText size={15} />
                {t('admin.tabs.applications', 'Workflow')}
              </Link>

              <Link
                to="/admin?tab=schemes"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color:
                    location.pathname === '/admin' && location.search.includes('tab=schemes')
                      ? 'var(--accent-secondary)'
                      : 'var(--text-secondary)',
                }}
              >
                <Compass size={15} />
                {t('admin.tabs.schemes', 'Schemes')}
              </Link>

              <Link
                to="/admin?tab=tamper"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color:
                    location.pathname === '/admin' && location.search.includes('tab=tamper')
                      ? '#fff'
                      : '#fb7185',
                  background:
                    location.pathname === '/admin' && location.search.includes('tab=tamper')
                      ? '#e11d48'
                      : 'rgba(244, 63, 94, 0.15)',
                  padding: '0.25rem 0.65rem',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid rgba(244, 63, 94, 0.35)',
                }}
              >
                <ShieldAlert
                  size={14}
                  color={
                    location.pathname === '/admin' && location.search.includes('tab=tamper')
                      ? '#fff'
                      : '#fb7185'
                  }
                />
                {t('admin.tabs.tamper', 'Tamper Audit')}
              </Link>

              <Link
                to="/blockchain"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: isActive('/blockchain') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                }}
              >
                <Layers size={15} color="var(--accent-emerald)" />
                {t('nav.blockchain', 'Blockchain Ledger')}
              </Link>
            </>
          ) : (
            /* CITIZEN & PUBLIC NAVIGATION BAR */
            <>
              <Link
                to="/schemes"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: isActive('/schemes') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                }}
              >
                <Compass size={15} /> {t('nav.schemes', 'Schemes')}
              </Link>

              <Link
                to="/ai-recommender"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: isActive('/ai-recommender') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                }}
              >
                <Sparkles size={15} color="var(--accent-gold)" /> {t('nav.aiRecommender', 'AI Recommender')}
              </Link>

              <Link
                to="/blockchain"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  color: isActive('/blockchain') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                }}
              >
                <Layers size={15} color="var(--accent-emerald)" /> {t('nav.blockchain', 'Blockchain Ledger')}
              </Link>

              {isAuthenticated && (
                <>
                  <Link
                    to="/dashboard"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: isActive('/dashboard') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                    }}
                  >
                    <LayoutDashboard size={15} /> {t('nav.dashboard', 'Dashboard')}
                  </Link>

                  <Link
                    to="/saved"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: isActive('/saved') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                      position: 'relative',
                    }}
                  >
                    <Bookmark size={15} /> {t('nav.saved', 'Saved')}
                    {savedCount > 0 && (
                      <span
                        style={{
                          background: 'var(--accent-primary)',
                          color: '#fff',
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          padding: '0.05rem 0.35rem',
                          borderRadius: '10px',
                          lineHeight: 1.2,
                        }}
                      >
                        {savedCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/applications"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: isActive('/applications') ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                    }}
                  >
                    <FileText size={15} /> {t('nav.applications', 'Applications')}
                  </Link>
                </>
              )}
            </>
          )}
        </nav>

        {/* Right CTA / Language Switcher, Theme Switcher & Auth Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {/* Language Switcher */}
          <LanguageSwitcher />

          {/* Theme Switcher (Dark / Light toggle) */}
          <ThemeSwitcher />

          {/* Notifications Bell Icon - Strictly displayed for individual user after login, NEVER on /login or /register */}
          {isAuthenticated && user && !['/login', '/register'].includes(location.pathname) && (
            <NotificationBell />
          )}

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Link
                to={user?.role === 'admin' ? '/admin' : '/profile'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.35rem 0.75rem',
                  background: user?.role === 'admin' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                  borderRadius: 'var(--radius-full)',
                  border: user?.role === 'admin' ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                }}
              >
                <UserAvatar user={user} size="sm" showBadge />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.1 }}>
                    {user?.name?.split(' ')[0] || (user?.role === 'admin' ? 'Administrator' : t('nav.citizen', 'Citizen'))}
                  </div>
                  <div
                    style={{
                      fontSize: '0.65rem',
                      color: user?.role === 'admin' ? '#f59e0b' : 'var(--accent-emerald)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.2rem',
                    }}
                  >
                    {user?.role === 'admin' ? <Shield size={9} /> : <CheckCircle2 size={9} />}
                    {user?.role === 'admin' ? 'Chief Admin' : t('nav.verifiedId', 'Verified ID')}
                  </div>
                </div>
              </Link>

              {/* Explicit Sign Out Button with Confirmation */}
              <button
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                title={t('nav.logout', 'Sign Out')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                  padding: '0.35rem 0.75rem',
                  color: '#fb7185',
                  borderColor: 'rgba(244, 63, 94, 0.35)',
                  background: 'rgba(244, 63, 94, 0.08)',
                  fontWeight: 600,
                }}
              >
                <LogOut size={14} />
                <span>{t('nav.logout', 'Sign Out')}</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                {t('nav.login', 'Login')}
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                {t('nav.register', 'Register')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
