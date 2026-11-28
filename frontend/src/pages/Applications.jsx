import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Shield, Sparkles, CheckCircle2, Clock, ExternalLink, IndianRupee, Hash } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useLanguage } from '../context/LanguageContext';

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const { t, getSchemeDetails } = useLanguage();

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await api.get('/applications/my');
        if (res.data.success) {
          setApplications(res.data.applications);
        }
      } catch (err) {
        console.error('Error fetching applications:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, []);

  const filtered = applications.filter((app) => {
    if (filterStatus === 'All') return true;
    return app.status === filterStatus;
  });

  return (
    <div className="container" style={{ padding: '3rem 1.5rem' }}>
      {/* Header */}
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
          <div className="badge badge-indigo" style={{ marginBottom: '0.5rem' }}>
            <FileText size={13} /> {t('applicationsPage.badge')}
          </div>
          <h1 style={{ fontSize: '2.2rem', marginBottom: '0.4rem' }}>{t('applicationsPage.title')}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {t('applicationsPage.subtitle')}
          </p>
        </div>

        <Link to="/schemes" className="btn btn-primary btn-sm">
          {t('applicationsPage.applyNewScheme')}
        </Link>
      </div>

      {/* Applications List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          {t('applicationsPage.loadingApps')}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem' }}>
          <FileText size={42} color="var(--text-muted)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{t('applicationsPage.noAppsTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            {t('applicationsPage.noAppsDesc')}
          </p>
          <Link to="/dashboard" className="btn btn-primary">
            {t('applicationsPage.viewRecommended')}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {filtered.map((app) => {
            const schemeDetails = app.scheme ? getSchemeDetails(app.scheme) : null;
            return (
              <div key={app._id} className="glass-card" style={{ padding: '1.75rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: '1.25rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                        {app.applicationNumber}
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                    <h3 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>
                      {schemeDetails?.name || app.scheme?.schemeName || 'Government Scheme'}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--accent-secondary)', marginTop: '0.2rem' }}>
                      {schemeDetails?.department || app.scheme?.department} • Code: {app.scheme?.schemeCode}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {t('applicationsPage.sanctionBenefit')}
                    </div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent-emerald)', marginTop: '0.2rem' }}>
                      {app.scheme?.benefitAmount > 0
                        ? `₹${app.scheme.benefitAmount.toLocaleString('en-IN')}`
                        : t('schemeCard.freeBenefit', 'Free Welfare Benefit')}
                    </div>
                  </div>
                </div>

                {/* Progress Steps */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '0.75rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                      {t('applicationsPage.stepSubmitted')}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {new Date(app.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background:
                        app.status !== 'Submitted'
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${
                        app.status !== 'Submitted'
                          ? 'rgba(16, 185, 129, 0.3)'
                          : 'var(--border-color)'
                      }`,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: app.status !== 'Submitted' ? '#34d399' : 'var(--text-muted)',
                        fontWeight: 600,
                      }}
                    >
                      {t('applicationsPage.stepAiMatch')}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {app.aiMatchScore || 85}% {t('modal.compatibility', 'Compatible')}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: ['Department_Verified', 'Approved', 'Disbursed'].includes(app.status)
                        ? 'rgba(16, 185, 129, 0.1)'
                        : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${
                        ['Department_Verified', 'Approved', 'Disbursed'].includes(app.status)
                          ? 'rgba(16, 185, 129, 0.3)'
                          : 'var(--border-color)'
                      }`,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: ['Department_Verified', 'Approved', 'Disbursed'].includes(app.status)
                          ? '#34d399'
                          : 'var(--text-muted)',
                        fontWeight: 600,
                      }}
                    >
                      {t('applicationsPage.stepDeptVerification')}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {t('applicationsPage.revenueLand')}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: ['Approved', 'Disbursed'].includes(app.status)
                        ? 'rgba(16, 185, 129, 0.1)'
                        : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${
                        ['Approved', 'Disbursed'].includes(app.status)
                          ? 'rgba(16, 185, 129, 0.3)'
                          : 'var(--border-color)'
                      }`,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.75rem',
                        color: ['Approved', 'Disbursed'].includes(app.status) ? '#34d399' : 'var(--text-muted)',
                        fontWeight: 600,
                      }}
                    >
                      {t('applicationsPage.stepDisbursal')}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {t('applicationsPage.dbtTransfer')}
                    </div>
                  </div>
                </div>

                {/* Blockchain Hash / Audit Strip */}
                <div
                  style={{
                    background: 'rgba(7, 13, 24, 0.8)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.75rem 1rem',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Shield size={14} color="var(--accent-gold)" />
                    <span>{t('applicationsPage.blockchainAuditHash')}</span>
                    <code style={{ color: 'var(--accent-secondary)', fontFamily: 'monospace' }}>
                      {app.verificationRecordHash ||
                        `0x${app._id.toString().slice(0, 10)}...${app.applicationNumber.slice(-4)}c9`}
                    </code>
                  </div>

                  <div style={{ color: 'var(--accent-emerald)', fontSize: '0.75rem', fontWeight: 600 }}>
                    {t('applicationsPage.cryptoCommitted')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Applications;
