import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Sparkles,
  FileText,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  Filter,
  X,
  Volume2,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const NotificationBell = () => {
  const { isAuthenticated, user } = useAuth();
  const { isTamil } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  // Guard: NEVER show notification bell on login/register pages or for unauthenticated users
  const isAuthPage = ['/login', '/register'].includes(location.pathname);
  const shouldShow = Boolean(isAuthenticated && user && !isAuthPage);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'scheme', 'application', 'certificate'

  // Individual user-scoped read notifications storage key
  const userStorageKey = user?._id ? `gov_read_notifications_${user._id}` : null;
  const [readIds, setReadIds] = useState(() => {
    if (!userStorageKey) return [];
    try {
      const stored = localStorage.getItem(userStorageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const dropdownRef = useRef(null);

  // Fetch individual-specific notifications from backend
  const fetchNotifications = async () => {
    if (!shouldShow) return;
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      if (res.data?.success && Array.isArray(res.data.notifications)) {
        setNotifications(res.data.notifications);
      }
    } catch (err) {
      console.warn('[NotificationBell] Could not fetch notifications:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Sync notifications fetch with authenticated individual user
  useEffect(() => {
    if (!shouldShow) {
      setNotifications([]);
      return;
    }
    fetchNotifications();
    // Auto-poll every 60 seconds for live updates
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [shouldShow, user?._id]);

  // Update read IDs when switching user
  useEffect(() => {
    if (userStorageKey) {
      try {
        const stored = localStorage.getItem(userStorageKey);
        setReadIds(stored ? JSON.parse(stored) : []);
      } catch {
        setReadIds([]);
      }
    } else {
      setReadIds([]);
    }
  }, [userStorageKey]);

  // Sync read IDs to individual user's local storage
  useEffect(() => {
    if (userStorageKey) {
      try {
        localStorage.setItem(userStorageKey, JSON.stringify(readIds));
      } catch (e) {
        console.error(e);
      }
    }
  }, [readIds, userStorageKey]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Unread count computation
  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAsRead = (id) => {
    if (!readIds.includes(id)) {
      setReadIds((prev) => [...prev, id]);
    }
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
  };

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setIsOpen(false);
    if (notification.link) {
      navigate(notification.link);
    }
  };

  // Filtered notifications
  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'all') return true;
    return n.type === activeTab;
  });

  // Helper for human-readable time
  const getTimeAgo = (dateStr) => {
    if (!dateStr) return isTamil ? 'சமீபத்தில்' : 'Recently';
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return isTamil ? 'சற்றுமுன்' : 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} ${isTamil ? 'நிமி முன்' : 'min ago'}`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${isTamil ? 'மணி முன்' : 'h ago'}`;
    const days = Math.floor(hours / 24);
    return `${days} ${isTamil ? 'நாள் முன்' : 'd ago'}`;
  };

  // Icon helper based on type/subtype
  const getIcon = (item) => {
    if (item.type === 'scheme') {
      return <Sparkles size={16} color="#6366f1" />;
    }
    if (item.type === 'application') {
      if (item.subType === 'APPROVED' || item.subType === 'DISBURSED') {
        return <CheckCircle2 size={16} color="#10b981" />;
      }
      if (item.subType === 'REJECTED') {
        return <XCircle size={16} color="#ef4444" />;
      }
      return <Clock size={16} color="#f59e0b" />;
    }
    if (item.type === 'certificate') {
      if (item.subType === 'CERT_EXPIRED' || item.subType === 'CERT_EXPIRING_SOON') {
        return <AlertTriangle size={16} color="#f97316" />;
      }
      if (item.subType === 'CERT_ACTIVE') {
        return <ShieldCheck size={16} color="#10b981" />;
      }
      return <FileText size={16} color="#3b82f6" />;
    }
    return <Bell size={16} color="var(--text-secondary)" />;
  };

  // Guard: return null if user is not authenticated or currently on an auth page (/login, /register)
  if (!shouldShow) {
    return null;
  }

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
        title={isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
        style={{
          width: '38px',
          height: '38px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isOpen ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255, 255, 255, 0.05)',
          border: isOpen ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
          color: isOpen ? 'var(--accent-primary)' : 'var(--text-primary)',
          cursor: 'pointer',
          position: 'relative',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          if (!isOpen) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
        }}
        onMouseLeave={(e) => {
          if (!isOpen) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
        }}
      >
        <Bell size={18} />

        {/* Pulsing Unread Badge */}
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-3px',
              right: '-3px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '9px',
              background: '#ef4444',
              color: '#ffffff',
              fontSize: '0.65rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 10px rgba(239, 68, 68, 0.7)',
              animation: 'pulseBadge 2s infinite',
              border: '2px solid var(--navbar-bg, #0f172a)',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 12px)',
            right: 0,
            width: '380px',
            maxWidth: '90vw',
            background: 'var(--bg-modal, #ffffff)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-lg), 0 10px 40px rgba(0, 0, 0, 0.15)',
            backdropFilter: 'blur(24px)',
            zIndex: 1000,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '520px',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '1rem 1.15rem 0.75rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-tertiary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={18} color="var(--accent-primary)" />
              <div>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
                </h3>
                {user?.name && (
                  <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', lineHeight: 1, marginTop: '2px' }}>
                    {isTamil ? `${user.name.split(' ')[0]} க்கான தனிப்பயன்` : `Tailored for ${user.name.split(' ')[0]}`}
                  </div>
                )}
              </div>
              {unreadCount > 0 && (
                <span
                  style={{
                    background: 'rgba(99, 102, 241, 0.15)',
                    color: 'var(--accent-primary)',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    marginLeft: '0.25rem',
                  }}
                >
                  {unreadCount} {isTamil ? 'புதியவை' : 'New'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  title={isTamil ? 'அனைத்தையும் வாசித்ததாகக் குறி' : 'Mark all as read'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '0.25rem 0.4rem',
                    borderRadius: '6px',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                >
                  <CheckCheck size={14} />
                  <span>{isTamil ? 'அனைத்தும் சரி' : 'Mark read'}</span>
                </button>
              )}
              <button
                onClick={fetchNotifications}
                title={isTamil ? 'புதுப்பி' : 'Refresh'}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <RefreshCw size={13} className={loading ? 'spin' : ''} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '0.2rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div
            style={{
              display: 'flex',
              gap: '0.35rem',
              padding: '0.5rem 1rem',
              borderBottom: '1px solid var(--border-color)',
              background: 'var(--bg-tertiary)',
              overflowX: 'auto',
            }}
          >
            {[
              { id: 'all', label: isTamil ? 'அனைத்தும்' : 'All', count: notifications.length },
              {
                id: 'scheme',
                label: isTamil ? 'திட்டங்கள்' : 'Schemes',
                count: notifications.filter((n) => n.type === 'scheme').length,
              },
              {
                id: 'application',
                label: isTamil ? 'விண்ணப்பங்கள்' : 'Applications',
                count: notifications.filter((n) => n.type === 'application').length,
              },
              {
                id: 'certificate',
                label: isTamil ? 'சான்றிதழ்' : 'Income Cert',
                count: notifications.filter((n) => n.type === 'certificate').length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '0.3rem 0.65rem',
                  borderRadius: '20px',
                  fontSize: '0.72rem',
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  border: activeTab === tab.id ? '1px solid var(--accent-primary)' : '1px solid transparent',
                  background: activeTab === tab.id ? 'rgba(234, 88, 12, 0.16)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    style={{
                      fontSize: '0.62rem',
                      opacity: 0.9,
                      background: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                      color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
                      padding: '0.05rem 0.35rem',
                      borderRadius: '10px',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div
            style={{
              overflowY: 'auto',
              flex: 1,
              padding: '0.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
            }}
          >
            {loading && notifications.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <RefreshCw size={20} className="spin" style={{ marginBottom: '0.5rem' }} />
                <div>{isTamil ? 'ஏற்றுகிறது...' : 'Loading notifications...'}</div>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <CheckCircle2 size={32} color="var(--text-muted)" style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                  {isTamil ? 'புதிய அறிவிப்புகள் இல்லை' : 'No notifications in this tab'}
                </div>
                <div style={{ fontSize: '0.74rem', marginTop: '0.25rem' }}>
                  {isTamil ? 'எல்லாம் புதுப்பிக்கப்பட்டுள்ளது!' : 'You are completely up to date!'}
                </div>
              </div>
            ) : (
              filteredNotifications.map((item) => {
                const isRead = readIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '12px',
                      background: isRead ? 'var(--bg-secondary)' : 'rgba(234, 88, 12, 0.08)',
                      border: isRead ? '1px solid var(--border-color)' : '1px solid rgba(234, 88, 12, 0.3)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = isRead
                        ? 'var(--bg-tertiary)'
                        : 'rgba(234, 88, 12, 0.14)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = isRead
                        ? 'var(--bg-secondary)'
                        : 'rgba(234, 88, 12, 0.08)';
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-start' }}>
                      {/* Icon Circle */}
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '10px',
                          background:
                            item.severity === 'success'
                              ? 'rgba(16, 185, 129, 0.15)'
                              : item.severity === 'danger'
                              ? 'rgba(239, 68, 68, 0.15)'
                              : item.severity === 'warning'
                              ? 'rgba(245, 158, 11, 0.15)'
                              : 'rgba(99, 102, 241, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        {getIcon(item)}
                      </div>

                      {/* Content */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.2rem' }}>
                          <div
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: isRead ? 600 : 700,
                              color: 'var(--text-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isTamil && item.titleTa ? item.titleTa : item.title}
                          </div>

                          {/* Unread indicator dot */}
                          {!isRead && (
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                background: 'var(--accent-primary)',
                                flexShrink: 0,
                              }}
                            />
                          )}
                        </div>

                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.74rem',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.35,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {isTamil && item.messageTa ? item.messageTa : item.message}
                        </p>

                        {/* Footer Badges & Time */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: '0.4rem',
                            fontSize: '0.67rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            {item.badge && (
                              <span
                                style={{
                                  fontSize: '0.62rem',
                                  fontWeight: 700,
                                  padding: '0.08rem 0.4rem',
                                  borderRadius: '6px',
                                  background:
                                    item.severity === 'success'
                                      ? 'rgba(16, 185, 129, 0.2)'
                                      : item.severity === 'danger'
                                      ? 'rgba(239, 68, 68, 0.2)'
                                      : item.severity === 'warning'
                                      ? 'rgba(245, 158, 11, 0.2)'
                                      : 'rgba(99, 102, 241, 0.2)',
                                  color:
                                    item.severity === 'success'
                                      ? '#34d399'
                                      : item.severity === 'danger'
                                      ? '#f87171'
                                      : item.severity === 'warning'
                                      ? '#fbbf24'
                                      : '#818cf8',
                                }}
                              >
                                {item.badge}
                              </span>
                            )}
                            <span>{getTimeAgo(item.timestamp)}</span>
                          </div>

                          <span
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.15rem',
                              color: 'var(--accent-primary)',
                              fontWeight: 600,
                            }}
                          >
                            <span>{isTamil ? 'திறக்க' : 'View'}</span>
                            <ChevronRight size={12} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Footer Links */}
          <div
            style={{
              padding: '0.65rem 1rem',
              borderTop: '1px solid var(--border-color)',
              background: 'rgba(0, 0, 0, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.74rem',
            }}
          >
            <button
              onClick={() => {
                setIsOpen(false);
                navigate(user?.role === 'admin' ? '/admin?tab=schemes' : '/schemes');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              <Sparkles size={12} /> {user?.role === 'admin' ? (isTamil ? 'திட்டங்கள் மேலாண்மை' : 'Manage Schemes') : (isTamil ? 'அனைத்து திட்டங்கள்' : 'All Schemes')}
            </button>

            {isAuthenticated && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate(user?.role === 'admin' ? '/admin?tab=applications' : '/applications');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                <FileText size={12} /> {user?.role === 'admin' ? (isTamil ? 'விண்ணப்ப பணிப்பாய்வு' : 'Review Applications') : (isTamil ? 'விண்ணப்பங்கள்' : 'My Applications')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
