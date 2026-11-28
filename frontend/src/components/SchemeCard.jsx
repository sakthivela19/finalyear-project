import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { IndianRupee, ArrowRight, Sparkles, Volume2, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSavedSchemes } from '../context/SavedSchemesContext';
import SchemeAudioPlayer from './SchemeAudioPlayer';
import speechService from '../utils/speechService';

const SchemeCard = ({
  scheme,
  matchScore,
  isEligible,
  reasons,
  onViewDetails,
  onApply,
  isAdmin = false,
}) => {
  const { isAuthenticated, user } = useAuth();
  const effectiveIsAdmin = isAdmin || user?.role === 'admin';
  const { t, getSchemeDetails, isTamil } = useLanguage();
  const { isSaved, toggleSave } = useSavedSchemes();
  const navigate = useNavigate();

  const cert = user?.incomeCertificate;
  const isIncomeCertExpired = Boolean(
    isAuthenticated &&
      cert &&
      (cert.verificationStatus === 'EXPIRED' ||
        (cert.expiryDate && new Date(cert.expiryDate) < new Date()) ||
        (cert.issueDate && Date.now() - new Date(cert.issueDate).getTime() > 366 * 24 * 60 * 60 * 1000))
  );

  const canCitizenApply =
    scheme.canApply !== undefined
      ? scheme.canApply
      : !isIncomeCertExpired && isEligible !== false;

  const [speechState, setSpeechState] = useState({ isSpeaking: false, lang: null });

  useEffect(() => {
    const unsubscribe = speechService.subscribe((state) => {
      if (state.isSpeaking && state.schemeCode === scheme.schemeCode) {
        setSpeechState({ isSpeaking: true, lang: state.lang });
      } else {
        setSpeechState({ isSpeaking: false, lang: null });
      }
    });
    return () => unsubscribe();
  }, [scheme.schemeCode]);

  const details = getSchemeDetails(scheme);

  const getCategoryColor = (cat) => {
    switch (scheme.category) {
      case 'Agriculture':
        return 'badge-emerald';
      case 'Education & Skills':
        return 'badge-indigo';
      case 'Women & Child Development':
        return 'badge-rose';
      case 'Business & Entrepreneurship':
        return 'badge-gold';
      case 'Healthcare & Wellness':
        return 'badge-cyan';
      default:
        return 'badge-indigo';
    }
  };

  const scoreClass =
    matchScore >= 80 ? 'match-high' : matchScore >= 50 ? 'match-medium' : 'match-low';

  const handleCardViewDetails = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          message: 'Please login or register to view full scheme details, eligibility criteria, and benefits.',
        },
      });
    } else if (onViewDetails) {
      onViewDetails(scheme, matchScore, reasons);
    }
  };

  const handleCardApply = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          message: 'Please login or register to apply for this government scheme.',
        },
      });
    } else if (onApply) {
      onApply(scheme);
    }
  };

  const isSpeaking = speechState.isSpeaking;
  const speakingClass = isSpeaking
    ? speechState.lang === 'ta'
      ? 'scheme-card-speaking-ta'
      : 'scheme-card-speaking'
    : '';

  return (
    <div
      className={`glass-card ${speakingClass}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        position: 'relative',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Circling Tail Light Border Beam when Scheme Audio is Speaking */}
      {isSpeaking && (
        <div
          className={`tail-light-beam ${
            speechState.lang === 'ta' ? 'tail-light-beam-ta' : 'tail-light-beam-en'
          }`}
        />
      )}

      {/* Top Right Corner Save / Bookmark Icon Button - ONLY ICON (Hidden for Admin) */}
      {!effectiveIsAdmin && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleSave(scheme);
          }}
          className={`bookmark-btn ${isSaved(scheme._id || scheme.id) ? 'active' : ''}`}
          aria-label={
            isSaved(scheme._id || scheme.id)
              ? t('schemeCard.removeSaved', 'Remove from Saved Schemes')
              : t('schemeCard.saveScheme', 'Save Scheme to Collection')
          }
          title={
            isSaved(scheme._id || scheme.id)
              ? t('schemeCard.removeSaved', 'Remove from Saved Schemes')
              : t('schemeCard.saveScheme', 'Save Scheme to Collection')
          }
          style={{
            position: 'absolute',
            top: '1.15rem',
            right: '1.15rem',
            zIndex: 10,
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: isSaved(scheme._id || scheme.id)
              ? 'rgba(249, 115, 22, 0.22)'
              : 'var(--bg-tertiary)',
            border: `1px solid ${
              isSaved(scheme._id || scheme.id)
                ? 'var(--accent-primary)'
                : 'var(--border-color)'
            }`,
            color: isSaved(scheme._id || scheme.id)
              ? 'var(--accent-primary)'
              : 'var(--text-muted)',
            cursor: 'pointer',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: isSaved(scheme._id || scheme.id)
              ? '0 0 12px rgba(249, 115, 22, 0.35)'
              : 'none',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.12)';
            e.currentTarget.style.background = isSaved(scheme._id || scheme.id)
              ? 'rgba(249, 115, 22, 0.32)'
              : 'var(--bg-tertiary)';
            e.currentTarget.style.color = 'var(--accent-primary)';
            e.currentTarget.style.borderColor = 'var(--accent-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.background = isSaved(scheme._id || scheme.id)
              ? 'rgba(249, 115, 22, 0.22)'
              : 'var(--bg-tertiary)';
            e.currentTarget.style.color = isSaved(scheme._id || scheme.id)
              ? 'var(--accent-primary)'
              : 'var(--text-muted)';
            e.currentTarget.style.borderColor = isSaved(scheme._id || scheme.id)
              ? 'var(--accent-primary)'
              : 'var(--border-color)';
          }}
        >
          <Bookmark
            size={16}
            fill={isSaved(scheme._id || scheme.id) ? 'currentColor' : 'none'}
          />
        </button>
      )}

      <div>
        {/* Top Category Badge Row (Padded right to clear save icon) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem',
            paddingRight: '2.85rem',
          }}
        >
          <span className={`badge ${getCategoryColor(scheme.category)}`}>
            {details.category || scheme.category}
          </span>
        </div>

        {/* Audio Player & Match Score Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {/* Audio Narration Pill */}
          <SchemeAudioPlayer scheme={scheme} size="sm" />

          {isAuthenticated && !effectiveIsAdmin && matchScore !== undefined && (
            <div
              className={`match-score-pill ${scoreClass}`}
              title={`Match Score: ${matchScore}%. Evaluated against your Age, Annual Income, 1-Year Income Certificate, Gender, Occupation, and Land records.`}
            >
              <Sparkles size={13} />
              <span>{matchScore}% {t('schemeCard.match', 'Match')}</span>
            </div>
          )}
        </div>

        {/* Scheme Title & Code */}
        <div style={{ marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
            {scheme.schemeCode}
          </div>
          <h3 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginTop: '0.2rem', lineHeight: 1.3, fontWeight: 700 }}>
            {details.name || scheme.schemeName}
          </h3>
          <div style={{ fontSize: '0.82rem', color: 'var(--accent-secondary)', marginTop: '0.25rem', fontWeight: 600 }}>
            {details.department || scheme.department}
          </div>
        </div>

        {/* Scheme Description */}
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            marginBottom: '1.25rem',
            lineHeight: 1.5,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {details.description || scheme.description}
        </p>

        {/* Benefits Highlight Box */}
        <div
          style={{
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '0.75rem 1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
            {details.benefitType || scheme.benefitType}
          </div>
          <div
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: 'var(--accent-emerald)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              marginTop: '0.2rem',
            }}
          >
            {scheme.benefitAmount > 0 ? (
              <>
                <IndianRupee size={16} />
                {scheme.benefitAmount >= 100000
                  ? `₹${(scheme.benefitAmount / 100000).toFixed(1)} ${t('schemeCard.lakhs', 'Lakhs')}`
                  : `₹${scheme.benefitAmount.toLocaleString('en-IN')}`}
              </>
            ) : (
              <span>{t('schemeCard.freeBenefit', 'Free Welfare Benefit')}</span>
            )}
          </div>
        </div>

        {/* Key Eligibility Summary */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.4rem',
            marginBottom: '1.25rem',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 500 }}>
            {t('schemeCard.age', 'Age')}: {scheme.eligibilityCriteria?.minAge} - {scheme.eligibilityCriteria?.maxAge} {t('schemeCard.yrs', 'yrs')}
          </span>
          <span style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 500 }}>
            {t('schemeCard.income', 'Income')}: &lt; ₹{((scheme.eligibilityCriteria?.maxIncome || 0) / 100000).toFixed(1)}L
          </span>
          {scheme.eligibilityCriteria?.requiresLand && (
            <span style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--accent-emerald)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
              {t('schemeCard.landRequired', 'Land Required')}
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--border-color)',
        }}
      >
        {effectiveIsAdmin ? (
          <button
            onClick={handleCardViewDetails}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
          >
            {t('schemeCard.viewDetails', 'View Scheme Details')}
          </button>
        ) : (
          <>
            <button
              onClick={handleCardViewDetails}
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
            >
              {t('schemeCard.viewDetails', 'View Details')}
            </button>
            <button
              onClick={canCitizenApply ? handleCardApply : handleCardViewDetails}
              className={`btn ${!canCitizenApply ? 'btn-secondary' : 'btn-primary'} btn-sm`}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                ...(!canCitizenApply
                  ? {
                      color: 'var(--accent-primary)',
                      borderColor: 'rgba(99, 102, 241, 0.4)',
                      background: 'rgba(99, 102, 241, 0.08)',
                    }
                  : {}),
              }}
              title={!canCitizenApply ? 'Click to inspect requirements and verify required certificates' : ''}
            >
              {!canCitizenApply ? (
                <>
                  🔍 {isTamil ? 'சரிபார்த்து விண்ணப்பிக்க' : 'Verify & Apply'}
                </>
              ) : (
                <>
                  {t('schemeCard.applyNow', 'Apply Now')} <ArrowRight size={14} />
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};


export default SchemeCard;
