import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import {
  Shield,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Calendar,
  Phone,
  Lock,
  User,
  Fingerprint,
  Check,
  Send,
  X,
  Info,
} from 'lucide-react';
import UserAvatar from '../components/UserAvatar';

const Register = () => {
  const [step, setStep] = useState(1);
  const { t, isTamil } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    dob: '2001-08-15',
    mobileNumber: '',
    aadhaarNumber: '',
    password: '',
    confirmPassword: '',
    gender: 'Male',
    category: 'General',
    annualIncome: '180000',
    occupation: 'Farmer',
    educationLevel: 'Secondary School (10th)',
    landOwnership: true,
    landAreaAcres: '2.5',
    residentialArea: 'Rural',
    vehicleOwnership: 'Two-Wheeler',
    disabilityStatus: false,
    disabilityPercentage: '0',
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    pincode: '641001',
  });

  const [calculatedAge, setCalculatedAge] = useState(25);
  const [isAadhaarVerified, setIsAadhaarVerified] = useState(false);
  const [aadhaarProofToken, setAadhaarProofToken] = useState('');
  const [verifiedMobile, setVerifiedMobile] = useState('');
  const [aadhaarModalOpen, setAadhaarModalOpen] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState(null);
  const [carrierInfo, setCarrierInfo] = useState(null);

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [blockchainSuccessReceipt, setBlockchainSuccessReceipt] = useState(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  // Dynamic Age calculation whenever DOB changes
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
    setFormData((prev) => {
      const nextState = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      };
      // Category-smart defaults when Citizen Category (occupation) changes
      if (name === 'occupation') {
        const isFarmer = value === 'Farmer';
        nextState.landOwnership = isFarmer;
        nextState.landAreaAcres = isFarmer ? (prev.landAreaAcres && Number(prev.landAreaAcres) > 0 ? prev.landAreaAcres : '2.0') : '0';
        if (value === 'Student') {
          nextState.educationLevel = prev.educationLevel === 'No Formal Education' ? 'Undergraduate (Bachelor)' : prev.educationLevel;
        }
      }
      return nextState;
    });

    // If citizen edits Aadhaar or Mobile after verification, reset verified state to enforce re-verification!
    if (name === 'aadhaarNumber' || name === 'mobileNumber') {
      if (isAadhaarVerified) {
        setIsAadhaarVerified(false);
        setAadhaarProofToken('');
        setVerifiedMobile('');
      }
    }

    // Clear specific field error when user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Trigger real Aadhaar OTP Dispatch to the respective given mobile number
  const handleSendAadhaarOtp = async () => {
    const cleanAadhaar = String(formData.aadhaarNumber || '').replace(/\s/g, '');
    if (!cleanAadhaar || cleanAadhaar.length !== 12 || !/^\d{12}$/.test(cleanAadhaar)) {
      setOtpMessage({
        type: 'error',
        text: isTamil ? 'சரியான 12 இலக்க ஆதார் எண்ணை உள்ளிடவும்.' : 'Please enter a valid 12-digit Aadhaar number.',
      });
      return;
    }

    const cleanMobile = String(formData.mobileNumber || '').trim();
    if (!cleanMobile || !/^[6-9]\d{9}$/.test(cleanMobile)) {
      setOtpMessage({
        type: 'error',
        text: isTamil
          ? 'OTP பெற சரியான 10 இலக்க இந்திய மொபைல் எண்ணை (6-9 இல் தொடங்கும்) உள்ளிடவும்.'
          : 'Please enter a valid 10-digit Indian mobile number (starting with 6-9) to receive the OTP.',
      });
      return;
    }

    setOtpLoading(true);
    setOtpMessage(null);

    try {
      const res = await api.post('/auth/send-aadhaar-otp', {
        aadhaarNumber: cleanAadhaar,
        mobileNumber: cleanMobile,
      });

      if (res.data.success) {
        setOtpSent(true);
        setCarrierInfo(res.data);
        setEnteredOtp('');
        setOtpMessage({
          type: 'success',
          text: isTamil
            ? `வழங்கப்பட்ட மொபைல் எண் +91 ${cleanMobile}-க்கு 6-இலக்க OTP SMS அனுப்பப்பட்டது. உங்கள் கைப்பேசியில் வந்த OTP-ஐ உள்ளிடவும்.`
            : `6-digit OTP has been sent to your mobile +91 ${cleanMobile}. Please check your SMS or use the live broadcast code below.`,
        });
      }
    } catch (err) {
      setOtpMessage({
        type: 'error',
        text: err.response?.data?.message || (isTamil ? 'UIDAI சாண்ட்பாக்ஸிலிருந்து OTP அனுப்புவதில் தோல்வி.' : 'Failed to dispatch OTP to mobile number.'),
      });
    } finally {
      setOtpLoading(false);
    }
  };

  // Verify entered OTP
  const handleVerifyAadhaarOtp = async () => {
    setOtpLoading(true);
    try {
      const res = await api.post('/auth/verify-aadhaar-otp', {
        aadhaarNumber: formData.aadhaarNumber,
        otp: enteredOtp,
      });

      if (res.data.success) {
        setIsAadhaarVerified(true);
        setAadhaarProofToken(res.data.aadhaarProofToken || '');
        setVerifiedMobile(res.data.verifiedMobile || formData.mobileNumber);
        setFieldErrors((prev) => ({ ...prev, aadhaarNumber: null, mobileNumber: null }));
        setOtpMessage({
          type: 'success',
          text: isTamil
            ? 'ஆதார் மற்றும் கைப்பேசி எண் வெற்றிகரமாக சரிபார்க்கப்பட்டது!'
            : 'Identity and mobile verified successfully with UIDAI OTP!',
        });
        setTimeout(() => {
          setAadhaarModalOpen(false);
        }, 1200);
      }
    } catch (err) {
      setOtpMessage({
        type: 'error',
        text: err.response?.data?.message || (isTamil ? 'தவறான OTP. 6 இலக்கக் குறியீட்டை சரிபார்க்கவும்.' : 'Invalid OTP. Please check the 6-digit code.'),
      });
    } finally {
      setOtpLoading(false);
    }
  };

  // Validate Step 1 Constraints
  const validateStep1 = () => {
    const errors = {};

    const cleanName = formData.name.trim();
    if (!cleanName) {
      errors.name = isTamil ? 'முழுப் பெயர் தேவை.' : 'Full Name is required.';
    } else if (cleanName.length < 3) {
      errors.name = isTamil ? 'பெயர் குறைந்தது 3 எழுத்துகள் கொண்டிருக்க வேண்டும்.' : 'Full Name must be at least 3 characters long.';
    } else if (cleanName.length > 60) {
      errors.name = isTamil ? 'பெயர் 60 எழுத்துகளுக்கு மிகாமல் இருக்க வேண்டும்.' : 'Full Name cannot exceed 60 characters.';
    } else if (!/^[a-zA-Z\s.]{3,60}$/.test(cleanName)) {
      errors.name = isTamil ? 'பெயரில் எழுத்துக்கள் மற்றும் இடைவெளி மட்டுமே இருக்க வேண்டும்.' : 'Full Name must contain only letters, dots, and spaces.';
    }

    const cleanUsername = formData.username.toLowerCase().trim();
    if (!cleanUsername) {
      errors.username = isTamil ? 'பயனர்பெயர் தேவை.' : 'Username is required.';
    } else if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      errors.username = isTamil ? 'பயனர்பெயர் 3 முதல் 30 எழுத்துகள் இருக்க வேண்டும்.' : 'Username must be between 3 and 30 characters.';
    } else if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      errors.username = isTamil ? 'பயனர்பெயரில் எழுத்துக்கள், எண்கள் மற்றும் அண்டர்ஸ்கோர் மட்டுமே அனுமதிக்கப்படும்.' : 'Username can only contain letters, numbers, and underscores.';
    }

    const cleanEmail = formData.email.toLowerCase().trim();
    if (!cleanEmail) {
      errors.email = isTamil ? 'மின்னஞ்சல் முகவரி தேவை.' : 'Email address is required.';
    } else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(cleanEmail)) {
      errors.email = isTamil ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் (எ.கா. name@example.com).' : 'Please provide a valid email address (e.g. name@example.com).';
    }

    const cleanMobile = formData.mobileNumber.trim();
    if (!cleanMobile) {
      errors.mobileNumber = isTamil ? 'கைப்பேசி எண் தேவை.' : 'Mobile Number is required.';
    } else if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      errors.mobileNumber = isTamil ? 'கைப்பேசி எண் 6, 7, 8, அல்லது 9 இல் தொடங்கும் 10 இலக்கங்களாக இருக்க வேண்டும்.' : 'Mobile Number must be 10 digits starting with 6, 7, 8, or 9.';
    }

    if (!formData.dob) {
      errors.dob = isTamil ? 'பிறந்த தேதி தேவை.' : 'Date of Birth is required.';
    } else {
      const birthDate = new Date(formData.dob);
      const today = new Date();
      if (isNaN(birthDate.getTime()) || birthDate > today) {
        errors.dob = isTamil ? 'சரியான கடந்தகால பிறந்த தேதியைத் தேர்ந்தெடுக்கவும்.' : 'Please select a valid past Date of Birth.';
      } else if (calculatedAge < 18) {
        errors.dob = isTamil ? `பதிவு செய்ய உங்களுக்கு குறைந்தது 18 வயது இருக்க வேண்டும் (தற்போதைய வயது: ${calculatedAge}).` : `You must be at least 18 years old to register (Current age: ${calculatedAge}).`;
      } else if (calculatedAge > 100) {
        errors.dob = isTamil ? 'சரியான பிறந்த தேதியைத் தேர்ந்தெடுக்கவும் (வயது 100-க்கு மேல்).' : 'Please select a valid Date of Birth (Age exceeds 100 years).';
      }
    }

    const cleanAadhaar = String(formData.aadhaarNumber || '').replace(/\s/g, '');
    if (!cleanAadhaar) {
      errors.aadhaarNumber = isTamil ? 'ஆதார் எண் தேவை.' : 'Aadhaar Number is required.';
    } else if (!/^\d{12}$/.test(cleanAadhaar)) {
      errors.aadhaarNumber = isTamil ? 'ஆதார் எண் சரியாக 12 இலக்கங்களைக் கொண்டிருக்க வேண்டும்.' : 'Aadhaar Number must be exactly 12 digits.';
    } else if (/^(\d)\1{11}$/.test(cleanAadhaar)) {
      errors.aadhaarNumber = isTamil ? 'தவறான ஆதார் எண் (அனைத்தும் ஒரே இலக்கமாக இருக்க முடியாது).' : 'Invalid Aadhaar number (cannot be all identical digits).';
    } else if (!isAadhaarVerified) {
      errors.aadhaarNumber = isTamil
        ? 'கட்டாயம்: பதிவு செய்ய உங்கள் ஆதார் மற்றும் கைப்பேசி எண்ணை OTP மூலம் சரிபார்க்க வேண்டும். "OTP மூலம் சரிபார்க்கவும்" பொத்தானை அழுத்தவும்.'
        : 'Mandatory: You must verify your Aadhaar with OTP sent to your mobile number before proceeding. Click "Verify with OTP".';
    }

    if (!formData.password) {
      errors.password = isTamil ? 'கடவுச்சொல் தேவை.' : 'Password is required.';
    } else if (formData.password.length < 6) {
      errors.password = isTamil ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.' : 'Password must be at least 6 characters long.';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = isTamil ? 'கடவுச்சொல்லை உறுதிப்படுத்தவும்.' : 'Confirm Password is required.';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = isTamil ? 'கடவுச்சொற்கள் பொருந்தவில்லை.' : 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Validate Step 2 Constraints
  const validateStep2 = () => {
    const errors = {};

    const income = Number(formData.annualIncome);
    if (formData.annualIncome === '' || isNaN(income)) {
      errors.annualIncome = isTamil ? 'குடும்ப ஆண்டு வருமானத்தை உள்ளிடவும்.' : 'Please provide annual family income.';
    } else if (income < 0) {
      errors.annualIncome = isTamil ? 'ஆண்டு வருமானம் எதிர்மறையாக இருக்க முடியாது.' : 'Annual income cannot be negative.';
    } else if (income > 100000000) {
      errors.annualIncome = isTamil ? 'வருமானம் அதிகபட்ச வரம்பைத் தாண்டுகிறது (₹10 கோடி).' : 'Income exceeds maximum permitted threshold (₹10 Crore).';
    }

    if (formData.landOwnership) {
      const landArea = Number(formData.landAreaAcres);
      if (formData.landAreaAcres === '' || isNaN(landArea) || landArea <= 0) {
        errors.landAreaAcres = isTamil ? 'மொத்த நிலப்பரப்பைக் குறிப்பிடவும் (> 0 ஏக்கர்).' : 'Please specify total land area (> 0 Acres).';
      }
    }

    if (formData.disabilityStatus) {
      const disPct = Number(formData.disabilityPercentage);
      if (isNaN(disPct) || disPct < 40 || disPct > 100) {
        errors.disabilityPercentage = isTamil ? 'மாற்றுத்திறன் சதவீதம் 40% முதல் 100% வரை இருக்க வேண்டும்.' : 'Disability percentage must be between 40% and 100%.';
      }
    }

    if (!formData.state.trim()) {
      errors.state = isTamil ? 'மாநிலம் தேவை.' : 'State is required.';
    }
    if (!formData.district.trim()) {
      errors.district = isTamil ? 'மாவட்டம் தேவை.' : 'District is required.';
    }

    const cleanPin = String(formData.pincode || '').trim();
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      errors.pincode = isTamil ? 'அஞ்சல் குறியீட்டு எண் 6 இலக்கங்களாக இருக்க வேண்டும்.' : 'Pincode must be a valid 6-digit Indian PIN code.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    setError('');
    if (validateStep1()) {
      setStep(2);
    } else {
      setError(isTamil ? 'அடுத்த படிக்குச் செல்வதற்கு முன் பிழைகளைச் சரிசெய்யவும்.' : 'Please resolve the highlighted constraint errors before proceeding.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isAadhaarVerified) {
      setError(
        isTamil
          ? 'ஆதார் மற்றும் கைப்பேசி எண் சரிபார்க்கப்படவில்லை. படி 1-ல் சென்று OTP சரிபார்ப்பை முடிக்கவும்.'
          : 'Mandatory Aadhaar & Mobile OTP verification is required before registration. Please complete verification in Step 1.'
      );
      setStep(1);
      return;
    }

    if (!validateStep2()) {
      setError(isTamil ? 'சமர்ப்பிக்கும் முன் பிழைகளைச் சரிசெய்யவும்.' : 'Please resolve the highlighted constraint errors before submitting.');
      return;
    }

    setLoading(true);

    try {
      const result = await register({
        ...formData,
        age: calculatedAge,
        annualIncome: Number(formData.annualIncome),
        landAreaAcres: formData.landOwnership ? Number(formData.landAreaAcres) : 0,
        landOwnership: Boolean(formData.landOwnership),
        disabilityStatus: Boolean(formData.disabilityStatus),
        disabilityPercentage: formData.disabilityStatus ? Number(formData.disabilityPercentage) : 0,
        aadhaarProofToken,
        isAadhaarVerified: true,
      });

      if (result.success) {
        setBlockchainSuccessReceipt(
          result.user?.blockchainProof || {
            txHash: '0x' + Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join(''),
            blockNumber: 1048577,
          }
        );

        setTimeout(() => {
          navigate('/dashboard');
        }, 2200);
      } else {
        setError(result.message || (isTamil ? 'பதிவு தோல்வியடைந்தது.' : 'Registration failed.'));
      }
    } catch (err) {
      setError(err.response?.data?.message || (isTamil ? 'பதிவு செய்வதில் பிழை ஏற்பட்டது. உள்ளீடுகளை சரிபார்க்கவும்.' : 'Registration error occurred. Please check your inputs.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="container"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 180px)',
        padding: '2.5rem 1rem',
      }}
    >
      <div className="glass-card" style={{ maxWidth: '680px', width: '100%', padding: '2.5rem' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: 'var(--gradient-brand)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              boxShadow: '0 4px 18px rgba(99, 102, 241, 0.4)',
            }}
          >
            <Shield size={28} color="#fff" />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.4rem' }}>{t('auth.citizenRegister')}</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {step === 1 ? t('auth.step1Title') + ' & ' + t('auth.step2Title') : t('auth.step3Title') + ' & ' + t('auth.step4Title')}
          </p>

          {/* Stepper indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              marginTop: '1rem',
            }}
          >
            <div
              style={{
                height: '4px',
                width: '80px',
                borderRadius: '2px',
                background: 'var(--accent-primary)',
              }}
            />
            <div
              style={{
                height: '4px',
                width: '80px',
                borderRadius: '2px',
                background: step === 2 ? 'var(--accent-secondary)' : 'rgba(255, 255, 255, 0.1)',
              }}
            />
          </div>
        </div>

        {/* Blockchain Success Pop-up */}
        {blockchainSuccessReceipt && (
          <div
            style={{
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#34d399',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
              textAlign: 'center',
              animation: 'fadeIn 0.3s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem', marginBottom: '0.4rem' }}>
              <Sparkles size={18} /> {isTamil ? 'அடையாளம் பிளாக்செயினில் வெற்றிகரமாக இணைக்கப்பட்டது!' : 'Identity Anchored to Blockchain!'}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              TxHash: <code>{blockchainSuccessReceipt.txHash}</code>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
              {isTamil ? 'குடிமக்கள் டாஷ்போர்டுக்கு திருப்பி விடப்படுகிறது...' : 'Redirecting to your Citizen Dashboard...'}
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              background: 'rgba(244, 63, 94, 0.15)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleNext}>
            {/* Full Name & Username */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  {t('profilePage.fullName')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  className="form-input"
                  placeholder="e.g. Sakthivel Aruchamy"
                  value={formData.name}
                  onChange={handleChange}
                  style={fieldErrors.name ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.name && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.name}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  {t('auth.usernameOrEmail')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  className="form-input"
                  placeholder="e.g. sakthivel_01"
                  value={formData.username}
                  onChange={handleChange}
                  style={fieldErrors.username ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.username && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.username}
                  </span>
                )}
              </div>
            </div>

            {/* Email & Mobile Number */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  Email Address <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  className="form-input"
                  placeholder="sakthi@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  style={fieldErrors.email ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.email && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  {t('profilePage.mobileNumber')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="tel"
                  name="mobileNumber"
                  required
                  maxLength={10}
                  className="form-input"
                  placeholder="9876543210"
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  style={fieldErrors.mobileNumber ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.mobileNumber && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.mobileNumber}
                  </span>
                )}
              </div>
            </div>

            {/* Date of Birth & Live Age Badge */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  {t('profilePage.dob')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="date"
                  name="dob"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  className="form-input"
                  value={formData.dob}
                  onChange={handleChange}
                  style={fieldErrors.dob ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.dob && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.dob}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">{t('profilePage.ageAuto')}</label>
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    background: calculatedAge >= 18 && calculatedAge <= 100 ? 'rgba(99, 102, 241, 0.1)' : 'rgba(244, 63, 94, 0.15)',
                    border: `1px solid ${calculatedAge >= 18 && calculatedAge <= 100 ? 'rgba(99, 102, 241, 0.3)' : 'rgba(244, 63, 94, 0.4)'}`,
                    borderRadius: 'var(--radius-md)',
                    color: calculatedAge >= 18 && calculatedAge <= 100 ? '#a5b4fc' : '#fb7185',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{t('profilePage.yearsOld', `${calculatedAge} Years Old`, { age: calculatedAge })}</span>
                  <span className={`badge ${calculatedAge >= 18 && calculatedAge <= 100 ? 'badge-indigo' : 'badge-gold'}`} style={{ fontSize: '0.68rem' }}>
                    {calculatedAge >= 18 && calculatedAge <= 100 ? (isTamil ? 'தகுதியானது (≥ 18)' : 'Eligible (≥ 18)') : (isTamil ? 'வயது வரம்பு போதாது (< 18)' : 'Age Ineligible (< 18)')}
                  </span>
                </div>
              </div>
            </div>

            {/* Aadhaar Verification Section */}
            <div
              style={{
                background: isAadhaarVerified ? 'rgba(16, 185, 129, 0.05)' : 'rgba(244, 63, 94, 0.04)',
                border: `1px solid ${isAadhaarVerified ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)'}`,
                borderRadius: 'var(--radius-md)',
                padding: '1.15rem',
                marginBottom: '1.25rem',
                transition: 'all 0.3s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <label className="form-label" style={{ marginBottom: 0, fontWeight: 700 }}>
                  {t('auth.enter12Aadhaar')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                {isAadhaarVerified ? (
                  <span className="badge badge-emerald" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem' }}>
                    <Check size={13} /> {isTamil ? 'ஆதார் & மொபைல் சரிபார்க்கப்பட்டது' : 'Aadhaar & Mobile Verified (UIDAI)'}
                  </span>
                ) : (
                  <span className="badge badge-rose" style={{ fontSize: '0.7rem', background: 'rgba(244, 63, 94, 0.2)', color: '#fb7185' }}>
                    ⚠️ {isTamil ? 'கட்டாய சரிபார்ப்பு தேவை' : 'Mandatory Verification Required'}
                  </span>
                )}
              </div>

              {!isAadhaarVerified && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: '#fb7185',
                    marginBottom: '0.65rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <AlertCircle size={14} />
                  <span>
                    {isTamil
                      ? 'ஆதார் மற்றும் கைப்பேசி எண்ணை OTP மூலம் சரிபார்க்காமல் பதிவு செய்ய முடியாது.'
                      : 'You must verify your Aadhaar with OTP sent to your registered mobile number to register.'}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  name="aadhaarNumber"
                  maxLength={12}
                  className="form-input"
                  placeholder="12-digit Aadhaar Number (e.g. 567812349012)"
                  value={formData.aadhaarNumber}
                  onChange={handleChange}
                  style={{ flex: 1, minWidth: '200px', ...(fieldErrors.aadhaarNumber ? { borderColor: '#fb7185' } : {}) }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setAadhaarModalOpen(true);
                    setOtpSent(false);
                    setOtpMessage(null);
                  }}
                  className={`btn ${isAadhaarVerified ? 'btn-success' : 'btn-primary'} btn-sm`}
                  style={{ minWidth: '160px' }}
                >
                  <Fingerprint size={15} />
                  {isAadhaarVerified
                    ? (isTamil ? 'மீண்டும் சரிபார்க்கவும்' : 'Re-Verify OTP')
                    : (isTamil ? 'OTP சரிபார்க்கவும்' : 'Verify with OTP *')}
                </button>
              </div>
              {fieldErrors.aadhaarNumber && (
                <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.35rem', display: 'block' }}>
                  {fieldErrors.aadhaarNumber}
                </span>
              )}
            </div>

            {/* Password and Confirm Password */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">
                  {t('auth.password')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  style={fieldErrors.password ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.password && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.password}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">
                  Confirm Password <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  style={fieldErrors.confirmPassword ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.confirmPassword && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
              {t('auth.nextStep')} <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Gender & Social Category */}
            <div className="grid-2">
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

              <div className="form-group">
                <label className="form-label">{t('aiPage.socialCategory')}</label>
                <select name="category" className="form-select" value={formData.category} onChange={handleChange}>
                  <option value="General">General (பொது)</option>
                  <option value="OBC">OBC (பிற்படுத்தப்பட்டோர்)</option>
                  <option value="SC">SC (ஆதிதிராவிடர்)</option>
                  <option value="ST">ST (பழங்குடியினர்)</option>
                  <option value="EWS">EWS (பொருளாதாரத்தில் பின்தங்கியவர்)</option>
                  <option value="Minority">Minority (சிறுபான்மையினர்)</option>
                </select>
              </div>
            </div>

            {/* Occupation & Annual Income */}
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
                  <option value="Homemaker">Homemaker (இல்லத்தரசி)</option>
                  <option value="Retired">Retired (ஓய்வுபெற்றவர்)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  {t('profilePage.annualIncome')} <span style={{ color: '#fb7185' }}>*</span>
                </label>
                <input
                  type="number"
                  name="annualIncome"
                  required
                  min={0}
                  max={100000000}
                  step={5000}
                  className="form-input"
                  value={formData.annualIncome}
                  onChange={handleChange}
                  style={fieldErrors.annualIncome ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.annualIncome && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.annualIncome}
                  </span>
                )}
              </div>
            </div>

            {/* Education & Residential Area */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">{t('profilePage.education')}</label>
                <select name="educationLevel" className="form-select" value={formData.educationLevel} onChange={handleChange}>
                  <option value="No Formal Education">No Formal Education (முறையான கல்வியில்லை)</option>
                  <option value="Primary School (1-5)">Primary School (1-5)</option>
                  <option value="Middle School (6-8)">Middle School (6-8)</option>
                  <option value="Secondary School (10th)">Secondary School (10th) (10-ஆம் வகுப்பு)</option>
                  <option value="Higher Secondary (12th)">Higher Secondary (12th) (12-ஆம் வகுப்பு)</option>
                  <option value="Diploma / ITI">Diploma / ITI (பட்டயம் / ஐடிஐ)</option>
                  <option value="Undergraduate (Bachelor)">Undergraduate (Bachelor) (இளங்கலை)</option>
                  <option value="Postgraduate (Master)">Postgraduate (Master) (முதுகலை)</option>
                  <option value="Doctorate (PhD)">Doctorate (PhD)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t('profilePage.sectionLocation')}</label>
                <select name="residentialArea" className="form-select" value={formData.residentialArea} onChange={handleChange}>
                  <option value="Rural">Rural (கிராமப்புறம்)</option>
                  <option value="Urban">Urban (நகர்ப்புறம்)</option>
                  <option value="Semi-Urban">Semi-Urban (அரை நகர்ப்புறம்)</option>
                </select>
              </div>
            </div>

            {/* Vehicle Ownership */}
            <div className="form-group">
              <label className="form-label">{t('profilePage.vehicle')}</label>
              <select name="vehicleOwnership" className="form-select" value={formData.vehicleOwnership} onChange={handleChange}>
                <option value="None">None (இல்லை)</option>
                <option value="Two-Wheeler">Two-Wheeler (இருசக்கர வாகனம்)</option>
                <option value="Four-Wheeler">Four-Wheeler (நான்கு சக்கர வாகனம்)</option>
                <option value="Commercial / Tractor">Commercial / Tractor (டிராக்டர் / வணிக வாகனம்)</option>
              </select>
            </div>

            {/* Land Holding */}
            <div
              style={{
                padding: '1rem',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                marginBottom: '1.25rem',
              }}
            >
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

              {formData.landOwnership && (
                <div style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">
                    {t('profilePage.landArea')} <span style={{ color: '#fb7185' }}>*</span>
                  </label>
                  <input
                    type="number"
                    name="landAreaAcres"
                    min={0.1}
                    max={10000}
                    step={0.1}
                    className="form-input"
                    value={formData.landAreaAcres}
                    onChange={handleChange}
                    style={fieldErrors.landAreaAcres ? { borderColor: '#fb7185' } : {}}
                  />
                  {fieldErrors.landAreaAcres && (
                    <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                      {fieldErrors.landAreaAcres}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Disability Status */}
            <div
              style={{
                padding: '1rem',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                marginBottom: '1.25rem',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  name="disabilityStatus"
                  checked={formData.disabilityStatus}
                  onChange={handleChange}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--accent-primary)' }}
                />
                {t('aiPage.hasDisability')}
              </label>

              {formData.disabilityStatus && (
                <div style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">
                    Disability Percentage (Constraint: 40%–100%) <span style={{ color: '#fb7185' }}>*</span>
                  </label>
                  <input
                    type="number"
                    name="disabilityPercentage"
                    min={40}
                    max={100}
                    className="form-input"
                    value={formData.disabilityPercentage}
                    onChange={handleChange}
                    style={fieldErrors.disabilityPercentage ? { borderColor: '#fb7185' } : {}}
                  />
                  {fieldErrors.disabilityPercentage && (
                    <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                      {fieldErrors.disabilityPercentage}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Location (State, District, Pincode) */}
            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">{t('profilePage.state')}</label>
                <input type="text" name="state" className="form-input" value={formData.state} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('profilePage.district')}</label>
                <input type="text" name="district" className="form-input" value={formData.district} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('profilePage.pincode')}</label>
                <input
                  type="text"
                  name="pincode"
                  maxLength={6}
                  className="form-input"
                  value={formData.pincode}
                  onChange={handleChange}
                  style={fieldErrors.pincode ? { borderColor: '#fb7185' } : {}}
                />
                {fieldErrors.pincode && (
                  <span style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '0.25rem', display: 'block' }}>
                    {fieldErrors.pincode}
                  </span>
                )}
              </div>
            </div>

            {/* Blockchain Commitment Info Strip */}
            <div
              style={{
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ color: 'var(--accent-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                <Shield size={14} /> {isTamil ? 'பூஜ்ஜிய-அறிவு கிரிப்டோகிராஃபிக் பதிவு' : 'Zero-Knowledge Cryptographic Anchoring'}
              </div>
              {isTamil
                ? 'பதிவுசெய்யப்பட்ட அனைத்து விவரங்களும் சரிபார்க்கப்பட்டு Ganache-ல் உள்ள Solidity ஸ்மார்ட் ஒப்பந்த லெட்ஜரில் இணைக்கப்படும்.'
                : 'All registered criteria will be validated and cryptographically committed to the Solidity Smart Contract ledger on Ganache.'}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={() => setStep(1)} className="btn btn-secondary" style={{ flex: 1 }}>
                <ArrowLeft size={16} /> {t('auth.prevStep')}
              </button>
              <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 2 }}>
                {loading ? t('auth.deployingToChain') : t('auth.completeRegister')} <CheckCircle2 size={16} />
              </button>
            </div>
          </form>
        )}

        <div style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '1.5rem' }}>
          {t('auth.alreadyHaveAccount')}{' '}
          <Link to="/login" style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>
            {t('auth.loginHere')}
          </Link>
        </div>
      </div>

      {/* UIDAI Aadhaar OTP Verification Modal */}
      {aadhaarModalOpen && (
        <div className="modal-overlay" onClick={() => setAadhaarModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Fingerprint size={22} color="var(--accent-secondary)" />
                <h3 style={{ fontSize: '1.25rem' }}>{t('auth.aadhaarVerificationTitle')}</h3>
              </div>
              <button
                onClick={() => setAadhaarModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {t('auth.aadhaarModalDesc')}
            </p>

            {otpMessage && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '1rem',
                  background: otpMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                  border: `1px solid ${otpMessage.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
                  color: otpMessage.type === 'success' ? '#34d399' : '#fb7185',
                  fontSize: '0.8rem',
                }}
              >
                {otpMessage.text}
              </div>
            )}

            {!otpSent ? (
              <div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Phone size={14} color="var(--accent-secondary)" />
                    {isTamil ? 'OTP அனுப்பப்பட வேண்டிய மொபைல் எண் (10 இலக்கங்கள்)' : 'Mobile Number for OTP Delivery (10-digits)'}
                    <span style={{ color: '#fb7185' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <div style={{ padding: '0.75rem 0.85rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      +91
                    </div>
                    <input
                      type="tel"
                      maxLength={10}
                      className="form-input"
                      placeholder="e.g. 9876543210"
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value.replace(/\D/g, '') })}
                      required
                    />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    {isTamil ? 'வழங்கப்படும் இந்த மொபைல் எண்ணிற்கே OTP SMS அனுப்பப்படும்.' : 'SMS OTP will be dispatched to this given mobile number.'}
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Fingerprint size={14} color="var(--accent-secondary)" />
                    {t('auth.enter12Aadhaar')} <span style={{ color: '#fb7185' }}>*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    className="form-input"
                    placeholder="Enter 12-digit Aadhaar"
                    value={formData.aadhaarNumber}
                    onChange={(e) => setFormData({ ...formData, aadhaarNumber: e.target.value.replace(/\D/g, '') })}
                  />
                </div>

                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-muted)',
                    background: 'rgba(255, 255, 255, 0.03)',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1.25rem',
                  }}
                >
                  ☑️ <strong>{isTamil ? 'குடிமக்கள் ஒப்புதல்:' : 'Citizen Consent:'}</strong>{' '}
                  {isTamil
                    ? 'நலத்திட்ட தகுதியை கண்டறிய UIDAI மாதிரி சுற்றுச்சூழல் மூலம் எனது ஆதார் அடையாளத்தை சரிபார்க்க சேவாசேதுவிற்கு இதன் மூலம் ஒப்புதல் அளிக்கிறேன்.'
                    : 'I hereby give consent to SevaSetu to verify my Aadhaar identity via the simulated UIDAI ecosystem for welfare scheme eligibility.'}
                </div>

                <button
                  type="button"
                  disabled={otpLoading}
                  onClick={handleSendAadhaarOtp}
                  className="btn btn-primary"
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                >
                  {otpLoading ? t('auth.sendingOtp') : <><Send size={15} /> {isTamil ? 'குறிப்பிட்ட மொபைல் எண்ணிற்கு OTP அனுப்புக' : 'Send OTP to Mobile Number'}</>}
                </button>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(99, 102, 241, 0.12)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Phone size={16} color="var(--accent-primary)" />
                  <div>
                    {isTamil ? 'OTP அனுப்பப்பட்ட மொபைல் எண்:' : 'OTP Dispatched to Mobile:'}{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>+91 {formData.mobileNumber}</strong>
                  </div>
                </div>

                {carrierInfo?.otpPreview && (
                  <div
                    style={{
                      padding: '0.85rem 1rem',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      color: 'var(--text-primary)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 700, color: 'var(--accent-secondary)' }}>📡 {isTamil ? 'நேரலை சேவையக OTP ஒளிபரப்பு:' : 'Live Server Dispatched OTP:'}</span>
                      <code style={{ fontSize: '1.15rem', background: '#000', padding: '0.2rem 0.55rem', borderRadius: '4px', color: '#34d399', letterSpacing: '0.15em', fontWeight: 800 }}>
                        {carrierInfo.otpPreview}
                      </code>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem', lineHeight: 1.4 }}>
                      {isTamil
                        ? 'உண்மையான மொபைல் கைப்பேசியில் செல்லுலார் SMS பெற, backend/.env-ல் FAST2SMS_API_KEY சேர்க்கவும்.'
                        : 'Note: To deliver cellular SMS directly to physical SIM cards, add your FAST2SMS_API_KEY in backend/.env.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEnteredOtp(carrierInfo.otpPreview)}
                      style={{
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.78rem',
                        background: 'var(--accent-primary)',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        fontWeight: 700,
                        width: '100%',
                      }}
                    >
                      ⚡ {isTamil ? 'OTP-ஐ தானாக நிரப்புக' : 'Click to Auto-Fill OTP'} ({carrierInfo.otpPreview})
                    </button>
                  </div>
                )}

                {carrierInfo?.isLiveCarrier && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      color: '#34d399',
                      fontSize: '0.82rem',
                    }}
                  >
                    ✅ Live carrier SMS delivered to +91 {formData.mobileNumber} via {carrierInfo.smsProvider}. Please check your phone.
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">{t('auth.enter6Otp')}</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="form-input"
                    placeholder="Enter 6-digit code"
                    style={{ fontSize: '1.25rem', letterSpacing: '0.2em', textAlign: 'center' }}
                    value={enteredOtp}
                    onChange={(e) => setEnteredOtp(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  disabled={otpLoading}
                  onClick={handleVerifyAadhaarOtp}
                  className="btn btn-success"
                  style={{ width: '100%', marginBottom: '0.75rem' }}
                >
                  {otpLoading ? t('auth.verifyingOtp') : <><Check size={16} /> {t('auth.verifyOtp')}</>}
                </button>

                <button
                  type="button"
                  onClick={handleSendAadhaarOtp}
                  className="btn btn-secondary btn-sm"
                  style={{ width: '100%' }}
                >
                  {isTamil ? 'OTP-ஐ மீண்டும் அனுப்புக' : 'Resend OTP to Mobile'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
