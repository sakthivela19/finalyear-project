import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Shield, Lock, User, ArrowRight, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';

const Login = () => {
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [blockchainVerifying, setBlockchainVerifying] = useState(false);

  const { user, isAuthenticated, login, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('role') === 'admin' || params.get('admin') === 'true') {
      setIsAdminMode(true);
    }
  }, [location.search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setBlockchainVerifying(true);

    try {
      const portalMode = isAdminMode ? 'admin' : 'citizen';
      const result = await login(username, password, portalMode);
      if (result.success) {
        // Read user data from response / localStorage to verify role matches selected portal
        const userDataStr = localStorage.getItem('gov_user_data');
        const loggedUser = result.user || (userDataStr ? JSON.parse(userDataStr) : null);

        if (isAdminMode && loggedUser?.role !== 'admin') {
          logout();
          setError('Access Denied: Non-administrator credentials cannot sign in on the Admin Portal side.');
          return;
        }
        if (!isAdminMode && loggedUser?.role === 'admin') {
          logout();
          setError('Administrator credentials detected. Please switch to the Admin Portal tab to sign in.');
          return;
        }

        if (loggedUser?.role === 'admin') {
          navigate('/admin', { replace: true });
        } else {
          const from = location.state?.from?.pathname || '/dashboard';
          navigate(from, { replace: true });
        }
      } else {
        setError(result.message || 'Login failed. Please check credentials.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
      setBlockchainVerifying(false);
    }
  };

  const handleQuickDemo = (demoUsername, demoPass, isAdmin = false) => {
    setIsAdminMode(isAdmin);
    setUsername(demoUsername);
    setPassword(demoPass);
  };

  return (
    <div
      className="container"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 180px)',
        padding: '2rem 1rem',
      }}
    >
      <div className="glass-card" style={{ maxWidth: '480px', width: '100%', padding: '2.5rem' }}>
        {/* Mode Selector Tabs (Citizen vs Admin) */}
        <div
          style={{
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.04)',
            padding: '0.3rem',
            borderRadius: 'var(--radius-full)',
            marginBottom: '1.75rem',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setError('');
            }}
            className={`btn btn-sm ${!isAdminMode ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, borderRadius: 'var(--radius-full)', border: 'none' }}
          >
            <User size={14} /> {t('auth.citizenLogin', 'Citizen Login')}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(true);
              setError('');
            }}
            className={`btn btn-sm ${isAdminMode ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1, borderRadius: 'var(--radius-full)', border: 'none', background: isAdminMode ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'transparent' }}
          >
            <Shield size={14} /> {t('admin.navAdmin', 'Admin Portal')}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: isAdminMode ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'var(--gradient-brand)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.75rem',
              boxShadow: isAdminMode ? '0 4px 18px rgba(245, 158, 11, 0.4)' : '0 4px 18px rgba(99, 102, 241, 0.4)',
            }}
          >
            <Shield size={28} color="#fff" />
          </div>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.3rem' }}>
            {isAdminMode ? t('admin.portalTitle', 'Chief Administrator Login') : t('auth.citizenLogin', 'Citizen Identity Login')}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {isAdminMode
              ? t('admin.portalSubtitle', 'Government Scheme Administration & Verification Portal')
              : t('auth.loginGateway', 'Zero-Knowledge Blockchain Identity Verification')}
          </p>
        </div>

        {/* Blockchain verification indicator */}
        {blockchainVerifying && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: 'rgba(99, 102, 241, 0.15)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              color: '#a5b4fc',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <Sparkles size={16} color="var(--accent-secondary)" />
            {t('auth.verifyingBlockchain', 'Cryptographically verifying identity on Blockchain ledger...')}
          </div>
        )}

        {/* Redirect notice */}
        {location.state?.message && !error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#fcd34d',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Lock size={16} />
            {location.state.message}
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: 'rgba(244, 63, 94, 0.15)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{t('auth.usernameOrEmail', 'Username or Email')}</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                required
                className="form-input"
                placeholder={isAdminMode ? 'admin or admin@sevasetu.gov.in' : t('auth.usernamePlaceholder', 'e.g. farmer_sakthi')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">{t('auth.password', 'Password')}</label>
            <input
              type="password"
              required
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              width: '100%',
              marginBottom: '1.25rem',
              background: isAdminMode ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'var(--gradient-brand)',
            }}
          >
            {loading
              ? t('auth.verifyingOnChainBtn', 'Verifying on Chain...')
              : isAdminMode
              ? 'Sign In to Admin Portal'
              : t('auth.signInBlockchain', 'Sign In with Blockchain Proof')} <ArrowRight size={16} />
          </button>
        </form>

        {/* Demo Quick Fill for Reviewers / Examiners */}
        <div
          style={{
            padding: '0.85rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px dashed var(--border-color)',
            marginBottom: '1.25rem',
            fontSize: '0.8rem',
          }}
        >
          <div style={{ color: 'var(--accent-secondary)', fontWeight: 600, marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Sparkles size={13} color="var(--accent-gold)" /> {t('auth.demoQuickFill', 'One-Click Demo Fill:')}
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {isAdminMode ? (
              <button
                type="button"
                onClick={() => handleQuickDemo('admin', 'admin123', true)}
                className="btn btn-secondary btn-sm"
                style={{
                  fontSize: '0.78rem',
                  padding: '0.35rem 0.75rem',
                  borderColor: '#f59e0b',
                  color: '#fcd34d',
                  background: 'rgba(245, 158, 11, 0.12)',
                  width: '100%',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                👑 Auto-Fill Chief Admin Credentials (@admin / admin123)
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('farmer_sakthi', 'password123', false)}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
                >
                  🌾 @farmer_sakthi
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('student_sakthi', 'password123', false)}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
                >
                  🎓 @student_sakthi
                </button>
              </>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {isAdminMode ? (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              🔒 Chief Administrator Console. Access restricted to authorized portal authorities.
            </span>
          ) : (
            <>
              {t('auth.noAccount', "Don't have a verified profile?")}{' '}
              <Link to="/register" style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>
                {t('auth.registerProfile', 'Register Citizen Profile')}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
