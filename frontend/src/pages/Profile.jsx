import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import {
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  Sparkles,
  MapPin,
  Briefcase,
  IndianRupee,
  Calendar,
  Phone,
  Fingerprint,
  FileCheck,
  Landmark,
  Clock,
  RefreshCw,
  AlertTriangle,
  Upload,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  LogOut,
  Car,
  Lock,
  Layers,
  GraduationCap,
  Award,
  BookOpen,
} from 'lucide-react';
import UserAvatar from '../components/UserAvatar';

const Profile = () => {
  const { user, updateProfile, logout } = useAuth();
  const { t, isTamil } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'details');

  const handleSignOut = () => {
    const confirmText = isTamil
      ? 'நீங்கள் நிச்சயமாக வெளியேற விரும்புகிறீர்களா?'
      : 'Are you sure you want to sign out?';
    if (window.confirm(confirmText)) {
      logout();
      navigate('/login');
    }
  };

  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    phone: user?.phone || user?.mobileNumber || '',
    dob: user?.dob || '2001-08-15',
    age: user?.age || 24,
    gender: user?.gender || 'Male',
    occupation: user?.occupation || 'Farmer',
    annualIncome: user?.annualIncome || 180000,
    educationLevel: user?.educationLevel || 'Higher Secondary (12th)',
    landOwnership: user?.landOwnership || false,
    landAreaAcres: user?.landAreaAcres || 0,
    residentialArea: user?.residentialArea || 'Rural',
    disabilityStatus: user?.disabilityStatus || false,
    disabilityPercentage: user?.disabilityPercentage || 0,
    vehicleOwnership: user?.vehicleOwnership || 'None',
    state: user?.state || 'Tamil Nadu',
    district: user?.district || 'Coimbatore',
    pincode: user?.pincode || '641001',
  });

  const [calculatedAge, setCalculatedAge] = useState(user?.age || 24);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Income Certificate State
  const [certData, setCertData] = useState({
    certificateNumber: user?.incomeCertificate?.certificateNumber || '',
    certifiedAnnualIncome: user?.incomeCertificate?.certifiedAnnualIncome || user?.annualIncome || 180000,
    issuingAuthority: user?.incomeCertificate?.issuingAuthority || '',
    district: user?.incomeCertificate?.district || user?.district || 'Coimbatore',
    taluk: user?.incomeCertificate?.taluk || `${user?.district || 'Coimbatore'} North Taluk`,
    issueDate: user?.incomeCertificate?.issueDate
      ? new Date(user.incomeCertificate.issueDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  });

  const [incomeCert, setIncomeCert] = useState(user?.incomeCertificate || null);
  const [certMessage, setCertMessage] = useState(null);
  const [verifyingCert, setVerifyingCert] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(!user?.incomeCertificate?.certificateNumber);
  const [sampleCerts, setSampleCerts] = useState([]);

  // Fetch current user certificate status & samples
  useEffect(() => {
    const fetchCertStatus = async () => {
      try {
        const [certRes, samplesRes] = await Promise.allSettled([
          api.get('/verification/income-certificate'),
          api.get('/verification/sample-certificates'),
        ]);

        if (certRes.status === 'fulfilled' && certRes.value.data.success) {
          setIncomeCert(certRes.value.data.incomeCertificate);
          if (certRes.value.data.incomeCertificate?.certificateNumber) {
            setCertData((prev) => ({
              ...prev,
              certificateNumber: certRes.value.data.incomeCertificate.certificateNumber,
              certifiedAnnualIncome: certRes.value.data.incomeCertificate.certifiedAnnualIncome || prev.certifiedAnnualIncome,
              issuingAuthority: certRes.value.data.incomeCertificate.issuingAuthority || prev.issuingAuthority,
              district: certRes.value.data.incomeCertificate.district || prev.district,
              taluk: certRes.value.data.incomeCertificate.taluk || prev.taluk,
              issueDate: certRes.value.data.incomeCertificate.issueDate
                ? new Date(certRes.value.data.incomeCertificate.issueDate).toISOString().split('T')[0]
                : prev.issueDate,
            }));
          }
        }

        if (samplesRes.status === 'fulfilled' && samplesRes.value.data.success) {
          setSampleCerts(samplesRes.value.data.samples || []);
        }
      } catch (err) {
        console.error('Error fetching income certificate info:', err);
      }
    };

    fetchCertStatus();
  }, []);

  // Student College ID & Marksheet Credentials State
  const [collegeIdInfo, setCollegeIdInfo] = useState(user?.collegeIdCard || null);
  const [collegeFormData, setCollegeFormData] = useState({
    idCardNumber: user?.collegeIdCard?.idCardNumber || '',
    institutionName: user?.collegeIdCard?.institutionName || '',
    institutionCode: user?.collegeIdCard?.institutionCode || 'AISHE-TAMIL-01',
    rollNumber: user?.collegeIdCard?.rollNumber || '',
    course: user?.collegeIdCard?.course || 'B.E. Computer Science & Engineering',
    degreeLevel: user?.collegeIdCard?.degreeLevel || 'Undergraduate (Bachelor)',
    department: user?.collegeIdCard?.department || 'Department of Computer Science',
    admissionYear: user?.collegeIdCard?.admissionYear || 2024,
    validUptoYear: user?.collegeIdCard?.validUptoYear || 2028,
  });
  const [sampleCollegeIds, setSampleCollegeIds] = useState([]);
  const [verifyingCollege, setVerifyingCollege] = useState(false);
  const [collegeMessage, setCollegeMessage] = useState(null);

  const [marksheetInfo, setMarksheetInfo] = useState(user?.marksheetCertificate || null);
  const [marksheetFormData, setMarksheetFormData] = useState({
    marksheetNumber: user?.marksheetCertificate?.marksheetNumber || '',
    registerNumber: user?.marksheetCertificate?.registerNumber || '',
    examinationBoardOrUniversity: user?.marksheetCertificate?.examinationBoardOrUniversity || '',
    courseOrStandard: user?.marksheetCertificate?.courseOrStandard || 'Higher Secondary (12th) / Undergraduate',
    passingYear: user?.marksheetCertificate?.passingYear || 2025,
    totalMaximumMarks: user?.marksheetCertificate?.totalMaximumMarks || 600,
    marksObtained: user?.marksheetCertificate?.marksObtained || 490,
    percentage: user?.marksheetCertificate?.percentage || 81.67,
    passingStatus: user?.marksheetCertificate?.passingStatus || 'PASS',
  });
  const [sampleMarksheets, setSampleMarksheets] = useState([]);
  const [verifyingMarksheet, setVerifyingMarksheet] = useState(false);
  const [marksheetMessage, setMarksheetMessage] = useState(null);

  // Fetch educational credentials & samples
  useEffect(() => {
    const fetchEduCredentials = async () => {
      try {
        const [clgRes, clgSamples, msRes, msSamples] = await Promise.allSettled([
          api.get('/verification/college-id'),
          api.get('/verification/sample-college-ids'),
          api.get('/verification/marksheet'),
          api.get('/verification/sample-marksheets'),
        ]);
        if (clgRes.status === 'fulfilled' && clgRes.value.data.success) {
          setCollegeIdInfo(clgRes.value.data.collegeIdCard);
          if (clgRes.value.data.collegeIdCard?.institutionName) {
            setCollegeFormData((prev) => ({
              ...prev,
              ...clgRes.value.data.collegeIdCard,
            }));
          }
        }
        if (clgSamples.status === 'fulfilled' && clgSamples.value.data.success) {
          setSampleCollegeIds(clgSamples.value.data.samples || []);
        }
        if (msRes.status === 'fulfilled' && msRes.value.data.success) {
          setMarksheetInfo(msRes.value.data.marksheetCertificate);
          if (msRes.value.data.marksheetCertificate?.marksheetNumber) {
            setMarksheetFormData((prev) => ({
              ...prev,
              ...msRes.value.data.marksheetCertificate,
            }));
          }
        }
        if (msSamples.status === 'fulfilled' && msSamples.value.data.success) {
          setSampleMarksheets(msSamples.value.data.samples || []);
        }
      } catch (e) {
        console.error('Error fetching edu credentials in profile:', e);
      }
    };
    fetchEduCredentials();
  }, []);

  // Land Patta / Chitta State
  const [landCertInfo, setLandCertInfo] = useState(user?.landCertificate || null);
  const [landFormData, setLandFormData] = useState({
    pattaNumber: user?.landCertificate?.pattaNumber || '',
    district: user?.landCertificate?.district || user?.district || 'Coimbatore',
    taluk: user?.landCertificate?.taluk || 'Coimbatore North',
    village: user?.landCertificate?.village || 'Perur',
    surveyNumber: user?.landCertificate?.surveyNumber || '142/3A',
    subDivisionNumber: user?.landCertificate?.subDivisionNumber || '1',
    landAreaAcres: user?.landCertificate?.landAreaAcres || user?.landAreaAcres || 2.5,
    landType: user?.landCertificate?.landType || 'Wetland (Nanjai)',
    aadhaarNumber: user?.aadhaarMasked || '',
    documentUrl: user?.landCertificate?.documentUrl || '',
  });
  const [sampleLandRecords, setSampleLandRecords] = useState([]);
  const [verifyingLand, setVerifyingLand] = useState(false);
  const [landMessage, setLandMessage] = useState(null);

  // Disability Certificate (UDID) State
  const [disabilityInfo, setDisabilityInfo] = useState(user?.disabilityCertificate || null);
  const [disabilityFormData, setDisabilityFormData] = useState({
    certificateNumber: user?.disabilityCertificate?.certificateNumber || '',
    disabilityType: user?.disabilityCertificate?.disabilityType || 'Locomotor Disability',
    disabilityPercentage: user?.disabilityCertificate?.disabilityPercentage || user?.disabilityPercentage || 40,
    hospitalOrAuthority: user?.disabilityCertificate?.hospitalOrAuthority || 'District Medical Board, Coimbatore',
    issueDate: user?.disabilityCertificate?.issueDate
      ? new Date(user.disabilityCertificate.issueDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    aadhaarNumber: user?.aadhaarMasked || '',
    documentUrl: user?.disabilityCertificate?.documentUrl || '',
  });
  const [sampleDisabilityCerts, setSampleDisabilityCerts] = useState([]);
  const [verifyingDisability, setVerifyingDisability] = useState(false);
  const [disabilityMessage, setDisabilityMessage] = useState(null);

  // Aadhaar OTP Verification State
  const [aadhaarOtpSent, setAadhaarOtpSent] = useState(false);
  const [aadhaarOtpInput, setAadhaarOtpInput] = useState('');
  const [aadhaarSendingOtp, setAadhaarSendingOtp] = useState(false);
  const [aadhaarConfirmingOtp, setAadhaarConfirmingOtp] = useState(false);
  const [aadhaarOtpMessage, setAadhaarOtpMessage] = useState(null);

  // Fetch Land & Disability credentials & samples
  useEffect(() => {
    const fetchLandAndDisability = async () => {
      try {
        const [landRes, landSamples, disRes, disSamples] = await Promise.allSettled([
          api.get('/verification/land-certificate'),
          api.get('/verification/sample-land-certificates'),
          api.get('/verification/disability-certificate'),
          api.get('/verification/sample-disability-certificates'),
        ]);
        if (landRes.status === 'fulfilled' && landRes.value.data.success) {
          setLandCertInfo(landRes.value.data.landCertificate);
          if (landRes.value.data.landCertificate?.pattaNumber) {
            setLandFormData((prev) => ({
              ...prev,
              ...landRes.value.data.landCertificate,
            }));
          }
        }
        if (landSamples.status === 'fulfilled' && landSamples.value.data.success) {
          setSampleLandRecords(landSamples.value.data.samples || []);
        }
        if (disRes.status === 'fulfilled' && disRes.value.data.success) {
          setDisabilityInfo(disRes.value.data.disabilityCertificate);
          if (disRes.value.data.disabilityCertificate?.certificateNumber) {
            setDisabilityFormData((prev) => ({
              ...prev,
              ...disRes.value.data.disabilityCertificate,
              issueDate: disRes.value.data.disabilityCertificate.issueDate
                ? new Date(disRes.value.data.disabilityCertificate.issueDate).toISOString().split('T')[0]
                : prev.issueDate,
            }));
          }
        }
        if (disSamples.status === 'fulfilled' && disSamples.value.data.success) {
          setSampleDisabilityCerts(disSamples.value.data.samples || []);
        }
      } catch (err) {
        console.error('Error fetching land/disability certificates in profile:', err);
      }
    };
    fetchLandAndDisability();
  }, []);

  // Multi-Department Verification Hub State (Integrated under Profile)
  const [verificationData, setVerificationData] = useState({
    trustScore: 80,
    isFullyVerified: false,
    verifications: [],
  });
  const [verificationLoading, setVerificationLoading] = useState(true);
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [verificationSuccessMsg, setVerificationSuccessMsg] = useState(null);

  // Sync tab with URL search parameter
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['verification', 'details', 'certificate', 'education', 'land', 'disability'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabSelect = (tabKey) => {
    setActiveTab(tabKey);
    setSearchParams({ tab: tabKey });
  };

  const fetchVerificationStatus = async () => {
    try {
      setVerificationLoading(true);
      const res = await api.get('/verification/status');
      if (res.data.success) {
        setVerificationData(res.data);
      }
    } catch (err) {
      console.error('Error fetching verification records in Profile:', err);
    } finally {
      setVerificationLoading(false);
    }
  };

  useEffect(() => {
    fetchVerificationStatus();
  }, []);

  const handleVerifyAll = async () => {
    setVerifyingAll(true);
    setVerificationSuccessMsg(null);
    try {
      const res = await api.post('/verification/verify-all');
      if (res.data.success) {
        setVerificationData((prev) => ({
          ...prev,
          trustScore: 100,
          isFullyVerified: true,
          verifications: res.data.verifications,
        }));
        setVerificationSuccessMsg(t('verificationPage.successMsg'));
      }
    } catch (err) {
      console.error('Verification error in Profile:', err);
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
      case 'COLLEGE_ID_CARD':
        return <GraduationCap size={22} color="var(--accent-primary)" />;
      case 'MARKSHEET_CERTIFICATE':
        return <Award size={22} color="var(--accent-gold)" />;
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
        case 'COLLEGE_ID_CARD':
          return 'கல்லூரி / பல்கலைக்கழக மாணவர் அடையாள சரிபார்ப்பு (AISHE)';
        case 'MARKSHEET_CERTIFICATE':
          return 'தேசிய கல்வி களஞ்சியம் (NAD) மதிப்பெண் சான்றிதழ் சரிபார்ப்பு';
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
      case 'COLLEGE_ID_CARD':
        return 'College / University Student ID Verification (AISHE)';
      case 'MARKSHEET_CERTIFICATE':
        return 'National Academic Depository (NAD) Marksheet Verification';
      default:
        return type;
    }
  };

  // Recalculate age whenever DOB changes
  useEffect(() => {
    if (formData.dob) {
      const birthDate = new Date(formData.dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      setCalculatedAge(Math.max(0, age));
    }
  }, [formData.dob]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleCertChange = (e) => {
    const { name, value } = e.target;
    setCertData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const getSampleBtnStyle = (scenario, defaultValid = true) => {
    switch (scenario) {
      case 'FITS_REQUIREMENT':
        return {
          background: 'rgba(16, 185, 129, 0.18)',
          border: '1px solid rgba(16, 185, 129, 0.5)',
          color: '#34d399',
        };
      case 'EXPIRED_DATE':
        return {
          background: 'rgba(239, 68, 68, 0.18)',
          border: '1px solid rgba(239, 68, 68, 0.5)',
          color: '#f87171',
        };
      case 'CRITERIA_MISMATCH':
        return {
          background: 'rgba(245, 158, 11, 0.18)',
          border: '1px solid rgba(245, 158, 11, 0.5)',
          color: '#fbbf24',
        };
      case 'OTHER_CITIZEN_SPOOF_TEST':
        return {
          background: 'rgba(148, 163, 184, 0.12)',
          border: '1px solid rgba(148, 163, 184, 0.35)',
          color: '#cbd5e1',
        };
      default:
        return defaultValid
          ? {
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34d399',
            }
          : {
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#f87171',
            };
    }
  };

  const handleApplySample = (sample) => {
    setCertData((prev) => ({
      ...prev,
      certificateNumber: sample.certificate_number || sample.certificateNumber || '',
      certifiedAnnualIncome: sample.certified_annual_income ?? sample.certifiedAnnualIncome ?? 120000,
      issuingAuthority: sample.issuing_authority || sample.issuingAuthority || '',
      district: sample.district || prev.district,
      taluk: sample.taluk || prev.taluk,
      issueDate: sample.issue_date || sample.issueDate || '',
      aadhaarNumber: user?.aadhaarMasked || prev.aadhaarNumber || '',
      documentUrl: sample.matchesUserAadhaar ? '' : (sample.testScenario === 'OTHER_CITIZEN_SPOOF_TEST' ? '' : (prev.documentUrl || 'https://edistricts.tn.gov.in/revenue/income_cert_copy.pdf')),
    }));
  };

  // Upload & Verify Income Certificate
  const handleVerifyIncomeCert = async (e) => {
    e.preventDefault();
    setVerifyingCert(true);
    setCertMessage(null);

    try {
      const res = await api.post('/verification/income-certificate', {
        ...certData,
        certifiedAnnualIncome: Number(certData.certifiedAnnualIncome),
      });

      if (res.data.success) {
        setIncomeCert(res.data.incomeCertificate);
        setFormData((prev) => ({
          ...prev,
          annualIncome: Number(certData.certifiedAnnualIncome),
        }));

        if (res.data.incomeCertificate.isValid) {
          setCertMessage({
            type: 'success',
            text: t('profilePage.certUploadSuccess'),
          });
        } else {
          setCertMessage({
            type: 'warning',
            text: t('profilePage.certUploadExpiredWarning'),
          });
        }
      }
    } catch (err) {
      setCertMessage({
        type: 'error',
        text: err.response?.data?.message || t('profilePage.failMsg'),
      });
    } finally {
      setVerifyingCert(false);
    }
  };

  const handleCollegeChange = (e) => {
    const { name, value } = e.target;
    setCollegeFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectSampleCollege = (sample) => {
    setCollegeFormData((prev) => ({
      ...prev,
      idCardNumber: sample.college_id_card_number || sample.idCardNumber || '',
      institutionName: sample.institution_name || sample.institutionName || '',
      institutionCode: sample.institution_code || sample.institutionCode || '',
      rollNumber: sample.roll_number || sample.rollNumber || '',
      course: sample.course_degree || sample.course || '',
      degreeLevel: sample.degree_level || sample.degreeLevel || '',
      department: sample.department || '',
      admissionYear: sample.admission_year || sample.admissionYear || 2024,
      validUptoYear: sample.valid_upto_year || sample.validUptoYear || 2028,
      aadhaarNumber: user?.aadhaarMasked || prev.aadhaarNumber || '',
      documentUrl: sample.matchesUserAadhaar ? '' : (sample.testScenario === 'OTHER_CITIZEN_SPOOF_TEST' ? '' : (prev.documentUrl || 'https://portal.cit.edu.in/docs/idcard.pdf')),
    }));
  };

  const handleVerifyCollegeId = async (e) => {
    e.preventDefault();
    setVerifyingCollege(true);
    setCollegeMessage(null);
    try {
      const res = await api.post('/verification/college-id', collegeFormData);
      if (res.data.success) {
        setCollegeIdInfo(res.data.collegeIdCard);
        setCollegeMessage({
          type: res.data.collegeIdCard.isValid ? 'success' : 'warning',
          text: res.data.message,
        });
        fetchVerificationStatus();
      }
    } catch (err) {
      setCollegeMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to verify College ID.',
      });
    } finally {
      setVerifyingCollege(false);
    }
  };

  const handleMarksheetChange = (e) => {
    const { name, value } = e.target;
    setMarksheetFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectSampleMarksheet = (sample) => {
    setMarksheetFormData((prev) => ({
      ...prev,
      marksheetNumber: sample.marksheet_number || sample.marksheetNumber || '',
      registerNumber: sample.register_number || sample.registerNumber || '',
      examinationBoardOrUniversity: sample.examination_board_or_university || sample.examinationBoardOrUniversity || '',
      courseOrStandard: sample.course_or_standard || sample.courseOrStandard || '',
      passingYear: sample.passing_year || sample.passingYear || 2025,
      totalMaximumMarks: sample.total_maximum_marks ?? sample.totalMaximumMarks ?? 500,
      marksObtained: sample.marks_obtained ?? sample.marksObtained ?? 450,
      percentage: sample.percentage ?? 90,
      passingStatus: sample.passing_status || sample.passingStatus || 'PASS',
      aadhaarNumber: user?.aadhaarMasked || prev.aadhaarNumber || '',
      documentUrl: sample.matchesUserAadhaar ? '' : (sample.testScenario === 'OTHER_CITIZEN_SPOOF_TEST' ? '' : (prev.documentUrl || 'https://digilocker.gov.in/nad/marksheet.pdf')),
    }));
  };

  const handleVerifyMarksheet = async (e) => {
    e.preventDefault();
    setVerifyingMarksheet(true);
    setMarksheetMessage(null);
    try {
      const res = await api.post('/verification/marksheet', marksheetFormData);
      if (res.data.success) {
        setMarksheetInfo(res.data.marksheetCertificate);
        setMarksheetMessage({
          type: res.data.marksheetCertificate.isValid ? 'success' : 'warning',
          text: res.data.message,
        });
        fetchVerificationStatus();
      }
    } catch (err) {
      setMarksheetMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to verify Marksheet Certificate.',
      });
    } finally {
      setVerifyingMarksheet(false);
    }
  };

  const handleLandChange = (e) => {
    const { name, value } = e.target;
    setLandFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectSampleLand = (sample) => {
    const pattaNo =
      sample.patta_number ||
      sample.patta_chitta_number ||
      sample.certificate_number ||
      sample.certificateNumber ||
      sample.pattaNumber ||
      '';
    const acres = Number(
      sample.certified_land_area_acres ?? sample.land_area_acres ?? sample.landAreaAcres ?? 2.5
    );
    setLandFormData((prev) => ({
      ...prev,
      pattaNumber: pattaNo,
      district: sample.district || prev.district || 'Coimbatore',
      taluk: sample.taluk || prev.taluk || 'Coimbatore North',
      village: sample.revenue_village || sample.village || prev.village || 'Perur',
      surveyNumber: sample.survey_number || sample.surveyNumber || '142/3A',
      subDivisionNumber: sample.sub_division_number || sample.subDivisionNumber || '1',
      landAreaAcres: acres,
      landType: sample.land_category || sample.land_type || 'Wetland (Nanjai)',
      aadhaarNumber: user?.aadhaarMasked || prev.aadhaarNumber || '',
      documentUrl: sample.matchesUserAadhaar ? '' : (sample.testScenario === 'OTHER_CITIZEN_SPOOF_TEST' ? '' : (prev.documentUrl || 'https://eservices.tn.gov.in/eservicesnew/land/patta_copy.pdf')),
    }));
  };

  const handleVerifyLandCert = async (e) => {
    e.preventDefault();
    setVerifyingLand(true);
    setLandMessage(null);
    try {
      const res = await api.post('/verification/land-certificate', {
        ...landFormData,
        landAreaAcres: Number(landFormData.landAreaAcres),
      });
      if (res.data.success) {
        setLandCertInfo(res.data.landCertificate);
        setFormData((prev) => ({
          ...prev,
          landOwnership: true,
          landAreaAcres: Number(res.data.landCertificate.landAreaAcres || landFormData.landAreaAcres),
        }));
        setLandMessage({
          type: res.data.landCertificate.isValid ? 'success' : res.data.pendingReview ? 'info' : 'warning',
          text: res.data.message,
        });
        fetchVerificationStatus();
      }
    } catch (err) {
      setLandMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to verify Land Patta.',
      });
    } finally {
      setVerifyingLand(false);
    }
  };

  const handleDisabilityChange = (e) => {
    const { name, value } = e.target;
    setDisabilityFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectSampleDisability = (sample) => {
    const udidNo =
      sample.udid_certificate_number ||
      sample.udid_number ||
      sample.certificate_number ||
      sample.certificateNumber ||
      '';
    const pct = Number(sample.disability_percentage ?? sample.disabilityPercentage ?? 40);
    setDisabilityFormData((prev) => ({
      ...prev,
      certificateNumber: udidNo,
      disabilityType: sample.disability_type || sample.disabilityType || 'Locomotor Disability',
      disabilityPercentage: pct,
      hospitalOrAuthority:
        sample.issuing_hospital || sample.hospitalOrAuthority || 'District Medical Board',
      issueDate: sample.issue_date || new Date().toISOString().split('T')[0],
      aadhaarNumber: user?.aadhaarMasked || prev.aadhaarNumber || '',
      documentUrl: sample.matchesUserAadhaar ? '' : (sample.testScenario === 'OTHER_CITIZEN_SPOOF_TEST' ? '' : (prev.documentUrl || 'https://swavlambancard.gov.in/udid_doc.pdf')),
    }));
  };

  const handleVerifyDisabilityCert = async (e) => {
    e.preventDefault();
    setVerifyingDisability(true);
    setDisabilityMessage(null);
    try {
      const res = await api.post('/verification/disability-certificate', {
        ...disabilityFormData,
        disabilityPercentage: Number(disabilityFormData.disabilityPercentage),
      });
      if (res.data.success) {
        setDisabilityInfo(res.data.disabilityCertificate);
        setFormData((prev) => ({
          ...prev,
          disabilityStatus: true,
          disabilityPercentage: Number(res.data.disabilityCertificate.disabilityPercentage || disabilityFormData.disabilityPercentage),
        }));
        setDisabilityMessage({
          type: res.data.disabilityCertificate.isValid ? 'success' : res.data.pendingReview ? 'info' : 'warning',
          text: res.data.message,
        });
        fetchVerificationStatus();
      }
    } catch (err) {
      setDisabilityMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to verify Disability Certificate.',
      });
    } finally {
      setVerifyingDisability(false);
    }
  };

  const handleSendAadhaarOtp = async () => {
    setAadhaarSendingOtp(true);
    setAadhaarOtpMessage(null);
    try {
      const res = await api.post('/verification/send-aadhaar-otp', {
        aadhaarNumber: user?.aadhaarMasked || formData.phone,
      });
      if (res.data.success) {
        setAadhaarOtpSent(true);
        setAadhaarOtpMessage({
          type: 'success',
          text: res.data.message || `OTP sent to mobile linked with Aadhaar. (Demo Simulated OTP: ${res.data.simulatedOtp || '123456'})`,
        });
      }
    } catch (err) {
      setAadhaarOtpMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send Aadhaar OTP.',
      });
    } finally {
      setAadhaarSendingOtp(false);
    }
  };

  const handleConfirmAadhaarOtp = async (e) => {
    e.preventDefault();
    setAadhaarConfirmingOtp(true);
    setAadhaarOtpMessage(null);
    try {
      const res = await api.post('/verification/confirm-aadhaar-otp', {
        otp: aadhaarOtpInput,
      });
      if (res.data.success) {
        setAadhaarOtpMessage({
          type: 'success',
          text: res.data.message || 'Aadhaar identity verified and cryptographically linked!',
        });
        setAadhaarOtpSent(false);
        setAadhaarOtpInput('');
        fetchVerificationStatus();
      }
    } catch (err) {
      setAadhaarOtpMessage({
        type: 'error',
        text: err.response?.data?.message || 'Invalid Aadhaar OTP entered.',
      });
    } finally {
      setAadhaarConfirmingOtp(false);
    }
  };

  // Submit main demographic profile
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await updateProfile({
        ...formData,
        age: calculatedAge,
        annualIncome: Number(formData.annualIncome),
        landAreaAcres: Number(formData.landAreaAcres),
        disabilityPercentage: Number(formData.disabilityPercentage),
        landOwnership: Boolean(formData.landOwnership),
        disabilityStatus: Boolean(formData.disabilityStatus),
      });

      if (res.success) {
        setMessage({
          type: 'success',
          text: t('profilePage.successMsg'),
        });
      } else {
        setMessage({ type: 'error', text: res.message || t('profilePage.failMsg') });
      }
    } catch (err) {
      setMessage({ type: 'error', text: t('profilePage.errorMsg') });
    } finally {
      setSaving(false);
    }
  };

  // Computed 1-year expiry date from selected issueDate
  const computedExpiryDate = certData.issueDate
    ? new Date(new Date(certData.issueDate).getTime() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN')
    : 'N/A';

  const isSelectedDateExpired = certData.issueDate
    ? new Date(new Date(certData.issueDate).getTime() + 365 * 24 * 60 * 60 * 1000) < new Date()
    : false;

  const isCurrentCertValid = incomeCert?.isValid || (incomeCert?.verificationStatus === 'VERIFIED' && new Date(incomeCert?.expiryDate) >= new Date());
  const isCurrentCertExpired = incomeCert?.verificationStatus === 'EXPIRED' || (incomeCert?.expiryDate && new Date(incomeCert?.expiryDate) < new Date());

  return (
    <div className="container" style={{ padding: '3rem 1.5rem', maxWidth: '1050px' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div className="badge badge-emerald" style={{ marginBottom: '0.5rem' }}>
            <ShieldCheck size={14} /> {t('profilePage.badge')}
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>{t('profilePage.title')}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {t('profilePage.subtitle')}
          </p>
        </div>

        {/* Sign Out Action with Confirmation */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={handleSignOut}
            className="btn btn-secondary btn-sm"
            title={isTamil ? 'வெளியேறு' : 'Sign Out'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: '#fb7185',
              borderColor: 'rgba(244, 63, 94, 0.4)',
              background: 'rgba(244, 63, 94, 0.1)',
              fontWeight: 600,
            }}
          >
            <LogOut size={14} />
            <span>{isTamil ? 'வெளியேறு (Sign Out)' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          style={{
            padding: '0.85rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.5rem',
            background: message.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'}`,
            color: message.type === 'success' ? '#34d399' : '#fb7185',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {/* Identity Card Summary */}
      <div
        className="hero-greeting-card"
        style={{
          marginBottom: '2rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <UserAvatar user={user} gender={formData.gender} size="xl" showBadge />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                {t('profilePage.simulatedCitizenId')}
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                {formData.name || user?.name || 'Citizen'}
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--accent-secondary)', fontWeight: 600, marginTop: '0.1rem' }}>
                {user?.citizenId || 'CIT-1029'} <span style={{ color: 'var(--text-muted)' }}>(@{user?.username || 'user'})</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                {t('profilePage.aadhaarSandbox', `Aadhaar: ${user?.aadhaarMasked || 'XXXX-XXXX-1234'} (UIDAI Sandbox Verified)`, { aadhaar: user?.aadhaarMasked || 'XXXX-XXXX-1234' })}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Quick-switch button to Verification Hub */}
            <button
              type="button"
              onClick={() => handleTabSelect('verification')}
              style={{
                padding: '0.5rem 0.95rem',
                borderRadius: 'var(--radius-md)',
                background: activeTab === 'verification' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.12)',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                color: 'var(--accent-secondary)',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              title={isTamil ? 'அரசுத் துறை சரிபார்ப்பு மையம்' : 'View Multi-Department Verification Hub'}
            >
              <ShieldCheck size={16} />
              <span>
                {isTamil ? 'சரிபார்ப்பு' : 'Verification'}:{' '}
                <strong style={{ color: 'var(--accent-emerald)' }}>{verificationData.trustScore}%</strong>
              </span>
            </button>

            <div
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <CheckCircle2 size={16} /> {t('profilePage.blockchainAnchored')}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PROFILE SECTION NAVIGATION TABS                                           */}
      {/* ========================================================================= */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '2rem',
          overflowX: 'auto',
          paddingBottom: '0.25rem',
        }}
      >
        <button
          type="button"
          onClick={() => handleTabSelect('details')}
          style={{
            padding: '0.75rem 1.25rem',
            background: activeTab === 'details' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'details' ? '3px solid var(--accent-primary)' : '3px solid transparent',
            color: activeTab === 'details' ? 'var(--accent-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'details' ? 700 : 500,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s ease',
          }}
        >
          <User size={17} />
          <span>{isTamil ? 'சுயவிவர விவரங்கள்' : 'Profile & Demographics'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('verification')}
          style={{
            padding: '0.75rem 1.25rem',
            background: activeTab === 'verification' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'verification' ? '3px solid var(--accent-primary)' : '3px solid transparent',
            color: activeTab === 'verification' ? 'var(--accent-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'verification' ? 700 : 500,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s ease',
          }}
        >
          <ShieldCheck size={17} />
          <span>{isTamil ? 'அரசுத் துறை சரிபார்ப்பு மையம்' : 'Multi-Department Verification Hub'}</span>
          <span
            className="badge badge-emerald"
            style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}
          >
            {verificationData.trustScore}%
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabSelect('certificate')}
          style={{
            padding: '0.75rem 1.25rem',
            background: activeTab === 'certificate' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'certificate' ? '3px solid var(--accent-primary)' : '3px solid transparent',
            color: activeTab === 'certificate' ? 'var(--accent-primary)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'certificate' ? 700 : 500,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s ease',
          }}
        >
          <Landmark size={17} />
          <span>{isTamil ? 'வருமானச் சான்றிதழ் (1 ஆண்டு)' : 'Income Certificate (1-Yr Validity)'}</span>
          {isCurrentCertValid ? (
            <span className="badge badge-emerald" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
              Valid
            </span>
          ) : isCurrentCertExpired ? (
            <span className="badge badge-rose" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
              Expired
            </span>
          ) : (
            <span className="badge badge-gold" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
              Upload
            </span>
          )}
        </button>

        {/* Conditionally rendered based on citizen category / declared landholding */}
        {(user?.landOwnership || formData.landOwnership || activeTab === 'land') && (
          <button
            type="button"
            onClick={() => handleTabSelect('land')}
            style={{
              padding: '0.75rem 1.25rem',
              background: activeTab === 'land' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'land' ? '3px solid var(--accent-primary)' : '3px solid transparent',
              color: activeTab === 'land' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'land' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease',
            }}
          >
            <FileCheck size={17} />
            <span>{isTamil ? 'மின்-நிலப்பதிவு & பட்டா/சிட்டா' : 'Land Patta / Chitta'}</span>
            {landCertInfo?.isValid ? (
              <span className="badge badge-emerald" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verified
              </span>
            ) : landCertInfo?.verificationStatus === 'PENDING' ? (
              <span className="badge badge-amber" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Pending Review
              </span>
            ) : (
              <span className="badge badge-gold" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verify
              </span>
            )}
          </button>
        )}

        {/* Conditionally rendered based on student occupation */}
        {(user?.occupation === 'Student' || formData.occupation === 'Student' || activeTab === 'education') && (
          <button
            type="button"
            onClick={() => handleTabSelect('education')}
            style={{
              padding: '0.75rem 1.25rem',
              background: activeTab === 'education' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'education' ? '3px solid var(--accent-primary)' : '3px solid transparent',
              color: activeTab === 'education' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'education' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease',
            }}
          >
            <GraduationCap size={17} />
            <span>{isTamil ? 'மாணவர் கல்வி ஆவணங்கள்' : 'Student College ID & Marksheet'}</span>
            {collegeIdInfo?.verificationStatus === 'VERIFIED' && marksheetInfo?.verificationStatus === 'VERIFIED' ? (
              <span className="badge badge-emerald" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verified
              </span>
            ) : collegeIdInfo?.verificationStatus === 'EXPIRED' ? (
              <span className="badge badge-rose" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Expired ID
              </span>
            ) : (
              <span className="badge badge-gold" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verify
              </span>
            )}
          </button>
        )}

        {/* Conditionally rendered based on disability declaration */}
        {(user?.disabilityStatus || formData.disabilityStatus || activeTab === 'disability') && (
          <button
            type="button"
            onClick={() => handleTabSelect('disability')}
            style={{
              padding: '0.75rem 1.25rem',
              background: activeTab === 'disability' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'disability' ? '3px solid var(--accent-primary)' : '3px solid transparent',
              color: activeTab === 'disability' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'disability' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease',
            }}
          >
            <ShieldCheck size={17} />
            <span>{isTamil ? 'மாற்றுத்திறனாளி சான்றிதழ் (UDID)' : 'Disability UDID Certificate'}</span>
            {disabilityInfo?.isValid ? (
              <span className="badge badge-emerald" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verified
              </span>
            ) : disabilityInfo?.verificationStatus === 'PENDING' ? (
              <span className="badge badge-amber" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Pending Review
              </span>
            ) : (
              <span className="badge badge-gold" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                Verify
              </span>
            )}
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. MULTI-DEPARTMENT VERIFICATION HUB (MOVED UNDER PROFILE)                 */}
      {/* ========================================================================= */}
      {activeTab === 'verification' && (
        <div style={{ animation: 'fadeIn 0.25s ease' }}>
          {/* Subheader */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div className="badge badge-indigo" style={{ marginBottom: '0.4rem' }}>
              <ShieldCheck size={14} /> {t('verificationPage.badge')}
            </div>
            <h2 style={{ fontSize: '1.65rem', marginBottom: '0.35rem' }}>
              {t('verificationPage.title')}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {t('verificationPage.subtitle')}
            </p>
          </div>

          {verificationSuccessMsg && (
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
              }}
            >
              <Sparkles size={18} />
              {verificationSuccessMsg}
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
                    {verificationData.trustScore}%
                  </span>
                  <span className="badge badge-emerald">
                    <CheckCircle2 size={12} /> {verificationData.isFullyVerified ? t('verificationPage.fullyVerified') : t('verificationPage.validated')}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                  Citizen ID: <strong style={{ color: 'var(--text-primary)' }}>{user?.citizenId || 'CIT-2026-1029'}</strong> • Aadhaar:{' '}
                  <strong style={{ color: 'var(--accent-secondary)' }}>{user?.aadhaarMasked || 'XXXX-XXXX-1234'}</strong>
                </p>
              </div>

              <div>
                <button
                  type="button"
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
                borderTop: '1px solid rgba(255, 255, 255, 0.06)',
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

          {/* Aadhaar Direct Verification Card */}
          <div
            className="glass-card"
            style={{
              marginBottom: '1.5rem',
              padding: '1.25rem 1.5rem',
              background: user?.isAadhaarVerified ? 'rgba(16, 185, 129, 0.06)' : 'rgba(99, 102, 241, 0.08)',
              border: `1px solid ${user?.isAadhaarVerified ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.35)'}`,
              borderRadius: 'var(--radius-md)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Fingerprint size={24} color={user?.isAadhaarVerified ? 'var(--accent-emerald)' : 'var(--accent-secondary)'} />
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.1rem' }}>
                    {isTamil ? 'UIDAI ஆதார் நேரடி OTP சரிபார்ப்பு' : 'UIDAI Aadhaar OTP Verification'}
                  </h4>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                    Linked Aadhaar: <strong>{user?.aadhaarMasked || 'XXXX-XXXX-1234'}</strong>
                  </div>
                </div>
              </div>

              <div>
                {user?.isAadhaarVerified ? (
                  <span className="badge badge-emerald" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CheckCircle2 size={13} /> {isTamil ? 'ஆதார் சரிபார்க்கப்பட்டது' : 'Aadhaar Verified & Linked'}
                  </span>
                ) : (
                  <span className="badge badge-gold" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <AlertTriangle size={13} /> {isTamil ? 'சரிபார்ப்பு தேவை' : 'OTP Verification Needed'}
                  </span>
                )}
              </div>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.5 }}>
              {isTamil
                ? 'உங்கள் ஆதார் அடையாளத்தை UIDAI நேரடி OTP மூலம் சரிபார்த்து இணைக்கவும். இது போலி சான்றிதழ்களைத் தடுத்து உங்கள் விண்ணப்பங்களை உடனுக்குடன் அங்கீகரிக்கிறது.'
                : 'Authenticate your Aadhaar identity via instant OTP. This cryptographically links all your category welfare certificates (Income, Patta, College ID, UDID) and prevents fraudulent claims.'}
            </p>

            {aadhaarOtpMessage && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '1rem',
                  background: aadhaarOtpMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  border: `1px solid ${aadhaarOtpMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                  color: aadhaarOtpMessage.type === 'success' ? '#34d399' : '#f87171',
                  fontSize: '0.85rem',
                }}
              >
                {aadhaarOtpMessage.text}
              </div>
            )}

            {!user?.isAadhaarVerified && (
              !aadhaarOtpSent ? (
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleSendAadhaarOtp}
                    disabled={aadhaarSendingOtp}
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {aadhaarSendingOtp ? <RefreshCw size={14} className="spin" /> : <Send size={14} />}
                    {isTamil ? 'ஆதார் OTP அனுப்புக' : 'Send Aadhaar OTP'}
                  </button>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    OTP will be delivered to mobile linked with Aadhaar
                  </span>
                </div>
              ) : (
                <form onSubmit={handleConfirmAadhaarOtp} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ width: '220px' }}
                    placeholder="Enter 6-digit OTP"
                    value={aadhaarOtpInput}
                    onChange={(e) => setAadhaarOtpInput(e.target.value)}
                    maxLength={6}
                    required
                  />
                  <button
                    type="submit"
                    disabled={aadhaarConfirmingOtp}
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {aadhaarConfirmingOtp ? <RefreshCw size={14} className="spin" /> : <ShieldCheck size={14} />}
                    {isTamil ? 'OTP உறுதி செய்க' : 'Verify & Link Aadhaar'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSendAadhaarOtp}
                    disabled={aadhaarSendingOtp}
                    className="btn btn-secondary btn-sm"
                  >
                    {isTamil ? 'மீண்டும் அனுப்புக' : 'Resend OTP'}
                  </button>
                </form>
              )
            )}
          </div>

          {/* 5 Department Verifications Grid */}
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>
            {t('verificationPage.deptStatusTitle')}
          </h3>

          {verificationLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              {t('verificationPage.loadingRecords')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {verificationData.verifications.map((rec) => (
                <div
                  key={rec._id || rec.verificationType}
                  className="glass-card"
                  style={{
                    padding: '1.5rem',
                    borderLeft: rec.status === 'VERIFIED' ? '4px solid var(--accent-emerald)' : rec.status === 'NOT_APPLICABLE' ? '4px solid var(--text-muted)' : '4px solid var(--accent-gold)',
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
                        <h4 style={{ fontSize: '1.05rem', margin: '0 0 0.15rem 0' }}>
                          {getDepartmentTitle(rec.verificationType)}
                        </h4>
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
                      ) : rec.status === 'NOT_APPLICABLE' ? (
                        <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.08)', color: 'var(--text-muted)' }}>
                          {isTamil ? 'பயனர் வகைக்குப் பொருந்தாது' : 'Not Applicable for Category'}
                        </span>
                      ) : rec.status === 'PENDING' ? (
                        <span className="badge badge-amber">
                          <Clock size={12} /> {isTamil ? 'சரிபார்ப்பு நிலுவையில்' : 'Pending Review'}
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
                      <button
                        type="button"
                        onClick={() => handleTabSelect('certificate')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent-secondary)',
                          textDecoration: 'underline',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: 0,
                          fontSize: '0.78rem',
                        }}
                      >
                        Manage Income Certificate <ExternalLink size={12} />
                      </button>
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
      )}

      {/* ========================================================================= */}
      {/* 2. MANDATORY INCOME CERTIFICATE (1-YEAR VALIDITY) TAB                     */}
      {/* ========================================================================= */}
      {activeTab === 'certificate' && (
      <div
        className="glass-card"
        style={{
          marginBottom: '2rem',
          border: isCurrentCertValid
            ? '2px solid rgba(16, 185, 129, 0.5)'
            : isCurrentCertExpired
            ? '2px solid rgba(239, 68, 68, 0.6)'
            : '2px solid rgba(245, 158, 11, 0.5)',
          animation: 'fadeIn 0.25s ease',
        }}
      >
        {/* Certificate Card Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: isCurrentCertValid
                  ? 'rgba(16, 185, 129, 0.15)'
                  : isCurrentCertExpired
                  ? 'rgba(239, 68, 68, 0.15)'
                  : 'rgba(245, 158, 11, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isCurrentCertValid ? '#34d399' : isCurrentCertExpired ? '#f87171' : '#fbbf24',
              }}
            >
              <Landmark size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                {t('profilePage.incomeCertSection')}
              </h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {t('profilePage.incomeCertSubtitle')}
              </p>
            </div>
          </div>

          <div>
            {isCurrentCertValid ? (
              <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                <CheckCircle2 size={14} /> {t('profilePage.validStatus')}
              </span>
            ) : isCurrentCertExpired ? (
              <span className="badge badge-rose" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
                <AlertTriangle size={14} /> {t('profilePage.expiredStatus')}
              </span>
            ) : (
              <span className="badge badge-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                <AlertCircle size={14} /> {t('profilePage.notUploadedStatus')}
              </span>
            )}
          </div>
        </div>

        {/* Certificate Alert Banner if expired or missing */}
        {isCurrentCertExpired && (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
            }}
          >
            <AlertTriangle size={18} color="#ef4444" />
            <div>
              <strong>{t('profilePage.renewalRequired')}</strong> {incomeCert?.remarks || ''}
            </div>
          </div>
        )}

        {certMessage && (
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: certMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
              border: `1px solid ${certMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(245, 158, 11, 0.4)'}`,
              color: certMessage.type === 'success' ? '#34d399' : '#fbbf24',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {certMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {certMessage.text}
          </div>
        )}

        {/* Certificate Display Grid (If certificate exists) */}
        {incomeCert?.certificateNumber && (
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.25)',
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              marginBottom: '1.25rem',
            }}
          >
            <div className="grid-3" style={{ gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('profilePage.certNumber')}</div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-secondary)', marginTop: '0.2rem' }}>
                  {incomeCert.certificateNumber}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('profilePage.certifiedIncome')}</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-emerald)', marginTop: '0.2rem' }}>
                  ₹{Number(incomeCert.certifiedAnnualIncome || user?.annualIncome || 0).toLocaleString('en-IN')}/yr
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('profilePage.validUpto')}</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: isCurrentCertValid ? '#34d399' : '#f87171', marginTop: '0.2rem' }}>
                  {incomeCert.expiryDate ? new Date(incomeCert.expiryDate).toLocaleDateString('en-IN') : 'N/A'}{' '}
                  {isCurrentCertValid && incomeCert.remainingDays !== undefined && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                      ({t('profilePage.daysRemainingBadge', `${incomeCert.remainingDays} Days Left`, { days: incomeCert.remainingDays })})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span>{t('profilePage.issuingTalukOffice')}: </span>
                <strong style={{ color: 'var(--text-primary)' }}>{incomeCert.issuingAuthority || 'Tahsildar Office'}</strong>
              </div>
              {incomeCert.blockchainTxHash && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}>
                  <span>Tx:</span>
                  <code style={{ color: 'var(--accent-secondary)' }}>{incomeCert.blockchainTxHash.slice(0, 16)}...</code>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Toggle Button to Upload / Renew Certificate */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showUploadForm ? '1.25rem' : '0' }}>
          <button
            type="button"
            onClick={() => setShowUploadForm(!showUploadForm)}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Upload size={15} />
            {incomeCert?.certificateNumber
              ? isCurrentCertExpired
                ? t('profilePage.renewalRequired', 'Renew Expired Certificate (Upload New)')
                : t('profilePage.uploadFormTitle', 'Update / Upload Different Certificate')
              : t('profilePage.uploadFormTitle', 'Upload & Verify Income Certificate')}
            {showUploadForm ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {/* Upload & Verification Form */}
        {showUploadForm && (
          <form
            onSubmit={handleVerifyIncomeCert}
            style={{
              padding: '1.25rem',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
            }}
          >
            <h4 style={{ fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <FileCheck size={16} color="var(--accent-secondary)" />
              {t('profilePage.uploadFormTitle')}
            </h4>

            {/* Quick Fill from Simulated Dataset */}
            {sampleCerts.length > 0 && (
              <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'rgba(99, 102, 241, 0.06)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  {t('profilePage.quickFillSample')}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {sampleCerts.map((sample, idx) => {
                    const btnStyle = getSampleBtnStyle(sample.testScenario, sample.is_valid_currently === 1);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleApplySample(sample)}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.72rem',
                          cursor: 'pointer',
                          fontWeight: 500,
                          ...btnStyle,
                        }}
                      >
                        {sample.testScenarioLabel || `${sample.is_valid_currently === 1 ? '🟢 Valid' : '🔴 Expired'} • ₹${(sample.certified_annual_income / 1000).toFixed(0)}k (${sample.district})`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">{t('profilePage.certNumber')}</label>
                <input
                  type="text"
                  name="certificateNumber"
                  className="form-input"
                  placeholder="e.g. TN-REV-INC-2026-10492"
                  value={certData.certificateNumber}
                  onChange={handleCertChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('profilePage.certifiedIncome')}</label>
                <input
                  type="number"
                  name="certifiedAnnualIncome"
                  className="form-input"
                  step={5000}
                  value={certData.certifiedAnnualIncome}
                  onChange={handleCertChange}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">{t('profilePage.issueDate')}</label>
                <input
                  type="date"
                  name="issueDate"
                  className="form-input"
                  value={certData.issueDate}
                  onChange={handleCertChange}
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
                <div style={{ fontSize: '0.75rem', marginTop: '0.35rem', color: isSelectedDateExpired ? '#f87171' : 'var(--accent-emerald)' }}>
                  {isSelectedDateExpired ? (
                    <span>⚠️ {t('profilePage.expiredStatus')} (Expired on {computedExpiryDate})</span>
                  ) : (
                    <span>✓ Valid for 1 Year (Expires on {computedExpiryDate})</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('profilePage.issuingTalukOffice')}</label>
                <input
                  type="text"
                  name="issuingAuthority"
                  className="form-input"
                  placeholder="e.g. Tahsildar Office, Coimbatore North"
                  value={certData.issuingAuthority}
                  onChange={handleCertChange}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  {isTamil ? 'ஆதார் சரிபார்ப்பு எண் (UIDAI இணைப்பு)' : 'Linked Aadhaar Number (UIDAI Validation)'}
                </label>
                <input
                  type="text"
                  name="aadhaarNumber"
                  className="form-input"
                  placeholder="e.g. 12-digit Aadhaar number"
                  value={certData.aadhaarNumber || user?.aadhaarMasked || ''}
                  onChange={handleCertChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  {isTamil ? 'சான்றிதழ் ஆவணப் பதிவேற்றம் / நகல் URL' : 'Document Proof URL / Upload Link'}
                </label>
                <input
                  type="text"
                  name="documentUrl"
                  className="form-input"
                  placeholder="e.g. https://storage.tn.gov.in/certs/income_proof.pdf"
                  value={certData.documentUrl || ''}
                  onChange={handleCertChange}
                />
              </div>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              💡 If your certificate number is not pre-registered in the automated state database, attaching a document proof URL allows queuing it as <strong>PENDING</strong> for official Admin Review and approval.
            </div>

            <button
              type="submit"
              disabled={verifyingCert}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {verifyingCert ? (
                <>
                  <RefreshCw size={16} className="animate-spin" /> {t('profilePage.verifyingCertificateBtn')}
                </>
              ) : (
                <>
                  <ShieldCheck size={16} /> {t('profilePage.verifyCertificateBtn')}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    )}

      {/* ========================================================================= */}
      {/* 2B. LAND PATTA / CHITTA VERIFICATION TAB                                 */}
      {/* ========================================================================= */}
      {activeTab === 'land' && (
        <div className="glass-card" style={{ marginBottom: '2rem', animation: 'fadeIn 0.25s ease' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399' }}>
                <FileCheck size={24} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                  {isTamil ? 'மின்-நிலப்பதிவு & பட்டா/சிட்டா சரிபார்ப்பு' : 'e-Land Records & Patta / Chitta Verification'}
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {isTamil ? 'விவசாய நலத்திட்டங்கள் மற்றும் மானியங்களுக்கான அதிகாரப்பூர்வ நில உரிமை சரிபார்ப்பு' : 'Mandatory e-land record verification for PM-KISAN, seeds & fertilizer subsidies, and agricultural grants.'}
                </p>
              </div>
            </div>
            <div>
              {landCertInfo?.isValid ? (
                <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={13} /> {isTamil ? 'சரிபார்க்கப்பட்டது' : 'Verified On-Chain'}
                </span>
              ) : landCertInfo?.verificationStatus === 'PENDING' ? (
                <span className="badge badge-amber" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Clock size={13} /> {isTamil ? 'நிர்வாகி சரிபார்ப்பு நிலுவையில்' : 'Pending Admin Review'}
                </span>
              ) : (
                <span className="badge badge-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <AlertCircle size={13} /> {isTamil ? 'சரிபார்ப்பு தேவை' : 'Verification Required'}
                </span>
              )}
            </div>
          </div>

          {landMessage && (
            <div
              style={{
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.25rem',
                background: landMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                border: `1px solid ${landMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                color: landMessage.type === 'success' ? '#34d399' : '#f87171',
                fontSize: '0.85rem',
              }}
            >
              {landMessage.text}
            </div>
          )}

          {/* Sample Land Records Quick Selector */}
          {sampleLandRecords.length > 0 && (
            <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'rgba(16, 185, 129, 0.06)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 600, marginBottom: '0.5rem' }}>
                Quick Select Sample Land Records from State Registry:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {sampleLandRecords.map((sample, idx) => {
                  const pattaNo =
                    sample.patta_number ||
                    sample.patta_chitta_number ||
                    sample.certificate_number ||
                    sample.certificateNumber ||
                    sample.pattaNumber ||
                    '';
                  const acres =
                    sample.certified_land_area_acres ?? sample.land_area_acres ?? sample.landAreaAcres;
                  const btnStyle = getSampleBtnStyle(sample.testScenario, true);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSampleLand(sample)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        fontWeight: 500,
                        ...btnStyle,
                      }}
                    >
                      {sample.testScenarioLabel || `🌾 ${pattaNo ? `${pattaNo} • ` : ''}${acres !== undefined ? `${acres} Acres ` : ''}(${sample.district || 'Registry'})`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleVerifyLandCert}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Patta / Chitta Passbook Number</label>
                <input
                  type="text"
                  name="pattaNumber"
                  className="form-input"
                  placeholder="e.g. TN-PATTA-2026-0041"
                  value={landFormData.pattaNumber}
                  onChange={handleLandChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Total Landholding Area (Acres)</label>
                <input
                  type="number"
                  step="0.1"
                  name="landAreaAcres"
                  className="form-input"
                  value={landFormData.landAreaAcres}
                  onChange={handleLandChange}
                  required
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">District</label>
                <input
                  type="text"
                  name="district"
                  className="form-input"
                  value={landFormData.district}
                  onChange={handleLandChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Taluk</label>
                <input
                  type="text"
                  name="taluk"
                  className="form-input"
                  value={landFormData.taluk}
                  onChange={handleLandChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Revenue Village</label>
                <input
                  type="text"
                  name="village"
                  className="form-input"
                  value={landFormData.village}
                  onChange={handleLandChange}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Linked Aadhaar Number (Verification)</label>
                <input
                  type="text"
                  name="aadhaarNumber"
                  className="form-input"
                  value={landFormData.aadhaarNumber || user?.aadhaarMasked || ''}
                  onChange={handleLandChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Document Proof Upload URL / Link</label>
                <input
                  type="text"
                  name="documentUrl"
                  className="form-input"
                  placeholder="e.g. https://storage.tn.gov.in/patta_doc.pdf"
                  value={landFormData.documentUrl}
                  onChange={handleLandChange}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={verifyingLand}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {verifyingLand ? <RefreshCw size={16} className="spin" /> : <ShieldCheck size={16} />}
              {isTamil ? 'மின்-நிலப்பதிவைச் சரிபார்த்து இணைக்க' : 'Authenticate Land Patta & Link to Aadhaar'}
            </button>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2C. DISABILITY CERTIFICATE (UDID) VERIFICATION TAB                        */}
      {/* ========================================================================= */}
      {activeTab === 'disability' && (
        <div className="glass-card" style={{ marginBottom: '2rem', animation: 'fadeIn 0.25s ease' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                <ShieldCheck size={24} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                  {isTamil ? 'மாற்றுத்திறனாளி சான்றிதழ் (UDID) சரிபார்ப்பு' : 'Unique Disability ID (UDID) Certificate Verification'}
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {isTamil ? 'மாற்றுத்திறனாளிகளுக்கான அரசு ஓய்வூதியம், உதவி உபகரணங்கள் மற்றும் சலுகைகளுக்கான சரிபார்ப்பு' : 'Mandatory certified disability verification (≥40%) for monthly maintenance pension, assistive devices, and quotas.'}
                </p>
              </div>
            </div>
            <div>
              {disabilityInfo?.isValid ? (
                <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={13} /> {isTamil ? 'சரிபார்க்கப்பட்டது' : 'Verified UDID'}
                </span>
              ) : disabilityInfo?.verificationStatus === 'PENDING' ? (
                <span className="badge badge-amber" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Clock size={13} /> {isTamil ? 'நிர்வாகி சரிபார்ப்பு நிலுவையில்' : 'Pending Review'}
                </span>
              ) : (
                <span className="badge badge-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <AlertCircle size={13} /> {isTamil ? 'சரிபார்ப்பு தேவை' : 'Verification Required'}
                </span>
              )}
            </div>
          </div>

          {disabilityMessage && (
            <div
              style={{
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.25rem',
                background: disabilityMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                border: `1px solid ${disabilityMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                color: disabilityMessage.type === 'success' ? '#34d399' : '#f87171',
                fontSize: '0.85rem',
              }}
            >
              {disabilityMessage.text}
            </div>
          )}

          {/* Sample Disability Quick Selector */}
          {sampleDisabilityCerts.length > 0 && (
            <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'rgba(99, 102, 241, 0.06)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 600, marginBottom: '0.5rem' }}>
                Quick Select Sample UDID Records from Health Registry:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {sampleDisabilityCerts.map((sample, idx) => {
                  const udidNo =
                    sample.udid_certificate_number ||
                    sample.udid_number ||
                    sample.certificate_number ||
                    sample.certificateNumber ||
                    '';
                  const pct = sample.disability_percentage ?? sample.disabilityPercentage ?? 40;
                  const disType = sample.disability_type || sample.disabilityType || 'Locomotor';
                  const btnStyle = getSampleBtnStyle(sample.testScenario, pct >= 40);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSampleDisability(sample)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        fontWeight: 500,
                        ...btnStyle,
                      }}
                    >
                      {sample.testScenarioLabel || `♿ ${udidNo ? `${udidNo} • ` : ''}${pct}% (${disType})`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleVerifyDisabilityCert}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">UDID / Disability Certificate Number</label>
                <input
                  type="text"
                  name="certificateNumber"
                  className="form-input"
                  placeholder="e.g. TN-UDID-2026-0091"
                  value={disabilityFormData.certificateNumber}
                  onChange={handleDisabilityChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Disability Percentage (%)</label>
                <input
                  type="number"
                  min="40"
                  max="100"
                  name="disabilityPercentage"
                  className="form-input"
                  value={disabilityFormData.disabilityPercentage}
                  onChange={handleDisabilityChange}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Disability Type / Nature</label>
                <input
                  type="text"
                  name="disabilityType"
                  className="form-input"
                  placeholder="e.g. Locomotor Disability, Visual Impairment, Hearing Impairment"
                  value={disabilityFormData.disabilityType}
                  onChange={handleDisabilityChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Issuing Hospital / Medical Authority</label>
                <input
                  type="text"
                  name="hospitalOrAuthority"
                  className="form-input"
                  placeholder="e.g. District Medical Board, Coimbatore Government Hospital"
                  value={disabilityFormData.hospitalOrAuthority}
                  onChange={handleDisabilityChange}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Linked Aadhaar Number</label>
                <input
                  type="text"
                  name="aadhaarNumber"
                  className="form-input"
                  value={disabilityFormData.aadhaarNumber || user?.aadhaarMasked || ''}
                  onChange={handleDisabilityChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Document Proof Upload URL / Link</label>
                <input
                  type="text"
                  name="documentUrl"
                  className="form-input"
                  placeholder="e.g. https://storage.tn.gov.in/disability_proof.pdf"
                  value={disabilityFormData.documentUrl}
                  onChange={handleDisabilityChange}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={verifyingDisability}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {verifyingDisability ? <RefreshCw size={16} className="spin" /> : <ShieldCheck size={16} />}
              {isTamil ? 'சான்றிதழைச் சரிபார்த்து இணைக்க' : 'Authenticate UDID Certificate & Link to Aadhaar'}
            </button>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. STUDENT HIGHER EDUCATION CREDENTIALS (COLLEGE ID & MARKSHEET TAB)      */}
      {/* ========================================================================= */}
      {activeTab === 'education' && (
        <div style={{ animation: 'fadeIn 0.25s ease' }}>
          {/* Header */}
          <div className="hero-greeting-card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    background: 'rgba(99, 102, 241, 0.18)',
                    border: '1px solid rgba(99, 102, 241, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <GraduationCap size={26} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.35rem', marginBottom: '0.2rem' }}>
                    {isTamil ? 'மாணவர் கல்வி ஆவணங்கள் & சரிபார்ப்பு மையம்' : 'Student Higher Education Credentials & Verification'}
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {isTamil
                      ? 'அரசு கல்வி உதவித்தொகை மற்றும் கல்வி நலத்திட்டங்களுக்கான கல்லூரி ஐடி மற்றும் மதிப்பெண் சான்றிதழ் சரிபார்ப்பு.'
                      : 'Statutory verification of College ID and Academic Marksheet for government educational scholarships and DBT grants.'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className={`badge ${collegeIdInfo?.verificationStatus === 'VERIFIED' ? 'badge-emerald' : 'badge-rose'}`}>
                  <GraduationCap size={12} /> {collegeIdInfo?.verificationStatus === 'VERIFIED' ? 'College ID Verified' : 'ID Missing / Expired'}
                </span>
                <span className={`badge ${marksheetInfo?.verificationStatus === 'VERIFIED' && marksheetInfo?.passingStatus === 'PASS' ? 'badge-emerald' : 'badge-rose'}`}>
                  <Award size={12} /> {marksheetInfo?.verificationStatus === 'VERIFIED' && marksheetInfo?.passingStatus === 'PASS' ? 'Marksheet Passed' : 'Marksheet Pending'}
                </span>
              </div>
            </div>

            {/* Scheme Eligibility Checklist Info */}
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>🎓 Educational Scheme Mandatory Criteria:</strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem', marginTop: '0.5rem' }}>
                <div>1. 📜 <strong>Valid Income Certificate:</strong> Within 1-year statutory validity</div>
                <div>2. 🎂 <strong>Age Criteria:</strong> Must satisfy scheme age range (typically 16–30 yrs)</div>
                <div>3. 🎓 <strong>College ID Verification:</strong> Valid active enrollment ID</div>
                <div>4. 📑 <strong>Marksheet Certificate:</strong> Passing status with verified marks</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
            {/* ------------------------------------------------------------- */}
            {/* CARD 1: COLLEGE / UNIVERSITY STUDENT ID                       */}
            {/* ------------------------------------------------------------- */}
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <GraduationCap size={22} color="var(--accent-primary)" />
                  <h3 style={{ fontSize: '1.15rem', margin: 0 }}>
                    1. College / University Student Identity Card
                  </h3>
                </div>
                {collegeIdInfo?.verificationStatus === 'VERIFIED' ? (
                  <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CheckCircle2 size={13} /> Active & Verified On Blockchain
                  </span>
                ) : collegeIdInfo?.verificationStatus === 'EXPIRED' ? (
                  <span className="badge badge-rose">
                    <AlertTriangle size={13} /> Expired Student ID
                  </span>
                ) : (
                  <span className="badge badge-gold">
                    <AlertCircle size={13} /> Verification Required
                  </span>
                )}
              </div>

              {collegeMessage && (
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1rem',
                    background: collegeMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${collegeMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                    color: collegeMessage.type === 'success' ? '#34d399' : '#f87171',
                    fontSize: '0.85rem',
                  }}
                >
                  {collegeMessage.text}
                </div>
              )}

              {/* Sample College IDs Quick Selector */}
              {sampleCollegeIds.length > 0 && (
                <div style={{ marginBottom: '1.25rem', padding: '0.85rem 1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                    Quick Select Sample Student IDs from National Dataset:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {sampleCollegeIds.map((s, idx) => {
                      const btnStyle = getSampleBtnStyle(s.testScenario, s.id_card_status === 'ACTIVE');
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectSampleCollege(s)}
                          style={{
                            padding: '0.4rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            fontWeight: 500,
                            ...btnStyle,
                          }}
                        >
                          {s.testScenarioLabel || `${s.id_card_status === 'ACTIVE' ? '🟢 Active' : '🔴 Expired'} • ${s.roll_number} (${s.institution_name?.split(',')[0] || 'College'})`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyCollegeId}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Institution / College Name</label>
                    <input
                      type="text"
                      name="institutionName"
                      className="form-input"
                      placeholder="e.g. PSG College of Technology, Coimbatore"
                      value={collegeFormData.institutionName}
                      onChange={handleCollegeChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student Roll / Register Number</label>
                    <input
                      type="text"
                      name="rollNumber"
                      className="form-input"
                      placeholder="e.g. 24BCS042"
                      value={collegeFormData.rollNumber}
                      onChange={handleCollegeChange}
                      required
                    />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="form-group">
                    <label className="form-label">Course / Degree Program</label>
                    <input
                      type="text"
                      name="course"
                      className="form-input"
                      placeholder="e.g. B.E. Computer Science & Engineering"
                      value={collegeFormData.course}
                      onChange={handleCollegeChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admission Year</label>
                    <input
                      type="number"
                      name="admissionYear"
                      className="form-input"
                      value={collegeFormData.admissionYear}
                      onChange={handleCollegeChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Valid Upto Year</label>
                    <input
                      type="number"
                      name="validUptoYear"
                      className="form-input"
                      value={collegeFormData.validUptoYear}
                      onChange={handleCollegeChange}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifyingCollege}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  {verifyingCollege ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" /> Verifying College ID on AISHE & Blockchain...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} /> Verify College ID & Anchor to Blockchain
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* ------------------------------------------------------------- */}
            {/* CARD 2: ACADEMIC MARKSHEET CERTIFICATE                       */}
            {/* ------------------------------------------------------------- */}
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Award size={22} color="var(--accent-gold)" />
                  <h3 style={{ fontSize: '1.15rem', margin: 0 }}>
                    2. Academic Marksheet Certificate
                  </h3>
                </div>
                {marksheetInfo?.verificationStatus === 'VERIFIED' && marksheetInfo?.passingStatus === 'PASS' ? (
                  <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <CheckCircle2 size={13} /> Passed ({marksheetInfo.percentage}%) • Verified
                  </span>
                ) : marksheetInfo?.passingStatus === 'FAIL' ? (
                  <span className="badge badge-rose">
                    <AlertTriangle size={13} /> Failed Marksheet (Ineligible)
                  </span>
                ) : (
                  <span className="badge badge-gold">
                    <AlertCircle size={13} /> Verification Required
                  </span>
                )}
              </div>

              {marksheetMessage && (
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1rem',
                    background: marksheetMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${marksheetMessage.type === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
                    color: marksheetMessage.type === 'success' ? '#34d399' : '#f87171',
                    fontSize: '0.85rem',
                  }}
                >
                  {marksheetMessage.text}
                </div>
              )}

              {/* Sample Marksheets Quick Selector */}
              {sampleMarksheets.length > 0 && (
                <div style={{ marginBottom: '1.25rem', padding: '0.85rem 1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                    Quick Select Sample Marksheets from National Academic Depository (NAD):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {sampleMarksheets.map((m, idx) => {
                      const btnStyle = getSampleBtnStyle(m.testScenario, m.passing_status === 'PASS');
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectSampleMarksheet(m)}
                          style={{
                            padding: '0.4rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            fontWeight: 500,
                            ...btnStyle,
                          }}
                        >
                          {m.testScenarioLabel || `${m.passing_status === 'PASS' ? '🟢 Pass' : '🔴 Fail'} • ${m.percentage}% (${m.register_number})`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyMarksheet}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Examination Board / University</label>
                    <input
                      type="text"
                      name="examinationBoardOrUniversity"
                      className="form-input"
                      placeholder="e.g. State Board of Higher Secondary Education / Anna University"
                      value={marksheetFormData.examinationBoardOrUniversity}
                      onChange={handleMarksheetChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Register / Roll Number</label>
                    <input
                      type="text"
                      name="registerNumber"
                      className="form-input"
                      placeholder="e.g. 23BCS104"
                      value={marksheetFormData.registerNumber}
                      onChange={handleMarksheetChange}
                      required
                    />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="form-group">
                    <label className="form-label">Course / Standard</label>
                    <input
                      type="text"
                      name="courseOrStandard"
                      className="form-input"
                      placeholder="e.g. Higher Secondary (12th) / B.E."
                      value={marksheetFormData.courseOrStandard}
                      onChange={handleMarksheetChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Percentage (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      name="percentage"
                      className="form-input"
                      value={marksheetFormData.percentage}
                      onChange={handleMarksheetChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Result Status</label>
                    <select
                      name="passingStatus"
                      className="form-input"
                      value={marksheetFormData.passingStatus}
                      onChange={handleMarksheetChange}
                    >
                      <option value="PASS">PASS (Eligible)</option>
                      <option value="FAIL">FAIL (Ineligible)</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifyingMarksheet}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  {verifyingMarksheet ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" /> Verifying Marksheet on NAD & Blockchain...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} /> Verify Marksheet & Anchor to Blockchain
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MAIN DEMOGRAPHIC PROFILE FORM (DETAILS TAB)                            */}
      {/* ========================================================================= */}
      {activeTab === 'details' && (
        <form onSubmit={handleSubmit} className="glass-card" style={{ animation: 'fadeIn 0.25s ease' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          {t('profilePage.sectionIdentity')}
        </h3>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">{t('profilePage.fullName')}</label>
            <input type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.mobileNumber')}</label>
            <input type="text" name="phone" className="form-input" value={formData.phone} onChange={handleChange} />
          </div>
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">{t('profilePage.dob')}</label>
            <input
              type="date"
              name="dob"
              className="form-input"
              value={formData.dob}
              onChange={handleChange}
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.ageAuto')}</label>
            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                borderRadius: 'var(--radius-md)',
                color: '#a5b4fc',
                fontWeight: 700,
              }}
            >
              {t('profilePage.yearsOld', `${calculatedAge} Years Old`, { age: calculatedAge })}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{t('profilePage.gender')}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>
                {formData.gender === 'Female' ? '👩 பெண் சுயவிவரம்' : formData.gender === 'Male' ? '👨 ஆண் சுயவிவரம்' : '👤 குடிமகன்'}
              </span>
            </label>

            {/* Visual Avatar Quick Selector */}
            <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, gender: 'Male' })}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-md)',
                  border: formData.gender === 'Male' ? '2px solid #3b82f6' : '1px solid var(--border-color)',
                  background: formData.gender === 'Male' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <UserAvatar gender="Male" size="sm" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: formData.gender === 'Male' ? '#60a5fa' : 'var(--text-primary)' }}>
                    Male (ஆண்)
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Male Avatar</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, gender: 'Female' })}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-md)',
                  border: formData.gender === 'Female' ? '2px solid #ec4899' : '1px solid var(--border-color)',
                  background: formData.gender === 'Female' ? 'rgba(236, 72, 153, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <UserAvatar gender="Female" size="sm" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: formData.gender === 'Female' ? '#f472b6' : 'var(--text-primary)' }}>
                    Female (பெண்)
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Female Avatar</div>
                </div>
              </button>
            </div>

            <select name="gender" className="form-select" value={formData.gender} onChange={handleChange}>
              <option value="Male">Male (ஆண்)</option>
              <option value="Female">Female (பெண்)</option>
              <option value="Transgender">Transgender (திருநங்கை/திருநம்பி)</option>
              <option value="Other">Other (மற்றவை)</option>
            </select>
          </div>
        </div>

        <h3 style={{ fontSize: '1.2rem', margin: '1.75rem 0 1.25rem 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          {t('profilePage.sectionSocio')}
        </h3>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">{t('profilePage.occupation')}</label>
            <select name="occupation" className="form-select" value={formData.occupation} onChange={handleChange}>
              <option value="Farmer">Farmer (விவசாயி)</option>
              <option value="Student">Student (மாணவர்)</option>
              <option value="Daily Wage Worker">Daily Wage Worker (தினக்கூலி)</option>
              <option value="Small Business / Entrepreneur">Small Business / Entrepreneur (சிறு தொழில்)</option>
              <option value="Salaried Employee">Salaried Employee (ஊழியர்)</option>
              <option value="Self-Employed">Self-Employed (சுயதொழில்)</option>
              <option value="Artisan / Weaver">Artisan / Weaver (கைவினைஞர் / நெசவாளர்)</option>
              <option value="Unemployed">Unemployed (வேலையற்றவர்)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.annualIncome')}</label>
            <input
              type="number"
              name="annualIncome"
              className="form-input"
              step={5000}
              value={formData.annualIncome}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">{t('profilePage.education')}</label>
            <select name="educationLevel" className="form-select" value={formData.educationLevel} onChange={handleChange}>
              <option value="No Formal Education">No Formal Education (முறையான கல்வியில்லை)</option>
              <option value="Secondary School (10th)">Secondary School (10th) (10-ஆம் வகுப்பு)</option>
              <option value="Higher Secondary (12th)">Higher Secondary (12th) (12-ஆம் வகுப்பு)</option>
              <option value="Diploma / ITI">Diploma / ITI (பட்டயம் / ஐடிஐ)</option>
              <option value="Undergraduate (Bachelor)">Undergraduate (Bachelor) (இளங்கலை)</option>
              <option value="Postgraduate (Master)">Postgraduate (Master) (முதுகலை)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.vehicle')}</label>
            <select name="vehicleOwnership" className="form-select" value={formData.vehicleOwnership} onChange={handleChange}>
              <option value="None">None (இல்லை)</option>
              <option value="Two-Wheeler">Two-Wheeler (இருசக்கர வாகனம்)</option>
              <option value="Four-Wheeler">Four-Wheeler (நான்கு சக்கர வாகனம்)</option>
              <option value="Commercial / Tractor">Commercial / Tractor (டிராக்டர் / வணிக வாகனம்)</option>
            </select>
          </div>
        </div>

        {/* Land Holding */}
        <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', margin: '1rem 0' }}>
          <div className="form-group" style={{ marginBottom: formData.landOwnership ? '1rem' : '0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.875rem' }}>
              <input
                type="checkbox"
                name="landOwnership"
                checked={formData.landOwnership}
                onChange={handleChange}
                style={{ width: '18px', height: '18px', accentColor: 'var(--accent-primary)' }}
              />
              {t('profilePage.ownsPattaLand')}
            </label>
          </div>

          {formData.landOwnership && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">{t('profilePage.landArea')}</label>
              <input
                type="number"
                name="landAreaAcres"
                min={0}
                step={0.1}
                className="form-input"
                value={formData.landAreaAcres}
                onChange={handleChange}
              />
            </div>
          )}
        </div>

        {/* Location Info */}
        <h3 style={{ fontSize: '1.2rem', margin: '1.75rem 0 1.25rem 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          {t('profilePage.sectionLocation')}
        </h3>

        <div className="grid-3" style={{ marginBottom: '2rem' }}>
          <div className="form-group">
            <label className="form-label">{t('profilePage.state')}</label>
            <input type="text" name="state" className="form-input" value={formData.state} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.district')}</label>
            <input type="text" name="district" className="form-input" value={formData.district} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label className="form-label">{t('profilePage.pincode')}</label>
            <input type="text" name="pincode" className="form-input" value={formData.pincode} onChange={handleChange} />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary btn-lg"
          style={{ width: '100%' }}
        >
          {saving ? t('profilePage.updatingBtn') : <><Save size={18} /> {t('profilePage.saveBtn')}</>}
        </button>
        </form>
      )}
    </div>
  );
};

export default Profile;
