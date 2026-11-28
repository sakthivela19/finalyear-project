import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Bot,
  User as UserIcon,
  ExternalLink,
  RotateCcw,
  Languages,
} from 'lucide-react';
import api from '../services/api';
import speechService from '../utils/speechService';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

const ArivuAssistant = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, isTamil } = useLanguage();
  const { user } = useAuth();

  // Guard: NEVER make AI Assistant available on Login or Register pages
  const isAuthPage = location.pathname.startsWith('/login') || location.pathname.startsWith('/register');

  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(() => {
    try {
      const saved = localStorage.getItem('arivu_auto_speak') || localStorage.getItem('sathi_auto_speak');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [speechLang, setSpeechLang] = useState(language); // 'ta' or 'en'
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [liveVoiceText, setLiveVoiceText] = useState('');
  const [voiceError, setVoiceError] = useState(null);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const accumulatedTranscriptRef = useRef('');
  const isSendingRef = useRef(false);
  const isListeningRef = useRef(false);
  const lastSentRef = useRef({ text: '', timestamp: 0 });

  // Sync speechLang with app language change
  useEffect(() => {
    setSpeechLang(language);
  }, [language]);

  // Save autoSpeak preference
  useEffect(() => {
    try {
      localStorage.setItem('arivu_auto_speak', JSON.stringify(autoSpeak));
    } catch (e) {
      console.warn('Could not save autoSpeak:', e);
    }
  }, [autoSpeak]);

  // Subscribe to speechService to know when audio is playing
  useEffect(() => {
    const unsubscribe = speechService.subscribe((state) => {
      setIsSpeaking(state.isSpeaking && (state.schemeCode === 'ARIVU' || state.schemeCode === 'SATHI'));
    });
    return () => unsubscribe();
  }, []);

  // Stop current speech
  const stopSpeech = () => {
    speechService.stop();
    setIsSpeaking(false);
  };

  // Dedicated helper to cleanly abort voice recognition with zero trailing events
  const stopVoiceRecognition = () => {
    isListeningRef.current = false;
    setIsListening(false);
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    accumulatedTranscriptRef.current = '';
    setLiveVoiceText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        // ignore
      }
    }
  };

  const createWelcomeMessage = (tamilMode, activeUser) => {
    const isAdmin = activeUser?.role === 'admin';
    if (isAdmin) {
      return {
        id: 'welcome-1',
        sender: 'arivu',
        text: tamilMode
          ? 'வணக்கம் **தலைமை நிர்வாகி** அவர்களே! 🛡️ நான் **அறிவு (ARIVU) AI** — உங்கள் நிர்வாக செயல்பாட்டு வழிகாட்டி.\n\n• 👥 **குடிமக்கள் பட்டியல் & வகைப்பாடு**: விவசாயிகள், மாணவர்கள், நெசவாளர்கள் எண்ணிக்கை விவரங்கள்\n• 📋 **விண்ணப்பங்கள் பரிசீலனை**: நிலுவை நலத்திட்ட விண்ணப்பங்களை ஏற்பது\n• 📄 **வருவாய்த்துறை சான்றிதழ் சரிபார்ப்பு**: நிலப்பட்டா, வருமானச் சான்றிதழ், மாணவர் ஐடி, மதிப்பெண் சான்றிதழ் அங்கீகரிப்பு\n• 📜 **திட்டங்கள் மேலாண்மை**: புதிய நலத்திட்டம் உருவாக்குதல்\n• 🔗 **பிளாக்செயின் தணிக்கை**: SHA-256 கிரிப்டோகிராஃபிக் ஹாஷ் சரிபார்ப்பு'
          : 'Hello **Chief Administrator**! 🛡️ I am **ARIVU (அறிவு) AI** — your Executive Governance Copilot on SevaSetu.\n\n• 👥 **Citizen Registry & Demographics**: View category breakdowns (Farmers, Students, Artisans)\n• 📋 **Application Review**: Process and sanction pending welfare applications\n• 📄 **Certificate Authentication**: Authenticate Land Patta, Income (1-yr validity), College IDs, and Marksheets\n• 📜 **Scheme Management**: Add or configure central and state schemes\n• 🔗 **Blockchain Tamper Audit**: Run SHA-256 cryptographic tamper verification',
        audioReply: tamilMode
          ? 'வணக்கம் தலைமை நிர்வாகி அவர்களே! தகுதியான குடிமக்கள் பட்டியல், விண்ணப்பங்கள், மற்றும் சான்றிதழ் தணிக்கைக்கு உதவ தயாராக உள்ளேன்.'
          : 'Hello Chief Administrator! I am ARIVU AI, ready to assist with citizen demographics, application workflow, and certificate authentication.',
        language: tamilMode ? 'ta' : 'en',
        suggestions: tamilMode
          ? ['குடிமக்கள் பட்டியல் & புள்ளிவிவரம்', 'விண்ணப்பங்கள் பரிசீலனை', 'சான்றிதழ்கள் சரிபார்ப்பு', 'புதிய திட்டம் சேர்', 'பிளாக்செயின் தணிக்கை']
          : ['Citizen Directory & Stats', 'Review Applications', 'Verify Certificates', 'Add New Scheme', 'Blockchain Tamper Audit'],
        createdAtMs: Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    const userName = activeUser?.name || '';
    const userCategory = (activeUser?.occupation || activeUser?.category || '').toLowerCase();
    const isFarmer = userCategory.includes('farmer') || userCategory.includes('agri');
    const isStudent = userCategory.includes('student');
    const isWeaver = userCategory.includes('weaver') || userCategory.includes('artisan');

    let catNoteTa = '';
    let catNoteEn = '';
    if (isFarmer) {
      catNoteTa = '\n🌾 நீங்கள் விவசாயியாக பதிவு செய்துள்ளீர்கள்: நிலப்பட்டா & உழவர் நலத்திட்டங்கள் முன்னுரிமை பெறும்.';
      catNoteEn = '\n🌾 Registered as Farmer: Land Patta & agricultural welfare schemes prioritized.';
    } else if (isStudent) {
      catNoteTa = '\n🎓 நீங்கள் மாணவராக பதிவு செய்துள்ளீர்கள்: கல்லூரி உதவித்தொகை & கல்வித் திட்டங்கள் முன்னுரிமை பெறும்.';
      catNoteEn = '\n🎓 Registered as Student: College scholarships & higher education schemes prioritized.';
    } else if (isWeaver) {
      catNoteTa = '\n🧵 நீங்கள் நெசவாளராக பதிவு செய்துள்ளீர்கள்: கைத்தறி & முத்ரா கடன் திட்டங்கள் முன்னுரிமை பெறும்.';
      catNoteEn = '\n🧵 Registered as Artisan/Weaver: Handloom grants & Mudra credit prioritized.';
    }

    return {
      id: 'welcome-1',
      sender: 'arivu',
      text: tamilMode
        ? `வணக்கம் ${userName ? `**${userName}**` : ''}! நான் **அறிவு (ARIVU) AI** — உங்கள் தனிநபர் அரசு நலத்திட்ட வழிகாட்டி.${catNoteTa}\n\nஉங்களுக்குரிய தகுதியான திட்டங்கள், தேவையான சான்றிதழ் விவரங்கள், அல்லது விண்ணப்பிக்கும் முறைகள் குறித்து ஆங்கிலம் அல்லது தமிழில் கேட்கலாம். குரல் வழியிலும் பேசலாம்!`
        : `Hello ${userName ? `**${userName}**` : ''}! I am **ARIVU (அறிவு) AI** — your Personal Citizen Welfare Assistant on SevaSetu.${catNoteEn}\n\nYou can ask me about eligible schemes, category-conditional certificate rules, or apply for benefits in English or Tamil. Voice input is supported!`,
      audioReply: tamilMode
        ? `வணக்கம்! நான் அறிவு AI, உங்கள் அரசு நலத்திட்ட வழிகாட்டி. திட்டங்கள், தகுதி, மற்றும் சான்றிதழ் வழிகாட்டலுக்கு உதவ தயாராக உள்ளேன்.`
        : 'Hello! I am ARIVU AI, your Citizen Welfare Assistant. How can I help you today?',
      language: tamilMode ? 'ta' : 'en',
      suggestions: tamilMode
        ? ['என் தகுதியான திட்டங்கள்', 'சான்றிதழ் சரிபார்ப்பு', 'விவசாய திட்டங்கள்', 'கல்வி உதவித்தொகை', 'முத்ரா கடன்']
        : ['Suggest my eligible schemes', 'Certificate Verification', 'Agriculture Schemes', 'Scholarships for Students', 'Mudra Loans'],
      createdAtMs: Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  };

  // Initial welcome message
  const [messages, setMessages] = useState(() => [createWelcomeMessage(isTamil, user)]);

  // Update initial message if empty and language or user changes
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'welcome-1') {
      setMessages([createWelcomeMessage(isTamil, user)]);
    }
  }, [isTamil, user?.role]);

  // Scroll messages to bottom smoothly
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Initialize Speech Recognition (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setRecognitionSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLang === 'ta' ? 'ta-IN' : 'en-IN';

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        setVoiceError(null);
        setLiveVoiceText('');
        accumulatedTranscriptRef.current = '';
      };

      recognition.onresult = (event) => {
        // Drop any results if listening was stopped or message is sending
        if (!isListeningRef.current || isSendingRef.current) return;

        let fullTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          fullTranscript += event.results[i][0].transcript + ' ';
        }
        const trimmed = fullTranscript.trim();
        if (trimmed && isListeningRef.current) {
          accumulatedTranscriptRef.current = trimmed;
          setInputMessage(trimmed);
          setLiveVoiceText(trimmed);

          // Reset silence timer: auto-send after 2.4s of silence
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = setTimeout(() => {
            if (accumulatedTranscriptRef.current.trim() && isListeningRef.current && !isSendingRef.current) {
              const commandToSend = accumulatedTranscriptRef.current.trim();
              stopVoiceRecognition();
              handleSendMessage(commandToSend);
            }
          }, 2400);
        }
      };

      recognition.onerror = (event) => {
        console.warn('[Speech Recognition Error]:', event.error);
        if (event.error === 'not-allowed') {
          setVoiceError(
            speechLang === 'ta'
              ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டுள்ளது. உலாவி முகவரிப் பட்டியில் மைக்ரோஃபோன் அனுமதியை இயக்கவும்.'
              : 'Microphone access denied. Please click the camera/mic icon in your browser URL bar to allow microphone access.'
          );
        } else if (event.error === 'no-speech') {
          // No voice sound detected yet; ignore
        } else {
          setVoiceError(
            speechLang === 'ta'
              ? `குரல் பதிவில் பிழை: ${event.error}`
              : `Voice recognition error: ${event.error}. Please try again.`
          );
        }
        isListeningRef.current = false;
        setIsListening(false);
      };

      recognition.onend = () => {
        isListeningRef.current = false;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setRecognitionSupported(false);
    }

    return () => {
      stopVoiceRecognition();
    };
  }, [speechLang]);

  // Switch voice language cleanly
  const switchVoiceLanguage = (targetLang) => {
    const next = targetLang || (speechLang === 'ta' ? 'en' : 'ta');
    setSpeechLang(next);
    setLanguage(next);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = next === 'ta' ? 'ta-IN' : 'en-IN';
      } catch (e) {
        // ignore
      }
    }
  };

  // Toggle voice recognition
  const toggleVoiceRecognition = () => {
    if (!recognitionRef.current) {
      alert(
        isTamil
          ? 'உங்கள் உலாவியில் குரல் உள்ளீடு (Speech Recognition) ஆதரிக்கப்படவில்லை. Chrome அல்லது Edge உலாவியைப் பயன்படுத்தவும்.'
          : 'Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.'
      );
      return;
    }

    // Stop speaking if assistant is currently talking
    if (isSpeaking) {
      stopSpeech();
    }

    if (isListening || isListeningRef.current) {
      // User tapped mic to finish speaking: immediately capture and send
      const recordedCommand = (accumulatedTranscriptRef.current || liveVoiceText || inputMessage).trim();
      stopVoiceRecognition();
      if (recordedCommand) {
        handleSendMessage(recordedCommand);
      }
    } else {
      stopSpeech();
      setVoiceError(null);
      setLiveVoiceText('');
      accumulatedTranscriptRef.current = '';
      try {
        const activeLang = speechLang || (isTamil ? 'ta' : 'en');
        recognitionRef.current.lang = activeLang === 'ta' ? 'ta-IN' : 'en-IN';
        recognitionRef.current.start();
        isListeningRef.current = true;
        setIsListening(true);
      } catch (e) {
        console.warn('Recognition start error:', e);
        stopVoiceRecognition();
        setVoiceError(e.message);
      }
    }
  };

  // Speak a message aloud using SATHI's TTS service
  const speakMessage = (text, replyLang) => {
    if (!text) return;
    const targetLang = replyLang || speechLang;
    speechService.speakText(text, targetLang);
  };


  // Execute system action dispatched by SATHI
  const executeAction = (action) => {
    if (!action || !action.type) return;

    if (action.type === 'NAVIGATE' && action.payload?.path) {
      const delay = action.payload.path === '/applications' ? 1400 : 600;
      setTimeout(() => {
        navigate(action.payload.path);
      }, delay);
    } else if (action.type === 'FILTER_SCHEMES') {
      const category = action.payload?.category || 'All';
      setTimeout(() => {
        navigate(`/schemes?category=${encodeURIComponent(category)}`);
      }, 500);
    } else if (action.type === 'SWITCH_LANGUAGE') {
      const newLang = action.payload?.lang === 'ta' ? 'ta' : 'en';
      setLanguage(newLang);
      setSpeechLang(newLang);
    }
  };

  // Send message to SATHI API
  const handleSendMessage = async (textToSend) => {
    // 1. Immediately abort voice recognition & clear silence timers
    stopVoiceRecognition();

    const text = (textToSend || inputMessage).trim();
    if (!text) return;

    // 2. Guard: Prevent duplicate submissions within 4 seconds or while already processing
    const now = Date.now();
    const timeSinceLast = now - (lastSentRef.current?.timestamp || 0);
    if (
      isSendingRef.current ||
      loading ||
      (lastSentRef.current?.text?.trim().toLowerCase() === text.toLowerCase() && timeSinceLast < 4000)
    ) {
      console.warn('[SATHI] Duplicate message suppressed:', text);
      return;
    }

    // Set synchronous locks
    isSendingRef.current = true;
    lastSentRef.current = { text, timestamp: now };

    // Reset input field
    setInputMessage('');

    // Append User Message with rock-solid reverse-search duplicate prevention
    const userMsg = {
      id: 'msg-' + now + '-' + Math.random().toString(36).substring(2, 7),
      sender: 'user',
      text,
      createdAtMs: now,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => {
      // Find the most recent message from 'user' anywhere in history
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].sender === 'user') {
          if (
            prev[i].text.trim().toLowerCase() === text.toLowerCase() &&
            now - (prev[i].createdAtMs || 0) < 10000
          ) {
            console.warn('[SATHI] Duplicate user message blocked in state:', text);
            return prev;
          }
          break;
        }
      }
      return [...prev, userMsg];
    });
    setLoading(true);

    try {
      const payload = {
        message: text,
        language: speechLang,
        role: user?.role || 'citizen',
        userProfile: user || null,
      };

      let res;
      try {
        res = await api.post('/arivu/chat', payload);
      } catch (errArivu) {
        res = await api.post('/sathi/chat', payload);
      }

      if (res.data && res.data.success) {
        const assistantMsg = {
          id: 'arivu-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
          sender: 'arivu',
          text: res.data.reply,
          audioReply: res.data.audioReply || res.data.reply,
          language: res.data.language || speechLang,
          action: res.data.action || null,
          matchedSchemes: res.data.matchedSchemes || [],
          suggestions: res.data.suggestions || [],
          createdAtMs: Date.now(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => {
          // Find the most recent message from 'arivu' anywhere in history
          for (let i = prev.length - 1; i >= 0; i--) {
            if (prev[i].sender === 'arivu' || prev[i].sender === 'sathi') {
              if (
                prev[i].text === assistantMsg.text &&
                Date.now() - (prev[i].createdAtMs || 0) < 10000
              ) {
                console.warn('[ARIVU] Duplicate assistant message blocked in state');
                return prev;
              }
              break;
            }
          }
          return [...prev, assistantMsg];
        });

        // Trigger action if returned
        if (res.data.action) {
          executeAction(res.data.action);
        }

        // Auto-speak response if enabled
        if (autoSpeak) {
          speakMessage(assistantMsg.audioReply, assistantMsg.language);
        }
      }
    } catch (err) {
      console.error('[SATHI Chat Error]:', err);
      const errMsg = {
        id: 'sathi-err-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        sender: 'sathi',
        text: isTamil
          ? 'மன்னிக்கவும், சேவையகத்துடன் தொடர்பு கொள்வதில் பிழை ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
          : 'Sorry, I encountered a communication issue connecting to the server. Please try again.',
        audioReply: isTamil
          ? 'சேவையகத்தில் பிழை ஏற்பட்டுள்ளது. மீண்டும் முயற்சிக்கவும்.'
          : 'An error occurred while contacting the server. Please try again.',
        language: isTamil ? 'ta' : 'en',
        suggestions: isTamil ? ['மீண்டும் முயற்சி', 'திட்டங்கள் காட்டு'] : ['Retry', 'Show Schemes'],
        createdAtMs: Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
      isSendingRef.current = false;
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Cleanup active audio/speech and abort recognition if navigating to login or register page
  useEffect(() => {
    if (isAuthPage) {
      if (speechService && typeof speechService.cancelSpeech === 'function') {
        speechService.cancelSpeech();
      }
      if (recognitionRef.current && isListening) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      setIsListening(false);
      setIsSpeaking(false);
      setIsOpen(false);
    }
  }, [isAuthPage, isListening]);

  // Guard: Return null immediately on Login and Register pages
  if (isAuthPage) {
    return null;
  }

  return (
    <>
      {/* Floating Widget Launcher Button */}
      {!isOpen && (
        <button
          className="sathi-launcher-btn"
          onClick={() => {
            setIsOpen(true);
            setTimeout(() => inputRef.current?.focus(), 150);
          }}
          aria-label="Open ARIVU AI Assistant"
          title="Open ARIVU AI Assistant (குரல் மற்றும் உரை வழிகாட்டி)"
        >
          <div className="sathi-launcher-avatar">
            <Bot size={22} />
            <span className="sathi-online-dot" />
          </div>
          <div className="sathi-launcher-text">
            <span className="sathi-launcher-title">ARIVU • அறிவு</span>
            <span className="sathi-launcher-sub">
              {isTamil ? 'AI நலத்திட்ட வழிகாட்டி' : 'AI Welfare Assistant'}
            </span>
          </div>
          <Sparkles size={16} className="text-amber-300 animate-pulse" />
        </button>
      )}

      {/* ARIVU Interactive Chat Window */}
      {isOpen && (
        <div className="sathi-drawer-container">
          {/* Header */}
          <div className="sathi-header">
            <div className="sathi-header-left">
              <div className="sathi-header-avatar">
                <Bot size={20} />
              </div>
              <div>
                <div className="sathi-header-title">
                  <span>ARIVU (அறிவு)</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 font-semibold">
                    AI
                  </span>
                </div>
                <div className="sathi-header-sub">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    {isListening
                      ? isTamil
                        ? 'குரல் கேட்கிறது...'
                        : 'Listening to your voice...'
                      : isSpeaking
                      ? isTamil
                        ? 'பேசுகிறது...'
                        : 'Speaking reply...'
                      : isTamil
                      ? 'உங்களுக்கு உதவ தயார்'
                      : 'Ready to help'}
                  </span>
                  {isSpeaking && (
                    <div className="sathi-soundwave-bars ml-1">
                      <span className="sathi-soundwave-bar" />
                      <span className="sathi-soundwave-bar" />
                      <span className="sathi-soundwave-bar" />
                      <span className="sathi-soundwave-bar" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Header Controls */}
            <div className="sathi-header-controls">
              {/* Language Switch for SATHI */}
              <button
                className="sathi-btn-icon"
                onClick={() => {
                  const nextLang = speechLang === 'ta' ? 'en' : 'ta';
                  setSpeechLang(nextLang);
                  setLanguage(nextLang);
                }}
                title={speechLang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாறுக'}
              >
                <Languages size={17} />
                <span className="text-xs font-bold ml-1">{speechLang === 'ta' ? 'தமிழ்' : 'EN'}</span>
              </button>

              {/* Auto Speak Toggle */}
              <button
                className={`sathi-btn-icon ${autoSpeak ? 'active' : ''}`}
                onClick={() => {
                  if (isSpeaking) speechService.stop();
                  setAutoSpeak(!autoSpeak);
                }}
                title={autoSpeak ? 'Mute Auto-Voice' : 'Enable Auto-Voice'}
              >
                {autoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>

              {/* Close / Minimize */}
              <button
                className="sathi-btn-icon"
                onClick={() => {
                  if (isSpeaking) speechService.stop();
                  if (isListening && recognitionRef.current) {
                    try {
                      recognitionRef.current.stop();
                    } catch (e) {
                      // ignore
                    }
                  }
                  setIsOpen(false);
                }}
                title={isTamil ? 'அறிவை சிறிதாக்கு' : 'Minimize ARIVU'}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages Pane */}
          <div className="sathi-messages-pane">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`sathi-msg-bubble ${
                  msg.sender === 'user' ? 'sathi-msg-user' : 'sathi-msg-assistant'
                }`}
              >
                <div className="sathi-msg-content">
                  {/* Message body with formatted markdown lines */}
                  <div className="whitespace-pre-line">
                    {msg.text.split('\n').map((line, idx) => {
                      if (line.startsWith('• ') || line.startsWith('* ')) {
                        return (
                          <div key={idx} className="flex items-start gap-1.5 ml-1 my-0.5">
                            <span className="text-sky-500 font-bold">•</span>
                            <span>{line.replace(/^[•*]\s*/, '')}</span>
                          </div>
                        );
                      }
                      return <p key={idx} className="my-0.5">{line}</p>;
                    })}
                  </div>

                  {/* Dispatched Action Indicator */}
                  {msg.action && (
                    <div className="sathi-action-badge">
                      <Sparkles size={12} />
                      <span>
                        {msg.action.type === 'NAVIGATE' &&
                          (isTamil
                            ? (msg.action.payload.path === '/applications'
                                ? '✅ விண்ணப்பம் பதிவு செய்யப்பட்டது! பக்கம் நகர்கிறது...'
                                : msg.action.payload.path === '/profile'
                                ? '⚠️ வருமானச் சான்றிதழ் தேவை: சுயவிவரத்திற்கு நகர்கிறது...'
                                : `பக்கம் நகர்கிறது: ${msg.action.payload.path}`)
                            : (msg.action.payload.path === '/applications'
                                ? '✅ Application Registered! Navigating to status...'
                                : msg.action.payload.path === '/profile'
                                ? '⚠️ Revenue Certificate Needed: Navigating to Profile...'
                                : `Navigating: ${msg.action.payload.path}`))}
                        {msg.action.type === 'FILTER_SCHEMES' &&
                          (isTamil
                            ? `வடிகட்டிய துறை: ${msg.action.payload.category}`
                            : `Filtered Category: ${msg.action.payload.category}`)}
                        {msg.action.type === 'SWITCH_LANGUAGE' &&
                          (isTamil ? 'மொழி மாற்றப்பட்டது' : 'Language Switched')}
                      </span>
                    </div>
                  )}

                  {/* Matched Schemes Mini Cards with List Numbers and Instant Apply Buttons (Never for Admin) */}
                  {user?.role !== 'admin' && msg.matchedSchemes && msg.matchedSchemes.length > 0 && (
                    <div className="mt-2.5 space-y-2">
                      {msg.matchedSchemes.map((scheme, sIdx) => (
                        <div
                          key={sIdx}
                          className="sathi-scheme-mini-card"
                          onClick={() => {
                            navigate('/schemes?search=' + encodeURIComponent(scheme.code));
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-500/20 text-sky-600 dark:text-sky-300 text-[11px] font-bold flex-shrink-0">
                                #{sIdx + 1}
                              </span>
                              <span className="sathi-scheme-mini-title truncate">
                                {msg.language === 'ta' ? scheme.nameTa : scheme.nameEn}
                              </span>
                            </div>
                            <ExternalLink size={13} className="text-sky-500 flex-shrink-0" />
                          </div>
                          <span className="sathi-scheme-mini-benefit line-clamp-2">
                            {msg.language === 'ta' ? scheme.benefitTa : scheme.benefitEn}
                          </span>
                          <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-200/50 dark:border-slate-700/50">
                            <span className="text-[10px] text-slate-400 font-mono">
                              {scheme.code}
                            </span>
                            <button
                              type="button"
                              className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1 shadow-sm transition cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSendMessage(msg.language === 'ta' ? `அப்ளை ${sIdx + 1}` : `Apply ${sIdx + 1}`);
                              }}
                              title={msg.language === 'ta' ? `திட்டம் ${sIdx + 1}-க்கு விண்ணப்பிக்கவும்` : `Apply for Scheme #${sIdx + 1}`}
                            >
                              <Sparkles size={11} />
                              <span>{msg.language === 'ta' ? `அப்ளை #${sIdx + 1}` : `Apply #${sIdx + 1}`}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Audio Replay Button for SATHI replies */}
                  {msg.sender === 'sathi' && (
                    <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-200/40 dark:border-slate-700/40">
                      <button
                        className="sathi-audio-btn"
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeech();
                          } else {
                            speakMessage(msg.audioReply || msg.text, msg.language);
                          }
                        }}
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX size={14} />
                            <span>{isTamil ? 'நிறுத்து' : 'Stop Audio'}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} />
                            <span>{isTamil ? 'குரலில் கேள்' : 'Listen Voice'}</span>
                          </>
                        )}
                      </button>
                      <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Thinking / Typing Loader */}
            {loading && (
              <div className="sathi-msg-bubble sathi-msg-assistant">
                <div className="sathi-msg-content flex items-center gap-2 text-xs text-slate-500">
                  <Bot size={16} className="animate-spin text-sky-500" />
                  <span>{isTamil ? 'அறிவு சிந்திக்கிறது...' : 'ARIVU is thinking...'}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggestion Chips */}
          {messages.length > 0 && messages[messages.length - 1].suggestions && (
            <div className="sathi-suggestions-container">
              {messages[messages.length - 1].suggestions.map((chip, cIdx) => (
                <button
                  key={cIdx}
                  className="sathi-chip"
                  disabled={loading}
                  onClick={() => !loading && handleSendMessage(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Live Voice Recording Panel */}
          {isListening && (
            <div className="sathi-voice-live-panel">
              <div className="sathi-voice-live-header">
                <div className="sathi-voice-recording-badge">
                  <span className="sathi-recording-dot" />
                  <span>
                    {isTamil
                      ? `குரல் கேட்கிறது: [${speechLang === 'ta' ? 'தமிழ் (ta-IN)' : 'English (en-IN)'}]`
                      : `Listening: [${speechLang === 'ta' ? 'Tamil (ta-IN)' : 'English (en-IN)'}]`}
                  </span>
                </div>
                <button
                  type="button"
                  className="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 transition border border-sky-500/30 cursor-pointer"
                  onClick={() => switchVoiceLanguage()}
                  title={speechLang === 'ta' ? 'Switch to English voice recognition' : 'தமிழுக்கு மாறுக'}
                >
                  {speechLang === 'ta' ? 'தமிழ் ⇄ EN' : 'EN ⇄ தமிழ்'}
                </button>
                <div className="sathi-soundwave-bars">
                  <span className="sathi-soundwave-bar" />
                  <span className="sathi-soundwave-bar" />
                  <span className="sathi-soundwave-bar" />
                  <span className="sathi-soundwave-bar" />
                </div>
              </div>
              <div className="sathi-voice-live-text">
                {liveVoiceText ? (
                  `"${liveVoiceText}"`
                ) : (
                  <span className="text-slate-400 italic">
                    {isTamil
                      ? 'உங்கள் கேள்வியை அல்லது கட்டளையை சத்தமாகப் பேசுங்கள்...'
                      : 'Speak your question or command clearly aloud...'}
                  </span>
                )}
              </div>
              <div className="sathi-voice-live-actions">
                <button
                  className="sathi-voice-action-btn sathi-voice-action-send"
                  disabled={!liveVoiceText.trim()}
                  onClick={() => {
                    const txt = liveVoiceText.trim();
                    if (txt) {
                      stopVoiceRecognition();
                      handleSendMessage(txt);
                    }
                  }}
                >
                  ✓ {isTamil ? 'கட்டளையை அனுப்பு' : 'Send Command'}
                </button>
                <button
                  className="sathi-voice-action-btn sathi-voice-action-cancel"
                  onClick={() => {
                    stopVoiceRecognition();
                    setInputMessage('');
                  }}
                >
                  ✕ {isTamil ? 'ரத்து செய்' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          {/* Voice Error Notice */}
          {voiceError && !isListening && (
            <div className="mx-3.5 my-1.5 p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex items-center justify-between">
              <span>{voiceError}</span>
              <button
                className="font-bold ml-2 hover:underline"
                onClick={() => setVoiceError(null)}
              >
                ✕
              </button>
            </div>
          )}

          {/* Input Bar */}
          <div className="sathi-input-bar">
            {/* Microphone Voice Command Button */}
            <button
              className={`sathi-mic-btn ${isListening ? 'sathi-mic-active' : ''}`}
              onClick={toggleVoiceRecognition}
              title={
                isListening
                  ? isTamil
                    ? 'குரல் பதிவை நிறுத்து'
                    : 'Stop Voice Input'
                  : isTamil
                  ? 'குரல் கட்டளை கொடுங்கள் (தமிழ்/English)'
                  : 'Speak voice command (English/Tamil)'
              }
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            {/* Quick Language Toggle Pill */}
            <button
              type="button"
              className="text-[11px] font-bold px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:text-sky-600 transition cursor-pointer flex-shrink-0"
              onClick={() => switchVoiceLanguage()}
              title={speechLang === 'ta' ? 'Switch speech input to English' : 'குரல் உள்ளீட்டை தமிழுக்கு மாற்றவும்'}
            >
              {speechLang === 'ta' ? 'தமிழ்' : 'EN'}
            </button>

            {/* Text Input */}
            <input
              ref={inputRef}
              type="text"
              className="sathi-text-input"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={
                isListening
                  ? isTamil
                    ? 'பேசுங்கள்... அறிவு கேட்கிறது'
                    : 'Listening... Speak now'
                  : speechLang === 'ta'
                  ? 'தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்...'
                  : 'Ask ARIVU anything in English or தமிழ்...'
              }
              disabled={loading}
            />

            {/* Send Button */}
            <button
              className="sathi-send-btn"
              onClick={() => handleSendMessage()}
              disabled={loading || !inputMessage.trim()}
              title={isTamil ? 'அறிவிடம் கேள்' : 'Send to ARIVU'}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ArivuAssistant;
