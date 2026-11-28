import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Square, Play, Sparkles } from 'lucide-react';
import speechService from '../utils/speechService';
import { useLanguage } from '../context/LanguageContext';

const SchemeAudioPlayer = ({ scheme, size = 'md', className = '', style = {} }) => {
  const { language, isTamil } = useLanguage();
  const [speechState, setSpeechState] = useState({
    isSpeaking: false,
    schemeCode: null,
    lang: null,
  });

  useEffect(() => {
    const unsubscribe = speechService.subscribe((state) => {
      setSpeechState(state);
    });
    return () => unsubscribe();
  }, []);

  if (!scheme) return null;

  const isCurrentSchemeSpeaking =
    speechState.isSpeaking && speechState.schemeCode === scheme.schemeCode;
  const isSpeakingEn = isCurrentSchemeSpeaking && speechState.lang === 'en';
  const isSpeakingTa = isCurrentSchemeSpeaking && speechState.lang === 'ta';

  // Play audio in the specified language (defaults to currently selected site language)
  const handlePlay = (lang) => {
    const targetLang = lang || (isTamil ? 'ta' : 'en');
    if (isCurrentSchemeSpeaking && speechState.lang === targetLang) {
      speechService.stop();
    } else {
      speechService.speak(scheme, targetLang);
    }
  };

  const handleStop = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    speechService.stop();
  };

  // Small size (embedded on scheme cards & AI recommender list)
  if (size === 'sm') {
    return (
      <div
        className={`scheme-audio-player-sm ${className}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          background: isCurrentSchemeSpeaking
            ? isSpeakingTa
              ? 'rgba(16, 185, 129, 0.16)'
              : 'rgba(234, 88, 12, 0.18)'
            : 'var(--bg-tertiary)',
          border: `1px solid ${
            isCurrentSchemeSpeaking
              ? isSpeakingTa
                ? 'var(--accent-emerald)'
                : 'var(--accent-primary)'
              : 'var(--border-color)'
          }`,
          borderRadius: 'var(--radius-full)',
          padding: '3px 8px',
          transition: 'all 0.25s ease',
          ...style,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Animated sound wave / Volume Icon */}
        <span
          style={{
            fontSize: '0.7rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            paddingLeft: '2px',
          }}
        >
          {isCurrentSchemeSpeaking ? (
            <div
              className="audio-wave-anim"
              style={{ display: 'flex', alignItems: 'center', gap: '2px' }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: '2.5px',
                  height: '10px',
                  borderRadius: '2px',
                  background: isSpeakingTa ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                  animation: 'pulse 0.7s infinite alternate',
                }}
              />
              <span
                style={{
                  display: 'inline-block',
                  width: '2.5px',
                  height: '14px',
                  borderRadius: '2px',
                  background: isSpeakingTa ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                  animation: 'pulse 0.9s infinite alternate 0.2s',
                }}
              />
              <span
                style={{
                  display: 'inline-block',
                  width: '2.5px',
                  height: '8px',
                  borderRadius: '2px',
                  background: isSpeakingTa ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                  animation: 'pulse 0.6s infinite alternate 0.4s',
                }}
              />
            </div>
          ) : (
            <Volume2
              size={13}
              color={isTamil ? 'var(--accent-emerald)' : 'var(--accent-primary)'}
            />
          )}
        </span>

        {/* Primary Language Button: Syncs directly with switched language */}
        {isTamil ? (
          <>
            <button
              type="button"
              onClick={() => handlePlay('ta')}
              className={`btn-audio-pill ${isSpeakingTa ? 'active' : ''}`}
              title="தமிழில் கேட்கவும் (Listen in Tamil)"
              style={{
                border: 'none',
                background: isSpeakingTa ? 'var(--gradient-emerald)' : 'rgba(16, 185, 129, 0.15)',
                color: isSpeakingTa ? '#fff' : 'var(--accent-emerald)',
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 'var(--radius-full)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
              }}
            >
              {isSpeakingTa ? <Square size={8} fill="#fff" /> : <Play size={8} fill="currentColor" />}
              <span>தமிழ்</span>
            </button>

            {/* Optional EN Switch pill */}
            <button
              type="button"
              onClick={() => handlePlay('en')}
              className={`btn-audio-pill ${isSpeakingEn ? 'active' : ''}`}
              title="Listen in English"
              style={{
                border: 'none',
                background: isSpeakingEn ? 'var(--accent-primary)' : 'transparent',
                color: isSpeakingEn ? '#fff' : 'var(--text-muted)',
                fontSize: '0.65rem',
                fontWeight: 600,
                padding: '2px 5px',
                borderRadius: 'var(--radius-full)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              EN
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => handlePlay('en')}
              className={`btn-audio-pill ${isSpeakingEn ? 'active' : ''}`}
              title="Listen in English"
              style={{
                border: 'none',
                background: isSpeakingEn ? 'var(--accent-primary)' : 'rgba(234, 88, 12, 0.15)',
                color: isSpeakingEn ? '#fff' : 'var(--accent-primary)',
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 'var(--radius-full)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
              }}
            >
              {isSpeakingEn ? <Square size={8} fill="#fff" /> : <Play size={8} fill="currentColor" />}
              <span>EN Audio</span>
            </button>

            {/* Optional Tamil Switch pill */}
            <button
              type="button"
              onClick={() => handlePlay('ta')}
              className={`btn-audio-pill ${isSpeakingTa ? 'active' : ''}`}
              title="தமிழில் கேட்கவும் (Listen in Tamil)"
              style={{
                border: 'none',
                background: isSpeakingTa ? 'var(--gradient-emerald)' : 'transparent',
                color: isSpeakingTa ? '#fff' : 'var(--text-muted)',
                fontSize: '0.65rem',
                fontWeight: 600,
                padding: '2px 5px',
                borderRadius: 'var(--radius-full)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              தமிழ்
            </button>
          </>
        )}

        {isCurrentSchemeSpeaking && (
          <button
            type="button"
            onClick={handleStop}
            title={isTamil ? 'நிறுத்து' : 'Stop Audio'}
            style={{
              border: 'none',
              background: 'rgba(244, 63, 94, 0.2)',
              color: '#fb7185',
              padding: '2px 5px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <VolumeX size={11} />
          </button>
        )}
      </div>
    );
  }

  // Medium / Full size player (inside Eligibility Details Modal)
  const speakingClass = isCurrentSchemeSpeaking
    ? isSpeakingTa
      ? 'scheme-card-speaking-ta'
      : 'scheme-card-speaking'
    : '';

  return (
    <div
      className={`scheme-audio-player-md ${speakingClass} ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.6rem',
        padding: '0.65rem 0.95rem',
        background: isCurrentSchemeSpeaking
          ? isSpeakingTa
            ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.12) 100%)'
            : 'linear-gradient(135deg, rgba(234, 88, 12, 0.15) 0%, rgba(217, 119, 6, 0.12) 100%)'
          : 'var(--bg-tertiary)',
        border: `1px solid ${
          isCurrentSchemeSpeaking
            ? isSpeakingTa
              ? 'rgba(16, 185, 129, 0.5)'
              : 'rgba(234, 88, 12, 0.5)'
            : 'var(--border-color)'
        }`,
        borderRadius: 'var(--radius-md)',
        transition: 'all 0.3s ease',
        ...style,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: isCurrentSchemeSpeaking
              ? isSpeakingTa
                ? 'var(--gradient-emerald)'
                : 'var(--gradient-brand)'
              : 'rgba(234, 88, 12, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isCurrentSchemeSpeaking
              ? isSpeakingTa
                ? '0 0 14px rgba(16, 185, 129, 0.5)'
                : '0 0 14px rgba(234, 88, 12, 0.5)'
              : 'none',
          }}
        >
          {isCurrentSchemeSpeaking ? (
            <Volume2 size={17} color="#fff" />
          ) : (
            <Volume2
              size={17}
              color={isTamil ? 'var(--accent-emerald)' : 'var(--accent-primary)'}
            />
          )}
        </div>

        <div>
          <div
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              lineHeight: 1.2,
            }}
          >
            {isCurrentSchemeSpeaking
              ? speechState.lang === 'ta'
                ? 'தமிழ் குரல் வழிகாட்டல் இயங்குகிறது...'
                : 'Playing English Audio Narration...'
              : isTamil
              ? 'திட்ட குரல் வழிகாட்டல் (தமிழ் ஆடியோ)'
              : 'Scheme Audio Narration (Voice Guide)'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            {isTamil
              ? 'சுத்தமான தமிழ் குரலில் திட்ட விவரங்களைக் கேட்கவும்'
              : 'Listen to clear scheme benefits and requirements'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        {/* Tamil Play Button */}
        <button
          type="button"
          onClick={() => handlePlay('ta')}
          className="btn btn-sm"
          style={{
            padding: '0.35rem 0.75rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            background: isSpeakingTa
              ? 'var(--gradient-emerald)'
              : isTamil
              ? 'rgba(16, 185, 129, 0.15)'
              : 'var(--bg-secondary)',
            color: isSpeakingTa ? '#fff' : isTamil ? 'var(--accent-emerald)' : 'var(--text-primary)',
            borderColor: isSpeakingTa || isTamil ? 'var(--accent-emerald)' : 'var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          {isSpeakingTa ? <Square size={12} fill="#fff" /> : <Play size={12} />}
          <span>தமிழில் கேட்கவும்</span>
        </button>

        {/* English Play Button */}
        <button
          type="button"
          onClick={() => handlePlay('en')}
          className="btn btn-sm"
          style={{
            padding: '0.35rem 0.75rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            background: isSpeakingEn
              ? 'var(--accent-primary)'
              : !isTamil
              ? 'rgba(234, 88, 12, 0.15)'
              : 'var(--bg-secondary)',
            color: isSpeakingEn ? '#fff' : !isTamil ? 'var(--accent-primary)' : 'var(--text-secondary)',
            borderColor: isSpeakingEn || !isTamil ? 'var(--accent-primary)' : 'var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          {isSpeakingEn ? <Square size={12} fill="#fff" /> : <Play size={12} />}
          <span>English</span>
        </button>

        {/* Stop button if active */}
        {isCurrentSchemeSpeaking && (
          <button
            type="button"
            onClick={handleStop}
            className="btn btn-secondary btn-sm"
            style={{
              padding: '0.35rem 0.6rem',
              color: '#fb7185',
              borderColor: 'rgba(244, 63, 94, 0.3)',
            }}
            title={isTamil ? 'நிறுத்து' : 'Stop'}
          >
            <VolumeX size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

export default SchemeAudioPlayer;
