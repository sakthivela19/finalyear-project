import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import {
  Sparkles,
  Shield,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  ArrowRight,
  TrendingUp,
  Landmark,
  Compass,
  Layers,
  Calendar,
  Phone,
  Fingerprint,
  LogOut,
  ArrowLeftRight,
  Bookmark,
  ShieldAlert,
  Users,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  BarChart3,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { useSavedSchemes } from '../context/SavedSchemesContext';
import SchemeCard from '../components/SchemeCard';
import EligibilityModal from '../components/EligibilityModal';
import StatusBadge from '../components/StatusBadge';
import UserAvatar from '../components/UserAvatar';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { t, isTamil } = useLanguage();
  const { savedCount } = useSavedSchemes();
  const navigate = useNavigate();
  const [eligibleData, setEligibleData] = useState({
    totalEvaluated: 0,
    eligibleCount: 0,
    schemes: [],
    topMatches: [],
  });
  const [recentApps, setRecentApps] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [selectedScore, setSelectedScore] = useState(null);
  const [selectedReasons, setSelectedReasons] = useState([]);

  const completeness = user?.completenessScore || 85;

  const cert = user?.incomeCertificate;
  const isIncomeCertExpired = Boolean(
    cert &&
      (cert.verificationStatus === 'EXPIRED' ||
        (cert.expiryDate && new Date(cert.expiryDate) < new Date()) ||
        (cert.issueDate && Date.now() - new Date(cert.issueDate).getTime() > 366 * 24 * 60 * 60 * 1000))
  );

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin', { replace: true });
      return;
    }

    const fetchDashboardData = async () => {
      try {
        const [eligRes, appsRes] = await Promise.all([
          api.get('/schemes/eligible/me'),
          api.get('/applications/my'),
        ]);

        if (eligRes?.data?.success) {
          setEligibleData(eligRes.data);
        }

        if (appsRes?.data?.success) {
          setRecentApps(appsRes.data.applications.slice(0, 3));
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  const handleOpenDetails = (scheme, score, reasons) => {
    setSelectedScheme(scheme);
    setSelectedScore(score);
    setSelectedReasons(reasons);
  };

  const handleApplicationSuccess = (newApp) => {
    setRecentApps((prev) => [newApp, ...prev.slice(0, 2)]);
    setTimeout(() => {
      setSelectedScheme(null);
    }, 1200);
  };

  const handleSignOut = () => {
    const confirmText = isTamil
      ? 'நீங்கள் நிச்சயமாக வெளியேற விரும்புகிறீர்களா?'
      : 'Are you sure you want to sign out?';
    if (window.confirm(confirmText)) {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem' }}>
      {/* Top Banner / Citizen Greeting */}
      <div
        className="hero-greeting-card"
        style={{
          marginBottom: '2rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <UserAvatar user={user} size="lg" showBadge />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '1.75rem' }}>
                  {t('dashboard.welcome')}, {user?.name || t('nav.citizen', 'Citizen')}
                </h1>
                <span className="badge badge-emerald">
                  <CheckCircle2 size={12} /> @{user?.username || 'citizen_user'}
                </span>
                <span className="badge badge-indigo">
                  {user?.citizenId || 'CIT-1029'}
                </span>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.8rem' }}>
                <span>🎂 {t('dashboard.dob')}: <strong style={{ color: 'var(--text-primary)' }}>{user?.dob || 'N/A'}</strong> ({user?.age || 24} {t('schemeCard.yrs')})</span>
                <span>📱 <strong style={{ color: 'var(--text-primary)' }}>{user?.mobileNumber || user?.phone || '9876543210'}</strong></span>
                <span>🪪 ஆதார் / Aadhaar: <strong style={{ color: 'var(--accent-secondary)' }}>{user?.aadhaarMasked || 'XXXX-XXXX-1234'}</strong> ({t('dashboard.verified')})</span>
              </div>
            </div>
          </div>

          <div style={{ minWidth: '220px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.4rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{t('dashboard.profileCompleteness')}</span>
              <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>{completeness}%</span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: `${completeness}%` }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
              <Link to="/profile" style={{ fontSize: '0.78rem', color: 'var(--accent-secondary)' }}>
                {t('dashboard.editProfile')}
              </Link>
              <button
                onClick={handleSignOut}
                className="btn btn-secondary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.75rem',
                  padding: '0.2rem 0.6rem',
                  color: '#fb7185',
                  borderColor: 'rgba(244, 63, 94, 0.3)',
                  background: 'rgba(244, 63, 94, 0.08)',
                }}
              >
                <LogOut size={12} /> {t('nav.logout', 'Sign Out')}
              </button>
            </div>
          </div>
        </div>

        {/* On-chain Blockchain Identity Strip */}
        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Shield size={14} color="var(--accent-gold)" />
            <span>{t('dashboard.smartContractProof')}</span>
            <code style={{ color: 'var(--accent-secondary)', fontFamily: 'monospace' }}>
              {user?.blockchainTxHash || '0x4f82a17b093de12f...c94a'}
            </code>
          </div>
          <div style={{ color: 'var(--accent-emerald)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <CheckCircle2 size={12} /> {t('dashboard.onChainValidated')}
          </div>
        </div>
      </div>

      {/* Outdated Income Certificate Restriction Banner */}
      {isIncomeCertExpired && (
        <div
          className="glass-card"
          style={{
            marginBottom: '2rem',
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(225, 29, 72, 0.18) 100%)',
            borderColor: 'rgba(239, 68, 68, 0.4)',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AlertCircle size={22} color="#f87171" />
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#f87171', fontSize: '0.95rem' }}>
                {isTamil
                  ? '🚫 அரசு திட்ட விண்ணப்பங்கள் தற்காலிகமாக தடை செய்யப்பட்டுள்ளன'
                  : '🚫 Government Scheme Applications Currently Restricted'}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.4 }}>
                {isTamil
                  ? 'சட்டப்பூர்வ விதிகளின்படி வருமானச் சான்றிதழ் 1 ஆண்டு (365 நாட்கள்) மட்டுமே செல்லுபடியாகும். உங்கள் சான்றிதழ் காலாவதியாகிவிட்டது. நலத்திட்டங்களுக்கு விண்ணப்பிக்க புதிய சான்றிதழைப் பதிவேற்றிப் புதுப்பிக்கவும்.'
                  : 'Statutory 1-Year Validity Rule: Your State Revenue Income Certificate is outdated/expired (> 365 days). You cannot apply for any welfare schemes until you upload a renewed certificate.'}
              </div>
            </div>
          </div>
          <Link
            to="/profile"
            className="btn btn-secondary btn-sm"
            style={{ borderColor: 'rgba(239, 68, 68, 0.4)', color: '#f87171', background: 'rgba(239, 68, 68, 0.08)' }}
          >
            {isTamil ? 'சான்றிதழைப் புதுப்பிக்கவும் →' : 'Renew Certificate in Profile →'}
          </Link>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADMIN-SPECIFIC SECTION: KPI CARDS, WORKFLOW PIPELINE & TAMPER MONITOR */}
      {/* ========================================================================= */}
      {user?.role === 'admin' ? (
        <div style={{ marginBottom: '2.5rem' }}>
          {/* Top 4 KPI Cards Grid (Matches Admin Portal) */}
          <div className="grid grid-4" style={{ gap: '1.25rem', marginBottom: '2rem' }}>
            {/* 1. Total Citizens */}
            <div className="glass-card" style={{ padding: '1.5rem', borderTop: '4px solid #6366f1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>
                    {isTamil ? 'மொத்த குடிமக்கள்' : 'TOTAL CITIZENS'}
                  </p>
                  <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.35rem 0' }}>
                    {adminStats?.users?.total ?? 16}
                  </h2>
                </div>
                <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.15)' }}>
                  <Users size={22} color="#6366f1" />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.78rem' }}>
                <span className="badge badge-emerald" style={{ padding: '0.15rem 0.45rem' }}>
                  <CheckCircle2 size={10} /> {adminStats?.users?.verified ?? 0} Verified
                </span>
                <span className="badge badge-rose" style={{ padding: '0.15rem 0.45rem' }}>
                  <XCircle size={10} /> {adminStats?.users?.nonVerified ?? 16} Unverified
                </span>
              </div>
            </div>

            {/* 2. Total Applications */}
            <div className="glass-card" style={{ padding: '1.5rem', borderTop: '4px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>
                    {isTamil ? 'மொத்த விண்ணப்பங்கள்' : 'TOTAL APPLICATIONS'}
                  </p>
                  <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.35rem 0' }}>
                    {adminStats?.applications?.total ?? 14}
                  </h2>
                </div>
                <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)' }}>
                  <FileText size={22} color="#10b981" />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.78rem' }}>
                <span className="badge badge-emerald" style={{ padding: '0.15rem 0.45rem' }}>
                  <CheckCircle2 size={10} /> {adminStats?.applications?.approved ?? 3} Approved
                </span>
                <span className="badge badge-amber" style={{ padding: '0.15rem 0.45rem' }}>
                  <Clock size={10} /> {adminStats?.applications?.inProcessing ?? 9} Pending
                </span>
              </div>
            </div>

            {/* 3. Total Schemes */}
            <div className="glass-card" style={{ padding: '1.5rem', borderTop: '4px solid #f59e0b' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>
                    {isTamil ? 'மொத்த திட்டங்கள்' : 'TOTAL SCHEMES'}
                  </p>
                  <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.35rem 0' }}>
                    {adminStats?.schemes?.total ?? 50}
                  </h2>
                </div>
                <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)' }}>
                  <Compass size={22} color="#f59e0b" />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.78rem' }}>
                <span className="badge badge-indigo" style={{ padding: '0.15rem 0.45rem' }}>
                  {adminStats?.schemes?.total ?? 50} Total in Database
                </span>
              </div>
            </div>

            {/* 4. Expired / Outdated Documents */}
            <div className="glass-card" style={{ padding: '1.5rem', borderTop: '4px solid #f43f5e' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>
                    {isTamil ? 'காலாவதியான சான்றிதழ்கள்' : 'EXPIRED / OUTDATED'}
                  </p>
                  <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.35rem 0', color: '#f43f5e' }}>
                    {adminStats?.certificates?.expired ?? 2}
                  </h2>
                </div>
                <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(244, 63, 94, 0.15)' }}>
                  <AlertTriangle size={22} color="#f43f5e" />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.78rem' }}>
                <span className="badge badge-emerald" style={{ padding: '0.15rem 0.45rem' }}>
                  {adminStats?.certificates?.valid ?? 6} Valid (1-Yr Rule)
                </span>
                <Link to="/admin?tab=certificates" style={{ color: 'var(--accent-secondary)', textDecoration: 'underline', fontSize: '0.75rem' }}>
                  View All & Send SMS
                </Link>
              </div>
            </div>
          </div>

          {/* Workflow Stage Pipeline Visualizer */}
          <div className="glass-card" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={18} color="var(--accent-secondary)" />
              {isTamil ? 'விண்ணப்ப சரிபார்ப்பு பணிப்பாய்வு நிலை' : 'Application Verification Workflow Stage Pipeline'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  1. Applied / Submitted
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#38bdf8' }}>
                  {adminStats?.stagePipeline?.applied ?? 8}
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  2. Cert Verification
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fbbf24' }}>
                  {adminStats?.stagePipeline?.certVerification ?? 0}
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  3. Dept Processing
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#c084fc' }}>
                  {adminStats?.stagePipeline?.deptProcessing ?? 1}
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  4. Approved & Accepted
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#34d399' }}>
                  {adminStats?.stagePipeline?.approved ?? 3}
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  5. Benefit Disbursed
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10b981' }}>
                  {adminStats?.stagePipeline?.disbursed ?? 0}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* REGULAR CITIZEN METRICS ROW */
        /* ========================================================================= */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
          <div className="glass-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  {t('dashboard.eligibleSchemes')}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-emerald)', marginTop: '0.2rem' }}>
                  {eligibleData.eligibleCount} <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{t('dashboard.of')} {eligibleData.totalEvaluated}</span>
                </div>
              </div>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Sparkles size={20} color="var(--accent-emerald)" />
              </div>
            </div>
          </div>

          {/* Saved Schemes Collection Card */}
          <Link
            to="/saved"
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              textDecoration: 'none',
              display: 'block',
              transition: 'transform 0.2s ease, border-color 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  {isTamil ? 'சேமிக்கப்பட்டவை' : 'Saved Schemes'}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '0.2rem' }}>
                  {savedCount} <span style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)', fontWeight: 500 }}>{isTamil ? 'தொகுப்பு →' : 'View →'}</span>
                </div>
              </div>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bookmark size={20} color="var(--accent-primary)" fill="rgba(99, 102, 241, 0.3)" />
              </div>
            </div>
          </Link>

          <div className="glass-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  {t('dashboard.activeApplications')}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '0.2rem' }}>
                  {recentApps.length}
                </div>
              </div>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={20} color="var(--accent-primary)" />
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  {t('dashboard.aadhaarAuth')}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <CheckCircle2 size={16} /> {t('dashboard.uidaiVerified')}
                </div>
              </div>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Fingerprint size={20} color="var(--accent-emerald)" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schemes Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.5rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div className="badge badge-indigo" style={{ marginBottom: '0.4rem' }}>
                {user?.role === 'admin' ? (
                  <>
                    <Layers size={12} /> {isTamil ? 'அரசு திட்டங்கள் அட்டவணை' : 'OFFICIAL CATALOGUE & DIRECTORY'}
                  </>
                ) : (
                  <>
                    <Sparkles size={12} /> {t('dashboard.aiRuleMatched')}
                  </>
                )}
              </div>
              <h2 style={{ fontSize: '1.6rem' }}>
                {user?.role === 'admin'
                  ? isTamil
                    ? 'அனைத்து அரசு திட்டங்கள் (நிர்வாக பார்வை)'
                    : 'Available Government Schemes'
                  : t('dashboard.topRecommended')}
              </h2>
              {user?.role === 'admin' && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                  {isTamil
                    ? 'அனைத்து அதிகாரப்பூர்வ அரசு திட்டங்களின் பட்டியல் (நிர்வாகப் பயனர்களுக்கு பரிந்துரை/பொருந்தும் சதவீதங்கள் காட்டப்படாது).'
                    : 'Displaying complete catalogue for administrative review (AI recommendation match scores disabled for Administrator).'}
                </p>
              )}
            </div>
            <Link to="/schemes" className="btn btn-secondary btn-sm">
              <Compass size={15} /> {t('dashboard.exploreAllSchemes')}
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              {t('dashboard.evaluatingEligibility')}
            </div>
          ) : eligibleData.schemes.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                {t('dashboard.noActiveSchemes')}
              </p>
            </div>
          ) : (
            <div className="grid-3">
              {eligibleData.schemes.slice(0, 6).map((item) => (
                <SchemeCard
                  key={item.scheme._id}
                  scheme={item.scheme}
                  matchScore={item.matchScore}
                  isEligible={item.isEligible}
                  reasons={item.reasons}
                  onViewDetails={(s) => handleOpenDetails(s, item.matchScore, item.reasons)}
                  onApply={(s) => handleOpenDetails(s, item.matchScore, item.reasons)}
                  user={user}
                />
              ))}
            </div>
          )}
        </div>

        {/* Recent Applications Tracker (Citizens Only) */}
        {user?.role !== 'admin' && recentApps.length > 0 && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.25rem',
              }}
            >
              <h2 style={{ fontSize: '1.4rem' }}>{t('dashboard.myRecentApplications')}</h2>
              <Link to="/applications" style={{ fontSize: '0.875rem', color: 'var(--accent-secondary)' }}>
                {t('dashboard.viewAllApplications')}
              </Link>
            </div>

            <div className="glass-card" style={{ padding: '0', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '1rem 1.5rem' }}>{t('dashboard.thAppId')}</th>
                    <th style={{ padding: '1rem 1.5rem' }}>{t('dashboard.thSchemeName')}</th>
                    <th style={{ padding: '1rem 1.5rem' }}>{t('dashboard.thBenefit')}</th>
                    <th style={{ padding: '1rem 1.5rem' }}>{t('dashboard.thStatus')}</th>
                    <th style={{ padding: '1rem 1.5rem' }}>{t('dashboard.thDateApplied')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentApps.map((app) => (
                    <tr
                      key={app._id}
                      style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}
                    >
                      <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {app.applicationNumber}
                      </td>
                      <td style={{ padding: '1rem 1.5rem' }}>{app.scheme?.schemeName || 'Government Scheme'}</td>
                      <td style={{ padding: '1rem 1.5rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                        {app.scheme?.benefitAmount > 0
                          ? `₹${app.scheme.benefitAmount.toLocaleString('en-IN')}`
                          : t('benefitTypes.Subsidy', 'Subsidy')}
                      </td>
                      <td style={{ padding: '1rem 1.5rem' }}>
                        <StatusBadge status={app.status} />
                      </td>
                      <td style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)' }}>
                        {new Date(app.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {selectedScheme && (
        <EligibilityModal
          scheme={selectedScheme}
          matchScore={selectedScore}
          reasons={selectedReasons}
          onClose={() => setSelectedScheme(null)}
          onApplicationSubmitted={handleApplicationSuccess}
        />
      )}
    </div>
  );
};

export default Dashboard;
