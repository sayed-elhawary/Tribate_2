// src/components/NotificationBell.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://192.168.1.172:5000/api';

const NotificationBell = ({ onNotificationClick }) => {
  const { getToken } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 640);

  const notificationSound = useRef(null);
  const lastNotificationCount = useRef(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    notificationSound.current = new Audio('/new_massege_tone.mp3');
    notificationSound.current.load();
  }, []);

  const playSound = () => {
    notificationSound.current?.play().catch(() => {});
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ── منع scroll الصفحة لما الـ bottom sheet مفتوح ──
  useEffect(() => {
    if (isMobile && isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobile, isOpen]);

  const fetchNotifications = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data || []);
        const newUnreadCount = data.unreadCount || 0;
        if (newUnreadCount > lastNotificationCount.current) playSound();
        setUnreadCount(newUnreadCount);
        lastNotificationCount.current = newUnreadCount;
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  }, [getToken]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = async (notificationId) => {
    const token = getToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/mark-read/${notificationId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev =>
        prev.map(n => n._id === notificationId ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    const token = getToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  // إغلاق عند الضغط خارج القائمة (desktop فقط)
  useEffect(() => {
    if (isMobile) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobile]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'new_trip':     return '📦';
      case 'trip_reviewed': return '✅';
      case 'system':       return '⚙️';
      case 'alert':        return '⚠️';
      default:             return '🔔';
    }
  };

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return `منذ ${seconds} ثانية`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  // ─────────────────────────────────────────────
  //  المحتوى الداخلي مشترك بين desktop و mobile
  // ─────────────────────────────────────────────
  const NotificationContent = () => (
    <>
      {/* Handle bar - موبايل فقط */}
      {isMobile && (
        <div style={{ padding: '12px 0 4px', display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: '40px', height: '5px',
            backgroundColor: '#64748b', borderRadius: '10px'
          }} />
        </div>
      )}

      {/* Header */}
      <div style={{
        padding: '12px 20px',
        borderBottom: '1px solid #334155',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0,          // ← لا يتضغط
      }}>
        <span style={{ fontSize: '17px', fontWeight: 'bold', color: '#f1f5f9', fontFamily: 'Cairo, sans-serif' }}>
          الإشعارات {unreadCount > 0 && `(${unreadCount})`}
        </span>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              style={{
                background: 'none', border: 'none', color: '#60a5fa',
                fontSize: '13px', fontWeight: '600', cursor: 'pointer',
                fontFamily: 'Cairo, sans-serif'
              }}
            >
              تحديد الكل كمقروء
            </button>
          )}
          {/* زرار إغلاق على الموبايل */}
          {isMobile && (
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: '#2d3a4e', border: 'none', color: '#94a3b8',
                borderRadius: '50%', width: '30px', height: '30px',
                cursor: 'pointer', fontSize: '14px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >✕</button>
          )}
        </div>
      </div>

      {/* القائمة القابلة للتمرير */}
      <div style={{
        overflowY: 'auto',
        flex: 1,                // ← يأخذ كل المساحة المتبقية
        WebkitOverflowScrolling: 'touch',   // ← scroll سلس على iOS
        paddingBottom: isMobile ? '24px' : '0',
      }}>
        {notifications.length === 0 ? (
          <div style={{
            padding: '60px 20px', textAlign: 'center',
            color: '#64748b', fontFamily: 'Cairo, sans-serif'
          }}>
            📭 لا توجد إشعارات حالياً
          </div>
        ) : notifications.map(notif => (
          <div
            key={notif._id}
            onClick={() => {
              if (!notif.isRead) markAsRead(notif._id);
              if (onNotificationClick) onNotificationClick(notif);
              setIsOpen(false);
            }}
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #2d3a4e',
              backgroundColor: notif.isRead ? 'transparent' : '#2d3a4e',
              cursor: 'pointer',
              transition: 'background 0.15s',
              direction: 'rtl',
            }}
          >
            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '22px', flexShrink: 0 }}>
                {getNotificationIcon(notif.type)}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontWeight: '700', color: '#f1f5f9', marginBottom: '4px',
                  fontSize: '14px', fontFamily: 'Cairo, sans-serif'
                }}>
                  {notif.title}
                </div>
                <div style={{
                  fontSize: '13px', color: '#94a3b8',
                  lineHeight: '1.55', fontFamily: 'Cairo, sans-serif',
                  wordBreak: 'break-word'
                }}>
                  {notif.message}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', fontFamily: 'Cairo, sans-serif' }}>
                  {getTimeAgo(notif.createdAt)}
                </div>
              </div>
              {!notif.isRead && (
                <div style={{
                  width: '8px', height: '8px', borderRadius: '50%',
                  background: '#6366f1', flexShrink: 0, marginTop: '6px'
                }} />
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>

      {/* زرار الجرس */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: 'none', border: 'none', fontSize: '26px',
          cursor: 'pointer', padding: '8px', borderRadius: '50%',
          position: 'relative',
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-4px', right: '-4px',
            background: '#ef4444', color: 'white',
            borderRadius: '50%', padding: '1px 6px',
            fontSize: '10px', fontWeight: 'bold',
            minWidth: '16px', textAlign: 'center',
            border: '2px solid #111827'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {/* ── MOBILE: Overlay + Bottom Sheet ── */}
      {isMobile && isOpen && (
        <>
          {/* خلفية معتمة تغلق الـ sheet لما تضغط عليها */}
          <div
            onClick={() => setIsOpen(false)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.55)',
              zIndex: 9999,
            }}
          />
          {/* Bottom Sheet */}
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              // ── الحل الأساسي: نحدد ارتفاع ثابت بـ dvh أو vh ──
              height: '75dvh',          // dvh يحسب المساحة الفعلية على الموبايل
              maxHeight: '75vh',        // fallback للمتصفحات القديمة
              display: 'flex',
              flexDirection: 'column',  // header ثابت + محتوى قابل للتمرير
              backgroundColor: '#1e2937',
              borderRadius: '20px 20px 0 0',
              boxShadow: '0 -8px 30px rgba(0,0,0,0.5)',
              zIndex: 10000,
              overflow: 'hidden',       // المحتوى الداخلي هو اللي يعمل scroll
            }}
          >
            <NotificationContent />
          </div>
        </>
      )}

      {/* ── DESKTOP: Dropdown عادي ── */}
      {!isMobile && isOpen && (
        <div
          ref={dropdownRef}
          style={{
            position: 'absolute',
            top: '55px',
            right: 0,
            width: '380px',
            maxHeight: '520px',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#1e2937',
            borderRadius: '16px',
            boxShadow: '0 10px 30px -5px rgba(0,0,0,0.5)',
            zIndex: 10000,
            overflow: 'hidden',
            border: '1px solid #2d3a4e',
          }}
        >
          <NotificationContent />
        </div>
      )}
    </div>
  );
};

export default NotificationBell;