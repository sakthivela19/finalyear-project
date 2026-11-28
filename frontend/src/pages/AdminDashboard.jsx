import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import speechService from '../utils/speechService';
import {
  Shield,
  Users,
  FileText,
  Compass,
  Award,
  Mic,
  MicOff,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Eye,
  Mail,
  Phone,
  Calendar,
  Layers,
  Sparkles,
  Volume2,
  VolumeX,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  BarChart3,
  UserCheck,
  UserX,
  FileCheck,
  MapPin,
  LandPlot,
  IndianRupee,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Lock,
  ArrowRight,
  LogOut,
  Zap,
  Check,
  X,
  ShieldAlert,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { t, language, isTamil, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const queryTab = new URLSearchParams(location.search).get('tab');
  // Active Tab: 'overview' (default for Chief Admin) | 'applications' | 'schemes' | 'certificates' | 'commands' | 'tamper'
  const [activeTab, setActiveTab] = useState(queryTab && queryTab !== 'citizens' && queryTab !== 'users' ? queryTab : 'overview');

  useEffect(() => {
    const tabParam = new URLSearchParams(location.search).get('tab');
    const secParam = new URLSearchParams(location.search).get('section');
    if (tabParam === 'citizens' || secParam === 'citizens' || secParam === 'eligible-citizens') {
      setActiveTab('overview');
      setOverviewSection('eligible-citizens');
    } else if (tabParam && tabParam !== 'citizens' && tabParam !== 'users') {
      setActiveTab(tabParam);
    } else {
      setActiveTab('overview');
    }
  }, [location.search]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  // Users State
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'verified' | 'non_verified' | 'expired_cert' | 'valid_cert'
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);
  const [selectedEligibleUser, setSelectedEligibleUser] = useState(null);
  const [showEligibleSchemesModal, setShowEligibleSchemesModal] = useState(false);
  const [overviewSection, setOverviewSection] = useState('analytics'); // 'analytics' | 'eligible-citizens'

  // Reminder State
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderRecipient, setReminderRecipient] = useState(null);
  const [reminderType, setReminderType] = useState('EXPIRED_CERTIFICATE');
  const [reminderLang, setReminderLang] = useState(language);
  const [customReminderText, setCustomReminderText] = useState('');
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderSuccessMsg, setReminderSuccessMsg] = useState('');

  // Applications State
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appStatusFilter, setAppStatusFilter] = useState('All');
  const [appSearch, setAppSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [showAppModal, setShowAppModal] = useState(false);
  const [appVerifierRemarks, setAppVerifierRemarks] = useState('');
  const [appUpdating, setAppUpdating] = useState(false);
  const [processingAuto, setProcessingAuto] = useState(false);
  const [evaluationResults, setEvaluationResults] = useState(null);

  // Schemes State
  const [schemes, setSchemes] = useState([]);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [showSchemeModal, setShowSchemeModal] = useState(false);
  const [editingScheme, setEditingScheme] = useState(null);
  const [schemeForm, setSchemeForm] = useState({
    schemeCode: '',
    schemeName: '',
    department: '',
    category: 'Agriculture',
    description: '',
    benefits: '',
    benefitAmount: 6000,
    benefitType: 'Direct Cash Transfer',
    eligibilityCriteria: {
      minAge: 18,
      maxAge: 80,
      maxIncome: 500000,
      allowedGenders: ['All'],
      allowedOccupations: ['All'],
      requiresLand: false,
      minLandAreaAcres: 0,
      maxLandAreaAcres: 1000,
      allowedEducationLevels: ['All'],
      requiresDisability: false,
      residentialArea: ['All'],
      eligibleCategories: ['All'],
    },
    requiredDocuments: 'Aadhaar Card, Income Certificate',
    officialPortalUrl: '',
    applicationDeadline: '',
    isActive: true,
  });

  // Certificates State
  const [certificates, setCertificates] = useState([]);
  const [certsLoading, setCertsLoading] = useState(false);
  const [certFilter, setCertFilter] = useState('all'); // 'all' | 'expired' | 'valid' | 'pending'
  const [certSearch, setCertSearch] = useState('');

  // Tamper Detection State
  const [tamperData, setTamperData] = useState(null);
  const [tamperLoading, setTamperLoading] = useState(false);
  const [tamperFilter, setTamperFilter] = useState('all'); // 'all' | 'tampered' | 'verified'
  const [tamperSearch, setTamperSearch] = useState('');

  // Voice & Text Command Center State
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [commandProcessing, setCommandProcessing] = useState(false);
  const [lastSpokenResponse, setLastSpokenResponse] = useState('');
  const recognitionRef = useRef(null);

  // 1. Fetch Stats on initial load
  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/stats');
      if (res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Users
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const params = {};
      if (['verified', 'non_verified', 'expired_cert', 'valid_cert'].includes(userFilter)) {
        params.status = userFilter;
      }
      if (userSearch) params.search = userSearch;
      const res = await api.get('/admin/users', { params });
      if (res.data.success) {
        setUsers(res.data.users);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  // 3. Fetch Applications
  const fetchApplications = async () => {
    try {
      setAppsLoading(true);
      const params = {};
      if (appStatusFilter !== 'All') params.status = appStatusFilter;
      if (appSearch) params.search = appSearch;
      const res = await api.get('/admin/applications', { params });
      if (res.data.success) {
        setApplications(res.data.applications);
      }
    } catch (err) {
      console.error('Error fetching applications:', err);
    } finally {
      setAppsLoading(false);
    }
  };

  // 4. Fetch Schemes
  const fetchSchemes = async () => {
    try {
      setSchemesLoading(true);
      const res = await api.get('/admin/schemes');
      if (res.data.success) {
        setSchemes(res.data.schemes);
      }
    } catch (err) {
      console.error('Error fetching schemes:', err);
    } finally {
      setSchemesLoading(false);
    }
  };

  // 5. Fetch Certificates
  const fetchCertificates = async () => {
    try {
      setCertsLoading(true);
      const params = {};
      if (certFilter !== 'all') params.status = certFilter;
      if (certSearch) params.search = certSearch;
      const res = await api.get('/admin/certificates', { params });
      if (res.data.success) {
        setCertificates(res.data.certificates);
      }
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setCertsLoading(false);
    }
  };

  // 6. Fetch Blockchain Tamper Detection Report
  const fetchTamperReport = async () => {
    try {
      setTamperLoading(true);
      const res = await api.get('/admin/tamper-detection');
      if (res.data.success) {
        setTamperData(res.data);
      }
    } catch (err) {
      console.error('Error fetching tamper detection report:', err);
    } finally {
      setTamperLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchTamperReport();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'citizens' || activeTab === 'overview') fetchUsers();
    if (activeTab === 'applications') fetchApplications();
    if (activeTab === 'schemes') {
      fetchSchemes();
      fetchStats();
    }
    if (activeTab === 'certificates') fetchCertificates();
    if (activeTab === 'tamper') fetchTamperReport();
  }, [activeTab, userFilter, userSearch, appStatusFilter, appSearch, certFilter, certSearch]);


  // Speech Recognition Setup for Admin Command Center
  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = isTamil ? 'ta-IN' : 'en-IN';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (e) => {
        console.warn('Speech recognition error:', e);
        setIsListening(false);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setCommandInput(transcript);
        handleExecuteCommand(transcript);
      };

      recognitionRef.current = recognition;
    }
  }, [isTamil]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(isTamil ? 'உங்கள் உலாவியில் குரல் அறிதல் ஆதரிக்கப்படவில்லை.' : 'Speech recognition is not supported in this browser.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.lang = isTamil ? 'ta-IN' : 'en-IN';
      recognitionRef.current.start();
    }
  };

  // Execute Command (Voice or Text)
  const handleExecuteCommand = async (commandToRun) => {
    const cmd = commandToRun || commandInput;
    if (!cmd.trim()) return;

    setCommandProcessing(true);
    try {
      const res = await api.post('/admin/command', {
        command: cmd,
        language: isTamil ? 'ta' : 'en',
      });

      if (res.data.success) {
        const { action, targetTab, filter, spokenReply } = res.data;
        setLastSpokenResponse(spokenReply);

        // Add to history
        setCommandHistory((prev) => [
          { command: cmd, reply: spokenReply, timestamp: new Date().toLocaleTimeString(), action },
          ...prev.slice(0, 10),
        ]);

        // Speak response aloud using TTS
        speechService.speakText(spokenReply, isTamil ? 'ta' : 'en');

        // Execute frontend action based on intent
        if (targetTab) {
          setActiveTab(targetTab);
        }

        if (action === 'NAVIGATE_ELIGIBLE_CITIZENS') {
          setActiveTab('overview');
          setOverviewSection('eligible-citizens');
        } else if (action === 'NAVIGATE_OVERVIEW') {
          setActiveTab('overview');
          setOverviewSection('analytics');
        } else if (action === 'NAVIGATE_USERS') {
          setActiveTab('overview');
          setOverviewSection('eligible-citizens');
          if (filter) setUserFilter(filter);
        } else if (action === 'NAVIGATE_TAMPER') {
          setActiveTab('tamper');
        } else if (action === 'NAVIGATE_APPLICATIONS') {
          setActiveTab('applications');
          if (filter) setAppStatusFilter(filter);
        } else if (action === 'NAVIGATE_CERTIFICATES') {
          setActiveTab('certificates');
          if (filter) setCertFilter(filter);
        } else if (action === 'NAVIGATE_SCHEMES') {
          setActiveTab('schemes');
        } else if (action === 'OPEN_ADD_SCHEME_MODAL') {
          setActiveTab('schemes');
          handleOpenSchemeModal();
        } else if (action === 'OPEN_REMINDER_TOOL') {
          setActiveTab('certificates');
          setCertFilter('expired');
        } else if (action === 'SWITCH_LANGUAGE_TA') {
          setLanguage('ta');
        } else if (action === 'SWITCH_LANGUAGE_EN') {
          setLanguage('en');
        }
      }
    } catch (err) {
      console.error('Command processing error:', err);
    } finally {
      setCommandProcessing(false);
    }
  };

  // Open User Profile Modal
  const handleViewUserProfile = async (userId) => {
    try {
      const res = await api.get(`/admin/users/${userId}`);
      if (res.data.success) {
        setSelectedUser(res.data.user);
        setShowUserProfileModal(true);
      }
    } catch (err) {
      alert('Error fetching user profile');
    }
  };

  // Open Reminder SMS Modal
  const handleOpenReminder = (recipientUser, defaultType = 'EXPIRED_CERTIFICATE') => {
    setReminderRecipient(recipientUser);
    setReminderType(defaultType);
    setReminderLang(isTamil ? 'ta' : 'en');
    setCustomReminderText('');
    setReminderSuccessMsg('');
    setShowReminderModal(true);
  };

  // Send Reminder SMS
  const handleSendReminder = async () => {
    if (!reminderRecipient) return;
    setSendingReminder(true);
    setReminderSuccessMsg('');

    try {
      const res = await api.post(`/admin/users/${reminderRecipient._id || reminderRecipient.userId || reminderRecipient.id}/send-reminder`, {
        reminderType,
        customMessage: customReminderText,
        language: reminderLang,
      });

      if (res.data.success) {
        setReminderSuccessMsg(res.data.message);
        setTimeout(() => {
          setShowReminderModal(false);
          setReminderSuccessMsg('');
        }, 2200);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error dispatching reminder message');
    } finally {
      setSendingReminder(false);
    }
  };

  // Open Application Inspector Modal
  const handleInspectApp = (app) => {
    setSelectedApp(app);
    setAppVerifierRemarks(app.verifierRemarks || '');
    setEvaluationResults(null);
    setShowAppModal(true);
  };

  // Inspect & Verify: Advances Submitted application to Under Review and immediately processes verification
  const handleInspectAndVerify = async (app = selectedApp) => {
    if (!app) return;
    setAppUpdating(true);
    setProcessingAuto(true);
    try {
      const inspectRemarks = appVerifierRemarks || (isTamil
        ? 'நிர்வாகியால் சரிபார்க்கப்பட்டு அடுத்த செயல்முறைக்கு (Under Review / Department Process) நகர்த்தப்பட்டது.'
        : 'Application verified by Administrator and advanced to Department Verification stage.');

      // 1. Advance from Submitted -> Under_Review
      const res = await api.put(`/admin/applications/${app._id}/status`, {
        status: 'Under_Review',
        verifierRemarks: inspectRemarks,
        sendSmsNotification: true,
      });

      if (res.data.success) {
        // 2. Immediately execute automated criteria & certification verification to advance to next process
        const processRes = await api.post(`/admin/applications/${app._id}/process`);
        if (processRes.data?.success) {
          const updatedApp = processRes.data.application;
          setSelectedApp(updatedApp);
          setAppVerifierRemarks(updatedApp.verifierRemarks || '');
          setEvaluationResults({
            decision: processRes.data.decision,
            allCriteriaPassed: processRes.data.allCriteriaPassed,
            allCertsPassed: processRes.data.allCertsPassed,
            criteriaChecks: processRes.data.criteriaChecks || [],
            certChecks: processRes.data.certChecks || [],
            blockchainProof: processRes.data.blockchainProof,
            message: processRes.data.message,
          });
        } else {
          setSelectedApp(res.data.application);
          setAppVerifierRemarks(res.data.application.verifierRemarks || '');
        }
        await fetchApplications();
        await fetchStats();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating and processing application');
    } finally {
      setAppUpdating(false);
      setProcessingAuto(false);
    }
  };

  // Process: Sends to Department for Automated Criteria & Certification Verification
  const handleProcessDepartment = async (app = selectedApp) => {
    if (!app) return;
    setProcessingAuto(true);
    setEvaluationResults(null);

    try {
      const res = await api.post(`/admin/applications/${app._id}/process`);
      if (res.data.success) {
        setSelectedApp(res.data.application);
        setAppVerifierRemarks(res.data.application.verifierRemarks || '');
        setEvaluationResults({
          decision: res.data.decision,
          allCriteriaPassed: res.data.allCriteriaPassed,
          allCertsPassed: res.data.allCertsPassed,
          criteriaChecks: res.data.criteriaChecks || [],
          certChecks: res.data.certChecks || [],
          blockchainProof: res.data.blockchainProof,
          message: res.data.message,
        });
        fetchApplications();
        fetchStats();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error executing automated department verification');
    } finally {
      setProcessingAuto(false);
    }
  };

  // Update Application Status (Manual Override: Reject, Disburse, etc.)
  const handleUpdateAppStatus = async (newStatus) => {
    if (!selectedApp) return;
    setAppUpdating(true);

    try {
      const res = await api.put(`/admin/applications/${selectedApp._id}/status`, {
        status: newStatus,
        verifierRemarks: appVerifierRemarks || `Status updated to ${newStatus} by Administrator @${user?.username || 'admin'}.`,
        sendSmsNotification: true,
      });

      if (res.data.success) {
        setSelectedApp(res.data.application);
        setAppVerifierRemarks(res.data.application.verifierRemarks || '');
        fetchApplications();
        fetchStats();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating application status');
    } finally {
      setAppUpdating(false);
    }
  };

  // Open Scheme Modal (Add / Edit)
  const handleOpenSchemeModal = (schemeToEdit = null) => {
    if (schemeToEdit) {
      setEditingScheme(schemeToEdit);
      setSchemeForm({
        schemeCode: schemeToEdit.schemeCode,
        schemeName: schemeToEdit.schemeName,
        department: schemeToEdit.department,
        category: schemeToEdit.category,
        description: schemeToEdit.description,
        benefits: schemeToEdit.benefits,
        benefitAmount: schemeToEdit.benefitAmount,
        benefitType: schemeToEdit.benefitType,
        eligibilityCriteria: {
          minAge: schemeToEdit.eligibilityCriteria?.minAge || 18,
          maxAge: schemeToEdit.eligibilityCriteria?.maxAge || 80,
          maxIncome: schemeToEdit.eligibilityCriteria?.maxIncome || 500000,
          allowedGenders: schemeToEdit.eligibilityCriteria?.allowedGenders || ['All'],
          allowedOccupations: schemeToEdit.eligibilityCriteria?.allowedOccupations || ['All'],
          requiresLand: Boolean(schemeToEdit.eligibilityCriteria?.requiresLand),
          minLandAreaAcres: schemeToEdit.eligibilityCriteria?.minLandAreaAcres || 0,
          maxLandAreaAcres: schemeToEdit.eligibilityCriteria?.maxLandAreaAcres || 1000,
          allowedEducationLevels: schemeToEdit.eligibilityCriteria?.allowedEducationLevels || ['All'],
          requiresDisability: Boolean(schemeToEdit.eligibilityCriteria?.requiresDisability),
          residentialArea: schemeToEdit.eligibilityCriteria?.residentialArea || ['All'],
          eligibleCategories: schemeToEdit.eligibilityCriteria?.eligibleCategories || ['All'],
        },
        requiredDocuments: Array.isArray(schemeToEdit.requiredDocuments)
          ? schemeToEdit.requiredDocuments.join(', ')
          : schemeToEdit.requiredDocuments,
        officialPortalUrl: schemeToEdit.officialPortalUrl || '',
        applicationDeadline: schemeToEdit.applicationDeadline ? schemeToEdit.applicationDeadline.split('T')[0] : '',
        isActive: schemeToEdit.isActive,
      });
    } else {
      setEditingScheme(null);
      setSchemeForm({
        schemeCode: '',
        schemeName: '',
        department: '',
        category: 'Agriculture',
        description: '',
        benefits: '',
        benefitAmount: 6000,
        benefitType: 'Direct Cash Transfer',
        eligibilityCriteria: {
          minAge: 18,
          maxAge: 80,
          maxIncome: 500000,
          allowedGenders: ['All'],
          allowedOccupations: ['All'],
          requiresLand: false,
          minLandAreaAcres: 0,
          maxLandAreaAcres: 1000,
          allowedEducationLevels: ['All'],
          requiresDisability: false,
          residentialArea: ['All'],
          eligibleCategories: ['All'],
        },
        requiredDocuments: 'Aadhaar Card, Income Certificate',
        officialPortalUrl: '',
        applicationDeadline: '',
        isActive: true,
      });
    }
    setShowSchemeModal(true);
  };

  // Save Scheme (Create / Update)
  const handleSaveScheme = async (e) => {
    e.preventDefault();
    try {
      if (editingScheme) {
        const res = await api.put(`/admin/schemes/${editingScheme._id}`, schemeForm);
        if (res.data.success) {
          setShowSchemeModal(false);
          fetchSchemes();
          fetchStats();
        }
      } else {
        const res = await api.post('/admin/schemes', schemeForm);
        if (res.data.success) {
          setShowSchemeModal(false);
          fetchSchemes();
          fetchStats();
        }
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving scheme');
    }
  };

  // Toggle or Delete Scheme
  const handleToggleScheme = async (schemeId, permanent = false) => {
    const confirmMsg = permanent
      ? (isTamil ? 'இந்த திட்டத்தை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?' : 'Permanently delete this scheme?')
      : (isTamil ? 'திட்டத்தின் நிலையை மாற்ற விரும்புகிறீர்களா?' : 'Toggle active status for this scheme?');
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.delete(`/admin/schemes/${schemeId}${permanent ? '?permanent=true' : ''}`);
      if (res.data.success) {
        fetchSchemes();
        fetchStats();
      }
    } catch (err) {
      alert('Error updating scheme status');
    }
  };

  // Delete User
  const handleDeleteUser = async (userId, name) => {
    if (!window.confirm(isTamil ? `பயனர் ${name} மற்றும் அவரது அனைத்து பதிவுகளையும் நீக்க விரும்புகிறீர்களா?` : `Delete citizen ${name} and all related records?`)) return;
    try {
      const res = await api.delete(`/admin/users/${userId}`);
      if (res.data.success) {
        fetchUsers();
        fetchStats();
      }
    } catch (err) {
      alert('Error deleting user');
    }
  };

  // Authenticate & Approve / Reject citizen certificate
  const handleAuthenticateCertificate = async (cert, action) => {
    const confirmText =
      action === 'APPROVE'
        ? `Authenticate and officially approve ${cert.certTypeDisplay} #${cert.certificateNumber} for ${cert.citizenName}? This anchors the verified record to the blockchain registry.`
        : `Reject ${cert.certTypeDisplay} #${cert.certificateNumber} for ${cert.citizenName}?`;
    if (!window.confirm(confirmText)) return;

    try {
      setCertsLoading(true);
      const res = await api.put(`/admin/certificates/${cert.userId}/${cert.certType}/authenticate`, {
        action,
        remarks:
          action === 'APPROVE'
            ? 'Approved and authenticated by Administration after verifying official documents.'
            : 'Rejected by Administration due to incomplete or non-matching documentation.',
      });
      if (res.data.success) {
        alert(res.data.message);
        fetchCertificates();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to authenticate certificate.');
    } finally {
      setCertsLoading(false);
    }
  };

  const handleSignOut = () => {
    const confirmText = isTamil
      ? 'நீங்கள் நிச்சயமாக நிர்வாகப் பொறுப்பிலிருந்து வெளியேற விரும்புகிறீர்களா?'
      : 'Are you sure you want to sign out of the Administrator session?';
    if (window.confirm(confirmText)) {
      logout();
      navigate('/login');
    }
  };

  // Filtered Users for Citizens Scheme Eligibility Directory
  const filteredUsers = users.filter((u) => {
    if (userSearch) {
      const q = userSearch.toLowerCase();
      const match =
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.district && u.district.toLowerCase().includes(q)) ||
        (u.occupation && u.occupation.toLowerCase().includes(q)) ||
        (u.category && u.category.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (userFilter === 'eligible') {
      return (u.eligibleSchemesCount || 0) > 0;
    }
    if (userFilter === 'high') {
      return (u.eligibleSchemesCount || 0) >= 15;
    }
    if (userFilter === 'farmer') {
      return u.occupation && (u.occupation.toLowerCase().includes('farm') || u.occupation.toLowerCase().includes('agri'));
    }
    if (userFilter === 'farmer') {
      return u.occupation && u.occupation.toLowerCase().includes('farmer');
    }
    if (userFilter === 'student') {
      return u.occupation && u.occupation.toLowerCase().includes('student');
    }
    if (userFilter === 'artisan') {
      return u.occupation && (u.occupation.toLowerCase().includes('artisan') || u.occupation.toLowerCase().includes('weaver'));
    }
    if (userFilter === 'daily_wage') {
      return u.occupation && (u.occupation.toLowerCase().includes('wage') || u.occupation.toLowerCase().includes('daily'));
    }
    if (userFilter === 'salaried') {
      return u.occupation && (u.occupation.toLowerCase().includes('salaried') || u.occupation.toLowerCase().includes('employee'));
    }
    if (userFilter === 'women') {
      return u.gender && u.gender.toLowerCase() === 'female';
    }
    if (userFilter === 'verified') {
      return Boolean(u.isProfileVerified && u.isAadhaarVerified);
    }
    if (userFilter === 'valid_cert') {
      return Boolean(u.hasValidIncomeCertificate);
    }
    return true;
  });

  // Reusable Component: Eligible Citizens & Schemes Directory Section
  const renderEligibleCitizensSection = (isOverview = false) => (
    <div style={{ marginTop: isOverview ? '2rem' : '0' }}>
      {/* Section Divider & Header (Prominent when under Overview) */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem 1.5rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          borderLeft: '5px solid var(--accent-emerald)',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(99, 102, 241, 0.03) 100%)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            <Users size={26} color="#fff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                {isTamil ? 'தகுதியான குடிமக்கள் & திட்ட விவரங்கள்' : 'Citizen Scheme Eligibility Directory'}
              </h3>
              <span className="badge badge-emerald" style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', fontWeight: 700 }}>
                <Award size={11} /> {isTamil ? 'நேரடி தகுதி கணிப்பு' : 'Live Eligibility Engine'}
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>
              {isTamil
                ? 'அனைத்து குடிமக்களின் பெயர்கள், சமூக-பொருளாதார விவரங்கள் மற்றும் அவர்கள் தகுதி பெறும் அரசு நலத்திட்டங்களின் துல்லியமான எண்ணிக்கை.'
                : 'All registered citizens, their full names, socio-economic profiles, and the exact count of welfare schemes each qualifies for.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchUsers()}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          title="Refresh real-time citizen eligibility calculation"
        >
          <RefreshCw size={13} className={usersLoading ? 'spin' : ''} />
          <span>{isTamil ? 'புதுப்பி' : 'Refresh Data'}</span>
        </button>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-4" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              {isTamil ? 'மொத்த குடிமக்கள்' : 'Total Citizens'}
            </span>
            <Users size={18} color="var(--accent-primary)" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            {users.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Registered on Platform
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              {isTamil ? 'தகுதியான குடிமக்கள்' : 'Eligible Citizens'}
            </span>
            <Award size={18} color="#34d399" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#34d399' }}>
            {users.filter(u => (u.eligibleSchemesCount || 0) > 0).length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Qualify for ≥ 1 Scheme
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              {isTamil ? 'அதிக தகுதி (10+)' : 'High Eligibility (≥10)'}
            </span>
            <Sparkles size={18} color="#fbbf24" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#fbbf24' }}>
            {users.filter(u => (u.eligibleSchemesCount || 0) >= 10).length}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Eligible for 10 or more schemes
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              {isTamil ? 'மொத்த திட்ட வாய்ப்புகள்' : 'Total Scheme Matches'}
            </span>
            <Layers size={18} color="#818cf8" />
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#818cf8' }}>
            {users.reduce((acc, u) => acc + (u.eligibleSchemesCount || 0), 0)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Calculated Across All Citizens
          </div>
        </div>
      </div>

      {/* Search, Filter Pills & Table */}
      <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <div style={{ flex: '1 1 320px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder={isTamil ? 'குடிமகன் பெயர், தொழில், அல்லது மாவட்டம் மூலம் தேடுக...' : 'Search by citizen name, username, occupation, or district...'}
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="form-input"
              style={{ width: '100%', paddingLeft: '2.5rem' }}
            />
          </div>

          {/* Quick Filter Pills */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: isTamil ? 'அனைத்து குடிமக்கள்' : 'All Citizens' },
              { id: 'eligible', label: isTamil ? 'தகுதியானவர்கள் மட்டும்' : 'Eligible Only' },
              { id: 'farmer', label: isTamil ? 'விவசாயிகள்' : 'Farmers' },
              { id: 'student', label: isTamil ? 'மாணவர்கள்' : 'Students' },
              { id: 'artisan', label: isTamil ? 'நெசவாளர்கள் / கைவினைஞர்கள்' : 'Artisans & Weavers' },
              { id: 'daily_wage', label: isTamil ? 'கூலித் தொழிலாளர்கள்' : 'Daily Wage' },
              { id: 'salaried', label: isTamil ? 'ஊழியர்கள்' : 'Salaried' },
              { id: 'verified', label: isTamil ? 'ஆதார் சரிபார்க்கப்பட்டோர்' : 'Aadhaar Verified' },
              { id: 'women', label: isTamil ? 'பெண்கள்' : 'Women' },
            ].map((pill) => (
              <button
                key={pill.id}
                onClick={() => setUserFilter(pill.id)}
                className={`btn btn-sm ${userFilter === pill.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Citizens Eligibility Table */}
        {usersLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <RefreshCw size={28} className="spin" color="var(--accent-primary)" />
            <div style={{ marginTop: '0.75rem', color: 'var(--text-secondary)' }}>
              {isTamil ? 'குடிமக்கள் மற்றும் தகுதியான திட்டங்கள் கணக்கிடப்படுகின்றன...' : 'Loading citizens and calculating real-time scheme eligibility...'}
            </div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            {isTamil ? 'பொருந்தும் குடிமக்கள் யாரும் காணப்படவில்லை.' : 'No citizens match the specified search or filter criteria.'}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', width: '40px' }}>#</th>
                  <th style={{ textAlign: 'left' }}>{isTamil ? 'குடிமகன் பெயர் & சுயவிவரம்' : 'Citizen Name & Profile'}</th>
                  <th style={{ textAlign: 'left' }}>{isTamil ? 'பிரிவு & தொழில்' : 'User Category & Socio-Economic'}</th>
                  <th style={{ textAlign: 'left' }}>{isTamil ? 'சரிபார்ப்பு நிலை' : 'Aadhaar & Cert Status'}</th>
                  <th style={{ textAlign: 'center' }}>{isTamil ? 'தகுதியான திட்டங்களின் எண்ணிக்கை' : 'ELIGIBLE SCHEMES COUNT'}</th>
                  <th style={{ textAlign: 'right' }}>{isTamil ? 'செயல்கள்' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u, index) => (
                  <tr key={u._id || index} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{index + 1}</td>
                    
                    {/* Citizen Name & Profile */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          background: 'var(--gradient-brand)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          color: '#fff',
                          fontSize: '1.05rem',
                          boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)'
                        }}>
                          {u.name?.charAt(0) || 'C'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>
                            {u.name}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            @{u.username} • {u.gender || 'Unknown'}, {u.age || 'N/A'} yrs
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <MapPin size={11} /> {u.district || 'Tamil Nadu'}, {u.state || 'India'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* User Category & Socio-Economic Profile */}
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                          <span className="badge badge-indigo" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                            <Briefcase size={11} style={{ marginRight: '0.25rem' }} />
                            {u.occupation || 'Citizen'}
                          </span>
                          <span className="badge badge-cyan" style={{ fontSize: '0.7rem' }}>
                            {u.category || 'General'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          Income: <strong style={{ color: 'var(--text-primary)' }}>₹{Number(u.annualIncome || 0).toLocaleString('en-IN')}</strong> / yr
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Land: {u.landOwnership ? `${u.landAreaAcres || 0} Acres` : 'None'} • Education: {u.educationLevel || 'N/A'}
                        </div>
                      </div>
                    </td>

                    {/* Aadhaar & Verification Status */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {u.isAadhaarVerified ? (
                          <span className="badge badge-emerald" style={{ fontSize: '0.72rem', width: 'fit-content' }}>
                            <CheckCircle2 size={11} /> Aadhaar Verified
                          </span>
                        ) : (
                          <span className="badge badge-amber" style={{ fontSize: '0.72rem', width: 'fit-content' }}>
                            <Clock size={11} /> Aadhaar Unverified
                          </span>
                        )}
                        <span style={{ fontSize: '0.72rem', color: u.hasValidIncomeCertificate ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                          {u.hasValidIncomeCertificate ? '✓ Income Cert Valid' : 'No Valid Income Cert'}
                        </span>
                        {u.landOwnership && (
                          <span style={{ fontSize: '0.7rem', color: u.hasValidLandCertificate ? '#34d399' : '#fbbf24' }}>
                            {u.hasValidLandCertificate ? '✓ Patta Verified' : 'Patta Unverified'}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* ELIGIBLE SCHEMES COUNT */}
                    <td style={{ textAlign: 'center' }}>
                      <div style={{
                        display: 'inline-flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '0.5rem 1rem',
                        borderRadius: '12px',
                        background: (u.eligibleSchemesCount || 0) > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                        border: (u.eligibleSchemesCount || 0) > 0 ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-color)',
                        minWidth: '160px'
                      }}>
                        <div style={{
                          fontSize: '1.25rem',
                          fontWeight: 900,
                          color: (u.eligibleSchemesCount || 0) > 0 ? '#34d399' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem'
                        }}>
                          {(u.eligibleSchemesCount || 0) > 0 ? '🎉' : '⚠️'} {u.eligibleSchemesCount || 0}
                        </div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: (u.eligibleSchemesCount || 0) > 0 ? '#10b981' : 'var(--text-muted)', textTransform: 'uppercase' }}>
                          Schemes Eligible
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => {
                            setSelectedEligibleUser(u);
                            setShowEligibleSchemesModal(true);
                          }}
                          className="btn btn-primary btn-sm"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
                          title="View full list of matching schemes"
                        >
                          <Eye size={13} />
                          <span>{isTamil ? 'திட்டங்கள்' : 'View Schemes'}</span>
                          <span style={{ background: 'rgba(255, 255, 255, 0.25)', padding: '0.05rem 0.35rem', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 800 }}>
                            {u.eligibleSchemesCount || 0}
                          </span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedUser(u);
                            setShowUserProfileModal(true);
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
                          title="Inspect citizen demographic & identity record"
                        >
                          <UserCheck size={13} />
                          <span>{isTamil ? 'சுயவிவரம்' : 'Profile'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="container" style={{ padding: '2rem 1rem 4rem 1rem' }}>
      {/* Executive Header Banner */}
      <div
        className="hero-greeting-card"
        style={{
          padding: '1.75rem 2rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: activeTab === 'tamper' 
                ? 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)' 
                : 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: activeTab === 'tamper'
                ? '0 8px 24px rgba(225, 29, 72, 0.45)'
                : '0 8px 24px rgba(99, 102, 241, 0.5)',
            }}
          >
            {activeTab === 'tamper' ? (
              <ShieldAlert size={30} color="#fff" />
            ) : (
              <Shield size={30} color="#fff" />
            )}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>
                {activeTab === 'tamper'
                  ? (isTamil ? 'பிளாக்செயின் சேதமறிதல் & தணிக்கை மையம்' : 'Blockchain Tamper Detection & Audit Console')
                  : t('admin.portalTitle', 'Chief Administrator Command Center')}
              </h1>
              {activeTab === 'tamper' ? (
                <span className="badge badge-rose" style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}>
                  <Lock size={11} /> {isTamil ? 'பாதுகாப்பு தணிக்கை நிலை' : 'Security Audit Mode'}
                </span>
              ) : (
                <span className="badge badge-emerald" style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}>
                  <CheckCircle2 size={11} /> {t('nav.verifiedId', 'Active Admin Session')}
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0.35rem 0 0 0' }}>
              {activeTab === 'tamper'
                ? (isTamil
                    ? 'முழுமைத்தன்மையை உறுதிப்படுத்தவும், தரவுத்தள முறைகேடுகளைத் தடுக்கவும் ஸ்மார்ட் ஒப்பந்த சரிபார்ப்பு'
                    : 'Real-time cryptographic hash verification against EVM smart contracts to detect unauthorized database tampering.')
                : t('admin.portalSubtitle', 'Comprehensive Public Welfare Scheme & Citizen Verification Gateway')}
            </p>
          </div>
        </div>

        {/* Action Controls on Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {activeTab === 'schemes' && (
            <button
              onClick={() => handleOpenSchemeModal()}
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Plus size={15} /> {t('admin.schemes.addNewScheme', 'Add New Scheme')}
            </button>
          )}

          <button
            onClick={() => {
              fetchStats();
              if (activeTab === 'tamper') fetchTamperReport();
              if (activeTab === 'applications') fetchApplications();
              if (activeTab === 'schemes') fetchSchemes();
              if (activeTab === 'citizens' || activeTab === 'users' || activeTab === 'overview') fetchUsers();
            }}
            className="btn btn-secondary btn-sm"
            title="Refresh Data"
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <RefreshCw size={14} className={loading || appsLoading || tamperLoading ? 'spin' : ''} />
            <span>{isTamil ? 'புதுப்பி' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleSignOut}
            className="btn btn-secondary btn-sm"
            title="Sign out of Administrator Session"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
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





      {/* ========================================================================= */}
      {/* TAB 1: EXECUTIVE KPI OVERVIEW & ANALYTICS DASHBOARD                        */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {/* Top Section Switcher to Toggle Between Analytics and Eligible Citizens */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1.75rem',
              padding: '0.45rem 0.6rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '14px',
              flexWrap: 'wrap',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setOverviewSection('analytics')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.65rem 1.35rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  border: 'none',
                  background: overviewSection === 'analytics'
                    ? 'var(--gradient-brand)'
                    : 'transparent',
                  color: overviewSection === 'analytics' ? '#fff' : 'var(--text-secondary)',
                  boxShadow: overviewSection === 'analytics'
                    ? '0 4px 15px rgba(99, 102, 241, 0.45)'
                    : 'none',
                }}
              >
                <BarChart3 size={17} />
                <span>{isTamil ? 'செயல்முறை & புள்ளிவிவரங்கள்' : 'Overview & Platform Analytics'}</span>
              </button>

              <button
                type="button"
                onClick={() => setOverviewSection('eligible-citizens')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.65rem 1.35rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  border: 'none',
                  background: overviewSection === 'eligible-citizens'
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                    : 'transparent',
                  color: overviewSection === 'eligible-citizens' ? '#fff' : 'var(--text-secondary)',
                  boxShadow: overviewSection === 'eligible-citizens'
                    ? '0 4px 15px rgba(16, 185, 129, 0.45)'
                    : 'none',
                }}
              >
                <Users size={17} />
                <span>{isTamil ? 'தகுதியான குடிமக்கள் பட்டியல்' : 'Eligible Citizens Directory'}</span>
                <span
                  style={{
                    background: overviewSection === 'eligible-citizens' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(16, 185, 129, 0.15)',
                    color: overviewSection === 'eligible-citizens' ? '#fff' : '#34d399',
                    padding: '0.12rem 0.5rem',
                    borderRadius: '10px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    marginLeft: '0.2rem',
                  }}
                >
                  {users.length} Citizens
                </span>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', paddingRight: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {overviewSection === 'analytics'
                  ? (isTamil ? 'விண்ணப்ப செயல்முறை & புள்ளிவிவரங்கள்' : 'Platform Operations & Metrics')
                  : (isTamil ? 'அனைத்து குடிமக்கள் & தகுதியான திட்டங்கள்' : 'Citizen Scheme Match Engine')}
              </span>
              <button
                onClick={() => {
                  fetchStats();
                  fetchUsers();
                }}
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                title="Refresh current section data"
              >
                <RefreshCw size={12} className={loading || usersLoading ? 'spin' : ''} />
                <span>{isTamil ? 'புதுப்பி' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* SECTION 1: EXECUTIVE ANALYTICS & WORKFLOW */}
          {overviewSection === 'analytics' && (
            <div style={{ animation: 'fadeIn 0.25s ease' }}>
              {/* Top 4 Executive KPI Metric Cards */}
              <div className="grid grid-4" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {isTamil ? 'மொத்த விண்ணப்பங்கள்' : 'Total Applications'}
                </span>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={18} color="#818cf8" />
                </div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {stats?.applications?.total || 0}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <TrendingUp size={13} color="var(--accent-emerald)" />
                <span>Across {stats?.schemes?.total || 50} Welfare Schemes</span>
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {isTamil ? 'ஆய்வு & பரிசீலனை' : 'In Review / Pending'}
                </span>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={18} color="#fbbf24" />
                </div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#fbbf24' }}>
                {stats?.applications?.inProcessing || 0}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Awaiting Tahsildar / Verification
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {isTamil ? 'அங்கீகரிக்கப்பட்ட பலன்கள்' : 'Approved Beneficiaries'}
                </span>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 size={18} color="#34d399" />
                </div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399' }}>
                {(stats?.applications?.approved || 0) + (stats?.applications?.disbursed || 0)}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                Cryptographically Sealed on EVM
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {isTamil ? 'செயலில் உள்ள திட்டங்கள்' : 'Active Schemes'}
                </span>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Compass size={18} color="#22d3ee" />
                </div>
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#22d3ee' }}>
                {stats?.schemes?.active || 50}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                State & Central Schemes Live
              </div>
            </div>
          </div>

          {/* 2-Column Analytics: Workflow Pipeline Breakdown + Sector Scheme Distribution */}
          <div className="grid grid-2" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
            {/* Workflow Stage Visualizer */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <BarChart3 size={18} color="var(--accent-secondary)" />
                  {isTamil ? 'விண்ணப்ப பணிப்பாய்வு நிலை' : 'Application Workflow Pipeline'}
                </h4>
                <button
                  onClick={() => setActiveTab('applications')}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                >
                  {isTamil ? 'அனைத்தையும் காண்க →' : 'View Workflow →'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#818cf8' }} />
                      Submitted (Awaiting Initial Review)
                    </span>
                    <strong>{stats?.applications?.submitted || 0}</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${stats?.applications?.total ? ((stats.applications.submitted || 0) / stats.applications.total) * 100 : 0}%`, height: '100%', background: '#818cf8', borderRadius: '4px' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#fbbf24' }} />
                      Under Department Review & Inspection
                    </span>
                    <strong>{stats?.applications?.underReview || 0}</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${stats?.applications?.total ? ((stats.applications.underReview || 0) / stats.applications.total) * 100 : 0}%`, height: '100%', background: '#fbbf24', borderRadius: '4px' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34d399' }} />
                      Approved & Disbursed
                    </span>
                    <strong>{(stats?.applications?.approved || 0) + (stats?.applications?.disbursed || 0)}</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${stats?.applications?.total ? (((stats.applications.approved || 0) + (stats.applications.disbursed || 0)) / stats.applications.total) * 100 : 0}%`, height: '100%', background: '#34d399', borderRadius: '4px' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f87171' }} />
                      Rejected (Criteria or Cert Discrepancy)
                    </span>
                    <strong>{stats?.applications?.rejected || 0}</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${stats?.applications?.total ? ((stats.applications.rejected || 0) / stats.applications.total) * 100 : 0}%`, height: '100%', background: '#f87171', borderRadius: '4px' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Scheme Demand & Registration Metrics */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Award size={18} color="var(--accent-gold)" />
                  {isTamil ? 'அதிக தேவை உள்ள நலத்திட்டங்கள்' : 'Top Enrolled Welfare Programs'}
                </h4>
                <button
                  onClick={() => setActiveTab('schemes')}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                >
                  {isTamil ? 'திட்டங்கள் →' : 'All Schemes →'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats?.schemes?.byRegistrations?.slice(0, 4).map((sch, i) => (
                  <div
                    key={sch._id || i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                      borderRadius: '8px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        {sch.schemeName}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {sch.department} • <span className="badge badge-indigo" style={{ fontSize: '0.65rem', padding: '0.05rem 0.35rem' }}>{sch.schemeCode}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-emerald" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                        {sch.registrationCount || 0} Applied
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ELIGIBLE CITIZENS SCHEME DIRECTORY */}
      {overviewSection === 'eligible-citizens' && (
        <div style={{ animation: 'fadeIn 0.25s ease' }}>
          {renderEligibleCitizensSection(false)}
        </div>
      )}

    </div>
  )}

      {/* ========================================================================= */}
      {/* TAB 3: APPLICATION WORKFLOW & VERIFICATION */}
      {/* ========================================================================= */}
      {activeTab === 'applications' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {/* Visual Step-by-Step Workflow Pipeline Header */}
          <div
            className="hero-greeting-card"
            style={{
              padding: '1.5rem 2rem',
              marginBottom: '1.5rem',
            }}
          >
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.35rem' }}>
              {t('admin.applications.title', 'Application Workflow & Verification Pipeline')}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              {t('admin.applications.subtitle', 'Review, verify certifications against blockchain records, and accept/approve citizen applications.')}
            </p>

            {/* Step Flow Nodes */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-indigo" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {t('admin.applications.flowSubmitted', '1. Applied Date')}
                </span>
                <ChevronRight size={16} color="var(--text-muted)" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-amber" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {t('admin.applications.flowCertVerification', '2. Cert Verification')}
                </span>
                <ChevronRight size={16} color="var(--text-muted)" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-indigo" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {t('admin.applications.flowProcessing', '3. Processing')}
                </span>
                <ChevronRight size={16} color="var(--text-muted)" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-emerald" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {t('admin.applications.flowAcceptance', '4. Acceptance & Approval')}
                </span>
                <ChevronRight size={16} color="var(--text-muted)" />
              </div>

              <div>
                <span className="badge badge-emerald" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {t('admin.applications.flowDisbursal', '5. Disbursal')}
                </span>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ position: 'relative', minWidth: '280px', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Search by application number, citizen name, or scheme..."
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {['All', 'Submitted', 'Under_Review', 'Department_Verified', 'Approved', 'Rejected'].map((statusKey) => (
                <button
                  key={statusKey}
                  onClick={() => setAppStatusFilter(statusKey)}
                  className={`btn btn-sm ${appStatusFilter === statusKey ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {statusKey.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Applications Table */}
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            {appsLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <RefreshCw size={24} className="spin" style={{ color: 'var(--accent-secondary)' }} />
                <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Loading application records...</p>
              </div>
            ) : applications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                No applications found matching your criteria.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.75rem' }}>App Number & Date</th>
                      <th style={{ padding: '0.75rem' }}>Applicant Citizen</th>
                      <th style={{ padding: '0.75rem' }}>Scheme & Department</th>
                      <th style={{ padding: '0.75rem' }}>AI Match Score</th>
                      <th style={{ padding: '0.75rem' }}>Workflow Stage</th>
                      <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app._id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: 700, color: 'var(--accent-secondary)' }}>{app.applicationNumber}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            {new Date(app.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: 600 }}>{app.citizen?.name || 'Citizen'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            +91 {app.citizen?.mobileNumber} ({app.citizen?.district || 'TN'})
                          </div>
                          <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                            <span className="badge badge-indigo" style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem' }}>
                              {app.citizen?.occupation || 'Citizen'}
                            </span>
                            <span className="badge badge-cyan" style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem' }}>
                              {app.citizen?.category || 'General'}
                            </span>
                            {app.citizen?.isAadhaarVerified && (
                              <span className="badge badge-emerald" style={{ fontSize: '0.68rem', padding: '0.1rem 0.35rem' }}>
                                ✓ Aadhaar
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: 600 }}>{app.scheme?.schemeName || 'Government Scheme'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{app.scheme?.department}</div>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <span className="badge badge-emerald" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                            {app.aiMatchScore || 90}% Match
                          </span>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <span
                            className={`badge ${
                              app.status === 'Approved' || app.status === 'Disbursed'
                                ? 'badge-emerald'
                                : app.status === 'Rejected'
                                ? 'badge-rose'
                                : app.status === 'Under_Review' || app.status === 'Department_Verified'
                                ? 'badge-amber'
                                : 'badge-indigo'
                            }`}
                            style={{ fontSize: '0.78rem' }}
                          >
                            {app.status.replace(/_/g, ' ')}
                          </span>
                        </td>

                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                          {app.status === 'Submitted' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleInspectAndVerify(app)}
                                disabled={appUpdating || processingAuto}
                                className="btn btn-primary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700 }}
                                title="Verify and advance to next process"
                              >
                                {appUpdating || processingAuto ? <RefreshCw size={13} className="spin" /> : <CheckCircle2 size={13} />} Verify
                              </button>
                            </div>
                          )}
                          {app.status === 'Under_Review' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleProcessDepartment(app)}
                                disabled={processingAuto || appUpdating}
                                className="btn btn-primary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                                  fontWeight: 700,
                                }}
                                title="Execute Department Verification & Auto-Decision"
                              >
                                {processingAuto ? <RefreshCw size={13} className="spin" /> : <Zap size={14} />} ⚡ Process
                              </button>
                            </div>
                          )}
                          {app.status === 'Department_Verified' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleProcessDepartment(app)}
                                disabled={processingAuto || appUpdating}
                                className="btn btn-primary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Finalize Decision on Chain"
                              >
                                {processingAuto ? <RefreshCw size={13} className="spin" /> : <Zap size={14} />} Finalize
                              </button>
                            </div>
                          )}
                          {app.status === 'Approved' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  color: '#34d399',
                                  borderColor: 'rgba(16, 185, 129, 0.4)',
                                }}
                                title="View Blockchain Proof Receipt"
                              >
                                <CheckCircle2 size={14} /> View Proof
                              </button>
                            </div>
                          )}
                          {app.status === 'Rejected' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  color: '#fb7185',
                                  borderColor: 'rgba(244, 63, 94, 0.4)',
                                }}
                                title="View Detailed Criteria Audit"
                              >
                                <XCircle size={14} /> View Audit
                              </button>
                            </div>
                          )}
                          {app.status === 'Disbursed' && (
                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                              <button
                                onClick={() => handleInspectApp(app)}
                                className="btn btn-secondary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                title="Inspect Application Details"
                              >
                                <Eye size={14} /> Inspect
                              </button>
                              <button
                                onClick={() => handleProcessDepartment(app)}
                                disabled={processingAuto || appUpdating}
                                className="btn btn-primary btn-sm"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                                  fontWeight: 700,
                                }}
                                title="Execute Department Auto-Verification"
                              >
                                {processingAuto ? <RefreshCw size={13} className="spin" /> : <Zap size={14} />} ⚡ Auto-Verify
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: SCHEMES MANAGEMENT (CRUD) */}
      {/* ========================================================================= */}
      {activeTab === 'schemes' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                {t('admin.schemes.title', 'Government Welfare Schemes Management')}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.2rem 0 0 0' }}>
                {t('admin.schemes.subtitle', 'Create, update, monitor registrations, and manage eligibility criteria.')}
              </p>
            </div>

            <button
              onClick={() => handleOpenSchemeModal()}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Plus size={16} /> {t('admin.schemes.addNewScheme', 'Add New Scheme')}
            </button>
          </div>

          {/* Scheme Registration Leaderboard */}
          {stats?.schemes?.byRegistrations?.length > 0 && (
            <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Compass size={18} color="var(--accent-secondary)" />
                {t('admin.stats.registrationsLeaderboard', 'Scheme Registration Leaderboard')}
              </h3>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.75rem' }}>Scheme Code</th>
                      <th style={{ padding: '0.75rem' }}>Scheme Name</th>
                      <th style={{ padding: '0.75rem' }}>Department</th>
                      <th style={{ padding: '0.75rem' }}>Benefit</th>
                      <th style={{ padding: '0.75rem' }}>Total Registrations</th>
                      <th style={{ padding: '0.75rem' }}>Approved Beneficiaries</th>
                      <th style={{ padding: '0.75rem' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats?.schemes?.byRegistrations?.map((scheme) => (
                      <tr key={scheme._id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
                          {scheme.schemeCode}
                        </td>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{scheme.schemeName}</td>
                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>{scheme.department}</td>
                        <td style={{ padding: '0.75rem' }}>
                          {scheme.benefitAmount > 0 ? `₹${Number(scheme.benefitAmount).toLocaleString('en-IN')}` : scheme.benefitType}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className="badge badge-indigo" style={{ fontSize: '0.8rem', padding: '0.2rem 0.55rem' }}>
                            {scheme.registrationCount || 0} Registrations
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className="badge badge-emerald" style={{ fontSize: '0.8rem', padding: '0.2rem 0.55rem' }}>
                            {scheme.approvedCount || 0} Approved
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <span className={`badge ${scheme.isActive ? 'badge-emerald' : 'badge-rose'}`}>
                            {scheme.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Schemes Grid */}
          {schemesLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <RefreshCw size={24} className="spin" style={{ color: 'var(--accent-secondary)' }} />
            </div>
          ) : (
            <div className="grid grid-2" style={{ gap: '1.25rem' }}>
              {schemes.map((scheme) => (
                <div key={scheme._id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span className="badge badge-indigo" style={{ fontWeight: 800 }}>
                        {scheme.schemeCode}
                      </span>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <span className={`badge ${scheme.isActive ? 'badge-emerald' : 'badge-rose'}`}>
                          {scheme.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                        <span className="badge badge-amber">
                          {scheme.registrationCount || 0} Registrations
                        </span>
                      </div>
                    </div>

                    <h4 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.35rem 0' }}>{scheme.schemeName}</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: '0.75rem' }}>{scheme.department}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5, marginBottom: '1rem' }}>
                      {scheme.description}
                    </p>

                    <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Benefit Aid:</span>
                        <span style={{ fontWeight: 700, color: 'var(--accent-emerald)' }}>
                          {scheme.benefitAmount > 0 ? `₹${Number(scheme.benefitAmount).toLocaleString('en-IN')}` : scheme.benefitType}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Income Limit:</span>
                        <span>₹{Number(scheme.eligibilityCriteria?.maxIncome || 0).toLocaleString('en-IN')}/yr</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Land Requirement:</span>
                        <span>{scheme.eligibilityCriteria?.requiresLand ? `Yes (${scheme.eligibilityCriteria?.minLandAreaAcres || 0} - ${scheme.eligibilityCriteria?.maxLandAreaAcres || 0} Acres)` : 'No Land Required'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Scheme Action Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                    <button
                      onClick={() => handleOpenSchemeModal(scheme)}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <Edit size={14} /> {t('admin.schemes.editScheme', 'Edit')}
                    </button>
                    <button
                      onClick={() => handleToggleScheme(scheme._id, false)}
                      className={`btn btn-sm ${scheme.isActive ? 'btn-secondary' : 'btn-primary'}`}
                    >
                      {scheme.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleToggleScheme(scheme._id, true)}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#fb7185' }}
                      title="Permanently Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CERTIFICATIONS & OUTDATED DOCUMENTS */}
      {/* ========================================================================= */}
      {activeTab === 'certificates' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                {t('admin.certificates.title', 'Certifications & Outdated Documents Registry')}
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.2rem 0 0 0' }}>
                {t('admin.certificates.subtitle', 'Monitor valid and outdated certificates across departments (1-year validity rule).')}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setCertFilter('all')}
                className={`btn btn-sm ${certFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              >
                All Documents
              </button>
              <button
                onClick={() => setCertFilter('pending')}
                className={`btn btn-sm ${certFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)' }}
              >
                <Clock size={13} /> Pending Review
              </button>
              <button
                onClick={() => setCertFilter('expired')}
                className={`btn btn-sm ${certFilter === 'expired' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ color: '#fb7185' }}
              >
                <AlertTriangle size={13} /> Expired / Outdated
              </button>
              <button
                onClick={() => setCertFilter('valid')}
                className={`btn btn-sm ${certFilter === 'valid' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <CheckCircle2 size={13} /> Valid (1-Yr Rule)
              </button>
            </div>
          </div>

          {/* Certificates Table */}
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            {certsLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <RefreshCw size={24} className="spin" style={{ color: 'var(--accent-secondary)' }} />
              </div>
            ) : certificates.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                No certifications found matching filter.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.75rem' }}>Citizen & Category</th>
                      <th style={{ padding: '0.75rem' }}>Certificate Type</th>
                      <th style={{ padding: '0.75rem' }}>Certificate Number & Aadhaar</th>
                      <th style={{ padding: '0.75rem' }}>Issuing Authority & Source</th>
                      <th style={{ padding: '0.75rem' }}>Validity & Review Status</th>
                      <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificates.map((cert) => (
                      <tr key={cert.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: 700 }}>{cert.citizenName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>@{cert.username}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>+91 {cert.mobileNumber}</div>
                          <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                            <span className="badge badge-indigo" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                              {cert.userCategory || 'Citizen'}
                            </span>
                            <span className="badge badge-cyan" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                              {cert.socialCategory || 'General'}
                            </span>
                          </div>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <span className="badge badge-indigo" style={{ fontSize: '0.75rem' }}>
                            {cert.certTypeDisplay}
                          </span>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                            {cert.certifiedValue}
                          </div>
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ fontWeight: 600 }}>{cert.certificateNumber}</div>
                          <div style={{ marginTop: '0.25rem' }}>
                            {cert.aadhaarLinked ? (
                              <span className="badge badge-emerald" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                                ✓ Aadhaar Linked
                              </span>
                            ) : (
                              <span className="badge badge-rose" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                                Aadhaar Unlinked
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          <div>{cert.issuingAuthority || 'Revenue / State Registry'}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                            Source: <code style={{ color: 'var(--accent-secondary)' }}>{cert.authSource || 'GOVT_REGISTRY'}</code>
                          </div>
                          {cert.documentUrl && (
                            <div style={{ marginTop: '0.3rem' }}>
                              <a
                                href={cert.documentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '0.15rem 0.45rem', fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                              >
                                <ExternalLink size={11} /> View Proof
                              </a>
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '0.75rem' }}>
                          {cert.verificationStatus === 'PENDING' ? (
                            <div>
                              <span className="badge badge-amber" style={{ fontSize: '0.75rem' }}>
                                <Clock size={12} /> PENDING ADMIN REVIEW
                              </span>
                              <div style={{ fontSize: '0.72rem', color: '#fbbf24', marginTop: '0.25rem' }}>
                                Needs Authenticate & Approve
                              </div>
                            </div>
                          ) : cert.isExpired ? (
                            <div>
                              <span className="badge badge-rose" style={{ fontSize: '0.75rem' }}>
                                <AlertTriangle size={12} /> {t('admin.certificates.expiredTag', 'EXPIRED / OUTDATED')}
                              </span>
                              <div style={{ fontSize: '0.72rem', color: '#fb7185', marginTop: '0.25rem' }}>
                                {t('admin.certificates.daysExpiredText', 'Expired {days} days ago', { days: cert.daysExpired })}
                              </div>
                            </div>
                          ) : cert.isValid ? (
                            <div>
                              <span className="badge badge-emerald" style={{ fontSize: '0.75rem' }}>
                                <CheckCircle2 size={12} /> {t('admin.certificates.validTag', 'VALID (Within 1 Year)')}
                              </span>
                              {cert.remainingDays !== null && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', marginTop: '0.25rem' }}>
                                  {t('admin.certificates.remainingDaysText', '{days} days remaining', { days: cert.remainingDays })}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="badge badge-amber">{cert.verificationStatus}</span>
                          )}
                        </td>

                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-end' }}>
                            {cert.verificationStatus === 'PENDING' ? (
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button
                                  onClick={() => handleAuthenticateCertificate(cert, 'APPROVE')}
                                  className="btn btn-primary btn-sm"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: '#10b981', borderColor: '#10b981', fontSize: '0.75rem' }}
                                  title="Authenticate and approve into official registry and anchor on blockchain"
                                >
                                  <Check size={13} /> Approve
                                </button>
                                <button
                                  onClick={() => handleAuthenticateCertificate(cert, 'REJECT')}
                                  className="btn btn-danger btn-sm"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
                                  title="Reject unverified or forged certificate"
                                >
                                  <X size={13} /> Reject
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleOpenReminder(cert, cert.isExpired ? 'EXPIRED_CERTIFICATE' : 'PENDING_DOCUMENTS')}
                                className="btn btn-primary btn-sm"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                              >
                                <Send size={13} /> {t('admin.certificates.sendExpiryReminder', 'Send SMS')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB: BLOCKCHAIN TAMPER DETECTION & LEDGER INTEGRITY MONITOR               */}
      {/* ========================================================================= */}
      {activeTab === 'tamper' && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {/* Header Action Bar */}
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <ShieldAlert size={22} color={tamperData?.integritySummary?.tamperedCount > 0 ? '#fb7185' : '#34d399'} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  {t('admin.tamper.title', 'Blockchain Tamper Detection & Ledger Integrity Monitor')}
                </h3>
                <span
                  className={`badge ${
                    tamperData?.integritySummary?.tamperedCount > 0 ? 'badge-rose' : 'badge-emerald'
                  }`}
                  style={{ fontWeight: 700, padding: '0.2rem 0.65rem' }}
                >
                  {tamperData?.integritySummary?.tamperedCount > 0
                    ? `🚨 ${tamperData.integritySummary.tamperedCount} Tamper Alert(s) Detected`
                    : '✅ 100% Tamper-Proof (0 Integrity Breaches)'}
                </span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.35rem 0 0 0' }}>
                {t(
                  'admin.tamper.subtitle',
                  'Audits cryptographic hashes (Keccak-256) and smart contract commitments against current database records to detect unauthorized modifications or data alterations.'
                )}
              </p>
            </div>

            <button
              onClick={fetchTamperReport}
              disabled={tamperLoading}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <RefreshCw size={15} className={tamperLoading ? 'spin' : ''} />
              {tamperLoading ? 'Auditing Ledger...' : 'Run Integrity Audit'}
            </button>
          </div>

          {/* 4 Summary Stats Cards */}
          <div className="grid grid-4" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Ledger Status
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: tamperData?.integritySummary?.tamperedCount > 0 ? '#fb7185' : '#34d399', marginTop: '0.3rem' }}>
                {tamperData?.integritySummary?.tamperedCount > 0 ? 'Anomaly Detected' : 'Tamper-Free'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Smart Contract EVM Verified
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Integrity Score
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '0.3rem' }}>
                {tamperData?.integritySummary?.integrityScore ?? 100}%
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Cryptographic Match Rate
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Audited Records
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#38bdf8', marginTop: '0.3rem' }}>
                {tamperData?.integritySummary?.totalAudited || 0}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Citizens & Applications Scanned
              </div>
            </div>

            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Current Block Height
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fbbf24', marginTop: '0.3rem' }}>
                #{tamperData?.integritySummary?.currentBlockHeight || 1048580}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Ganache Localhost
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ position: 'relative', minWidth: '280px', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Search audit records by citizen name, citizen ID, or Tx hash..."
                value={tamperSearch}
                onChange={(e) => setTamperSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => setTamperFilter('all')}
                className={`btn btn-sm ${tamperFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              >
                All Records ({tamperData?.auditRecords?.length || 0})
              </button>
              <button
                onClick={() => setTamperFilter('verified')}
                className={`btn btn-sm ${tamperFilter === 'verified' ? 'btn-primary' : 'btn-secondary'}`}
              >
                Tamper-Free ({tamperData?.auditRecords?.filter((r) => r.tamperStatus === 'TAMPER_FREE').length || 0})
              </button>
              <button
                onClick={() => setTamperFilter('tampered')}
                className={`btn btn-sm ${tamperFilter === 'tampered' ? 'btn-danger' : 'btn-secondary'}`}
                style={tamperData?.integritySummary?.tamperedCount > 0 ? { borderColor: '#fb7185', color: '#fb7185' } : {}}
              >
                Tamper Alerts ({tamperData?.integritySummary?.tamperedCount || 0})
              </button>
            </div>
          </div>

          {/* Audit Records Table */}
          <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
            {tamperLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <RefreshCw size={24} className="spin" style={{ color: 'var(--accent-secondary)' }} />
                <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Scanning blockchain ledger state...</p>
              </div>
            ) : !tamperData || !tamperData.auditRecords || tamperData.auditRecords.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                No blockchain records found for auditing.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.75rem' }}>Citizen Applicant</th>
                      <th style={{ padding: '0.75rem' }}>Audited Entity Type</th>
                      <th style={{ padding: '0.75rem' }}>Blockchain Proof & Block</th>
                      <th style={{ padding: '0.75rem' }}>Integrity State</th>
                      <th style={{ padding: '0.75rem' }}>Security Verification Assessment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tamperData.auditRecords
                      .filter((record) => {
                        if (tamperFilter === 'verified' && record.tamperStatus !== 'TAMPER_FREE') return false;
                        if (tamperFilter === 'tampered' && record.tamperStatus !== 'TAMPER_ALERT') return false;
                        if (tamperSearch) {
                          const q = tamperSearch.toLowerCase();
                          const matchName = record.citizenName?.toLowerCase().includes(q);
                          const matchId = record.citizenId?.toLowerCase().includes(q);
                          const matchTx = record.blockchainTxHash?.toLowerCase().includes(q);
                          const matchType = record.entityType?.toLowerCase().includes(q);
                          return matchName || matchId || matchTx || matchType;
                        }
                        return true;
                      })
                      .map((record) => (
                        <tr key={record.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '0.75rem' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{record.citizenName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                              ID: {record.citizenId} (@{record.username})
                            </div>
                          </td>

                          <td style={{ padding: '0.75rem' }}>
                            <div style={{ fontWeight: 600, color: 'var(--accent-secondary)' }}>{record.entityType}</div>
                            {record.incomeCertNumber && record.incomeCertNumber !== 'N/A' && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                                Cert #{record.incomeCertNumber} (₹{Number(record.certifiedIncome).toLocaleString('en-IN')})
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '0.75rem' }}>
                            <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#38bdf8' }}>
                              {record.blockchainTxHash ? `${record.blockchainTxHash.slice(0, 10)}...${record.blockchainTxHash.slice(-8)}` : 'On-Chain Anchored'}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                              Block #{record.blockNumber}
                            </div>
                          </td>

                          <td style={{ padding: '0.75rem' }}>
                            {record.tamperStatus === 'TAMPER_FREE' ? (
                              <span className="badge badge-emerald" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem' }}>
                                <CheckCircle2 size={12} /> VERIFIED UNTOUCHED
                              </span>
                            ) : (
                              <span className="badge badge-rose" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem' }}>
                                <AlertTriangle size={12} /> TAMPER DETECTED
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '0.75rem' }}>
                            {record.tamperStatus === 'TAMPER_FREE' ? (
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                Keccak-256 cryptographic commitment matches on-chain state without data alteration.
                              </div>
                            ) : (
                              <div style={{ fontSize: '0.78rem', color: '#fb7185', fontWeight: 600 }}>
                                {record.issues?.join('; ') || 'Discrepancy detected between database state and on-chain block commitment.'}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* On-Chain Verification Ledger Architecture Box */}
          <div
            className="glass-card"
            style={{
              padding: '1.25rem 1.5rem',
              background: 'rgba(99, 102, 241, 0.05)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Smart Contract Notary: CitizenIdentityRegistry.sol
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Contract Address: <code style={{ color: 'var(--accent-secondary)' }}>0x71C8419161F8d10B74618020a46450b37F70fC72</code> | Network: EVM Localhost (Ganache :7545)
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span className="badge badge-indigo">Zero-PII Keccak-256</span>
              <span className="badge badge-emerald">SHA-256 Seals</span>
              <span className="badge badge-amber">Append-Only Blocks</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: VOICE & TEXT AI COMMAND CENTER (ENGLISH & TAMIL) */}
      {/* ========================================================================= */}
      {activeTab === 'commands' && (

        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div
            className="hero-greeting-card"
            style={{
              padding: '2rem',
              marginBottom: '2rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: isListening ? '#f43f5e' : 'var(--gradient-brand)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                cursor: 'pointer',
                boxShadow: isListening ? '0 0 25px rgba(244, 63, 94, 0.8)' : '0 8px 25px rgba(99, 102, 241, 0.5)',
                animation: isListening ? 'pulse 1.5s infinite' : 'none',
              }}
              onClick={toggleListening}
              title={isListening ? 'Stop Mic' : 'Start Voice Mic'}
            >
              {isListening ? <MicOff size={32} color="#fff" /> : <Mic size={32} color="#fff" />}
            </div>

            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.4rem' }}>
              {t('admin.commands.title', 'Voice & Text AI Admin Command Center')}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '600px', margin: '0 auto 1.5rem auto' }}>
              {t('admin.commands.subtitle', 'Speak in Tamil or English, or type natural language instructions to control the admin portal automatically.')}
            </p>

            {/* Interactive Command Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExecuteCommand();
              }}
              style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', gap: '0.5rem' }}
            >
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder={t('admin.commands.inputPlaceholder', 'Type or speak admin command (e.g. "show verified users", "சரிபார்க்கப்பட்ட பயனர்களைக் காட்டு", "add scheme", "காலாவதியான சான்றிதழ்கள்")...')}
                className="form-input"
                style={{ flex: 1, padding: '0.85rem 1.25rem', fontSize: '0.95rem' }}
              />

              <button
                type="button"
                onClick={toggleListening}
                className={`btn ${isListening ? 'btn-danger' : 'btn-secondary'}`}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>

              <button
                type="submit"
                disabled={commandProcessing}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.85rem 1.5rem' }}
              >
                {commandProcessing ? <RefreshCw size={16} className="spin" /> : <Send size={16} />}
                {t('admin.commands.execute', 'Execute')}
              </button>
            </form>

            {/* Last Spoken AI Feedback */}
            {lastSpokenResponse && (
              <div
                style={{
                  marginTop: '1.5rem',
                  padding: '1rem 1.5rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(99, 102, 241, 0.15)',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  color: '#c7d2fe',
                  fontSize: '0.95rem',
                  maxWidth: '680px',
                  margin: '1.5rem auto 0 auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  textAlign: 'left',
                }}
              >
                <Volume2 size={20} color="var(--accent-secondary)" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                    {t('admin.commands.assistantFeedback', 'Spoken Feedback')}
                  </div>
                  <div>{lastSpokenResponse}</div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Command Chips (Tamil & English) */}
          <div className="glass-card" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Sparkles size={16} color="var(--accent-gold)" />
              {t('admin.commands.quickCommandsTitle', 'Quick Command Shortcuts (தமிழ் & English)')}
            </h4>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setCommandInput('சரிபார்க்கப்பட்ட பயனர்களைக் காட்டு');
                  handleExecuteCommand('சரிபார்க்கப்பட்ட பயனர்களைக் காட்டு');
                }}
                className="btn btn-secondary btn-sm"
              >
                🗣️ சரிபார்க்கப்பட்ட பயனர்களைக் காட்டு
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('Show verified users');
                  handleExecuteCommand('Show verified users');
                }}
                className="btn btn-secondary btn-sm"
              >
                🎙️ Show Verified Users
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('காலாவதியான சான்றிதழ்களைக் காட்டு');
                  handleExecuteCommand('காலாவதியான சான்றிதழ்களைக் காட்டு');
                }}
                className="btn btn-secondary btn-sm"
                style={{ color: '#fb7185' }}
              >
                🗣️ காலாவதியான சான்றிதழ்கள்
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('Show expired certificates');
                  handleExecuteCommand('Show expired certificates');
                }}
                className="btn btn-secondary btn-sm"
                style={{ color: '#fb7185' }}
              >
                🎙️ Show Expired Certificates
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('புதிய திட்டம் சேர்');
                  handleExecuteCommand('புதிய திட்டம் சேர்');
                }}
                className="btn btn-secondary btn-sm"
              >
                🗣️ புதிய திட்டம் சேர்
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('Show applications workflow');
                  handleExecuteCommand('Show applications workflow');
                }}
                className="btn btn-secondary btn-sm"
              >
                🎙️ Show Applications
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('தகுதியான குடிமக்கள் பட்டியல்');
                  handleExecuteCommand('தகுதியான குடிமக்கள் பட்டியல்');
                }}
                className="btn btn-secondary btn-sm"
                style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              >
                🗣️ தகுதியான குடிமக்கள்
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('Show eligible citizens');
                  handleExecuteCommand('Show eligible citizens');
                }}
                className="btn btn-secondary btn-sm"
                style={{ borderColor: 'var(--accent-gold)', color: 'var(--accent-gold)' }}
              >
                🎙️ Show Eligible Citizens
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('பிளாக்செயின் தணிக்கை மையம்');
                  handleExecuteCommand('பிளாக்செயின் தணிக்கை மையம்');
                }}
                className="btn btn-secondary btn-sm"
                style={{ borderColor: '#38bdf8', color: '#38bdf8' }}
              >
                🛡️ பிளாக்செயின் தணிக்கை
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('Blockchain tamper detection audit');
                  handleExecuteCommand('Blockchain tamper detection audit');
                }}
                className="btn btn-secondary btn-sm"
                style={{ borderColor: '#38bdf8', color: '#38bdf8' }}
              >
                🎙️ Blockchain Tamper Audit
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('நிர்வாக புள்ளிவிவரங்கள்');
                  handleExecuteCommand('நிர்வாக புள்ளிவிவரங்கள்');
                }}
                className="btn btn-secondary btn-sm"
              >
                🗣️ நிர்வாக புள்ளிவிவரங்கள்
              </button>
            </div>
          </div>

          {/* Command Execution Log */}
          {commandHistory.length > 0 && (
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                Recent Command Execution Log
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {commandHistory.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 700, color: 'var(--accent-secondary)' }}>"{item.command}"</span>
                      <span style={{ color: 'var(--text-muted)', marginLeft: '0.75rem' }}>➔ {item.reply}</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CITIZEN PROFILE INSPECTOR */}
      {/* ========================================================================= */}
      {showUserProfileModal && selectedUser && (
        <div className="modal-backdrop" onClick={() => setShowUserProfileModal(false)}>
          <div className="modal-card" style={{ maxWidth: '780px', width: '95%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCheck size={20} color="#fff" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{selectedUser.name}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                    @{selectedUser.username} • {selectedUser.citizenId || 'ID Pending'} • Role: {selectedUser.role}
                  </p>
                </div>
              </div>

              <button onClick={() => setShowUserProfileModal(false)} className="btn btn-secondary btn-sm">
                Close
              </button>
            </div>

            {/* Profile Content Grid */}
            <div className="grid grid-2" style={{ gap: '1.25rem', marginBottom: '1.5rem' }}>
              {/* Demographics */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Users size={14} /> Demographic Parameters
                </h4>
                <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div><strong>DOB / Age:</strong> {selectedUser.dob} ({selectedUser.age} years)</div>
                  <div><strong>Gender:</strong> {selectedUser.gender}</div>
                  <div><strong>Social Category:</strong> {selectedUser.category}</div>
                  <div><strong>Mobile:</strong> +91 {selectedUser.mobileNumber}</div>
                  <div><strong>Email:</strong> {selectedUser.email}</div>
                  <div><strong>Location:</strong> {selectedUser.district}, {selectedUser.state} - {selectedUser.pincode}</div>
                </div>
              </div>

              {/* Socio-Economic & Land */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-emerald)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Briefcase size={14} /> Socio-Economic & Landholding
                </h4>
                <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div><strong>Occupation:</strong> {selectedUser.occupation} ({selectedUser.employmentStatus})</div>
                  <div><strong>Education:</strong> {selectedUser.educationLevel}</div>
                  <div><strong>Annual Income:</strong> ₹{Number(selectedUser.annualIncome || 0).toLocaleString('en-IN')}</div>
                  <div><strong>Land Ownership:</strong> {selectedUser.landOwnership ? `Yes (${selectedUser.landAreaAcres} Acres)` : 'None'}</div>
                  <div><strong>Residential Area:</strong> {selectedUser.residentialArea}</div>
                  <div><strong>Vehicle:</strong> {selectedUser.vehicleOwnership || 'None'}</div>
                </div>
              </div>
            </div>

            {/* Income Certificate Status */}
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-gold)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Award size={14} /> Revenue Department Income Certificate
              </h4>
              {selectedUser.incomeCertificate?.certificateNumber ? (
                <div style={{ fontSize: '0.85rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
                  <div><strong>Cert Number:</strong> {selectedUser.incomeCertificate.certificateNumber}</div>
                  <div><strong>Certified Income:</strong> ₹{Number(selectedUser.incomeCertificate.certifiedAnnualIncome || 0).toLocaleString('en-IN')}</div>
                  <div><strong>Validity:</strong> {selectedUser.hasValidIncomeCertificate ? 'VALID' : 'EXPIRED'}</div>
                  <div><strong>Authority:</strong> {selectedUser.incomeCertificate.issuingAuthority}</div>
                </div>
              ) : (
                <div style={{ color: '#fb7185', fontSize: '0.85rem' }}>No Income Certificate uploaded yet.</div>
              )}
            </div>

            {/* Scheme Eligibility Summary Strip in Profile Modal */}
            <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.25)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Award size={16} /> Eligible Schemes: {selectedUser.eligibleSchemesCount || 0} Schemes
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Demographic parameters qualify this citizen for public welfare assistance.
                </span>
              </div>
              <button
                onClick={() => {
                  setSelectedEligibleUser(selectedUser);
                  setShowEligibleSchemesModal(true);
                }}
                className="btn btn-primary btn-sm"
                style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Eye size={13} /> View Eligible Schemes ({selectedUser.eligibleSchemesCount || 0})
              </button>
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                onClick={() => {
                  setShowUserProfileModal(false);
                  handleOpenReminder(selectedUser);
                }}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <MessageSquare size={15} /> Send Reminder SMS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1B: CITIZEN ELIGIBLE SCHEMES LIST MODAL */}
      {/* ========================================================================= */}
      {showEligibleSchemesModal && selectedEligibleUser && (
        <div className="modal-backdrop" onClick={() => setShowEligibleSchemesModal(false)}>
          <div 
            className="modal-card" 
            style={{ maxWidth: '840px', width: '95%', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }} 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)' }}>
                  <Award size={22} color="#fff" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span>{selectedEligibleUser.name}</span>
                    <span className="badge badge-emerald" style={{ fontSize: '0.75rem', fontWeight: 800 }}>
                      🎉 {selectedEligibleUser.eligibleSchemesCount || 0} Schemes Eligible
                    </span>
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                    @{selectedEligibleUser.username} • {selectedEligibleUser.occupation || 'Citizen'} • Annual Income: ₹{Number(selectedEligibleUser.annualIncome || 0).toLocaleString('en-IN')} • {selectedEligibleUser.district || 'Tamil Nadu'}
                  </p>
                </div>
              </div>

              <button onClick={() => setShowEligibleSchemesModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.35rem 0.75rem' }}>
                <X size={16} /> Close
              </button>
            </div>

            {/* Quick Citizen Demographic Badges */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '0.65rem 0.85rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '8px', border: '1px solid var(--border-color)', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>Category:</strong> {selectedEligibleUser.category || 'General'}</span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>Age:</strong> {selectedEligibleUser.age} yrs</span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>Gender:</strong> {selectedEligibleUser.gender}</span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>Land:</strong> {selectedEligibleUser.landOwnership ? `${selectedEligibleUser.landAreaAcres} Acres` : 'None'}</span>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>Income Certificate:</strong> {selectedEligibleUser.hasValidIncomeCertificate ? '✅ Valid' : '⚠️ Pending'}</span>
            </div>

            {/* Schemes List with Scrolling */}
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.35rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(!selectedEligibleUser.eligibleSchemes || selectedEligibleUser.eligibleSchemes.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                  No matching schemes found based on demographic and income criteria.
                </div>
              ) : (
                selectedEligibleUser.eligibleSchemes.map((sch, idx) => (
                  <div 
                    key={sch._id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.85rem 1rem',
                      borderRadius: '10px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      gap: '1rem',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ flex: '1 1 300px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                          {idx + 1}. {sch.schemeName}
                        </span>
                        <span className="badge badge-indigo" style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem' }}>
                          {sch.schemeCode}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span>{sch.department}</span>
                        <span>•</span>
                        <span className="badge badge-cyan" style={{ fontSize: '0.68rem', padding: '0.05rem 0.35rem' }}>{sch.category}</span>
                        <span>•</span>
                        <span>{sch.benefitType}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>
                          ₹{Number(sch.benefitAmount || 0).toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Direct Aid</div>
                      </div>

                      <div style={{ textAlign: 'center', minWidth: '85px' }}>
                        <span className={`badge ${sch.matchScore >= 90 ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                          🎯 {sch.matchScore}% Match
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '1rem', paddingTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Showing all {selectedEligibleUser.eligibleSchemesCount || 0} schemes verified against citizen demographics and income.
              </div>
              <button onClick={() => setShowEligibleSchemesModal(false)} className="btn btn-secondary btn-sm">
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: SEND REMINDER SMS MODAL */}
      {/* ========================================================================= */}
      {showReminderModal && reminderRecipient && (
        <div className="modal-backdrop" onClick={() => setShowReminderModal(false)}>
          <div className="modal-card" style={{ maxWidth: '580px', width: '95%' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={18} color="var(--accent-secondary)" />
                {t('admin.reminders.modalTitle', 'Send Reminder SMS to Citizen')}
              </h3>
              <button onClick={() => setShowReminderModal(false)} className="btn btn-secondary btn-sm">
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Recipient: <strong style={{ color: 'var(--text-primary)' }}>{reminderRecipient.name || reminderRecipient.citizenName}</strong> (+91 {reminderRecipient.mobileNumber})
            </div>

            {/* Template Selector */}
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">{t('admin.reminders.selectTemplate', 'Select Reminder Type / Template')}</label>
              <select
                className="form-select"
                value={reminderType}
                onChange={(e) => setReminderType(e.target.value)}
              >
                <option value="EXPIRED_CERTIFICATE">
                  {t('admin.reminders.templateExpired', 'Income Certificate Expired (> 1 Year Renewal)')}
                </option>
                <option value="PENDING_DOCUMENTS">
                  {t('admin.reminders.templatePendingDocs', 'Pending Mandatory Documents')}
                </option>
                <option value="APPLICATION_UPDATE">
                  {t('admin.reminders.templateAppUpdate', 'Application Status Updated')}
                </option>
                <option value="CUSTOM">
                  {t('admin.reminders.templateCustom', 'Custom Message')}
                </option>
              </select>
            </div>

            {/* Language Selector */}
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">{t('admin.reminders.languageSelect', 'SMS Language')}</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setReminderLang('ta')}
                  className={`btn btn-sm ${reminderLang === 'ta' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                >
                  தமிழ் (Tamil)
                </button>
                <button
                  type="button"
                  onClick={() => setReminderLang('en')}
                  className={`btn btn-sm ${reminderLang === 'en' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                >
                  English
                </button>
              </div>
            </div>

            {/* Custom text area if CUSTOM */}
            {reminderType === 'CUSTOM' && (
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">{t('admin.reminders.customMessageLabel', 'Custom Message Body')}</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={customReminderText}
                  onChange={(e) => setCustomReminderText(e.target.value)}
                  placeholder="Enter custom SMS text..."
                />
              </div>
            )}

            {/* Live Message Preview */}
            <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '1.25rem', fontSize: '0.82rem' }}>
              <div style={{ fontWeight: 700, color: 'var(--accent-secondary)', marginBottom: '0.35rem' }}>
                {t('admin.reminders.previewLabel', 'Live SMS Preview')}
              </div>
              <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {reminderLang === 'ta'
                  ? reminderType === 'EXPIRED_CERTIFICATE'
                    ? `[சேவாசேது - SevaSetu] வணக்கம் ${reminderRecipient.name || reminderRecipient.citizenName}, உங்கள் வருமானச் சான்றிதழ் 1 வருட செல்லுபடியாகும் காலத்தை கடந்து காலாவதியாகிவிட்டது. அரசு உதவித்தொகை பெற புதிய சான்றிதழைப் புதுப்பிக்கவும்.`
                    : reminderType === 'PENDING_DOCUMENTS'
                    ? `[சேவாசேது - SevaSetu] வணக்கம் ${reminderRecipient.name || reminderRecipient.citizenName}, உங்கள் திட்ட விண்ணப்பத்திற்கான நிலுவையில் உள்ள ஆவணங்களை உடனே பதிவேற்றவும்.`
                    : customReminderText || `[சேவாசேது] வணக்கம் ${reminderRecipient.name || reminderRecipient.citizenName}, உங்கள் அரசு நலத்திட்ட விவரங்களை சரிபார்க்கவும்.`
                  : reminderType === 'EXPIRED_CERTIFICATE'
                  ? `[SevaSetu Alert] Dear ${reminderRecipient.name || reminderRecipient.citizenName}, your Income Certificate has expired (> 1-year validity exceeded). Please renew your certificate on SevaSetu.`
                  : reminderType === 'PENDING_DOCUMENTS'
                  ? `[SevaSetu Notice] Dear ${reminderRecipient.name || reminderRecipient.citizenName}, please upload your pending mandatory documents on SevaSetu.`
                  : customReminderText || `[SevaSetu] Dear ${reminderRecipient.name || reminderRecipient.citizenName}, please check your notifications.`}
              </div>
            </div>

            {reminderSuccessMsg && (
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', marginBottom: '1rem', fontSize: '0.85rem' }}>
                ✓ {reminderSuccessMsg}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button onClick={() => setShowReminderModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button
                onClick={handleSendReminder}
                disabled={sendingReminder}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                {sendingReminder ? <RefreshCw size={15} className="spin" /> : <Send size={15} />}
                {t('admin.reminders.sendButton', 'Dispatch Reminder SMS')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: APPLICATION INSPECTOR & BLOCKCHAIN APPROVAL */}
      {/* ========================================================================= */}
      {showAppModal && selectedApp && (
        <div
          className="modal-overlay modal-backdrop"
          onClick={() => setShowAppModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.5rem',
          }}
        >
          <div
            className="modal-content modal-card"
            style={{
              maxWidth: '860px',
              width: '95%',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-modal, #1a140e)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-xl, 16px)',
              padding: '2rem',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
              position: 'relative',
              zIndex: 10000,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                  Application #{selectedApp.applicationNumber}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                  Submitted on {new Date(selectedApp.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  className={`badge ${
                    selectedApp.status === 'Approved'
                      ? 'badge-emerald'
                      : selectedApp.status === 'Rejected'
                      ? 'badge-rose'
                      : selectedApp.status === 'Under_Review' || selectedApp.status === 'Department_Verified'
                      ? 'badge-amber'
                      : 'badge-indigo'
                  }`}
                  style={{ fontSize: '0.82rem', fontWeight: 800 }}
                >
                  {selectedApp.status.replace(/_/g, ' ')}
                </span>
                <button onClick={() => setShowAppModal(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.5rem' }}>
                  ✕
                </button>
              </div>
            </div>

            {/* Workflow Progress Stepper in Modal */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid var(--border-color)',
                marginBottom: '1.25rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.76rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--accent-secondary)', fontWeight: 700 }}>
                <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.3)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>1</span>
                <span>Submitted</span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: selectedApp.status !== 'Submitted' ? 'var(--accent-amber)' : 'var(--text-muted)', fontWeight: selectedApp.status !== 'Submitted' ? 700 : 500 }}>
                <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: selectedApp.status !== 'Submitted' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(255, 255, 255, 0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>2</span>
                <span>Under Review</span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: selectedApp.status === 'Department_Verified' || selectedApp.status === 'Approved' || selectedApp.status === 'Rejected' ? 'var(--accent-indigo)' : 'var(--text-muted)', fontWeight: selectedApp.status === 'Department_Verified' || selectedApp.status === 'Approved' || selectedApp.status === 'Rejected' ? 700 : 500 }}>
                <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: selectedApp.status === 'Department_Verified' || selectedApp.status === 'Approved' || selectedApp.status === 'Rejected' ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255, 255, 255, 0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>3</span>
                <span>Department (Criteria & Certs)</span>
              </div>
              <ChevronRight size={14} color="var(--text-muted)" />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: selectedApp.status === 'Approved' ? 'var(--accent-emerald)' : selectedApp.status === 'Rejected' ? '#fb7185' : 'var(--text-muted)', fontWeight: selectedApp.status === 'Approved' || selectedApp.status === 'Rejected' ? 800 : 500 }}>
                <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: selectedApp.status === 'Approved' ? 'rgba(16, 185, 129, 0.3)' : selectedApp.status === 'Rejected' ? 'rgba(244, 63, 94, 0.3)' : 'rgba(255, 255, 255, 0.05)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>4</span>
                <span>{selectedApp.status === 'Approved' ? 'Approved' : selectedApp.status === 'Rejected' ? 'Rejected' : 'Decision'}</span>
              </div>
            </div>

            {/* Applicant & Scheme Overview */}
            <div className="grid grid-2" style={{ gap: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--accent-secondary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <UserCheck size={15} /> Applicant Citizen
                </h4>
                <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
                  <div><strong>Name:</strong> {selectedApp.citizen?.name}</div>
                  <div><strong>Mobile:</strong> +91 {selectedApp.citizen?.mobileNumber}</div>
                  <div><strong>District:</strong> {selectedApp.citizen?.district || 'Tamil Nadu'}</div>
                  <div><strong>Income:</strong> ₹{Number(selectedApp.citizen?.annualIncome || 0).toLocaleString('en-IN')}/yr</div>
                  <div style={{ marginTop: '0.2rem' }}><strong>Occupation:</strong> <span className="badge badge-indigo" style={{ fontSize: '0.72rem', marginLeft: '0.3rem' }}>{selectedApp.citizen?.occupation || 'Citizen'}</span></div>
                  <div style={{ marginTop: '0.2rem' }}><strong>Social Category:</strong> <span className="badge badge-cyan" style={{ fontSize: '0.72rem', marginLeft: '0.3rem' }}>{selectedApp.citizen?.category || 'General'}</span></div>
                  <div style={{ marginTop: '0.2rem' }}><strong>Aadhaar Status:</strong> {selectedApp.citizen?.isAadhaarVerified ? <span className="badge badge-emerald" style={{ fontSize: '0.7rem', marginLeft: '0.3rem' }}>✓ UIDAI Verified</span> : <span className="badge badge-amber" style={{ fontSize: '0.7rem', marginLeft: '0.3rem' }}>Pending UIDAI OTP</span>}</div>
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--accent-emerald)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Award size={15} /> Target Scheme
                </h4>
                <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
                  <div><strong>Scheme:</strong> {selectedApp.scheme?.schemeName}</div>
                  <div><strong>Code:</strong> <span className="badge badge-indigo" style={{ fontSize: '0.7rem' }}>{selectedApp.scheme?.schemeCode}</span></div>
                  <div><strong>Benefit:</strong> {selectedApp.scheme?.benefitAmount > 0 ? `₹${Number(selectedApp.scheme?.benefitAmount).toLocaleString('en-IN')}` : selectedApp.scheme?.benefitType}</div>
                  <div><strong>Income Limit:</strong> ≤ ₹{Number(selectedApp.scheme?.eligibilityCriteria?.maxIncome || 0).toLocaleString('en-IN')}/yr</div>
                  <div><strong>AI Match Score:</strong> <span className="badge badge-emerald">{selectedApp.aiMatchScore || 90}%</span></div>
                </div>
              </div>
            </div>

            {/* Uploaded Documents & Certifications */}
            <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '1.25rem' }}>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <FileCheck size={15} /> Uploaded Documents & Certifications
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {selectedApp.uploadedDocuments && selectedApp.uploadedDocuments.length > 0 ? (
                  selectedApp.uploadedDocuments.map((doc, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', padding: '0.35rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <span>📄 {doc.documentName || doc.docType}</span>
                      <span className={`badge ${doc.verified ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.7rem' }}>
                        {doc.verified ? 'Verified Document' : 'Pending Verification'}
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Identity verified via Aadhaar & e-Governance DigiLocker registry.
                  </div>
                )}

                {/* Show Revenue Income Certificate Status if available on citizen */}
                {selectedApp.citizen?.incomeCertificate?.certificateNumber && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', padding: '0.35rem 0', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <span>
                      📜 Revenue Income Cert (#{selectedApp.citizen.incomeCertificate.certificateNumber})
                    </span>
                    <span className={`badge ${selectedApp.citizen.incomeCertificate.verificationStatus === 'EXPIRED' ? 'badge-rose' : 'badge-emerald'}`} style={{ fontSize: '0.7rem' }}>
                      {selectedApp.citizen.incomeCertificate.verificationStatus === 'EXPIRED' ? 'EXPIRED (>365 Days)' : 'ACTIVE & VALID (1-Year Rule)'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Automated Verification Scanning Progress */}
            {processingAuto && (
              <div
                style={{
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '1.25rem',
                  textAlign: 'center',
                }}
              >
                <RefreshCw size={24} className="spin" style={{ color: 'var(--accent-secondary)', marginBottom: '0.5rem' }} />
                <h4 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.3rem 0' }}>
                  {isTamil ? 'துறை தானியங்கி சரிபார்ப்பு செயல்பாட்டில் உள்ளது...' : 'Running Department Automated Verification...'}
                </h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                  {isTamil
                    ? 'திட்ட தகுதி வரம்புகள் (வயது, வருமானம், தொழில்) மற்றும் சான்றிதழ் உண்மைத்தன்மை (1 வருட விதி) மதிப்பீடு செய்யப்படுகிறது.'
                    : 'Validating scheme criteria (Age, Income, Occupation) and certifying authenticity under the statutory 1-year rule.'}
                </p>
              </div>
            )}

            {/* ========================================================================= */}
            {/* AUTOMATED VERIFICATION MATRIX REPORT (Criteria + Certifications) */}
            {/* ========================================================================= */}
            {evaluationResults && (
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  background: evaluationResults.decision === 'Approved' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)',
                  border: `1px solid ${evaluationResults.decision === 'Approved' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.4)'}`,
                  animation: 'fadeIn 0.3s ease',
                }}
              >
                {/* Decision Banner */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {evaluationResults.decision === 'Approved' ? (
                      <CheckCircle2 size={22} color="#34d399" />
                    ) : (
                      <XCircle size={22} color="#fb7185" />
                    )}
                    <div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: evaluationResults.decision === 'Approved' ? '#34d399' : '#fb7185' }}>
                        {evaluationResults.decision === 'Approved'
                          ? (isTamil ? 'அனைத்து நிபந்தனைகளும் திருப்திகரமாக உள்ளன — தானியங்கியாக அங்கீகரிக்கப்பட்டது' : 'AUTOMATICALLY APPROVED: All Conditions Satisfied')
                          : (isTamil ? 'நிபந்தனைகள் பொருந்தவில்லை — தானியங்கியாக நிராகரிக்கப்பட்டது' : 'AUTOMATICALLY REJECTED: Conditions Not Satisfied')}
                      </h4>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {evaluationResults.message}
                      </div>
                    </div>
                  </div>

                  <span className={`badge ${evaluationResults.decision === 'Approved' ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.85rem', fontWeight: 800, padding: '0.35rem 0.75rem' }}>
                    {evaluationResults.decision}
                  </span>
                </div>

                {/* Blockchain Proof Info if Approved */}
                {evaluationResults.blockchainProof && (
                  <div style={{ background: 'rgba(16, 185, 129, 0.12)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 700, color: '#34d399', marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Lock size={12} /> Anchored on Blockchain Smart Contract Ledger:
                    </div>
                    <div><strong>Tx Hash:</strong> <code style={{ color: 'var(--accent-secondary)' }}>{evaluationResults.blockchainProof.txHash}</code></div>
                    <div><strong>Block Number:</strong> #{evaluationResults.blockchainProof.blockNumber}</div>
                  </div>
                )}

                {/* 2-Column Checks Breakdown: Criteria vs Certification */}
                <div className="grid grid-2" style={{ gap: '1rem' }}>
                  {/* Criteria Column */}
                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <h5 style={{ fontSize: '0.82rem', color: 'var(--accent-secondary)', margin: '0 0 0.5rem 0', fontWeight: 700 }}>
                      1. Criteria Verification ({evaluationResults.allCriteriaPassed ? 'PASSED ✓' : 'FAILED ✕'})
                    </h5>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem' }}>
                      {evaluationResults.criteriaChecks.map((chk, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '0.25rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                          <div>
                            <div style={{ fontWeight: 600 }}>{chk.name}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>{chk.detail}</div>
                          </div>
                          <span className={`badge ${chk.passed ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem' }}>
                            {chk.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Certification Column */}
                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <h5 style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', margin: '0 0 0.5rem 0', fontWeight: 700 }}>
                      2. Certification Verification ({evaluationResults.allCertsPassed ? 'PASSED ✓' : 'FAILED ✕'})
                    </h5>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem' }}>
                      {evaluationResults.certChecks.map((chk, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '0.25rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                          <div>
                            <div style={{ fontWeight: 600 }}>{chk.name}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.73rem' }}>{chk.detail}</div>
                          </div>
                          <span className={`badge ${chk.passed ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem' }}>
                            {chk.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Verifier Remarks Input */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label">{t('admin.applications.verifierRemarks', 'Administrator Remarks')}</label>
              <textarea
                className="form-input"
                rows={2}
                value={appVerifierRemarks}
                onChange={(e) => setAppVerifierRemarks(e.target.value)}
                placeholder={t('admin.applications.remarksPlaceholder', 'Enter verification notes or approval rationale...')}
              />
            </div>

            {/* ========================================================================= */}
            {/* DYNAMIC ACTION BUTTONS (Status Driven Workflow) */}
            {/* ========================================================================= */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              {/* STAGE 1: SUBMITTED */}
              {selectedApp.status === 'Submitted' && (
                <>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Clock size={14} color="var(--accent-secondary)" />
                    <span>Awaiting Inspection. Click <strong>Inspect & Verify</strong> to move to Under Review.</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleUpdateAppStatus('Rejected')}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-danger btn-sm"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInspectAndVerify(selectedApp)}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
                    >
                      {appUpdating ? <RefreshCw size={14} className="spin" /> : <Eye size={14} />}
                      {isTamil ? 'பரிசீலனைக்கு நகர்த்துக' : 'Move to Under Review'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleInspectAndVerify(selectedApp);
                        await handleProcessDepartment(selectedApp);
                      }}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-primary"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                        fontWeight: 800,
                      }}
                    >
                      {processingAuto ? <RefreshCw size={15} className="spin" /> : <Zap size={15} />}
                      {isTamil ? 'சரிபார்த்து செயல்முறைப்படுத்து ➔' : 'Verify & Auto-Process Now ⚡'}
                    </button>
                  </div>
                </>
              )}

              {/* STAGE 2: UNDER REVIEW */}
              {selectedApp.status === 'Under_Review' && (
                <>
                  <div style={{ fontSize: '0.82rem', color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Zap size={14} />
                    <span>Under Review: Ready for Department Criteria & Certification Auto-Verification.</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleUpdateAppStatus('Rejected')}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-danger btn-sm"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProcessDepartment(selectedApp)}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-primary"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                        fontWeight: 800,
                        padding: '0.6rem 1.25rem',
                        boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)',
                      }}
                    >
                      {processingAuto ? <RefreshCw size={15} className="spin" /> : <Zap size={15} />}
                      {processingAuto
                        ? (isTamil ? 'சரிபார்க்கிறது...' : 'Evaluating Criteria & Certs...')
                        : (isTamil ? 'செயல்முறைப்படுத்து (துறை சரிபார்ப்பு & முடிவு)' : '⚡ Process (Department Verification)')}
                    </button>
                  </div>
                </>
              )}

              {/* STAGE 3: DEPARTMENT VERIFIED */}
              {selectedApp.status === 'Department_Verified' && (
                <>
                  <div style={{ fontSize: '0.82rem', color: 'var(--accent-indigo)' }}>
                    Department Verified stage. Run auto-decision or approve on blockchain.
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleUpdateAppStatus('Rejected')}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-danger btn-sm"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProcessDepartment(selectedApp)}
                      disabled={appUpdating || processingAuto}
                      className="btn btn-primary"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}
                    >
                      {processingAuto ? <RefreshCw size={15} className="spin" /> : <Zap size={15} />}
                      ⚡ Run Auto-Decision (Approve / Reject)
                    </button>
                  </div>
                </>
              )}

              {/* STAGE 4: APPROVED */}
              {selectedApp.status === 'Approved' && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#34d399', fontSize: '0.82rem' }}>
                    <CheckCircle2 size={16} />
                    <span><strong>Department Auto-Verified:</strong> Criteria & Certifications satisfied and sealed on EVM Blockchain.</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleProcessDepartment(selectedApp)}
                      disabled={processingAuto}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      title="Re-run Department Automated Criteria & Certifications Check"
                    >
                      <RefreshCw size={13} className={processingAuto ? 'spin' : ''} /> {isTamil ? 'மீண்டும் சரிபார்' : 'Re-Run Auto-Verification'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAppModal(false)}
                      className="btn btn-secondary btn-sm"
                    >
                      {isTamil ? 'மூடு' : 'Close'}
                    </button>
                  </div>
                </>
              )}

              {/* STAGE 5: REJECTED */}
              {selectedApp.status === 'Rejected' && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fb7185', fontSize: '0.82rem' }}>
                    <XCircle size={16} />
                    <span><strong>Rejected:</strong> Criteria or certification requirement not met.</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleInspectAndVerify(selectedApp)}
                      disabled={appUpdating}
                      className="btn btn-secondary btn-sm"
                    >
                      Re-Open to Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProcessDepartment(selectedApp)}
                      disabled={processingAuto}
                      className="btn btn-primary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <RefreshCw size={13} /> ⚡ Re-Evaluate Criteria & Certs
                    </button>
                  </div>
                </>
              )}

              {/* STAGE 6: DISBURSED / RE-VERIFY */}
              {selectedApp.status === 'Disbursed' && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#a78bfa', fontSize: '0.82rem' }}>
                    <CheckCircle2 size={16} />
                    <span>Application marked for Direct Benefit Transfer.</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleProcessDepartment(selectedApp)}
                      disabled={processingAuto}
                      className="btn btn-primary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'linear-gradient(135deg, #6366f1, #06b6d4)', fontWeight: 700 }}
                    >
                      {processingAuto ? <RefreshCw size={13} className="spin" /> : <Zap size={13} />} ⚡ Run Department Auto-Verification
                    </button>
                    <button onClick={() => setShowAppModal(false)} className="btn btn-secondary btn-sm">
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ADD / EDIT SCHEME MODAL */}
      {/* ========================================================================= */}
      {showSchemeModal && (
        <div
          className="modal-overlay modal-backdrop"
          onClick={() => setShowSchemeModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.5rem',
          }}
        >
          <div
            className="modal-content modal-card"
            style={{
              maxWidth: '740px',
              width: '95%',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-modal, #1a140e)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-xl, 16px)',
              padding: '2rem',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
              position: 'relative',
              zIndex: 10000,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                {editingScheme ? t('admin.schemes.editScheme', 'Edit Scheme') : t('admin.schemes.addNewScheme', 'Add New Welfare Scheme')}
              </h3>
              <button onClick={() => setShowSchemeModal(false)} className="btn btn-secondary btn-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveScheme}>
              <div className="grid grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">{t('admin.schemes.schemeCode', 'Scheme Code')}</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={schemeForm.schemeCode}
                    onChange={(e) => setSchemeForm({ ...schemeForm, schemeCode: e.target.value })}
                    placeholder="e.g. TN-FARM-SUBSIDY"
                    disabled={!!editingScheme}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('admin.schemes.category', 'Category')}</label>
                  <select
                    className="form-select"
                    value={schemeForm.category}
                    onChange={(e) => setSchemeForm({ ...schemeForm, category: e.target.value })}
                  >
                    <option value="Agriculture">Agriculture</option>
                    <option value="Education & Skills">Education & Skills</option>
                    <option value="Women & Child Development">Women & Child Development</option>
                    <option value="Healthcare & Wellness">Healthcare & Wellness</option>
                    <option value="Business & Entrepreneurship">Business & Entrepreneurship</option>
                    <option value="Social Welfare & Housing">Social Welfare & Housing</option>
                    <option value="Employment & Labor">Employment & Labor</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">{t('admin.schemes.schemeName', 'Scheme Name')}</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={schemeForm.schemeName}
                  onChange={(e) => setSchemeForm({ ...schemeForm, schemeName: e.target.value })}
                  placeholder="e.g. Chief Minister Farmers Relief Scheme"
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">{t('admin.schemes.department', 'Department / Ministry')}</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={schemeForm.department}
                  onChange={(e) => setSchemeForm({ ...schemeForm, department: e.target.value })}
                  placeholder="e.g. Department of Agriculture & Farmers Welfare, Tamil Nadu"
                />
              </div>

              <div className="grid grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">{t('admin.schemes.benefitAmount', 'Benefit Amount (₹)')}</label>
                  <input
                    type="number"
                    className="form-input"
                    value={schemeForm.benefitAmount}
                    onChange={(e) => setSchemeForm({ ...schemeForm, benefitAmount: Number(e.target.value) })}
                    placeholder="e.g. 10000"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('admin.schemes.benefitType', 'Benefit Type')}</label>
                  <select
                    className="form-select"
                    value={schemeForm.benefitType}
                    onChange={(e) => setSchemeForm({ ...schemeForm, benefitType: e.target.value })}
                  >
                    <option value="Direct Cash Transfer">Direct Cash Transfer</option>
                    <option value="Subsidized Loan">Subsidized Loan</option>
                    <option value="Scholarship">Scholarship</option>
                    <option value="Insurance Cover">Insurance Cover</option>
                    <option value="Grant / Subsidy">Grant / Subsidy</option>
                    <option value="Free Service">Free Service</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">{t('admin.schemes.description', 'Description')}</label>
                <textarea
                  required
                  rows={2}
                  className="form-input"
                  value={schemeForm.description}
                  onChange={(e) => setSchemeForm({ ...schemeForm, description: e.target.value })}
                  placeholder="Comprehensive description of the welfare program..."
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">{t('admin.schemes.benefits', 'Benefits Details')}</label>
                <textarea
                  required
                  rows={2}
                  className="form-input"
                  value={schemeForm.benefits}
                  onChange={(e) => setSchemeForm({ ...schemeForm, benefits: e.target.value })}
                  placeholder="Key financial aid and welfare entitlements..."
                />
              </div>

              {/* Eligibility Constraints */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-secondary)', marginBottom: '0.75rem' }}>
                  Eligibility Criteria Constraints
                </h4>

                <div className="grid grid-3" style={{ gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Min Age</label>
                    <input
                      type="number"
                      className="form-input"
                      value={schemeForm.eligibilityCriteria.minAge}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: { ...schemeForm.eligibilityCriteria, minAge: Number(e.target.value) },
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Max Age</label>
                    <input
                      type="number"
                      className="form-input"
                      value={schemeForm.eligibilityCriteria.maxAge}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: { ...schemeForm.eligibilityCriteria, maxAge: Number(e.target.value) },
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Max Income (₹)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={schemeForm.eligibilityCriteria.maxIncome}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: { ...schemeForm.eligibilityCriteria, maxIncome: Number(e.target.value) },
                        })
                      }
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={schemeForm.eligibilityCriteria.requiresLand}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: { ...schemeForm.eligibilityCriteria, requiresLand: e.target.checked },
                        })
                      }
                    />
                    {t('admin.schemes.requiresLand', 'Requires Agricultural Land')}
                  </label>

                  {schemeForm.eligibilityCriteria.requiresLand && (
                    <div style={{ display: 'flex', gap: '0.5rem', flex: 1 }}>
                      <input
                        type="number"
                        placeholder="Min Acres"
                        className="form-input"
                        style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}
                        value={schemeForm.eligibilityCriteria.minLandAreaAcres}
                        onChange={(e) =>
                          setSchemeForm({
                            ...schemeForm,
                            eligibilityCriteria: { ...schemeForm.eligibilityCriteria, minLandAreaAcres: Number(e.target.value) },
                          })
                        }
                      />
                      <input
                        type="number"
                        placeholder="Max Acres"
                        className="form-input"
                        style={{ fontSize: '0.8rem', padding: '0.35rem 0.5rem' }}
                        value={schemeForm.eligibilityCriteria.maxLandAreaAcres}
                        onChange={(e) =>
                          setSchemeForm({
                            ...schemeForm,
                            eligibilityCriteria: { ...schemeForm.eligibilityCriteria, maxLandAreaAcres: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-2" style={{ gap: '0.75rem', marginTop: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Target Occupations (Comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. All, or Farmer, Student, Artisan / Weaver"
                      className="form-input"
                      value={Array.isArray(schemeForm.eligibilityCriteria.allowedOccupations) ? schemeForm.eligibilityCriteria.allowedOccupations.join(', ') : schemeForm.eligibilityCriteria.allowedOccupations || 'All'}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: {
                            ...schemeForm.eligibilityCriteria,
                            allowedOccupations: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Eligible Social Categories</label>
                    <input
                      type="text"
                      placeholder="e.g. All, or SC, ST, OBC, MBC, BC, General"
                      className="form-input"
                      value={Array.isArray(schemeForm.eligibilityCriteria.eligibleCategories) ? schemeForm.eligibilityCriteria.eligibleCategories.join(', ') : schemeForm.eligibilityCriteria.eligibleCategories || 'All'}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: {
                            ...schemeForm.eligibilityCriteria,
                            eligibleCategories: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={schemeForm.eligibilityCriteria.requiresDisability}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          eligibilityCriteria: { ...schemeForm.eligibilityCriteria, requiresDisability: e.target.checked },
                        })
                      }
                    />
                    Requires Disability UDID Certificate (≥40%)
                  </label>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">{t('admin.schemes.requiredDocs', 'Required Documents')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={schemeForm.requiredDocuments}
                  onChange={(e) => setSchemeForm({ ...schemeForm, requiredDocuments: e.target.value })}
                  placeholder="Aadhaar Card, Income Certificate, Patta Passbook"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setShowSchemeModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Scheme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
