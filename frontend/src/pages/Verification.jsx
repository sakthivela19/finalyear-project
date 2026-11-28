import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Fingerprint,
  FileCheck,
  Car,
  Landmark,
  Briefcase,
  Layers,
  ArrowRight,
  RefreshCw,
  Lock,
  ExternalLink,
} from 'lucide-react';

const Verification = () => {
  const { user } = useAuth();
  const { t, isTamil } = useLanguage();
  const [data, setData] = useState({
    trustScore: 80,
    isFullyVerified: false,
    verifications: [],
  });
  const [loading, setLoading] = useState(true);
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get('/verification/status');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Error fetching verification records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleVerifyAll = async () => {
    setVerifyingAll(true);
    setSuccessMessage(null);
    try {
      const res = await api.post('/verification/verify-all');
      if (res.data.success) {
        setData((prev) => ({
          ...prev,
          trustScore: 100,
          isFullyVerified: true,
          verifications: res.data.verifications,
        }));
        setSuccessMessage(t('verificationPage.successMsg'));
      }
    } catch (err) {
      console.error('Verification error:', err);
    } finally {
      setVerifyingAll(false);
    }
  };

  const getDepartmentIcon = (type) => {
    switch (type) {
      case 'AADHAAR_IDENTITY':
        return <Fingerprint size={22} color="var(--accent-secondary)" />;
      case 'REVENUE_INCOME':
        return <Landmark size={22} color="var(--accent-gold)" />;
      case 'LAND_RECORDS':
        return <FileCheck size={22} color="var(--accent-emerald)" />;
      case 'RTO_VEHICLE':
        return <Car size={22} color="var(--accent-primary)" />;
      case 'OCCUPATION_LABOR':
        return <Briefcase size={22} color="#f472b6" />;
      default:
        return <ShieldCheck size={22} color="var(--accent-secondary)" />;
    }
  };

  const getDepartmentTitle = (type) => {
    if (isTamil) {
      switch (type) {
        case 'AADHAAR_IDENTITY':
          return 'UIDAI ஆதார் அடையாள சரிபார்ப்பு';
        case 'REVENUE_INCOME':
          return 'வருவாய்த்துறை வருமான சான்றிதழ் சரிபார்ப்பு';
        case 'LAND_RECORDS':
          return 'மின்-நிலப்பதிவு & பட்டா/சிட்டா நில உரிமை சரிபார்ப்பு';
        case 'RTO_VEHICLE':
          return 'சாலைப் போக்குவரத்து அமைச்சகம் VAHAN வாகனப் பதிவு சரிபார்ப்பு';
        case 'OCCUPATION_LABOR':
          return 'தொழிலாளர் மற்றும் வேலைவாய்ப்பு அமைச்சகம் (e-Shram சரிபார்ப்பு)';
        default:
          return type;
      }
    }

    switch (type) {
      case 'AADHAAR_IDENTITY':
        return 'UIDAI Aadhaar Identity Verification';
      case 'REVENUE_INCOME':
        return 'Revenue Dept Income Certificate Verification';
      case 'LAND_RECORDS':
        return 'e-Land & Patta/Chitta Land Registry Verification';
      case 'RTO_VEHICLE':
        return 'Ministry of Road Transport VAHAN Vehicle Registry';
      case 'OCCUPATION_LABOR':
        return 'Ministry of Labour & Employment (e-Shram Verification)';
      default:
        return type;
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem', maxWidth: '1050px' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="badge badge-indigo" style={{ marginBottom: '0.5rem' }}>
          <ShieldCheck size={14} /> {t('verificationPage.badge')}
        </div>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>
          {t('verificationPage.title')}
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {t('verificationPage.subtitle')}
        </p>
      </div>

      {successMessage && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.5rem',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#34d399',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <Sparkles size={18} />
          {successMessage}
        </div>
      )}

      {/* Trust Score & Blockchain Proof Banner */}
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
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              {t('verificationPage.trustScoreTitle')}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginTop: '0.3rem' }}>
              <span style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--accent-emerald)' }}>
                {data.trustScore}%
              </span>
              <span className="badge badge-emerald">
                <CheckCircle2 size={12} /> {data.isFullyVerified ? t('verificationPage.fullyVerified') : t('verificationPage.validated')}
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
              Citizen ID: <strong style={{ color: 'var(--text-primary)' }}>{user?.citizenId || 'CIT-2026-1029'}</strong> • Aadhaar:{' '}
              <strong style={{ color: 'var(--accent-secondary)' }}>{user?.aadhaarMasked || 'XXXX-XXXX-1234'}</strong>
            </p>
          </div>

          <div>
            <button
              onClick={handleVerifyAll}
              disabled={verifyingAll}
              className="btn btn-primary btn-lg"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              {verifyingAll ? (
                <>
                  <RefreshCw size={18} className="animate-spin" /> {t('verificationPage.crossVerifyingBtn')}
                </>
              ) : (
                <>
                  <Sparkles size={18} /> {t('verificationPage.crossVerifyAllBtn')}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Smart Contract Proof details */}
        <div
          style={{
            marginTop: '1.5rem',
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
            <Lock size={14} color="var(--accent-gold)" />
            <span>Solidity Smart Contract:</span>
            <code style={{ color: 'var(--accent-secondary)' }}>0x71C8419161F8d10B74618020a46450b37F70fC72</code>
          </div>
          <div style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
            {t('verificationPage.evmActive')}
          </div>
        </div>
      </div>

      {/* 5 Department Verifications Grid */}
      <h2 style={{ fontSize: '1.4rem', marginBottom: '1.25rem' }}>
        {t('verificationPage.deptStatusTitle')}
      </h2>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
          {t('verificationPage.loadingRecords')}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {data.verifications.map((rec) => (
            <div
              key={rec._id || rec.verificationType}
              className="glass-card"
              style={{
                padding: '1.5rem',
                borderLeft: rec.status === 'VERIFIED' ? '4px solid var(--accent-emerald)' : '4px solid var(--accent-gold)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {getDepartmentIcon(rec.verificationType)}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.15rem' }}>
                      {getDepartmentTitle(rec.verificationType)}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {t('verificationPage.source')} <strong>{rec.sourceDepartment}</strong>
                    </div>
                  </div>
                </div>

                <div>
                  {rec.status === 'VERIFIED' ? (
                    <span className="badge badge-emerald">
                      <CheckCircle2 size={12} /> {t('verificationPage.verifiedAuthentic')}
                    </span>
                  ) : rec.status === 'EXPIRED' ? (
                    <span className="badge badge-rose" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
                      <AlertCircle size={12} /> {'EXPIRED (> 1 Year)'}
                    </span>
                  ) : (
                    <span className="badge badge-gold">
                      <AlertCircle size={12} /> {rec.status}
                    </span>
                  )}
                </div>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                {rec.remarks}
              </p>

              {rec.verificationType === 'REVENUE_INCOME' && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    padding: '0.5rem 0.75rem',
                    background: rec.status === 'VERIFIED' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '0.75rem',
                    fontSize: '0.78rem',
                  }}
                >
                  <div style={{ color: rec.status === 'VERIFIED' ? '#34d399' : '#f87171', fontWeight: 600 }}>
                    {rec.status === 'VERIFIED'
                      ? '✓ 1-Year Validity Enforced • Mandatory for Schemes & Scholarships'
                      : '⚠️ Expired / Outdated • 1-Year Certificate Renewal Required to Apply'}
                  </div>
                  <a
                    href="/profile"
                    style={{
                      color: 'var(--accent-secondary)',
                      textDecoration: 'underline',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    View in Profile <ExternalLink size={12} />
                  </a>
                </div>
              )}

              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.25)',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  color: 'var(--text-muted)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span>{t('verificationPage.keccakHash')}</span>
                  <code style={{ color: 'var(--accent-secondary)' }}>
                    {rec.verifiedDataHash?.slice(0, 24)}...
                  </code>
                </div>
                {rec.blockchainTxHash && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span>{t('verificationPage.onChainTx')}</span>
                    <code style={{ color: 'var(--accent-emerald)' }}>
                      {rec.blockchainTxHash.slice(0, 18)}...
                    </code>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Verification;
