import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import {
  Shield,
  Layers,
  CheckCircle2,
  Lock,
  Search,
  Cpu,
  RefreshCw,
  ExternalLink,
  Sparkles,
  Fingerprint,
} from 'lucide-react';

const BlockchainAudit = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [ledger, setLedger] = useState({
    network: 'Ethereum Ganache Localhost',
    rpcUrl: 'http://127.0.0.1:7545',
    contractAddress: '0x71C8419161F8d10B74618020a46450b37F70fC72',
    contractName: 'CitizenIdentityRegistry.sol',
    solidityVersion: '^0.8.20',
    currentBlockHeight: 1048576,
    totalIdentities: 1,
    totalVerifications: 5,
    recentBlocks: [],
    recentVerifications: [],
  });

  const [searchUsername, setSearchUsername] = useState(user?.username || '');
  const [auditProof, setAuditProof] = useState(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchLedger = async () => {
    try {
      setLoading(true);
      const res = await api.get('/blockchain/ledger');
      if (res.data.success) {
        setLedger(res.data.ledger);
      }
    } catch (err) {
      console.error('Error fetching ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
    if (user?.username) {
      handleSearchAudit(user.username);
    }
  }, []);

  const handleSearchAudit = async (uname) => {
    const target = uname || searchUsername;
    if (!target) return;
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await api.get(`/blockchain/audit/${target.toLowerCase().trim()}`);
      if (res.data.success) {
        setAuditProof(res.data.audit);
      }
    } catch (err) {
      setAuditProof(null);
      setAuditError(err.response?.data?.message || 'Identity commitment not found on-chain');
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '2.5rem 1.5rem', maxWidth: '1150px' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="badge badge-indigo" style={{ marginBottom: '0.5rem' }}>
          <Shield size={14} /> {t('blockchainPage.badge')}
        </div>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>
          {t('blockchainPage.title')}
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {t('blockchainPage.subtitle')}
        </p>
      </div>

      {/* Network Overview Cards */}
      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {t('blockchainPage.networkStatus')}
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-emerald)', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={16} /> {t('blockchainPage.ganacheOnline')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            RPC: <code>{ledger.rpcUrl}</code>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {t('blockchainPage.currentBlockHeight')}
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-secondary)', marginTop: '0.3rem' }}>
            #{ledger.currentBlockHeight}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            {t('blockchainPage.solidityContract')} <code>{ledger.contractName}</code>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {t('blockchainPage.contractAddress')}
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-gold)', marginTop: '0.4rem', wordBreak: 'break-all' }}>
            <code>{ledger.contractAddress}</code>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            {t('blockchainPage.compiler')} {ledger.solidityVersion}
          </div>
        </div>
      </div>

      {/* Citizen Identity Auditor Search */}
      <div className="glass-card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.3rem', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Search size={20} color="var(--accent-secondary)" /> {t('blockchainPage.searchTitle')}
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          {t('blockchainPage.searchSubtitle')}
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <input
            type="text"
            className="form-input"
            placeholder={t('blockchainPage.searchPlaceholder')}
            value={searchUsername}
            onChange={(e) => setSearchUsername(e.target.value)}
          />
          <button
            onClick={() => handleSearchAudit(searchUsername)}
            disabled={auditLoading}
            className="btn btn-primary"
            style={{ minWidth: '150px' }}
          >
            {auditLoading ? t('blockchainPage.queryingBtn') : <><Search size={16} /> {t('blockchainPage.verifyOnChainBtn')}</>}
          </button>
        </div>

        {auditError && (
          <div style={{ padding: '0.75rem 1rem', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#fb7185', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
            {auditError}
          </div>
        )}

        {auditProof && (
          <div style={{ background: 'var(--bg-tertiary)', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ color: 'var(--accent-emerald)', fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={18} /> {t('blockchainPage.commitmentVerified')}
              </div>
              <span className="badge badge-indigo">{t('blockchainPage.citizenIdLabel')} {auditProof.citizenId}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem', fontSize: '0.8rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>{t('blockchainPage.credentialCommitment')}</span>
                <code style={{ display: 'block', color: 'var(--accent-secondary)', wordBreak: 'break-all', marginTop: '0.2rem' }}>
                  {auditProof.credentialCommitment}
                </code>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)' }}>{t('blockchainPage.aadhaarProofHash')}</span>
                <code style={{ display: 'block', color: 'var(--accent-gold)', wordBreak: 'break-all', marginTop: '0.2rem' }}>
                  {auditProof.aadhaarProofHash}
                </code>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)' }}>{t('blockchainPage.anchoredBlock')}</span>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginTop: '0.2rem' }}>
                  Block #{auditProof.blockNumber} (Tx: {auditProof.txHash?.slice(0, 18)}...)
                </div>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)' }}>{t('blockchainPage.uidaiSandboxStatus')}</span>
                <div style={{ color: '#34d399', fontWeight: 600, marginTop: '0.2rem' }}>
                  {auditProof.isAadhaarVerified ? t('blockchainPage.verifiedSalted') : t('blockchainPage.pending')}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent On-Chain Blocks Explorer */}
      <div className="glass-card" style={{ padding: '0', overflowX: 'auto', marginBottom: '2rem' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={18} color="var(--accent-secondary)" /> {t('blockchainPage.recentBlocksTitle')}
          </h3>
          <button onClick={fetchLedger} className="btn btn-secondary btn-sm" style={{ padding: '0.35rem 0.75rem' }}>
            <RefreshCw size={14} /> {t('blockchainPage.refresh')}
          </button>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thBlock')}</th>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thTxHash')}</th>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thMethod')}</th>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thEvent')}</th>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thGas')}</th>
              <th style={{ padding: '0.85rem 1.25rem' }}>{t('blockchainPage.thDetails')}</th>
            </tr>
          </thead>
          <tbody>
            {ledger.recentBlocks?.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  {t('blockchainPage.noTxMined')}
                </td>
              </tr>
            ) : (
              ledger.recentBlocks?.map((blk, idx) => (
                <tr key={blk.txHash || idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                  <td style={{ padding: '0.85rem 1.25rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
                    #{blk.blockNumber}
                  </td>
                  <td style={{ padding: '0.85rem 1.25rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                    {blk.txHash?.slice(0, 16)}...
                  </td>
                  <td style={{ padding: '0.85rem 1.25rem', color: 'var(--text-primary)' }}>
                    <code>{blk.method}</code>
                  </td>
                  <td style={{ padding: '0.85rem 1.25rem' }}>
                    <span className="badge badge-emerald">{blk.event}</span>
                  </td>
                  <td style={{ padding: '0.85rem 1.25rem', color: 'var(--text-muted)' }}>
                    {blk.gasUsed?.toLocaleString()} gas
                  </td>
                  <td style={{ padding: '0.85rem 1.25rem', color: 'var(--text-primary)' }}>
                    {blk.details || `Identity commitment anchored for ${blk.citizenId || 'Citizen'}`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BlockchainAudit;
