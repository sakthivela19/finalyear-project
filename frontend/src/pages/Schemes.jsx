import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, Compass, Sparkles, CheckCircle2, Lock, ArrowRight, Shield } from 'lucide-react';
import api from '../services/api';
import SchemeCard from '../components/SchemeCard';
import EligibilityModal from '../components/EligibilityModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  'All',
  'Agriculture',
  'Education & Skills',
  'Women & Child Development',
  'Business & Entrepreneurship',
  'Healthcare & Wellness',
  'Social Welfare & Housing',
  'Employment & Labor',
];

const Schemes = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialSearch = searchParams.get('search') || '';

  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [evaluatedScores, setEvaluatedScores] = useState({});

  const { isAuthenticated, user } = useAuth();
  const { t, getCategoryText } = useLanguage();
  const navigate = useNavigate();

  // Keep state in sync if URL search params change
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && (CATEGORIES.includes(cat) || cat === 'All')) {
      setSelectedCategory(cat);
    }
    const search = searchParams.get('search');
    if (search !== null && search !== undefined) {
      setSearchQuery(search);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchSchemes();
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    // Only citizens receive personalized match scoring; Admins view all available schemes
    if (isAuthenticated && user?.role !== 'admin') {
      fetchEligibleScores();
    }
  }, [isAuthenticated, user?.role]);

  const fetchSchemes = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (searchQuery) params.search = searchQuery;

      const res = await api.get('/schemes', { params });
      if (res.data.success) {
        setSchemes(res.data.schemes);
      }
    } catch (err) {
      console.error('Error fetching schemes:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEligibleScores = async () => {
    try {
      const res = await api.get('/schemes/eligible/me');
      if (res.data.success) {
        const scoreMap = {};
        res.data.schemes.forEach((item) => {
          scoreMap[item.scheme._id] = {
            score: item.matchScore,
            isEligible: item.isEligible,
            reasons: item.reasons,
          };
        });
        setEvaluatedScores(scoreMap);
      }
    } catch (err) {
      console.error('Error fetching evaluation scores:', err);
    }
  };

  const handleViewDetails = (scheme, matchScore, reasons) => {
    const isAdmin = user?.role === 'admin';
    const evalData = evaluatedScores[scheme._id];
    setSelectedScheme({
      ...scheme,
      matchScore: isAdmin ? undefined : (evalData?.score || matchScore || 80),
      reasons: isAdmin ? [] : (evalData?.reasons || reasons || []),
    });
  };

  const handleApply = (scheme) => {
    const isAdmin = user?.role === 'admin';
    const evalData = evaluatedScores[scheme._id];
    setSelectedScheme({
      ...scheme,
      matchScore: isAdmin ? undefined : (evalData?.score || 80),
      reasons: isAdmin ? [] : (evalData?.reasons || []),
    });
  };


  const filteredSchemes = schemes.filter((scheme) => {
    if (onlyEligible && isAuthenticated && user?.role !== 'admin') {
      const evalData = evaluatedScores[scheme._id];
      return evalData && evalData.isEligible;
    }
    return true;
  });


  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      {/* Header & Search */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div className="badge badge-indigo" style={{ marginBottom: '0.5rem' }}>
          <Compass size={13} /> {t('schemesPage.badge')}
        </div>
        <h1 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>{t('schemesPage.title')}</h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '750px' }}>
          {t('schemesPage.subtitle')}
          {!isAuthenticated && t('schemesPage.subtitleGuestSuffix')}
        </p>

        {/* Public Visitor Notice Banner */}
        {!isAuthenticated && (
          <div
            style={{
              marginTop: '1.25rem',
              padding: '1rem 1.25rem',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(6, 182, 212, 0.08) 100%)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Shield size={20} color="var(--accent-secondary)" />
              <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                <strong>{t('schemesPage.visitorNoticeTitle')}</strong> {t('schemesPage.visitorNoticeBody')}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                {t('nav.login')}
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                {t('nav.register')}
              </Link>
            </div>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginTop: '1.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '2.75rem' }}
              placeholder={t('schemesPage.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {isAuthenticated && user?.role !== 'admin' && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
                padding: '0.75rem 1rem',
                background: onlyEligible ? 'rgba(5, 150, 105, 0.12)' : 'var(--bg-secondary)',
                border: `1px solid ${onlyEligible ? 'var(--accent-emerald)' : 'var(--border-color)'}`,
                borderRadius: 'var(--radius-md)',
                color: onlyEligible ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                fontSize: '0.875rem',
                fontWeight: 600,
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
                style={{ accentColor: 'var(--accent-emerald)', width: '16px', height: '16px' }}
              />
              <Sparkles size={15} /> {t('schemesPage.onlyEligibleForMe')}
            </label>
          )}
        </div>

        {/* Category Pills */}
        <div
          className="hide-scrollbar"
          style={{
            display: 'flex',
            gap: '0.5rem',
            marginTop: '1.25rem',
            overflowX: 'auto',
            paddingBottom: '0.25rem',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`btn btn-sm ${selectedCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                whiteSpace: 'nowrap',
                borderRadius: 'var(--radius-full)',
                padding: '0.45rem 1.1rem',
                fontSize: '0.825rem',
                fontWeight: 600,
              }}
            >
              {getCategoryText(cat)}
            </button>
          ))}
        </div>
      </div>

      {/* Schemes Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          {t('schemesPage.loadingSchemes')}
        </div>
      ) : filteredSchemes.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
            {t('schemesPage.noSchemesFound')}
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {filteredSchemes.map((scheme) => {
            const isAdmin = user?.role === 'admin';
            const evalData = evaluatedScores[scheme._id];
            return (
              <SchemeCard
                key={scheme._id}
                scheme={scheme}
                matchScore={isAdmin ? undefined : evalData?.score}
                isEligible={isAdmin ? undefined : evalData?.isEligible}
                reasons={isAdmin ? undefined : evalData?.reasons}
                onViewDetails={handleViewDetails}
                onApply={isAdmin ? null : handleApply}
                isAdmin={isAdmin}
                user={user}
              />
            );
          })}
        </div>
      )}

      {/* Detail & Apply Modal */}
      {selectedScheme && (
        <EligibilityModal

          scheme={selectedScheme}
          matchScore={selectedScheme.matchScore}
          reasons={selectedScheme.reasons}
          onClose={() => setSelectedScheme(null)}
          onApplicationSubmitted={() => {
            setTimeout(() => {
              setSelectedScheme(null);
              navigate('/applications');
            }, 1200);
          }}
        />
      )}
    </div>
  );
};

export default Schemes;
