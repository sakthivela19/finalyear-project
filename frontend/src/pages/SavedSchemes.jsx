import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Sparkles,
  Search,
  Filter,
  ArrowRight,
  FolderHeart,
  Compass,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { useSavedSchemes } from '../context/SavedSchemesContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import SchemeCard from '../components/SchemeCard';
import EligibilityModal from '../components/EligibilityModal';
import api from '../services/api';

const SavedSchemes = () => {
  const { savedSchemes, savedCount, removeSaved, loading } = useSavedSchemes();
  const { t, isTamil } = useLanguage();
  const { isAuthenticated, user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [evaluatedScores, setEvaluatedScores] = useState({});
  const [selectedScheme, setSelectedScheme] = useState(null);

  // Fetch real-time eligibility scores if authenticated
  useEffect(() => {
    const fetchScores = async () => {
      if (!isAuthenticated) return;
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
        console.warn('Could not fetch eligibility scores for saved schemes:', err);
      }
    };

    fetchScores();
  }, [isAuthenticated]);

  // Categories present in saved collection
  const categories = ['All', ...new Set(savedSchemes.map((s) => s.category).filter(Boolean))];

  // Filtered saved schemes
  const filteredSchemes = savedSchemes.filter((scheme) => {
    if (!scheme) return false;
    const matchesCategory =
      selectedCategory === 'All' || scheme.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      scheme.schemeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scheme.schemeCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scheme.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      scheme.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenDetails = (scheme, matchScore, reasons) => {
    const evalData = evaluatedScores[scheme._id];
    setSelectedScheme({
      ...scheme,
      matchScore: evalData?.score ?? matchScore ?? 85,
      reasons: evalData?.reasons ?? reasons ?? [],
    });
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem', minHeight: '75vh' }}>
      {/* Header Banner */}
      <div
        className="hero-greeting-card"
        style={{
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          padding: '1.75rem 2rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'rgba(99, 102, 241, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-primary)',
              }}
            >
              <Bookmark size={20} fill="currentColor" />
            </div>
            <h1 style={{ fontSize: '1.65rem', margin: 0 }}>
              {isTamil ? 'சேமிக்கப்பட்ட திட்டங்கள்' : 'Saved Schemes Collection'}
            </h1>
            <span
              className="badge badge-indigo"
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', fontWeight: 700 }}
            >
              {savedCount} {isTamil ? 'திட்டங்கள்' : 'Saved'}
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0, maxWidth: '680px' }}>
            {isTamil
              ? 'விண்ணப்பிக்க அல்லது ஆவணங்களைத் தயார் செய்ய நீங்கள் சேமித்து வைத்துள்ள அரசு நலத்திட்டங்களின் தனிப்பயன் தொகுப்பு.'
              : 'Your personal bookmarked collection of welfare schemes saved for document preparation, eligibility review, and direct application.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/schemes" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Compass size={15} /> {isTamil ? 'திட்டங்களை உலாவு' : 'Explore All Schemes'}
          </Link>
          <Link to="/ai-recommender" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Sparkles size={15} /> {isTamil ? 'AI பரிந்துரைகள்' : 'AI Recommender'}
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      {savedCount > 0 && (
        <div
          className="glass-card"
          style={{
            marginBottom: '2rem',
            padding: '1rem 1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          {/* Search Input */}
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '2.4rem', height: '40px', fontSize: '0.85rem' }}
              placeholder={
                isTamil
                  ? 'சேமித்த திட்டங்களில் தேடவும்...'
                  : 'Search saved schemes by title or keyword...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Category Filter Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.8rem',
                  borderRadius: 'var(--radius-full)',
                  border: `1px solid ${
                    selectedCategory === cat ? 'var(--accent-primary)' : 'var(--border-color)'
                  }`,
                  background:
                    selectedCategory === cat
                      ? 'var(--accent-primary)'
                      : 'var(--bg-secondary)',
                  color:
                    selectedCategory === cat ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: selectedCategory === cat ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: selectedCategory === cat ? '0 2px 8px rgba(234, 88, 12, 0.25)' : 'none',
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {savedCount === 0 ? (
        /* Empty State */
        <div
          className="glass-card"
          style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            maxWidth: '640px',
            margin: '2rem auto',
            borderColor: 'rgba(99, 102, 241, 0.2)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.12)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              marginBottom: '1.25rem',
            }}
          >
            <Bookmark size={32} />
          </div>

          <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>
            {isTamil ? 'சேமிக்கப்பட்ட திட்டங்கள் ஏதுமில்லை' : 'No Saved Schemes Yet'}
          </h2>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
            {isTamil
              ? 'அரசு திட்டங்களை உலாவும் போது அல்லது AI பரிந்துரைகளில் உள்ள திட்ட அட்டைகளில் உள்ள புக்மார்க் (🔖) ஐகானை கிளிக் செய்வதன் மூலம் நீங்கள் விரும்பும் திட்டங்களை இங்கே சேமிக்கலாம்.'
              : 'You have not saved any welfare schemes yet. Click the bookmark (🔖) icon on any scheme card across the portal to save schemes for quick access and document preparation.'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link to="/schemes" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Compass size={17} /> {isTamil ? 'திட்டங்களை உலாவவும்' : 'Browse All Schemes'}
            </Link>
            <Link to="/ai-recommender" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={17} /> {isTamil ? 'AI பரிந்துரைகளைப் பார்க்கவும்' : 'View AI Recommendations'}
            </Link>
          </div>
        </div>
      ) : filteredSchemes.length === 0 ? (
        /* No Search Match State */
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <AlertCircle size={32} color="var(--accent-gold)" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>
            {isTamil ? 'பொருந்தும் திட்டங்கள் இல்லை' : 'No Matching Saved Schemes'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            {isTamil
              ? 'உங்கள் தேடலுக்கு ஏற்ற திட்டங்கள் எதுவும் இந்த பிரிவில் இல்லை.'
              : 'No saved schemes matched your search filter criteria.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="btn btn-secondary btn-sm"
          >
            {isTamil ? 'வடிகட்டிகளை அழிக்கவும்' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        /* Schemes Grid */
        <div className="grid-3">
          {filteredSchemes.map((scheme) => {
            const evalData = evaluatedScores[scheme._id];
            return (
              <SchemeCard
                key={scheme._id || scheme.schemeCode}
                scheme={scheme}
                matchScore={evalData?.score}
                reasons={evalData?.reasons}
                onViewDetails={handleOpenDetails}
                onApply={handleOpenDetails}
                user={user}
              />
            );
          })}
        </div>
      )}

      {/* Modal Dialog for View Details & Application */}
      {selectedScheme && (
        <EligibilityModal
          scheme={selectedScheme}
          matchScore={selectedScheme.matchScore}
          reasons={selectedScheme.reasons}
          onClose={() => setSelectedScheme(null)}
          onApplicationSubmitted={() => {
            setSelectedScheme(null);
          }}
        />
      )}
    </div>
  );
};

export default SavedSchemes;
