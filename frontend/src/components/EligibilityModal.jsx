import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  FileText,
  ExternalLink,
  ShieldCheck,
  IndianRupee,
  Sparkles,
  Send,
  Landmark,
  ArrowRight,
  Bookmark,
  GraduationCap,
  Award,
  FileCheck,
  User,
  Check,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSavedSchemes } from '../context/SavedSchemesContext';
import SchemeAudioPlayer from './SchemeAudioPlayer';
import speechService from '../utils/speechService';

const EligibilityModal = ({ scheme, matchScore, reasons, onClose, onApplicationSubmitted }) => {
  const { user, isAuthenticated } = useAuth();
  const { t, getSchemeDetails, isTamil } = useLanguage();
  const { isSaved, toggleSave } = useSavedSchemes();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submissionNotes, setSubmissionNotes] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [certInfo, setCertInfo] = useState(user?.incomeCertificate || null);
  const [checkingCert, setCheckingCert] = useState(false);
  const [landCertInfo, setLandCertInfo] = useState(user?.landCertificate || null);
  const [collegeIdInfo, setCollegeIdInfo] = useState(user?.collegeIdCard || null);
  const [marksheetInfo, setMarksheetInfo] = useState(user?.marksheetCertificate || null);
  const [disabilityInfo, setDisabilityInfo] = useState(user?.disabilityCertificate || null);
  const [eligibilityData, setEligibilityData] = useState(null);
  const [evaluatingEligibility, setEvaluatingEligibility] = useState(false);

  // Stop any active speech if modal closes or unmounts
  useEffect(() => {
    return () => {
      speechService.stop();
    };
  }, []);

  // Fetch real-time scheme eligibility & certificate validities on open (only for logged-in citizens)
  useEffect(() => {
    if (isAuthenticated && user?.role !== 'admin' && scheme) {
      const fetchEligibilityAndCerts = async () => {
        try {
          setCheckingCert(true);
          setEvaluatingEligibility(true);
          const schemeId = scheme._id || scheme.id;
          const [eligRes, incomeRes, landRes, collegeRes, marksheetRes, disRes] = await Promise.allSettled([
            api.get(`/schemes/${schemeId}/eligibility`),
            api.get('/verification/income-certificate'),
            api.get('/verification/land-certificate'),
            api.get('/verification/college-id'),
            api.get('/verification/marksheet'),
            api.get('/verification/disability-certificate'),
          ]);
          if (eligRes.status === 'fulfilled' && eligRes.value.data.success) {
            setEligibilityData(eligRes.value.data);
          }
          if (incomeRes.status === 'fulfilled' && incomeRes.value.data.success) {
            setCertInfo(incomeRes.value.data.incomeCertificate);
          }
          if (landRes.status === 'fulfilled' && landRes.value.data.success) {
            setLandCertInfo(landRes.value.data.landCertificate);
          }
          if (collegeRes.status === 'fulfilled' && collegeRes.value.data.success) {
            setCollegeIdInfo(collegeRes.value.data.collegeIdCard);
          }
          if (marksheetRes.status === 'fulfilled' && marksheetRes.value.data.success) {
            setMarksheetInfo(marksheetRes.value.data.marksheetCertificate);
          }
          if (disRes.status === 'fulfilled' && disRes.value.data.success) {
            setDisabilityInfo(disRes.value.data.disabilityCertificate);
          }
        } catch (err) {
          console.error('Error fetching eligibility evaluation in modal:', err);
        } finally {
          setCheckingCert(false);
          setEvaluatingEligibility(false);
        }
      };
      fetchEligibilityAndCerts();
    }
  }, [isAuthenticated, user?.role, scheme?._id, scheme?.id]);

  if (!scheme) return null;

  const details = getSchemeDetails(scheme);

  const isCertValid = Boolean(
    certInfo?.isValid ||
    (certInfo?.verificationStatus === 'VERIFIED' &&
      certInfo?.expiryDate &&
      new Date(certInfo.expiryDate) >= new Date() &&
      (!certInfo?.issueDate || Date.now() - new Date(certInfo.issueDate).getTime() <= 366 * 24 * 60 * 60 * 1000))
  );

  const isCertExpired = Boolean(
    certInfo?.verificationStatus === 'EXPIRED' ||
    (certInfo?.expiryDate && new Date(certInfo.expiryDate) < new Date()) ||
    (certInfo?.issueDate && Date.now() - new Date(certInfo.issueDate).getTime() > 366 * 24 * 60 * 60 * 1000)
  );

  const isCertMissing = !certInfo || !certInfo.certificateNumber || certInfo.verificationStatus === 'NOT_UPLOADED';

  const daysExpired = certInfo?.expiryDate
    ? Math.max(1, Math.ceil((Date.now() - new Date(certInfo.expiryDate).getTime()) / (1000 * 60 * 60 * 24)))
    : certInfo?.issueDate
    ? Math.max(1, Math.ceil((Date.now() - new Date(certInfo.issueDate).getTime() - 365 * 24 * 60 * 60 * 1000) / (1000 * 60 * 60 * 24)))
    : 0;

  // Land constraint calculations
  const requiresLand = Boolean(scheme.eligibilityCriteria?.requiresLand);
  const minLand = scheme.eligibilityCriteria?.minLandAreaAcres ?? 0;
  const maxLand = scheme.eligibilityCriteria?.maxLandAreaAcres ?? 1000;
  const verifiedLandAcres = Number(landCertInfo?.landAreaAcres || user?.landAreaAcres || 0);
  const hasLand = Boolean(user?.landOwnership || landCertInfo?.isValid);
  const hasValidLandCert = Boolean(landCertInfo?.isValid || (user?.landCertificate?.verificationStatus === 'VERIFIED'));
  const isLandAreaEligible = !requiresLand || (hasLand && verifiedLandAcres >= minLand && verifiedLandAcres <= maxLand);

  // Educational Scheme constraint calculations
  const isEducationalScheme = Boolean(
    scheme.category === 'Education & Skills' ||
    scheme.benefitType === 'Scholarship' ||
    (scheme.eligibilityCriteria?.allowedOccupations && scheme.eligibilityCriteria.allowedOccupations.includes('Student')) ||
    scheme.schemeCode?.includes('SCHOLARSHIP') ||
    scheme.schemeCode?.includes('MATRIC') ||
    scheme.schemeCode?.includes('PRAGATI') ||
    scheme.schemeCode?.includes('USHA') ||
    scheme.schemeCode?.includes('PUDHUMAI')
  );

  const minAge = scheme.eligibilityCriteria?.minAge ?? 0;
  const maxAge = scheme.eligibilityCriteria?.maxAge ?? 100;
  const citizenAge = user?.age !== undefined && user?.age !== null ? user.age : null;
  const isAgeCriteriaEligible = citizenAge !== null ? citizenAge >= minAge && citizenAge <= maxAge : true;

  const isCollegeIdValid = Boolean(
    collegeIdInfo?.isValid ||
    (collegeIdInfo?.verificationStatus === 'VERIFIED' &&
      collegeIdInfo?.idCardStatus === 'ACTIVE' &&
      (!collegeIdInfo?.validUptoYear || collegeIdInfo.validUptoYear >= new Date().getFullYear()))
  );
  const isCollegeIdExpired = Boolean(
    collegeIdInfo?.verificationStatus === 'EXPIRED' ||
    (collegeIdInfo?.validUptoYear && collegeIdInfo.validUptoYear < new Date().getFullYear())
  );
  const isCollegeIdMissing = !collegeIdInfo || !collegeIdInfo.idCardNumber || collegeIdInfo.verificationStatus === 'NOT_UPLOADED';

  const isMarksheetValid = Boolean(
    marksheetInfo?.isValid ||
    (marksheetInfo?.verificationStatus === 'VERIFIED' && marksheetInfo?.passingStatus === 'PASS')
  );
  const isMarksheetFailed = Boolean(
    marksheetInfo?.passingStatus === 'FAIL' ||
    (marksheetInfo?.percentage && marksheetInfo.percentage < 35)
  );
  const isMarksheetMissing = !marksheetInfo || !marksheetInfo.marksheetNumber || marksheetInfo.verificationStatus === 'NOT_UPLOADED';

  const handleClose = () => {
    speechService.stop();
    if (onClose) onClose();
  };

  const handleApply = async () => {
    if (!isAuthenticated) {
      setStatusMessage({
        type: 'error',
        text: t('modal.loginRequired', 'Please login or register as a citizen to submit your application.'),
      });
      return;
    }

    if (eligibilityData && !eligibilityData.canApply) {
      const firstIssue =
        eligibilityData.missingOrInvalidCertificates?.[0]?.reason ||
        eligibilityData.failedCriteria?.[0]?.reason ||
        'You do not satisfy all criteria or required certificates are missing/unverified.';
      setStatusMessage({
        type: 'error',
        text: `Application Gate Blocked: ${firstIssue}`,
      });
      return;
    }

    if (!isCertValid) {
      setStatusMessage({
        type: 'error',
        text: isCertExpired
          ? t('modal.incomeCertExpiredAlert')
          : t('modal.incomeCertMissingAlert'),
      });
      return;
    }

    if (requiresLand) {
      if (!hasLand || verifiedLandAcres <= 0) {
        setStatusMessage({
          type: 'error',
          text: `Land Constraint: This agricultural scheme strictly requires certified landholding between ${minLand} and ${maxLand} Acres.`,
        });
        return;
      }
      if (!isLandAreaEligible) {
        setStatusMessage({
          type: 'error',
          text: `Land Bracket Constraint: Your verified land area (${verifiedLandAcres} Acres) does not meet this scheme's specific acreage requirement (${minLand} to ${maxLand} Acres).`,
        });
        return;
      }
      if (!hasValidLandCert) {
        setStatusMessage({
          type: 'error',
          text: `Land Certificate Required: Your Patta/Chitta passbook must be verified via e-Land records before applying for agricultural subsidies.`,
        });
        return;
      }
    }

    // STRICT EDUCATIONAL SCHEME CHECKS: Income Cert, Age Criteria, College ID, Marksheet
    if (isEducationalScheme) {
      if (!isAgeCriteriaEligible) {
        setStatusMessage({
          type: 'error',
          text: `Age Criteria Constraint: This educational scheme requires applicants to be between ${minAge} and ${maxAge} years of age. Your profile age is ${citizenAge} years.`,
        });
        return;
      }
      if (!isCollegeIdValid) {
        setStatusMessage({
          type: 'error',
          text: isCollegeIdExpired
            ? `College ID Expired: Your student ID card #${collegeIdInfo?.idCardNumber || ''} has expired. Active college enrollment is required to apply for educational scholarships.`
            : `College ID Verification Required: A verified and active College / University Student Identity Card is mandatory to apply for educational schemes. Please verify your College ID in your Profile.`,
        });
        return;
      }
      if (!isMarksheetValid) {
        setStatusMessage({
          type: 'error',
          text: isMarksheetFailed
            ? `Marksheet Ineligible: Your Marksheet Certificate #${marksheetInfo?.marksheetNumber || ''} indicates result status: FAILED (${marksheetInfo?.percentage || 0}%). Passing marksheet is mandatory for educational scholarships.`
            : `Marksheet Certificate Required: A verified academic Marksheet Certificate with passing status is mandatory to apply for educational schemes. Please verify your Marksheet in your Profile.`,
        });
        return;
      }
    }

    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await api.post('/applications', {
        schemeId: scheme._id,
        submissionNotes,
        aiMatchScore: matchScore || 75,
      });

      if (res.data.success) {
        setStatusMessage({
          type: 'success',
          text: t('modal.appSubmittedSuccess', `Application ${res.data.application.applicationNumber} submitted successfully!`, {
            appNumber: res.data.application.applicationNumber,
          }),
        });
        if (onApplicationSubmitted) {
          onApplicationSubmitted(res.data.application);
        }
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || t('modal.appSubmitFailed', 'Failed to submit application. Please check requirements.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '1rem',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '1.25rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <span className="badge badge-indigo" style={{ marginBottom: '0.4rem' }}>
              {details.category || scheme.category}
            </span>
            <h2 style={{ fontSize: '1.35rem', lineHeight: 1.3 }}>{details.name || scheme.schemeName}</h2>
            <div style={{ fontSize: '0.85rem', color: 'var(--accent-secondary)', marginTop: '0.2rem' }}>
              {details.department || scheme.department} • Code: {scheme.schemeCode}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {user?.role !== 'admin' && (
              <button
                type="button"
                onClick={() => toggleSave(scheme)}
                style={{
                  background: isSaved(scheme._id || scheme.id)
                    ? 'rgba(234, 88, 12, 0.16)'
                    : 'var(--bg-tertiary)',
                  border: `1px solid ${
                    isSaved(scheme._id || scheme.id)
                      ? 'var(--accent-primary)'
                      : 'var(--border-color)'
                  }`,
                  color: isSaved(scheme._id || scheme.id)
                    ? 'var(--accent-primary)'
                    : 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.4rem 0.75rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  transition: 'all 0.2s ease',
                }}
                title={
                  isSaved(scheme._id || scheme.id)
                    ? t('schemeCard.removeSaved', 'Remove from Saved Schemes')
                    : t('schemeCard.saveScheme', 'Save Scheme to Collection')
                }
              >
                <Bookmark
                  size={15}
                  fill={isSaved(scheme._id || scheme.id) ? 'currentColor' : 'none'}
                />
                <span>
                  {isSaved(scheme._id || scheme.id)
                    ? (isTamil ? 'சேமிக்கப்பட்டது' : 'Saved')
                    : (isTamil ? 'சேமிக்க' : 'Save Scheme')}
                </span>
              </button>
            )}

            <button
              onClick={handleClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: '0.25rem',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Audio Narration Bar */}
        <div style={{ marginBottom: '1.25rem' }}>
          <SchemeAudioPlayer scheme={scheme} size="md" />
        </div>

        {/* Status Alerts */}
        {statusMessage && (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: statusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
              border: `1px solid ${statusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'}`,
              color: statusMessage.type === 'success' ? '#34d399' : '#fb7185',
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {statusMessage.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {statusMessage.text}
          </div>
        )}

        {/* Benefits & Match Score */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              {t('modal.benefitSummary', 'Benefit Summary')}
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-emerald)', marginTop: '0.25rem' }}>
              {scheme.benefitAmount > 0 ? `₹${scheme.benefitAmount.toLocaleString('en-IN')}` : t('benefitTypes.Full Subsidy / Service', 'Full Subsidy / Service')}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              {details.benefitType || scheme.benefitType}
            </div>
          </div>

          {user?.role === 'admin' ? (
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
              }}
            >
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Administration View
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                Available Scheme
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Active in Public Welfare Catalogue
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
              }}
            >
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                {t('modal.aiScoreTitle', 'AI & Rules Match Score')}
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                {matchScore !== undefined ? `${matchScore}% ${t('modal.compatibility', 'Compatibility')}` : `85% ${t('modal.compatibility', 'Compatibility')}`}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                {t('modal.calculatedVector', 'Calculated on demographic vector')}
              </div>
            </div>
          )}
        </div>


        {/* ========================================================================= */}
        {/* MANDATORY INCOME CERTIFICATE VALIDATION CHECK (1-YEAR VALIDITY RULE)      */}
        {/* ========================================================================= */}
        {user?.role !== 'admin' && (
          <div
            style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: isCertValid
              ? 'rgba(16, 185, 129, 0.08)'
              : isCertExpired
              ? 'rgba(239, 68, 68, 0.1)'
              : 'rgba(245, 158, 11, 0.1)',
            border: `1px solid ${
              isCertValid
                ? 'rgba(16, 185, 129, 0.3)'
                : isCertExpired
                ? 'rgba(239, 68, 68, 0.35)'
                : 'rgba(245, 158, 11, 0.35)'
            }`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Landmark size={20} color={isCertValid ? '#34d399' : isCertExpired ? '#ef4444' : '#f59e0b'} />
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {t('modal.incomeCertRequiredTitle')}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  {isCertValid ? (
                    <span style={{ color: '#34d399', fontWeight: 600 }}>
                      ✓ {certInfo?.certificateNumber || 'Verified'} • {t('profilePage.daysRemainingBadge', `${certInfo?.remainingDays || 300} Days Left`, { days: certInfo?.remainingDays || 300 })}
                    </span>
                  ) : isCertExpired ? (
                    <span style={{ color: '#f87171' }}>
                      {t('modal.incomeCertExpiredAlert')}
                    </span>
                  ) : (
                    <span style={{ color: '#fbbf24' }}>
                      {t('modal.incomeCertMissingAlert')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isCertValid && (
              <Link
                to="/profile"
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                onClick={handleClose}
              >
                {t('modal.goToProfileToUpload')} <ArrowRight size={13} />
              </Link>
            )}
          </div>
        </div>
        )}

        {/* ========================================================================= */}
        {/* EDUCATIONAL SCHEME PREREQUISITES: AGE, COLLEGE ID, MARKSHEET              */}
        {/* ========================================================================= */}
        {user?.role !== 'admin' && isEducationalScheme && (
          <div
            style={{
              marginBottom: '1.5rem',
              padding: '1.1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(99, 102, 241, 0.06)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <GraduationCap size={20} color="var(--accent-primary)" />
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Educational Scheme Verification Matrix
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Mandatory: 1-Year Income Cert, Age Range ({minAge}–{maxAge} yrs), College ID & Marksheet
                  </div>
                </div>
              </div>
              {(!isCollegeIdValid || !isMarksheetValid || !isAgeCriteriaEligible) && (
                <Link
                  to="/profile"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                  onClick={handleClose}
                >
                  Verify in Profile <ArrowRight size={12} />
                </Link>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.6rem' }}>
              {/* 1. Income Cert */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Landmark size={13} /> Income Certificate
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.2rem', color: isCertValid ? '#34d399' : '#f87171' }}>
                  {isCertValid ? '✓ Valid (1-Yr Active)' : isCertExpired ? '✗ Expired (>1 Yr)' : '✗ Missing / Unverified'}
                </div>
              </div>

              {/* 2. Age Criteria */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  🎂 Age Criteria ({minAge}–{maxAge} Yrs)
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.2rem', color: isAgeCriteriaEligible ? '#34d399' : '#f87171' }}>
                  {isAgeCriteriaEligible ? `✓ Satisfied (${citizenAge || 20} Yrs)` : `✗ Ineligible (${citizenAge} Yrs)`}
                </div>
              </div>

              {/* 3. College ID */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <GraduationCap size={13} /> College Student ID
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.2rem', color: isCollegeIdValid ? '#34d399' : '#f87171' }}>
                  {isCollegeIdValid ? '✓ Active & Verified' : isCollegeIdExpired ? '✗ Expired ID' : '✗ Missing / Unverified'}
                </div>
              </div>

              {/* 4. Marksheet */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <FileCheck size={13} /> Marksheet Certificate
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.2rem', color: isMarksheetValid ? '#34d399' : '#f87171' }}>
                  {isMarksheetValid ? `✓ Passed (${marksheetInfo?.percentage || 75}%)` : isMarksheetFailed ? '✗ Result Failed' : '✗ Missing / Unverified'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Description */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>{t('modal.aboutScheme', 'About the Scheme')}</h4>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {details.description || scheme.description}
          </p>
        </div>

        {/* Criteria Evaluation List */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4 style={{ fontSize: '0.95rem', margin: 0 }}>{t('modal.eligibilityBreakdown', 'Eligibility Breakdown')}</h4>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Based on profile comparison & statutory rules
            </span>
          </div>

          <div
            style={{
              background: 'var(--bg-tertiary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            {/* 1. Mandatory State Revenue Income Certificate (1-Year Rule) */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem' }}>
              <div>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  📜 Income Certificate (1-Year Statutory Validity)
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Rule: Valid certificate issued within 365 days • Your status: {certInfo?.verificationStatus || 'Not Uploaded'}
                </div>
              </div>
              {isCertValid ? (
                <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                  <CheckCircle size={12} /> Satisfied (Valid)
                </span>
              ) : (
                <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                  <AlertTriangle size={12} /> {isCertExpired ? 'Expired (> 1 Yr)' : 'Missing / Unverified'}
                </span>
              )}
            </div>

            {/* 2. Age Criteria */}
            {scheme.eligibilityCriteria && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    🎂 Age Requirement: {scheme.eligibilityCriteria.minAge ?? 0} – {scheme.eligibilityCriteria.maxAge ?? 100} Years
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Age: {user?.age !== undefined && user?.age !== null ? `${user.age} Years` : 'Not provided'}
                  </div>
                </div>
                {user?.age !== undefined && user?.age !== null && (user.age < scheme.eligibilityCriteria.minAge || user.age > scheme.eligibilityCriteria.maxAge) ? (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Ineligible (-30% Score)
                  </span>
                ) : (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                )}
              </div>
            )}

            {/* Educational Scheme Verification Check: College ID */}
            {isEducationalScheme && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    🎓 College / University Student Identity Card
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {collegeIdInfo?.institutionName
                      ? `${collegeIdInfo.institutionName} • Roll: ${collegeIdInfo.rollNumber || 'N/A'}`
                      : 'Mandatory active college enrollment verification for higher education schemes'}
                  </div>
                </div>
                {isCollegeIdValid ? (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Verified Active #{collegeIdInfo?.idCardNumber || 'CLG-VERIFIED'}
                  </span>
                ) : (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> {isCollegeIdExpired ? 'Expired ID' : 'Missing / Unverified'}
                  </span>
                )}
              </div>
            )}

            {/* Educational Scheme Verification Check: Marksheet Certificate */}
            {isEducationalScheme && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    📑 Academic Marksheet Certificate
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {marksheetInfo?.examinationBoardOrUniversity
                      ? `${marksheetInfo.examinationBoardOrUniversity} • Result: ${marksheetInfo.resultGrade || 'PASS'} (${marksheetInfo.percentage}%)`
                      : 'Mandatory verified passing marksheet certificate for educational schemes'}
                  </div>
                </div>
                {isMarksheetValid ? (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Passed ({marksheetInfo?.percentage || 75}%)
                  </span>
                ) : (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> {isMarksheetFailed ? 'Failed Marksheet' : 'Missing / Unverified'}
                  </span>
                )}
              </div>
            )}

            {/* 3. Income Ceiling Criteria */}
            {scheme.eligibilityCriteria && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    💰 Income Limit: Up to ₹{Number(scheme.eligibilityCriteria.maxIncome || 0).toLocaleString('en-IN')} / year
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Annual Income: ₹{Number(user?.annualIncome || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                {user?.annualIncome !== undefined && user?.annualIncome !== null && user.annualIncome > (scheme.eligibilityCriteria.maxIncome || 10000000) ? (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Exceeds Limit (-35% Score)
                  </span>
                ) : (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                )}
              </div>
            )}

            {/* 4. Gender Criteria */}
            {scheme.eligibilityCriteria?.allowedGenders && !scheme.eligibilityCriteria.allowedGenders.includes('All') && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    ⚧ Gender Requirement: {scheme.eligibilityCriteria.allowedGenders.join(', ')}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Gender: {user?.gender || 'Not specified'}
                  </div>
                </div>
                {user?.gender && !scheme.eligibilityCriteria.allowedGenders.includes(user.gender) ? (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Mismatch (-40% Score)
                  </span>
                ) : (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                )}
              </div>
            )}

            {/* 5. Occupation Criteria */}
            {scheme.eligibilityCriteria?.allowedOccupations && !scheme.eligibilityCriteria.allowedOccupations.includes('All') && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    💼 Target Occupations: {scheme.eligibilityCriteria.allowedOccupations.join(', ')}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Occupation: {user?.occupation || 'Not specified'}
                  </div>
                </div>
                {user?.occupation && !scheme.eligibilityCriteria.allowedOccupations.includes(user.occupation) ? (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Mismatch (-25% Score)
                  </span>
                ) : (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                )}
              </div>
            )}

            {/* 6. Landholding Criteria */}
            {scheme.eligibilityCriteria?.requiresLand && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      🌾 Landholding Bracket: {minLand} – {maxLand} Acres
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Your Landholding: {verifiedLandAcres} Acres ({hasLand ? 'Land Owner' : 'No Land'})
                    </div>
                  </div>
                  {isLandAreaEligible ? (
                    <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                      <CheckCircle size={12} /> Satisfied ({verifiedLandAcres} Ac)
                    </span>
                  ) : (
                    <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                      <AlertTriangle size={12} /> {verifiedLandAcres} Ac (Out of Range)
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      📑 e-Land Patta / Chitta Record
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Statutory requirement for agricultural DBT subsidies
                    </div>
                  </div>
                  {hasValidLandCert ? (
                    <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                      <CheckCircle size={12} /> Verified Patta #{landCertInfo?.pattaNumber || 'TN-PATTA'}
                    </span>
                  ) : (
                    <span className="badge badge-gold" style={{ fontSize: '0.7rem' }}>
                      <AlertTriangle size={12} /> Verification Required
                    </span>
                  )}
                </div>
              </>
            )}

            {/* 7. Disability Criteria */}
            {scheme.eligibilityCriteria?.requiresDisability && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    ♿ Disability Status: Mandatory Certification (≥ 40%)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Profile: {user?.disabilityStatus ? `Certified (${user.disabilityPercentage || 40}%)` : 'No disability certificate registered'}
                  </div>
                </div>
                {user?.disabilityStatus ? (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                ) : (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Required (-40% Score)
                  </span>
                )}
              </div>
            )}

            {/* 8. Social Category Criteria */}
            {scheme.eligibilityCriteria?.eligibleCategories && !scheme.eligibilityCriteria.eligibleCategories.includes('All') && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.85rem', flexWrap: 'wrap', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.65rem' }}>
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    🏷️ Social Category: {scheme.eligibilityCriteria.eligibleCategories.join(', ')}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Your Category: {user?.category || 'General'}
                  </div>
                </div>
                {user?.category && !scheme.eligibilityCriteria.eligibleCategories.includes(user.category) ? (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
                    <AlertTriangle size={12} /> Mismatch (-20% Score)
                  </span>
                ) : (
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem' }}>
                    <CheckCircle size={12} /> Satisfied
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Engine Reasons / Evaluation Notes */}
          {reasons && reasons.length > 0 && (
            <div
              style={{
                marginTop: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: reasons.some(r => r.includes('outside') || r.includes('exceeds') || r.includes('EXPIRED') || r.includes('required') || r.includes('designated'))
                  ? 'rgba(245, 158, 11, 0.1)'
                  : 'rgba(16, 185, 129, 0.1)',
                border: `1px solid ${reasons.some(r => r.includes('outside') || r.includes('exceeds') || r.includes('EXPIRED') || r.includes('required') || r.includes('designated'))
                  ? 'rgba(245, 158, 11, 0.3)'
                  : 'rgba(16, 185, 129, 0.3)'}`,
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>
                Evaluation Findings & Impact Notes:
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Required Documents */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ fontSize: '0.95rem', marginBottom: '0.6rem' }}>{t('modal.requiredDocuments')}</h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.8rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                fontWeight: 600,
              }}
            >
              <Landmark size={13} color="#34d399" />
              1-Year Revenue Income Certificate (Mandatory)
            </span>

            {scheme.requiredDocuments?.map((doc, idx) => (
              <span
                key={idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileText size={13} color="var(--accent-secondary)" />
                {doc}
              </span>
            ))}
          </div>
        </div>

        {/* Action Required Callout Banner (when blocked from applying) */}
        {user?.role !== 'admin' && isAuthenticated && eligibilityData && !eligibilityData.canApply && (
          <div
            style={{
              marginBottom: '1.5rem',
              padding: '1.1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#fb7185', fontWeight: 700, fontSize: '0.95rem' }}>
              <AlertTriangle size={18} />
              <span>{isTamil ? 'விண்ணப்பத் தகுதி நிலை: ஆவண சரிபார்ப்பு தேவை' : 'Application Action Required: Document Verification Needed'}</span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.85rem', lineHeight: 1.5 }}>
              {isTamil
                ? 'இந்த அரசுத் திட்டத்திற்கு விண்ணப்பிக்க, உங்கள் தகுதி வரம்புகள் மற்றும் ஆதார் இணைக்கப்பட்ட சரிபார்க்கப்பட்ட அரசு சான்றிதழ்கள் கட்டாயம் ஆகும். கீழே உள்ள இணைப்பைப் பயன்படுத்தி சரிபார்க்கவும்:'
                : 'To apply for this scheme, your statutory criteria must match and your Aadhaar-linked government certificates must be active and verified. Use the direct buttons below to verify:'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {eligibilityData.missingOrInvalidCertificates?.map((item, idx) => {
                const targetTab =
                  item.type === 'INCOME_CERTIFICATE' ? 'certificate' :
                  item.type === 'LAND_CERTIFICATE' ? 'land' :
                  item.type === 'COLLEGE_ID' || item.type === 'MARKSHEET' ? 'education' :
                  item.type === 'DISABILITY_CERTIFICATE' ? 'disability' :
                  'verification';
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      background: 'rgba(255,255,255,0.03)',
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', color: '#fb7185', fontWeight: 600 }}>
                      • {item.reason || item.label || item.type}
                    </span>
                    <Link
                      to={`/profile?tab=${targetTab}`}
                      onClick={handleClose}
                      className="btn btn-secondary btn-sm"
                      style={{
                        fontSize: '0.74rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        color: 'var(--accent-primary)',
                        borderColor: 'var(--accent-primary)',
                      }}
                    >
                      {isTamil ? 'சரிபார்க்க / பதிவேற்ற' : 'Verify / Upload'} <ArrowRight size={12} />
                    </Link>
                  </div>
                );
              })}
              {eligibilityData.failedCriteria?.map((crit, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    background: 'rgba(255,255,255,0.03)',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid rgba(245, 158, 11, 0.2)',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', color: '#fbbf24' }}>
                    • {crit.criterion}: {crit.reason}
                  </span>
                  <Link
                    to="/profile?tab=details"
                    onClick={handleClose}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    {isTamil ? 'சுயவிவரம் திருத்து' : 'Update Profile'} <ArrowRight size={12} />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submission Note Input (Optional - Citizen Only) */}
        {user?.role !== 'admin' && (
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">{t('modal.additionalNotes')}</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder={t('modal.notesPlaceholder')}
              value={submissionNotes}
              onChange={(e) => setSubmissionNotes(e.target.value)}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
          <button type="button" onClick={handleClose} className="btn btn-secondary" style={{ flex: user?.role === 'admin' ? undefined : 1, width: user?.role === 'admin' ? '100%' : undefined }}>
            {t('modal.closeBtn', 'Close')}
          </button>

          {user?.role !== 'admin' && (
            !isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('/login', {
                    state: {
                      message: 'Please login or register to apply for this government scheme.',
                    },
                  });
                }}
                className="btn btn-primary"
                style={{
                  flex: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                  fontWeight: 700,
                }}
              >
                <Send size={16} /> Login to Apply
              </button>
            ) : (
              (() => {
                const isBlockedByGate = eligibilityData ? !eligibilityData.canApply : (!isCertValid || (requiresLand && !hasValidLandCert));
                return (
                  <button
                    type="button"
                    disabled={submitting || isBlockedByGate}
                    onClick={handleApply}
                    className={`btn ${!isBlockedByGate ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      flex: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      opacity: isBlockedByGate ? 0.75 : 1,
                      cursor: isBlockedByGate ? 'not-allowed' : 'pointer',
                      ...(isBlockedByGate
                        ? {
                            background: 'rgba(239, 68, 68, 0.15)',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            color: '#f87171',
                          }
                        : {}),
                    }}
                    title={
                      isBlockedByGate
                        ? 'Application restricted: You must satisfy statutory criteria and provide verified certificates.'
                        : ''
                    }
                  >
                    {submitting ? (
                      t('modal.submittingApplication')
                    ) : isBlockedByGate ? (
                      <>
                        <AlertTriangle size={16} /> {isTamil ? 'சான்றிதழ் / தகுதி சரிபார்ப்பு தேவை' : 'Verification Required to Apply'}
                      </>
                    ) : (
                      <>
                        <Send size={16} /> {t('modal.confirmSubmit')}
                      </>
                    )}
                  </button>
                );
              })()
            )
          )}
        </div>
      </div>
    </div>
  );
};


export default EligibilityModal;
