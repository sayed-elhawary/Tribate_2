import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import logo from './logo.png';

const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://192.168.1.172:5000/api';

// ==================== EDIT MODAL COMPONENT ====================
const EditModal = ({ isOpen, onClose, title, children, onSave, loading }) => {
  if (!isOpen) return null;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const styles = {
    overlay: {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 2000, backdropFilter: 'blur(4px)', padding: '16px',
    },
    modal: {
      background: '#ffffff',
      border: '1px solid #E9EDF2',
      borderRadius: '16px', padding: 'clamp(20px, 4vw, 32px)',
      width: '100%', maxWidth: '600px',
      maxHeight: '90vh', overflowY: 'auto',
      boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
      fontFamily: 'Tajawal, sans-serif', direction: 'rtl',
      animation: 'modalIn 0.2s ease',
    },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px'
    },
    title: {
      margin: 0, fontSize: 'clamp(1rem, 3vw, 1.3rem)',
      fontWeight: '700', color: '#1E2A3A'
    },
    closeBtn: {
      background: '#F1F5F9', border: 'none', borderRadius: '8px',
      width: '36px', height: '36px', cursor: 'pointer', fontSize: '16px',
      color: '#6B7A8A', display: 'flex', alignItems: 'center',
      justifyContent: 'center', flexShrink: 0
    },
    cancelBtn: {
      padding: '10px 24px', background: '#F1F5F9',
      color: '#6B7A8A', border: 'none', borderRadius: '10px',
      cursor: 'pointer', fontFamily: 'Tajawal, sans-serif', fontSize: '0.95rem', fontWeight: '600'
    },
    saveBtn: {
      padding: '10px 28px', background: loading ? '#4A7C6Faa' : '#4A7C6F',
      color: 'white', border: 'none', borderRadius: '10px',
      cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'Tajawal, sans-serif',
      fontSize: '0.95rem', fontWeight: '700', transition: 'all 0.2s',
      boxShadow: '0 2px 8px rgba(74,124,111,0.3)'
    }
  };

  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(-10px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>{title}</h3>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>{children}</div>
        <div style={{ display: 'flex', gap: '12px', marginTop: '28px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button onClick={onClose} style={styles.cancelBtn}>إلغاء</button>
          <button onClick={onSave} disabled={loading} style={styles.saveBtn}>
            {loading ? '⏳ جاري الحفظ...' : '💾 حفظ التعديلات'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== CONFIRM DIALOG ====================
const ConfirmDialog = ({ isOpen, onClose, onConfirm, message, loading }) => {
  if (!isOpen) return null;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const styles = {
    overlay: {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 2100, backdropFilter: 'blur(4px)', padding: '16px'
    },
    modal: {
      background: '#ffffff', border: '1px solid #E9EDF2',
      borderRadius: '16px', padding: 'clamp(20px, 4vw, 32px)',
      maxWidth: '420px', width: '100%',
      fontFamily: 'Tajawal, sans-serif', direction: 'rtl',
      boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
    },
    cancelBtn: {
      padding: '10px 24px', background: '#F1F5F9',
      color: '#6B7A8A', border: 'none', borderRadius: '10px',
      cursor: 'pointer', fontFamily: 'Tajawal, sans-serif', fontWeight: '600'
    },
    confirmBtn: {
      padding: '10px 28px', background: '#E53E3E', color: 'white',
      border: 'none', borderRadius: '10px', cursor: loading ? 'not-allowed' : 'pointer',
      fontFamily: 'Tajawal, sans-serif', fontWeight: '700', opacity: loading ? 0.7 : 1
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>⚠️</div>
          <p style={{ margin: 0, fontSize: 'clamp(0.9rem, 2.5vw, 1.05rem)', color: '#4A5B6E', lineHeight: '1.6' }}>
            {message}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={onClose} style={styles.cancelBtn}>إلغاء</button>
          <button onClick={onConfirm} disabled={loading} style={styles.confirmBtn}>
            {loading ? '⏳ جاري الحذف...' : '🗑️ تأكيد الحذف'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== REVIEW NOTES DIALOG ====================
const ReviewDialog = ({ isOpen, onClose, onConfirm, loading }) => {
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => { onConfirm(notes); setNotes(''); };
  const handleClose   = () => { setNotes(''); onClose(); };

  const styles = {
    overlay: {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 2200, backdropFilter: 'blur(4px)', padding: '16px'
    },
    modal: {
      background: '#ffffff', border: '1px solid #E9EDF2',
      borderRadius: '16px', padding: 'clamp(20px, 4vw, 32px)',
      maxWidth: '440px', width: '100%',
      fontFamily: 'Tajawal, sans-serif', direction: 'rtl',
      boxShadow: '0 20px 40px rgba(0,0,0,0.1)', animation: 'modalIn 0.2s ease',
    },
    cancelBtn: {
      padding: '10px 24px', background: '#F1F5F9',
      color: '#6B7A8A', border: 'none', borderRadius: '10px',
      cursor: 'pointer', fontFamily: 'Tajawal, sans-serif', fontWeight: '600'
    },
    confirmBtn: {
      padding: '10px 28px', background: loading ? '#10B981aa' : '#10B981',
      color: 'white', border: 'none', borderRadius: '10px',
      cursor: loading ? 'not-allowed' : 'pointer',
      fontFamily: 'Tajawal, sans-serif', fontWeight: '700',
      boxShadow: '0 2px 8px rgba(16,185,129,0.3)'
    },
    textarea: {
      width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: '10px',
      border: '1px solid #E2E8F0', background: '#F8FAFC',
      color: '#1E2A3A', fontFamily: 'Tajawal, sans-serif', fontSize: '0.9rem',
      resize: 'vertical', outline: 'none'
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <span style={{ fontSize: '1.8rem' }}>✅</span>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#1E2A3A' }}>
            تأكيد المراجعة
          </h3>
        </div>
        <p style={{ color: '#6B7A8A', fontSize: '0.9rem', marginBottom: '16px', lineHeight: '1.6' }}>
          أدخل ملاحظات المراجعة (اختياري):
        </p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="ملاحظات المراجعة..."
          rows={3}
          style={styles.textarea}
        />
        <div style={{ display: 'flex', gap: '12px', marginTop: '20px', justifyContent: 'flex-end' }}>
          <button onClick={handleClose} style={styles.cancelBtn}>إلغاء</button>
          <button onClick={handleConfirm} disabled={loading} style={styles.confirmBtn}>
            {loading ? '⏳ جاري التسجيل...' : '✅ تأكيد المراجعة'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== NOTIFICATION PANEL ====================
const NotificationPanel = ({ isOpen, onClose, notifications, unreadCount, onMarkRead, onMarkAllRead, isMobile, onNotificationClick }) => {
  const getIcon = (type) => {
    const icons = { new_trip: '📦', trip_reviewed: '✅', trip_deleted: '🗑️', system: '⚙️', alert: '⚠️' };
    return icons[type] || '🔔';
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

  const s = {
    cardBg: '#ffffff', borderColor: '#E9EDF2',
    textMain: '#1E2A3A', textSub: '#6B7A8A',
    unreadBg: '#EEF5F3', readBg: '#ffffff',
  };

  const handleNotifClick = (notif) => {
    if (onMarkRead) onMarkRead(notif._id, notif.isRead);
    if (onNotificationClick) onNotificationClick(notif);
    setTimeout(() => onClose(), 150);
  };

  const ContentBody = () => (
    <>
      {isMobile && (
        <div style={{ padding: '14px 0 6px', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
          <div style={{ width: '44px', height: '5px', backgroundColor: '#E2E8F0', borderRadius: '10px' }} />
        </div>
      )}
      <div style={{
        padding: '16px 20px', borderBottom: `1px solid ${s.borderColor}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0,
        background: '#F8FAFC',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#EEF5F3', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', border: '1px solid #E2E8F0' }}>🔔</div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: s.textMain, fontFamily: 'Tajawal, sans-serif', lineHeight: '1.2' }}>الإشعارات</div>
            {unreadCount > 0 && <div style={{ fontSize: '11px', color: '#4A7C6F', fontFamily: 'Tajawal, sans-serif', fontWeight: '600' }}>{unreadCount} غير مقروء</div>}
          </div>
          {unreadCount > 0 && (
            <span style={{ background: '#E53E3E', color: 'white', borderRadius: '20px', padding: '2px 9px', fontSize: '11px', fontWeight: '800', minWidth: '22px', textAlign: 'center' }}>
              {unreadCount}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {unreadCount > 0 && (
            <button onClick={onMarkAllRead} style={{ background: '#EEF5F3', border: '1px solid #E2E8F0', color: '#4A7C6F', fontSize: '11px', fontWeight: '700', cursor: 'pointer', fontFamily: 'Tajawal, sans-serif', whiteSpace: 'nowrap', padding: '5px 10px', borderRadius: '7px' }}>✓ تحديد الكل</button>
          )}
          <button onClick={onClose} style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', color: s.textSub, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: isMobile ? '28px' : '0' }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '50px 20px', textAlign: 'center', color: s.textSub, fontFamily: 'Tajawal, sans-serif' }}>
            <div style={{ fontSize: '3rem', marginBottom: '12px', opacity: 0.5 }}>📭</div>
            <div style={{ fontSize: '13px', fontWeight: '600' }}>لا توجد إشعارات حالياً</div>
          </div>
        ) : notifications.map((notif) => (
          <div key={notif._id} onClick={() => handleNotifClick(notif)}
            style={{ padding: '14px 18px', borderBottom: `1px solid ${s.borderColor}`, backgroundColor: notif.isRead ? s.readBg : s.unreadBg, cursor: 'pointer', transition: 'background 0.15s', direction: 'rtl', position: 'relative' }}>
            {!notif.isRead && <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '3px', background: '#4A7C6F', borderRadius: '0 8px 8px 0' }} />}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0, background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '17px', border: '1px solid #E2E8F0' }}>{getIcon(notif.type)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: '700', color: s.textMain, marginBottom: '3px', fontSize: '12.5px', fontFamily: 'Tajawal, sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{notif.title}</div>
                <div style={{ fontSize: '11.5px', color: s.textSub, lineHeight: '1.6', fontFamily: 'Tajawal, sans-serif' }}>{notif.message}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '10.5px', color: '#8A99AA', fontFamily: 'Tajawal, sans-serif' }}>🕐 {getTimeAgo(notif.createdAt)}</span>
                  {notif.tripId && <span style={{ fontSize: '10.5px', color: '#4A7C6F', fontWeight: '700', fontFamily: 'Tajawal, sans-serif', background: '#EEF5F3', padding: '2px 7px', borderRadius: '20px', border: '1px solid #E2E8F0' }}>📌 انتقل للتربة</span>}
                </div>
              </div>
              {!notif.isRead && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4A7C6F', flexShrink: 0, marginTop: '6px' }} />}
            </div>
          </div>
        ))}
      </div>

      {notifications.length > 0 && (
        <div style={{ padding: '10px 18px', borderTop: `1px solid ${s.borderColor}`, background: '#F8FAFC', flexShrink: 0, display: 'flex', justifyContent: 'center' }}>
          <span style={{ fontSize: '11px', color: s.textSub, fontFamily: 'Tajawal, sans-serif' }}>{notifications.length} إشعار إجمالاً</span>
        </div>
      )}
    </>
  );

  if (!isOpen) return null;

  if (isMobile) {
    return (
      <>
        <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 3000 }} />
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: '78dvh', maxHeight: '78vh', display: 'flex', flexDirection: 'column', background: s.cardBg, borderRadius: '22px 22px 0 0', boxShadow: '0 -8px 40px rgba(0,0,0,0.15)', zIndex: 3001, overflow: 'hidden', border: '1px solid #E9EDF2', borderBottom: 'none' }}>
          <ContentBody />
        </div>
      </>
    );
  }

  return (
    <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', top: '54px', right: 0, width: '420px', maxHeight: '560px', display: 'flex', flexDirection: 'column', background: s.cardBg, borderRadius: '16px', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', zIndex: 3000, overflow: 'hidden', border: '1px solid #E9EDF2', animation: 'notifPanelIn 0.18s ease' }}>
      <ContentBody />
    </div>
  );
};

// ==================== PRINT REPORT FUNCTION ====================
const printTripReport = ({ filteredTrips, stations, mixers, employees, filters, getStationName, getMixerNameByTrip, getEmployeeName }) => {
  const now       = new Date();
  const printDate = now.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const printTime = now.toLocaleTimeString('ar-EG');
  const totalMeters   = filteredTrips.reduce((sum, t) => sum + (parseFloat(t.loadMeters) || 0), 0).toFixed(2);
  const reviewedCount = filteredTrips.filter(t => t.status === 'reviewed').length;
  const pendingCount  = filteredTrips.length - reviewedCount;

  let filterDesc = [];
  if (filters.dateFrom)    filterDesc.push(`من: ${filters.dateFrom}`);
  if (filters.dateTo)      filterDesc.push(`إلى: ${filters.dateTo}`);
  if (filters.stationId) {
    const st = stations.find(s => String(s._id || s.id) === String(filters.stationId));
    if (st) filterDesc.push(`المحطة: ${st.name}`);
  }
  if (filters.mixerId) {
    const mx = mixers.find(m => String(m._id) === String(filters.mixerId));
    if (mx) filterDesc.push(`العربية: ${mx.code}${mx.name ? ' - ' + mx.name : ''}`);
  }
  if (filters.mixerCode)   filterDesc.push(`كود العربية: ${filters.mixerCode}`);
  if (filters.driverCode)  filterDesc.push(`كود السائق: ${filters.driverCode}`);

  const rows = filteredTrips.map((trip, index) => {
    const isReviewed   = trip.status === 'reviewed';
    const reviewerName = trip.reviewedByName || trip.reviewedBy?.name || '';
    return `
      <tr>
        <td class="num">${index + 1}</td>
        <td><strong>${getStationName(trip.stationId)}</strong></td>
        <td class="accent">${getMixerNameByTrip(trip)}</td>
        <td>${getEmployeeName(trip.employeeCode)}</td>
        <td>
          <strong>${trip.driverCode || '—'}</strong>
          ${trip.driverName ? `<br/><span class="small">${trip.driverName}</span>` : ''}
        </td>
        <td class="meters">${trip.loadMeters} <span class="unit">م³</span></td>
        <td>${trip.pourLocation || '—'}</td>
        <td class="date-cell">${trip.createdAt ? new Date(trip.createdAt).toLocaleString('ar-EG') : '—'}</td>
        <td>
          ${isReviewed
            ? `<span class="badge badge-green">✓ تمت بواسطة: ${reviewerName || 'المراجع'}</span>`
            : `<span class="badge badge-amber">⏳ قيد المراجعة</span>`
          }
        </td>
      </tr>
    `;
  }).join('');

  const html = `
    <!DOCTYPE html><html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8"/>
      <title>تقرير حركة التربات — NileMix</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;600;700;800;900&display=swap');
        :root { --navy:#1E2A3A;--navy-mid:#2D3A4E;--teal:#4A7C6F;--green:#10B981;--amber:#F59E0B;--gray-50:#F8FAFC;--gray-100:#F1F5F9;--gray-200:#E2E8F0;--gray-400:#8A99AA;--gray-600:#4A5B6E;--gray-900:#1E2A3A; }
        *{margin:0;padding:0;box-sizing:border-box;}
        @page{size:A4 portrait;margin:12mm 10mm 14mm 10mm;}
        body{font-family:'Tajawal','Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;background:#fff;color:var(--gray-900);font-size:11px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
        .report-header{display:flex;justify-content:space-between;align-items:stretch;background:linear-gradient(135deg,var(--navy) 0%,var(--navy-mid) 50%,var(--teal) 100%);border-radius:10px;padding:18px 22px;margin-bottom:14px;color:white;position:relative;overflow:hidden;}
        .header-brand{display:flex;align-items:center;gap:14px;z-index:1;}
        .logo-circle{width:54px;height:54px;border-radius:12px;background:rgba(255,255,255,0.15);border:2px solid rgba(255,255,255,0.3);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;}
        .logo-circle img{width:100%;height:100%;object-fit:contain;}
        .brand-text .company{font-size:20px;font-weight:900;}
        .brand-text .slogan{font-size:11px;opacity:0.75;}
        .header-center{text-align:center;z-index:1;}
        .header-center .report-title{font-size:22px;font-weight:900;}
        .header-meta{text-align:left;z-index:1;font-size:10.5px;}
        .summary-strip{display:flex;gap:8px;margin-bottom:12px;}
        .stat-card{flex:1;background:var(--gray-50);border:1.5px solid var(--gray-200);border-radius:8px;padding:10px 14px;display:flex;align-items:center;gap:10px;position:relative;overflow:hidden;}
        .stat-card::before{content:'';position:absolute;top:0;right:0;width:4px;height:100%;border-radius:0 8px 8px 0;}
        .stat-card.blue::before{background:var(--teal);}
        .stat-card.green::before{background:var(--green);}
        .stat-card.amber::before{background:var(--amber);}
        .stat-icon{font-size:22px;}
        .stat-label{font-size:9.5px;color:var(--gray-600);font-weight:600;}
        .stat-value{font-size:20px;font-weight:900;line-height:1;color:var(--teal);}
        .filter-bar{background:#EEF5F3;border:1px solid #E2E8F0;border-radius:7px;padding:7px 14px;margin-bottom:12px;font-size:10.5px;color:var(--teal);font-weight:600;}
        .table-wrapper{border-radius:8px;overflow:hidden;border:1.5px solid var(--gray-200);margin-bottom:16px;}
        table{width:100%;border-collapse:collapse;font-size:10.5px;}
        thead tr{background:linear-gradient(90deg,var(--navy) 0%,var(--navy-mid) 100%);}
        thead th{padding:10px;text-align:right;color:white;font-weight:800;}
        tbody tr{border-bottom:1px solid var(--gray-200);}
        tbody tr:nth-child(even){background:var(--gray-50);}
        tbody td{padding:8px 10px;color:var(--gray-600);}
        td.num{color:var(--gray-400);font-weight:700;text-align:center;}
        td.accent{color:var(--teal);font-weight:700;}
        td.meters{color:var(--green);font-weight:800;}
        .badge{display:inline-block;padding:3px 8px;border-radius:20px;font-size:9.5px;font-weight:700;}
        .badge-green{background:#ECFDF5;color:var(--green);border:1px solid #86EFAC;}
        .badge-amber{background:#FFFBEB;color:var(--amber);border:1px solid #FDE68A;}
        .signatures{display:flex;justify-content:space-around;gap:20px;margin-top:20px;padding-top:16px;border-top:2px solid var(--gray-200);}
        .sig-box{flex:1;text-align:center;}
        .sig-line{border-bottom:1.5px solid var(--gray-600);margin:36px auto 8px;width:80%;}
        .sig-name{font-size:10.5px;font-weight:800;color:var(--gray-900);}
        .sig-title{font-size:9.5px;color:var(--gray-400);}
        .report-footer{margin-top:14px;display:flex;justify-content:space-between;font-size:9px;color:var(--gray-400);padding-top:10px;border-top:1px solid var(--gray-200);}
        .watermark{position:fixed;bottom:40mm;left:50%;transform:translateX(-50%) rotate(-35deg);font-size:72px;font-weight:900;color:rgba(30,58,95,0.04);white-space:nowrap;pointer-events:none;z-index:-1;}
      </style>
    </head>
    <body>
      <div class="watermark">NILEMIX</div>
      <div class="report-header">
        <div class="header-brand">
          <div class="logo-circle"><img src="${window.location.origin}/logo.png" alt="Logo" onerror="this.parentElement.innerHTML='<span style=\\'font-size:26px;font-weight:900;color:white;\\'>N</span>'" /></div>
          <div class="brand-text"><div class="company">NileMix</div><div class="slogan">إدارة العلاقات العامة</div></div>
        </div>
        <div class="header-center"><div class="report-title">📦 تقرير حركة التربات</div></div>
        <div class="header-meta"><div>📅 ${printDate}</div><div>⏰ ${printTime}</div><div>📄 ${filteredTrips.length} تربة</div></div>
      </div>
      <div class="summary-strip">
        <div class="stat-card blue"><div class="stat-icon">📦</div><div><span class="stat-label">إجمالي التربات</span><div class="stat-value">${filteredTrips.length}</div></div></div>
        <div class="stat-card green"><div class="stat-icon">⚖️</div><div><span class="stat-label">إجمالي الكمية</span><div class="stat-value">${totalMeters} م³</div></div></div>
        <div class="stat-card blue"><div class="stat-icon">✅</div><div><span class="stat-label">تمت مراجعتها</span><div class="stat-value">${reviewedCount}</div></div></div>
        <div class="stat-card amber"><div class="stat-icon">⏳</div><div><span class="stat-label">قيد المراجعة</span><div class="stat-value">${pendingCount}</div></div></div>
      </div>
      ${filterDesc.length > 0 ? `<div class="filter-bar">🔍 <strong>الفلاتر المطبقة:</strong> ${filterDesc.join(' &nbsp;|&nbsp; ')}</div>` : ''}
      <div class="table-wrapper">
        <table>
          <thead><tr><th>#</th><th>المحطة</th><th>العربية</th><th>الموظف</th><th>السائق</th><th>الكمية</th><th>موقع الصبة</th><th>التاريخ</th><th>الحالة</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="9" style="text-align:center;padding:30px;">لا توجد بيانات</td></tr>`}</tbody>
        </table>
      </div>
      <div class="signatures">
        <div class="sig-box"><div class="sig-line"></div><div class="sig-name">مدير العلاقات العامة</div><div class="sig-title">التوقيع والختم</div></div>
        <div class="sig-box"><div class="sig-line"></div><div class="sig-name">مشرف GPS</div><div class="sig-title">التوقيع والختم</div></div>
        <div class="sig-box"><div class="sig-line"></div><div class="sig-name">المدير العام</div><div class="sig-title">التوقيع والختم</div></div>
      </div>
      <div class="report-footer"><div>NileMix — إدارة العلاقات العامة</div><div>تقرير آلي بتاريخ ${printDate}</div></div>
      <script>window.onload=function(){setTimeout(function(){window.print();},300);};</script>
    </body></html>
  `;

  const win = window.open('', '_blank', 'width=900,height=750');
  if (win) { win.document.write(html); win.document.close(); }
};

// ==================== MAIN COMPONENT ====================
const TribMovement = () => {
  const { user, userRole, logout, getToken } = useAuth();
  const navigate = useNavigate();
  const fileInputRef      = useRef(null);
  const cameraInputRef    = useRef(null);
  const audioRef          = useRef(null);
  const notifContainerRef = useRef(null);
  const tripsTableRef     = useRef(null);
  const pendingScrollTripId = useRef(null);

  const tripsPollingRef      = useRef(null);
  const lastTripCountRef     = useRef(0);
  const lastTripIdsRef       = useRef(new Set());
  const isFirstLoadRef       = useRef(true);

  const [activeTab, setActiveTab]           = useState('trips');
  const [imagePreview, setImagePreview]     = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [modalImage, setModalImage]         = useState(null);
  const [isMobile, setIsMobile]             = useState(window.innerWidth <= 768);
  const [highlightedTripId, setHighlightedTripId] = useState(null);
  const [newTripFlash, setNewTripFlash]     = useState(false);

  const [stations,  setStations]  = useState([]);
  const [mixers,    setMixers]    = useState([]);
  const [employees, setEmployees] = useState([]);
  const [trips,     setTrips]     = useState([]);

  // ── الفلاتر — أضفنا driverCode ──────────────────────────────────
  const [filters, setFilters] = useState({
    dateFrom: '', dateTo: '', stationId: '', mixerId: '', mixerCode: '',
    driverCode: ''   // ✅ جديد
  });
  const [showFilters, setShowFilters] = useState(false);

  const [notifications,     setNotifications]     = useState([]);
  const [unreadCount,       setUnreadCount]       = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const lastNotificationCountRef = useRef(0);

  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [success,  setSuccess]  = useState(null);

  const [reviewDialog,  setReviewDialog]  = useState({ isOpen: false, tripId: null });
  const [reviewLoading, setReviewLoading] = useState(false);

  const [editStationModal, setEditStationModal] = useState(false);
  const [editingStation,   setEditingStation]   = useState(null);
  const [editStationName,  setEditStationName]  = useState('');

  const [editMixerModal, setEditMixerModal] = useState(false);
  const [editingMixer,   setEditingMixer]   = useState(null);
  const [editMixerData,  setEditMixerData]  = useState({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' });

  const [editEmployeeModal, setEditEmployeeModal] = useState(false);
  const [editingEmployee,   setEditingEmployee]   = useState(null);
  const [editEmployeeData,  setEditEmployeeData]  = useState({ name: '', email: '', stationId: '', newPassword: '' });

  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, message: '', onConfirm: null, loading: false });

  const [newStation,  setNewStation]  = useState('');
  const [newMixer,    setNewMixer]    = useState({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' });
  const [newEmployee, setNewEmployee] = useState({ email: '', name: '', password: '', stationId: '', role: 'employee' });
  const [newTrip,     setNewTrip]     = useState({
    stationId: '', mixerId: '', employeeCode: '', driverCode: '',
    driverName: '', loadMeters: '', pourLocation: '', imageData: null
  });
  const [loadingDriverName, setLoadingDriverName] = useState(false);

  // ==================== EFFECTS ====================
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile && showNotifications) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isMobile, showNotifications]);

  useEffect(() => {
    if (isMobile || !showNotifications) return;
    const handleClickOutside = (e) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target))
        setShowNotifications(false);
    };
    const timer = setTimeout(() => { document.addEventListener('click', handleClickOutside); }, 10);
    return () => { clearTimeout(timer); document.removeEventListener('click', handleClickOutside); };
  }, [isMobile, showNotifications]);

  const getAuthToken = useCallback(() => {
    const token = getToken();
    return token || localStorage.getItem('token');
  }, [getToken]);

  useEffect(() => {
    audioRef.current = new Audio('/new_massege_tone.mp3');
    audioRef.current.load();
  }, []);

  const playNotificationSound = () => {
    if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play().catch(() => {}); }
  };

  const isAdmin      = userRole === 'admin';
  const isGPS        = userRole === 'gps';
  const isEmployee   = userRole === 'employee';
  const canManageAll = isAdmin || isGPS;

  const userStationId   = user?.stationId?._id || user?.stationId;
  const userStationName = user?.stationId?.name || user?.stationName;

  useEffect(() => {
    if (user?.email || user?.code)
      setNewTrip(prev => ({ ...prev, employeeCode: user?.email || user?.code || '' }));
  }, [user]);

  const fetchDriverName = useCallback(async (driverCode) => {
    if (!driverCode || driverCode.trim() === '') {
      setNewTrip(prev => ({ ...prev, driverName: '' }));
      return;
    }
    setLoadingDriverName(true);
    const token = getAuthToken();
    try {
      const res  = await fetch(`${API_BASE}/client-data/employees?employeeCode=${encodeURIComponent(driverCode.trim())}`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok && Array.isArray(data) && data.length > 0) {
        const emp = data[0];
        setNewTrip(prev => ({ ...prev, driverName: emp.employeeName || emp.name || '' }));
      } else {
        setNewTrip(prev => ({ ...prev, driverName: '⚠️ كود غير موجود' }));
      }
    } catch {
      setNewTrip(prev => ({ ...prev, driverName: '⚠️ خطأ في الاتصال' }));
    } finally {
      setLoadingDriverName(false);
    }
  }, [getAuthToken]);

  useEffect(() => {
    const delay = setTimeout(() => {
      if (newTrip.driverCode && newTrip.driverCode.trim() !== '')
        fetchDriverName(newTrip.driverCode);
      else
        setNewTrip(prev => ({ ...prev, driverName: '' }));
    }, 500);
    return () => clearTimeout(delay);
  }, [newTrip.driverCode, fetchDriverName]);

  useEffect(() => {
    if (activeTab !== 'trips' || !pendingScrollTripId.current) return;
    const tripId = pendingScrollTripId.current;
    pendingScrollTripId.current = null;
    const attemptScroll = (attempts = 0) => {
      const rowEl = document.getElementById(`trip-row-${tripId}`);
      if (rowEl) {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedTripId(String(tripId));
        setTimeout(() => setHighlightedTripId(null), 4000);
      } else if (attempts < 15) {
        setTimeout(() => attemptScroll(attempts + 1), 100);
      }
    };
    setTimeout(() => attemptScroll(), 150);
  }, [activeTab]);

  const getFilteredMixersByStation = (stationId) => {
    if (!stationId) return [];
    return mixers.filter(m => String(m.stationId) === String(stationId));
  };

  const availableMixers = canManageAll
    ? (newTrip.stationId ? getFilteredMixersByStation(newTrip.stationId) : mixers)
    : (userStationId ? getFilteredMixersByStation(userStationId) : []);

  const getFilteredStations = () => {
    if (canManageAll) return stations;
    if (isEmployee && userStationId)
      return stations.filter(s => String(s._id || s.id) === String(userStationId));
    return [];
  };

  // ── getFilteredTrips — مع فلتر كود السائق ───────────────────────
  const getFilteredTrips = () => {
    let result = canManageAll
      ? trips
      : (isEmployee && userStationId ? trips.filter(t => String(t.stationId) === String(userStationId)) : trips);

    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom); from.setHours(0, 0, 0, 0);
      result = result.filter(t => t.createdAt && new Date(t.createdAt) >= from);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo); to.setHours(23, 59, 59, 999);
      result = result.filter(t => t.createdAt && new Date(t.createdAt) <= to);
    }
    if (filters.stationId)
      result = result.filter(t => String(t.stationId) === String(filters.stationId));
    if (filters.mixerId) {
      const mixer = mixers.find(m => String(m._id) === String(filters.mixerId));
      if (mixer)
        result = result.filter(t => String(t.mixerId) === String(mixer._id) || t.truckCode === mixer.code);
    }
    if (filters.mixerCode && filters.mixerCode.trim() !== '') {
      const sc = filters.mixerCode.trim().toLowerCase();
      result = result.filter(t => {
        const mixer = mixers.find(m => String(m._id) === String(t.mixerId));
        const code  = (mixer?.code || t.truckCode || '').toLowerCase();
        return code.includes(sc);
      });
    }
    // ✅ فلتر كود السائق الجديد
    if (filters.driverCode && filters.driverCode.trim() !== '') {
      const dc = filters.driverCode.trim().toLowerCase();
      result = result.filter(t =>
        (t.driverCode || '').toLowerCase().includes(dc) ||
        (t.driverName || '').toLowerCase().includes(dc)
      );
    }
    return result;
  };

  const filterMixerOptions = filters.stationId
    ? mixers.filter(m => String(m.stationId) === String(filters.stationId))
    : mixers;

  // ✅ أضفنا driverCode للعدّ
  const activeFilterCount = [
    filters.dateFrom, filters.dateTo, filters.stationId,
    filters.mixerId, filters.mixerCode, filters.driverCode
  ].filter(Boolean).length;

  const clearFilters = () => setFilters({
    dateFrom: '', dateTo: '', stationId: '', mixerId: '', mixerCode: '', driverCode: ''
  });

  const filteredStations = getFilteredStations();
  const filteredTrips    = getFilteredTrips();
  const totalMetersUI    = filteredTrips.reduce((sum, t) => sum + (parseFloat(t.loadMeters) || 0), 0).toFixed(2);
  const reviewedCountUI  = filteredTrips.filter(t => t.status === 'reviewed').length;

  const fetchNotifications = useCallback(async () => {
    const token = getAuthToken();
    if (!token || !canManageAll) return;
    try {
      const res  = await fetch(`${API_BASE}/notifications`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data || []);
        const newCount = data.unreadCount || 0;
        if (newCount > lastNotificationCountRef.current) playNotificationSound();
        setUnreadCount(newCount);
        lastNotificationCountRef.current = newCount;
      }
    } catch {}
  }, [getAuthToken, canManageAll]);

  const fetchTripsOnly = useCallback(async (silent = true) => {
    const token = getAuthToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips`, {
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) { logout(); navigate('/'); return; }
      const data = await res.json();

      let newTripsData = [];
      if (data.success && data.data) newTripsData = data.data;
      else if (Array.isArray(data)) newTripsData = data;
      else if (data.data && Array.isArray(data.data)) newTripsData = data.data;

      if (newTripsData.length > 0 || !isFirstLoadRef.current) {
        if (!isFirstLoadRef.current) {
          const currentIds  = new Set(newTripsData.map(t => String(t._id)));
          const previousIds = lastTripIdsRef.current;
          const addedTrips  = newTripsData.filter(t => !previousIds.has(String(t._id)));
          if (addedTrips.length > 0 && silent) {
            playNotificationSound();
            setNewTripFlash(true);
            setTimeout(() => setNewTripFlash(false), 3000);
            const firstNew = addedTrips[0];
            setHighlightedTripId(String(firstNew._id));
            setTimeout(() => setHighlightedTripId(null), 5000);
          }
          lastTripIdsRef.current = currentIds;
        } else {
          lastTripIdsRef.current = new Set(newTripsData.map(t => String(t._id)));
          isFirstLoadRef.current = false;
        }
        setTrips(newTripsData);
        lastTripCountRef.current = newTripsData.length;
      }
    } catch {}
  }, [getAuthToken, logout, navigate]);

  const fetchData = useCallback(async (endpoint, setter, label = '') => {
    const token = getAuthToken();
    if (!token) { setError('الرجاء تسجيل الدخول أولاً'); return false; }
    try {
      const res  = await fetch(`${API_BASE}${endpoint}`, { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` } });
      if (res.status === 401) { setError('انتهت صلاحية الجلسة'); logout(); navigate('/'); return false; }
      const data = await res.json();
      if (res.ok) {
        if (data.success && data.data) setter(data.data);
        else if (Array.isArray(data)) setter(data);
        else if (data.data && Array.isArray(data.data)) setter(data.data);
        else setter([]);
        return true;
      } else { setError(data.message || `فشل تحميل ${label}`); setter([]); return false; }
    } catch (err) { setError(`خطأ في الاتصال: ${err.message}`); setter([]); return false; }
  }, [getAuthToken, logout, navigate]);

  const refreshAll = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      await fetchData('/trib-movement/stations',  setStations,  'المحطات');
      await fetchData('/trib-movement/mixers',    setMixers,    'الخلاطات');
      if (canManageAll) {
        await fetchData('/trib-movement/employees', setEmployees, 'الموظفين');
        await fetchNotifications();
      }
      await fetchTripsOnly(false);
    } catch { setError("حدث خطأ في تحديث البيانات"); }
    finally { setLoading(false); }
  }, [fetchData, canManageAll, fetchNotifications, fetchTripsOnly]);

  useEffect(() => { if (getAuthToken()) refreshAll(); }, [refreshAll, getAuthToken]);

  useEffect(() => {
    if (success) { const t = setTimeout(() => setSuccess(null), 3000); return () => clearTimeout(t); }
    if (error)   { const t = setTimeout(() => setError(null),   5000); return () => clearTimeout(t); }
  }, [success, error]);

  useEffect(() => {
    if (canManageAll) {
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    }
  }, [fetchNotifications, canManageAll]);

  useEffect(() => {
    if (!getAuthToken()) return;
    const startPolling = setTimeout(() => {
      tripsPollingRef.current = setInterval(() => { fetchTripsOnly(true); }, 5000);
    }, 2000);
    return () => {
      clearTimeout(startPolling);
      if (tripsPollingRef.current) { clearInterval(tripsPollingRef.current); tripsPollingRef.current = null; }
    };
  }, [fetchTripsOnly, getAuthToken]);

  const markNotificationAsRead = useCallback(async (notificationId, isAlreadyRead) => {
    const token = getAuthToken();
    if (!token || isAlreadyRead) return;
    setNotifications(prev => prev.map(n => n._id === notificationId ? { ...n, isRead: true } : n));
    setUnreadCount(prev => { const next = Math.max(0, prev - 1); lastNotificationCountRef.current = next; return next; });
    try {
      await fetch(`${API_BASE}/notifications/mark-read/${notificationId}`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (err) { console.error('Failed to mark notification as read:', err); }
  }, [getAuthToken]);

  const markAllNotificationsAsRead = async () => {
    const token = getAuthToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0); lastNotificationCountRef.current = 0;
    } catch {}
  };

  const handleNotificationClick = useCallback((notif) => {
    const tripId = notif.tripId || null;
    if (notif._id && !notif.isRead) markNotificationAsRead(notif._id, notif.isRead);
    if (tripId) pendingScrollTripId.current = String(tripId);
    if (activeTab !== 'trips') {
      setActiveTab('trips');
    } else if (tripId) {
      setTimeout(() => {
        const rowEl = document.getElementById(`trip-row-${tripId}`);
        if (rowEl) { rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); setHighlightedTripId(String(tripId)); setTimeout(() => setHighlightedTripId(null), 4000); }
        pendingScrollTripId.current = null;
      }, 50);
    }
  }, [activeTab, markNotificationAsRead]);

  const openEditStation = (station) => { setEditingStation(station); setEditStationName(station.name); setEditStationModal(true); };

  const saveEditStation = async () => {
    if (!editStationName.trim()) { setError('اسم المحطة مطلوب'); return; }
    const token = getAuthToken(); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/stations/${editingStation._id || editingStation.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: editStationName.trim() })
      });
      const data = await res.json();
      if (res.ok) { setSuccess('✅ تم تعديل المحطة بنجاح'); setEditStationModal(false); await refreshAll(); }
      else setError(data.message || 'فشل في تعديل المحطة');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  const openEditMixer = (mixer) => {
    setEditingMixer(mixer);
    setEditMixerData({ code: mixer.code || '', name: mixer.name || '', stationId: String(mixer.stationId || ''), type: mixer.type || 'mobile', capacity: String(mixer.capacity || '') });
    setEditMixerModal(true);
  };

  const saveEditMixer = async () => {
    if (!editMixerData.code.trim()) { setError('كود الخلاطة مطلوب'); return; }
    const token = getAuthToken(); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/mixers/${editingMixer._id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ code: editMixerData.code.trim(), name: editMixerData.name?.trim(), stationId: editMixerData.stationId, type: editMixerData.type, capacity: editMixerData.capacity ? parseFloat(editMixerData.capacity) : 0 })
      });
      const data = await res.json();
      if (res.ok) { setSuccess('✅ تم تعديل الخلاطة بنجاح'); setEditMixerModal(false); await refreshAll(); }
      else setError(data.message || 'فشل في تعديل الخلاطة');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  // ── deleteMixer — مُصلح ──────────────────────────────────────────
  const deleteMixer = (mixer) => {
    setConfirmDialog({
      isOpen: true, loading: false,
      message: `هل أنت متأكد من حذف الخلاطة "${mixer.code}"؟`,
      onConfirm: async () => {
        const token = getAuthToken();
        setConfirmDialog(prev => ({ ...prev, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/mixers/${mixer._id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) {
            setSuccess('✅ تم حذف الخلاطة بنجاح');
            setConfirmDialog({ isOpen: false, message: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل في حذف الخلاطة');
            setConfirmDialog(prev => ({ ...prev, loading: false }));
          }
        } catch {
          setError('حدث خطأ في الاتصال بالسيرفر');
          setConfirmDialog(prev => ({ ...prev, loading: false }));
        }
      }
    });
  };

  const openEditEmployee = (emp) => {
    setEditingEmployee(emp);
    setEditEmployeeData({ name: emp.name || '', email: emp.email || '', stationId: String(emp.stationId || ''), newPassword: '' });
    setEditEmployeeModal(true);
  };

  const saveEditEmployee = async () => {
    if (!editEmployeeData.name.trim()) { setError('اسم الموظف مطلوب'); return; }
    const token = getAuthToken(); setLoading(true);
    try {
      const payload = { name: editEmployeeData.name.trim(), stationId: editEmployeeData.stationId };
      if (editEmployeeData.newPassword.trim()) payload.password = editEmployeeData.newPassword.trim();
      const res = await fetch(`${API_BASE}/trib-movement/employees/${editingEmployee._id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) { setSuccess('✅ تم تعديل بيانات الموظف بنجاح'); setEditEmployeeModal(false); await refreshAll(); }
      else setError(data.message || 'فشل في تعديل الموظف');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  // ── deleteEmployee — مُصلح ───────────────────────────────────────
  const deleteEmployee = (emp) => {
    setConfirmDialog({
      isOpen: true, loading: false,
      message: `هل أنت متأكد من حذف الموظف "${emp.name}"؟`,
      onConfirm: async () => {
        const token = getAuthToken();
        setConfirmDialog(prev => ({ ...prev, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/employees/${emp._id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) {
            setSuccess('✅ تم حذف الموظف بنجاح');
            setConfirmDialog({ isOpen: false, message: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل في حذف الموظف');
            setConfirmDialog(prev => ({ ...prev, loading: false }));
          }
        } catch {
          setError('حدث خطأ في الاتصال بالسيرفر');
          setConfirmDialog(prev => ({ ...prev, loading: false }));
        }
      }
    });
  };

  // ── deleteStation — مُصلح ────────────────────────────────────────
  const deleteStation = (station) => {
    setConfirmDialog({
      isOpen: true, loading: false,
      message: `هل أنت متأكد من حذف المحطة "${station.name}"؟ سيتم حذف جميع البيانات المرتبطة بها.`,
      onConfirm: async () => {
        const token = getAuthToken();
        setConfirmDialog(prev => ({ ...prev, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/stations/${station._id || station.id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) {
            setSuccess('تم حذف المحطة بنجاح');
            setConfirmDialog({ isOpen: false, message: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل في حذف المحطة');
            setConfirmDialog(prev => ({ ...prev, loading: false }));
          }
        } catch {
          setError('حدث خطأ في الاتصال بالسيرفر');
          setConfirmDialog(prev => ({ ...prev, loading: false }));
        }
      }
    });
  };

  // ── deleteTrip — مُصلح ───────────────────────────────────────────
  const deleteTrip = (tripId) => {
    if (!canManageAll) { setError("غير مصرح لك بهذه العملية"); return; }
    setConfirmDialog({
      isOpen: true, loading: false,
      message: 'هل أنت متأكد من حذف هذه التربة؟',
      onConfirm: async () => {
        const token = getAuthToken();
        setConfirmDialog(prev => ({ ...prev, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/trips/${tripId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          if (res.ok) {
            setSuccess('✅ تم حذف التربة بنجاح');
            setConfirmDialog({ isOpen: false, message: '', onConfirm: null, loading: false });
            setTrips(prev => prev.filter(t => String(t._id) !== String(tripId)));
            lastTripIdsRef.current.delete(String(tripId));
          } else {
            const d = await res.json();
            setError(d.message || 'فشل في حذف التربة');
            setConfirmDialog(prev => ({ ...prev, loading: false }));
          }
        } catch {
          setError('حدث خطأ في الاتصال بالسيرفر');
          setConfirmDialog(prev => ({ ...prev, loading: false }));
        }
      }
    });
  };

  const handleStationChange = (stationId) => setNewTrip({ ...newTrip, stationId, mixerId: '' });

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { setError('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت'); return; }
      const reader = new FileReader();
      reader.onloadend = () => { setImagePreview(reader.result); setNewTrip({ ...newTrip, imageData: reader.result }); };
      reader.readAsDataURL(file);
    }
  };

  const openCamera  = () => { if (cameraInputRef.current) cameraInputRef.current.click(); };
  const removeImage = () => { setImagePreview(null); setNewTrip({ ...newTrip, imageData: null }); if (fileInputRef.current) fileInputRef.current.value = ''; };

  const openReviewDialog = (tripId) => {
    if (!isGPS && !isAdmin) { setError("غير مصرح لك بهذه العملية"); return; }
    setReviewDialog({ isOpen: true, tripId });
  };

  const confirmReview = async (notes) => {
    const { tripId } = reviewDialog;
    const token = getAuthToken();
    if (!token) return;
    setReviewLoading(true);
    const currentReviewerName = user?.name || user?.email || 'المراجع';
    const currentReviewerId   = user?._id || null;
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips/${tripId}/review`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ notes: notes || '' })
      });
      const response = await res.json();
      if (res.ok) {
        const updatedTripData = response.data;
        const resolvedReviewerName =
          updatedTripData?.reviewedByName ||
          (updatedTripData?.reviewedBy && typeof updatedTripData.reviewedBy === 'object' ? updatedTripData.reviewedBy?.name : null) ||
          currentReviewerName;
        setTrips(prevTrips => prevTrips.map(trip => {
          if (String(trip._id) === String(tripId)) {
            return { ...trip, ...(updatedTripData || {}), status: 'reviewed', reviewedBy: updatedTripData?.reviewedBy || { _id: currentReviewerId, name: currentReviewerName }, reviewedByName: resolvedReviewerName, reviewedAt: updatedTripData?.reviewedAt || new Date().toISOString(), reviewNotes: notes || '' };
          }
          return trip;
        }));
        setReviewDialog({ isOpen: false, tripId: null });
        setSuccess(`✅ تمت المراجعة بواسطة: ${resolvedReviewerName}`);
        playNotificationSound();
        if (canManageAll) await fetchNotifications();
        setTimeout(() => { fetchTripsOnly(false); }, 2000);
      } else {
        setError(response.message || 'فشل في تسجيل المراجعة');
      }
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setReviewLoading(false); }
  };

  const addStation = async () => {
    if (!canManageAll) { setError("غير مصرح لك بهذه العملية"); return; }
    if (!newStation.trim()) { setError("يرجى إدخال اسم المحطة"); return; }
    const token = getAuthToken(); if (!token) return; setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/stations`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newStation.trim() })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) { setNewStation(''); setSuccess('تم إضافة المحطة بنجاح'); await refreshAll(); }
      else setError(data.message || 'فشل في إضافة المحطة');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  const addMixer = async () => {
    if (!canManageAll) { setError("غير مصرح لك بهذه العملية"); return; }
    if (!newMixer.code || !newMixer.stationId) { setError('يرجى ملء كود الخلاطة واختيار المحطة'); return; }
    const token = getAuthToken(); if (!token) return; setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/mixers`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ code: newMixer.code.trim(), name: newMixer.name?.trim(), stationId: newMixer.stationId, type: newMixer.type || 'mobile', capacity: newMixer.capacity ? parseFloat(newMixer.capacity) : 0 })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) { setNewMixer({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' }); setSuccess('تم تكويد الخلاطة بنجاح'); await refreshAll(); }
      else setError(data.message || 'فشل في تكويد الخلاطة');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  const addEmployee = async () => {
    if (!canManageAll) { setError("غير مصرح لك بهذه العملية"); return; }
    if (!newEmployee.email || !newEmployee.name || !newEmployee.password || !newEmployee.stationId) { setError('يرجى ملء جميع حقول الموظف'); return; }
    const token = getAuthToken(); if (!token) return; setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/employees`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ email: newEmployee.email.trim(), name: newEmployee.name.trim(), password: newEmployee.password, role: 'employee', stationId: newEmployee.stationId })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) { setNewEmployee({ email: '', name: '', password: '', stationId: '', role: 'employee' }); setSuccess('تم تكويد الموظف بنجاح'); await refreshAll(); }
      else setError(data.message || 'فشل في تكويد الموظف');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); }
  };

  const registerTrip = async () => {
    const selectedStationId = canManageAll ? newTrip.stationId : userStationId;
    const selectedMixer = mixers.find(m => m._id === newTrip.mixerId);
    if (!selectedStationId)                                          { setError('يرجى اختيار المحطة'); return; }
    if (!newTrip.mixerId || !selectedMixer)                         { setError('يرجى اختيار العربية'); return; }
    if (!newTrip.driverCode || !newTrip.driverCode.trim())          { setError('يرجى إدخال كود السائق'); return; }
    if (!newTrip.loadMeters || parseFloat(newTrip.loadMeters) <= 0) { setError('يرجى إدخال كمية حمولة صحيحة'); return; }
    if (!newTrip.pourLocation.trim())                               { setError('يرجى إدخال موقع الصبة'); return; }
    const token = getAuthToken(); if (!token) return;
    setUploadingImage(true); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          stationId: selectedStationId, mixerId: newTrip.mixerId,
          employeeCode: canManageAll ? newTrip.employeeCode.trim() : user?.email,
          driverCode: newTrip.driverCode.trim(), driverName: newTrip.driverName,
          loadMeters: parseFloat(newTrip.loadMeters), pourLocation: newTrip.pourLocation.trim(),
          imageData: newTrip.imageData
        })
      });
      const responseData = await res.json();
      if (res.ok || res.status === 201) {
        setNewTrip({ stationId: '', mixerId: '', employeeCode: user?.email || user?.code || '', driverCode: '', driverName: '', loadMeters: '', pourLocation: '', imageData: null });
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setSuccess('تم تسجيل التربة بنجاح');
        await fetchTripsOnly(false);
        await fetchData('/trib-movement/stations', setStations, 'المحطات');
        await fetchData('/trib-movement/mixers', setMixers, 'الخلاطات');
        playNotificationSound();
      } else setError(responseData.message || 'فشل في تسجيل التربة');
    } catch { setError('حدث خطأ في الاتصال بالسيرفر'); }
    finally { setLoading(false); setUploadingImage(false); }
  };

  const getStationName  = (id) => { if (!id) return 'غير محدد'; const s = stations.find(s => String(s._id || s.id) === String(id)); return s ? s.name : 'محذوفة'; };
  const getEmployeeName = (code) => { if (!code) return 'غير محدد'; const e = employees.find(e => e.email === code || e.code === code); return e ? e.name : code; };
  const getMixerName    = (trip) => {
    if (!trip.truckCode && !trip.mixerId) return 'غير محدد';
    const mixer = mixers.find(m => m.code === trip.truckCode || m._id === trip.mixerId || String(m._id) === String(trip.mixerId));
    return mixer?.name ? `${mixer.code} - ${mixer.name}` : (trip.truckCode || trip.mixerId || 'غير محدد');
  };
  const getReviewerName = (trip) => {
    if (trip.reviewedByName && trip.reviewedByName.trim()) return trip.reviewedByName.trim();
    if (trip.reviewedBy && typeof trip.reviewedBy === 'object' && trip.reviewedBy.name) return trip.reviewedBy.name;
    if (trip.reviewedBy && typeof trip.reviewedBy === 'string') return trip.reviewedBy;
    return '';
  };

  const handleLogout = () => { logout(); navigate('/'); };
  const goBack       = () => navigate(-1);
  const handlePrint  = () => {
    printTripReport({ filteredTrips, stations, mixers, employees, filters, getStationName, getMixerNameByTrip: getMixerName, getEmployeeName });
  };

  const getAvailableTabs = () => {
    if (canManageAll) return [
      { id: 'stations',  label: '🏭 المحطات' },
      { id: 'mixers',    label: '🥄 الخلاطات' },
      { id: 'employees', label: '👥 الموظفين' },
      { id: 'trips',     label: '📦 التربات' }
    ];
    return [{ id: 'trips', label: '📦 تسجيل تربات' }];
  };

  const tabs = getAvailableTabs();
  const currentUserName = user?.name || 'الموظف';

  const T = {
    bg: '#F5F7FA', headerBg: '#FFFFFF', cardBg: '#FFFFFF',
    border: '#E9EDF2', text: '#1E2A3A', text2: '#4A5B6E', text3: '#8A99AA',
    accent: '#4A7C6F', inputBg: '#FFFFFF', inputBorder: '#E2E8F0',
    buttonPrimary: '#4A7C6F', buttonSuccess: '#10B981',
    buttonPurple: '#8B5CF6', buttonOrange: '#F97316', buttonDanger: '#E53E3E',
    tableHeader: '#F8FAFC', rowHover: '#F8FAFC', tableStripe: '#FAFBFD'
  };

  const actionBtnBase = {
    padding: '5px 12px', border: 'none', borderRadius: '7px', cursor: 'pointer',
    fontSize: '11.5px', fontWeight: '700', fontFamily: 'Tajawal, sans-serif',
    display: 'inline-flex', alignItems: 'center', gap: '4px', transition: 'all 0.2s',
  };

  const styles = {
    container: {
      padding: 'clamp(10px, 2.5vw, 28px)', fontFamily: 'Tajawal, sans-serif', direction: 'rtl',
      maxWidth: '1500px', margin: '0 auto', minHeight: '100vh', background: T.bg, width: '100%'
    },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      marginBottom: '20px', flexWrap: 'wrap', gap: '10px',
      background: T.headerBg, padding: 'clamp(12px, 2vw, 18px) clamp(14px, 2.5vw, 28px)',
      borderRadius: '14px', border: `1px solid ${T.border}`,
      boxShadow: '0 2px 10px rgba(0,0,0,0.04)'
    },
    title:    { margin: 0, color: T.text, fontSize: 'clamp(1.1rem, 3vw, 1.6rem)', fontWeight: '800' },
    subtitle: { color: T.text3, margin: '2px 0 0 0', fontSize: 'clamp(0.72rem, 1.8vw, 0.88rem)' },
    buttonGroup: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' },
    btnBase: {
      padding: 'clamp(6px, 1.2vw, 9px) clamp(10px, 1.8vw, 16px)', border: 'none',
      borderRadius: '9px', cursor: 'pointer', fontFamily: 'Tajawal, sans-serif',
      fontSize: 'clamp(0.72rem, 1.8vw, 0.84rem)', fontWeight: '600', whiteSpace: 'nowrap',
      transition: 'all 0.2s'
    },
    tabsContainer: {
      display: 'flex', gap: '5px', marginBottom: '22px',
      background: T.headerBg, padding: '8px', borderRadius: '12px',
      border: `1px solid ${T.border}`, overflowX: 'auto', scrollbarWidth: 'none',
    },
    tabButton: (isActive) => ({
      padding: 'clamp(7px, 1.8vw, 11px) clamp(14px, 2.5vw, 22px)', border: 'none',
      background: isActive ? T.buttonPrimary : 'transparent',
      color: isActive ? 'white' : T.text3, borderRadius: '9px', fontWeight: '700',
      cursor: 'pointer', fontSize: 'clamp(0.78rem, 1.8vw, 0.92rem)', whiteSpace: 'nowrap',
      fontFamily: 'Tajawal, sans-serif', transition: 'all 0.2s',
      boxShadow: isActive ? '0 2px 8px rgba(74,124,111,0.3)' : 'none'
    }),
    errorMsg: {
      backgroundColor: '#FEF3F2', color: '#E53E3E', padding: '10px 16px', borderRadius: '10px',
      marginBottom: '16px', border: '1px solid #FECACA', fontFamily: 'Tajawal, sans-serif',
      fontSize: 'clamp(0.82rem, 2vw, 0.95rem)'
    },
    successMsg: {
      backgroundColor: '#ECFDF5', color: '#10B981', padding: '10px 16px', borderRadius: '10px',
      marginBottom: '16px', border: '1px solid #86EFAC', fontFamily: 'Tajawal, sans-serif',
      fontSize: 'clamp(0.82rem, 2vw, 0.95rem)'
    },
    formCard: {
      backgroundColor: T.cardBg, padding: 'clamp(14px, 2.5vw, 24px)', borderRadius: '14px',
      marginBottom: '20px', border: `1px solid ${T.border}`,
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
    },
    formTitle: {
      marginBottom: '16px', fontSize: 'clamp(0.9rem, 2.2vw, 1.05rem)', fontWeight: '800',
      color: T.text, borderBottom: `2px solid ${T.border}`, paddingBottom: '10px'
    },
    input: {
      padding: 'clamp(8px, 1.8vw, 11px) 12px', borderRadius: '9px', border: `1px solid ${T.inputBorder}`,
      background: T.inputBg, color: T.text, fontSize: 'clamp(0.82rem, 1.8vw, 0.92rem)',
      fontFamily: 'Tajawal, sans-serif', outline: 'none', flex: 1, minWidth: '140px',
      transition: 'border-color 0.2s', width: '100%', boxSizing: 'border-box'
    },
    inputReadonly: {
      padding: 'clamp(8px, 1.8vw, 11px) 12px', borderRadius: '9px', border: `1px solid ${T.inputBorder}`,
      background: T.tableHeader, color: T.text3, fontSize: 'clamp(0.82rem, 1.8vw, 0.92rem)',
      fontFamily: 'Tajawal, sans-serif', flex: 1, minWidth: '140px', width: '100%', boxSizing: 'border-box'
    },
    select: {
      padding: 'clamp(8px, 1.8vw, 11px) 12px', borderRadius: '9px', border: `1px solid ${T.inputBorder}`,
      background: T.inputBg, color: T.text, fontSize: 'clamp(0.82rem, 1.8vw, 0.92rem)',
      fontFamily: 'Tajawal, sans-serif', flex: 1, minWidth: '140px', width: '100%', boxSizing: 'border-box'
    },
    primaryBtn: (d) => ({
      padding: 'clamp(8px, 1.8vw, 11px) clamp(14px, 2.5vw, 22px)',
      background: d ? T.buttonPrimary + '88' : T.buttonPrimary,
      color: 'white', border: 'none', borderRadius: '9px',
      cursor: d ? 'not-allowed' : 'pointer', fontFamily: 'Tajawal, sans-serif',
      fontWeight: '700', fontSize: 'clamp(0.82rem, 1.8vw, 0.92rem)', transition: 'all 0.2s'
    }),
    successBtn: (d) => ({
      padding: 'clamp(8px, 1.8vw, 11px) clamp(14px, 2.5vw, 22px)',
      background: d ? T.buttonSuccess + '88' : T.buttonSuccess,
      color: 'white', border: 'none', borderRadius: '9px',
      cursor: d ? 'not-allowed' : 'pointer', fontFamily: 'Tajawal, sans-serif', fontWeight: '700'
    }),
    purpleBtn: (d) => ({
      padding: 'clamp(8px, 1.8vw, 11px) clamp(14px, 2.5vw, 22px)',
      background: d ? T.buttonPurple + '88' : T.buttonPurple,
      color: 'white', border: 'none', borderRadius: '9px',
      cursor: d ? 'not-allowed' : 'pointer', fontFamily: 'Tajawal, sans-serif', fontWeight: '700'
    }),
    orangeBtn: (d) => ({
      marginTop: '20px', padding: 'clamp(10px, 2.2vw, 14px)',
      background: d ? T.buttonOrange + '88' : T.buttonOrange,
      color: 'white', border: 'none', borderRadius: '10px', width: '100%',
      cursor: d ? 'not-allowed' : 'pointer', fontSize: 'clamp(0.88rem, 2.2vw, 1rem)',
      fontWeight: '800', fontFamily: 'Tajawal, sans-serif',
      boxShadow: d ? 'none' : '0 2px 8px rgba(249,115,22,0.3)'
    }),
    tableWrapper: {
      overflowX: 'auto', backgroundColor: T.cardBg, borderRadius: '14px',
      border: `1px solid ${T.border}`, boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
      WebkitOverflowScrolling: 'touch',
    },
    table: { width: '100%', borderCollapse: 'collapse', minWidth: '580px' },
    th: {
      padding: 'clamp(9px, 1.8vw, 13px) clamp(8px, 1.8vw, 16px)',
      textAlign: 'right', color: T.text, fontWeight: '800',
      whiteSpace: 'nowrap', fontSize: 'clamp(0.74rem, 1.6vw, 0.86rem)',
      background: T.tableHeader, borderBottom: `2px solid ${T.border}`
    },
    td: {
      padding: 'clamp(8px, 1.8vw, 12px) clamp(8px, 1.8vw, 16px)',
      borderBottom: `1px solid ${T.border}`, color: T.text2,
      fontSize: 'clamp(0.76rem, 1.6vw, 0.88rem)'
    },
    editBtn:   { ...actionBtnBase, background: '#EEF5F3', color: '#4A7C6F', border: '1px solid #E2E8F0' },
    deleteBtn: { ...actionBtnBase, background: '#FEF3F2', color: '#E53E3E', border: '1px solid #FECACA' },
    reviewButton: { ...actionBtnBase, background: '#FFFBEB', color: '#F59E0B', border: '1px solid #FDE68A' },
    reviewedText: {
      color: '#10B981', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center',
      gap: '3px', fontWeight: '700', background: '#ECFDF5',
      padding: '3px 9px', borderRadius: '20px', border: '1px solid #86EFAC'
    },
    pendingReviewText: { color: '#F59E0B', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '600' },
    grid2:     { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' },
    gridTrips: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' },
    label: { fontWeight: '700', display: 'block', marginBottom: '6px', color: T.text2, fontSize: 'clamp(0.78rem, 1.8vw, 0.86rem)' },
    driverNameHint: {
      fontSize: '11.5px', marginTop: '4px',
      color: loadingDriverName ? T.buttonPrimary : (newTrip.driverName?.includes('⚠️') ? '#E53E3E' : '#10B981')
    },
    // ✅ إصلاح actionsCell — أزلنا flexWrap: 'nowrap'
    actionsCell: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }
  };

  const mLabel      = { fontWeight: '700', display: 'block', marginBottom: '7px', color: T.text2, fontSize: '0.88rem', fontFamily: 'Tajawal, sans-serif' };
  const filterInput = {
    padding: '8px 11px', borderRadius: '8px', border: `1px solid ${T.inputBorder}`,
    background: T.inputBg, color: T.text, fontSize: '0.85rem',
    fontFamily: 'Tajawal, sans-serif', outline: 'none', width: '100%', boxSizing: 'border-box'
  };

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes pulse { 0%,100%{transform:scale(1);}50%{transform:scale(1.15);} }
        @keyframes notifPanelIn { from{opacity:0;transform:translateY(-8px) scale(0.97);}to{opacity:1;transform:translateY(0) scale(1);} }
        @keyframes modalIn { from{opacity:0;transform:scale(0.95) translateY(-10px);}to{opacity:1;transform:scale(1) translateY(0);} }
        @keyframes tripHighlight {
          0%  {background-color:rgba(74,124,111,0.4)!important;}
          50% {background-color:rgba(74,124,111,0.15)!important;}
          100%{background-color:rgba(74,124,111,0.4)!important;}
        }
        .trip-highlighted{animation:tripHighlight 0.9s ease 4!important;outline:2.5px solid #4A7C6F!important;outline-offset:-1px!important;}
        @keyframes newTripFlash {
          0%  {background:rgba(16,185,129,0.3)!important;}
          50% {background:rgba(16,185,129,0.1)!important;}
          100%{background:rgba(16,185,129,0.3)!important;}
        }
        .new-trip-row{animation:newTripFlash 0.8s ease 3!important;}
        @keyframes flashBanner {
          0%  {opacity:1;transform:translateY(0);}
          80% {opacity:1;transform:translateY(0);}
          100%{opacity:0;transform:translateY(-10px);}
        }
        .new-trip-banner{animation:flashBanner 3s ease forwards;}
        /* ✅ إصلاح زر الحذف على الشاشات الصغيرة */
        .actions-cell { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; min-width: 0; }
        .action-btn-del, .action-btn-edit, .action-btn-review {
          padding: 5px 10px; border: none; border-radius: 7px; cursor: pointer;
          font-size: 11.5px; font-weight: 700; font-family: Tajawal, sans-serif;
          display: inline-flex; align-items: center; gap: 4px;
          white-space: nowrap; flex-shrink: 0;
        }
        .action-btn-del    { background: #FEF3F2; color: #E53E3E; border: 1px solid #FECACA; }
        .action-btn-edit   { background: #EEF5F3; color: #4A7C6F; border: 1px solid #E2E8F0; }
        .action-btn-review { background: #FFFBEB; color: #F59E0B; border: 1px solid #FDE68A; }
        .action-btn-del:hover    { background: #FEE2E2; }
        .action-btn-edit:hover   { background: #D1FAE5; }
        .action-btn-review:hover { background: #FEF3C7; }
        .action-btn-del:active, .action-btn-edit:active, .action-btn-review:active { opacity: 0.75; transform: scale(0.96); }
      `}</style>

      {/* Modals */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, message: '', onConfirm: null, loading: false })}
        onConfirm={confirmDialog.onConfirm}
        message={confirmDialog.message}
        loading={confirmDialog.loading}
      />
      <ReviewDialog
        isOpen={reviewDialog.isOpen}
        onClose={() => setReviewDialog({ isOpen: false, tripId: null })}
        onConfirm={confirmReview}
        loading={reviewLoading}
      />
      <EditModal isOpen={editStationModal} onClose={() => setEditStationModal(false)} title="✏️ تعديل المحطة" onSave={saveEditStation} loading={loading}>
        <div><label style={{ ...mLabel }}>اسم المحطة *</label><input value={editStationName} onChange={(e) => setEditStationName(e.target.value)} style={{ ...filterInput }} /></div>
      </EditModal>
      <EditModal isOpen={editMixerModal} onClose={() => setEditMixerModal(false)} title="✏️ تعديل الخلاطة" onSave={saveEditMixer} loading={loading}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div><label style={mLabel}>كود الخلاطة *</label><input value={editMixerData.code} onChange={e => setEditMixerData({ ...editMixerData, code: e.target.value })} style={filterInput} /></div>
          <div><label style={mLabel}>اسم الخلاطة</label><input value={editMixerData.name} onChange={e => setEditMixerData({ ...editMixerData, name: e.target.value })} style={filterInput} /></div>
          <div><label style={mLabel}>المحطة</label><select value={editMixerData.stationId} onChange={e => setEditMixerData({ ...editMixerData, stationId: e.target.value })} style={filterInput}><option value="">اختر</option>{stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}</select></div>
          <div><label style={mLabel}>النوع</label><select value={editMixerData.type} onChange={e => setEditMixerData({ ...editMixerData, type: e.target.value })} style={filterInput}><option value="mobile">متنقلة</option><option value="stationary">ثابتة</option></select></div>
          <div><label style={mLabel}>السعة (م³)</label><input type="number" value={editMixerData.capacity} onChange={e => setEditMixerData({ ...editMixerData, capacity: e.target.value })} style={filterInput} /></div>
        </div>
      </EditModal>
      <EditModal isOpen={editEmployeeModal} onClose={() => setEditEmployeeModal(false)} title="✏️ تعديل بيانات الموظف" onSave={saveEditEmployee} loading={loading}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div><label style={mLabel}>اسم الموظف *</label><input value={editEmployeeData.name} onChange={e => setEditEmployeeData({ ...editEmployeeData, name: e.target.value })} style={filterInput} /></div>
          <div><label style={mLabel}>البريد الإلكتروني</label><input value={editEmployeeData.email} disabled style={{ ...filterInput, background: '#F8FAFC', color: T.text3 }} /></div>
          <div><label style={mLabel}>المحطة</label><select value={editEmployeeData.stationId} onChange={e => setEditEmployeeData({ ...editEmployeeData, stationId: e.target.value })} style={filterInput}><option value="">اختر</option>{stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}</select></div>
          <div><label style={mLabel}>كلمة مرور جديدة (اختياري)</label><input type="password" placeholder="اتركه فارغاً لعدم التغيير" value={editEmployeeData.newPassword} onChange={e => setEditEmployeeData({ ...editEmployeeData, newPassword: e.target.value })} style={filterInput} /></div>
        </div>
      </EditModal>

      {/* HEADER */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src={logo} alt="NileMix Logo" style={{ width: '46px', height: '46px', borderRadius: '12px', objectFit: 'contain', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
          <div>
            <h1 style={styles.title}>🚛 حركة التربات</h1>
            <p style={styles.subtitle}>
              {isAdmin    && '👑 لوحة تحكم المدير'}
              {isGPS      && '📡 مشرف GPS'}
              {isEmployee && `مرحباً ${currentUserName} — ${userStationName || 'محطة غير محددة'}`}
            </p>
          </div>
        </div>

        <div style={styles.buttonGroup}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '8px', background: '#ECFDF5', border: '1px solid #86EFAC', fontSize: '11px', color: '#10B981', fontFamily: 'Tajawal, sans-serif', fontWeight: '600' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981', display: 'inline-block', animation: 'pulse 2s infinite' }} />
            {!isMobile && 'تحديث تلقائي'}
          </div>

          {canManageAll && (
            <div ref={notifContainerRef} style={{ position: 'relative' }}>
              <button onClick={() => setShowNotifications(!showNotifications)} style={{ background: showNotifications ? '#EEF5F3' : '#F8FAFC', border: showNotifications ? '1px solid #E2E8F0' : `1px solid ${T.border}`, fontSize: '18px', cursor: 'pointer', padding: '8px 10px', borderRadius: '10px', position: 'relative', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '42px', height: '38px' }}>
                🔔
                {unreadCount > 0 && (
                  <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#E53E3E', color: 'white', borderRadius: '50%', padding: '1px 5px', fontSize: '9px', fontWeight: '800', minWidth: '18px', height: '18px', textAlign: 'center', border: `2px solid ${T.headerBg}`, animation: 'pulse 2s infinite', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: '1' }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              <NotificationPanel isOpen={showNotifications} onClose={() => setShowNotifications(false)} notifications={notifications} unreadCount={unreadCount} onMarkRead={markNotificationAsRead} onMarkAllRead={markAllNotificationsAsRead} isMobile={isMobile} onNotificationClick={handleNotificationClick} />
            </div>
          )}

          <button onClick={goBack} style={{ ...styles.btnBase, background: '#8A99AA', color: 'white', height: '38px' }}>🔙{!isMobile && ' رجوع'}</button>
          <button onClick={refreshAll} disabled={loading} style={{ ...styles.btnBase, background: T.buttonPrimary, color: 'white', height: '38px' }}>{loading ? '⏳' : '🔄'}{!isMobile && (loading ? '...' : ' تحديث')}</button>
          <button onClick={handleLogout} style={{ ...styles.btnBase, background: '#E53E3E', color: 'white', height: '38px' }}>🚪{!isMobile && ' خروج'}</button>
        </div>
      </div>

      {/* TABS */}
      {tabs.length > 1 && (
        <div style={styles.tabsContainer}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={styles.tabButton(activeTab === tab.id)}>{tab.label}</button>
          ))}
        </div>
      )}

      {error   && <div style={styles.errorMsg}>❌ {error}</div>}
      {success && <div style={styles.successMsg}>✓ {success}</div>}

      {newTripFlash && activeTab === 'trips' && (
        <div className="new-trip-banner" style={{ backgroundColor: '#ECFDF5', color: '#10B981', padding: '10px 16px', borderRadius: '10px', marginBottom: '16px', border: '1px solid #86EFAC', fontFamily: 'Tajawal, sans-serif', fontSize: '0.92rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
          🆕 تربة جديدة وصلت!
        </div>
      )}

      {/* STATIONS TAB */}
      {canManageAll && activeTab === 'stations' && (
        <div>
          <div style={styles.formCard}>
            <h3 style={styles.formTitle}>➕ إضافة محطة جديدة</h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input type="text" placeholder="اسم المحطة" value={newStation} onChange={(e) => setNewStation(e.target.value)} style={styles.input} onKeyPress={(e) => e.key === 'Enter' && addStation()} />
              <button onClick={addStation} disabled={loading} style={styles.primaryBtn(loading)}>{loading ? '⏳ جاري الإضافة...' : '➕ إنشاء محطة'}</button>
            </div>
          </div>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead><tr><th style={styles.th}>#</th><th style={styles.th}>اسم المحطة</th><th style={styles.th}>تاريخ الإنشاء</th><th style={{ ...styles.th, textAlign: 'center' }}>الإجراءات</th></tr></thead>
              <tbody>
                {stations.length === 0 && !loading ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', padding: '40px', color: T.text3 }}>📭 لا توجد محطات بعد</td></tr>
                ) : stations.map((station, index) => (
                  <tr key={station._id || station.id || index} style={{ background: index % 2 === 0 ? 'transparent' : T.tableStripe }}>
                    <td style={{ ...styles.td, width: '50px', fontWeight: '700', color: T.text3 }}>{index + 1}</td>
                    <td style={{ ...styles.td, fontWeight: '700', color: T.text }}>{station.name}</td>
                    <td style={styles.td}>{station.createdAt ? new Date(station.createdAt).toLocaleDateString('ar-EG') : '—'}</td>
                    <td style={{ ...styles.td, textAlign: 'center' }}>
                      <div className="actions-cell">
                        <button className="action-btn-edit" onClick={() => openEditStation(station)}>✏️ تعديل</button>
                        <button className="action-btn-del" onClick={() => deleteStation(station)}>🗑️ حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MIXERS TAB */}
      {canManageAll && activeTab === 'mixers' && (
        <div>
          <div style={styles.formCard}>
            <h3 style={styles.formTitle}>➕ تكويد خلاطة جديدة</h3>
            <div style={styles.grid2}>
              <input placeholder="كود الخلاطة *" value={newMixer.code} onChange={(e) => setNewMixer({ ...newMixer, code: e.target.value })} style={styles.input} />
              <input placeholder="اسم الخلاطة" value={newMixer.name} onChange={(e) => setNewMixer({ ...newMixer, name: e.target.value })} style={styles.input} />
              <select value={newMixer.stationId} onChange={(e) => setNewMixer({ ...newMixer, stationId: e.target.value })} style={styles.select}><option value="">اختر المحطة *</option>{stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}</select>
              <select value={newMixer.type} onChange={(e) => setNewMixer({ ...newMixer, type: e.target.value })} style={styles.select}><option value="mobile">خلاطة متنقلة</option><option value="stationary">خلاطة ثابتة</option></select>
              <input type="number" placeholder="السعة (م³)" value={newMixer.capacity} onChange={(e) => setNewMixer({ ...newMixer, capacity: e.target.value })} style={styles.input} />
            </div>
            <button onClick={addMixer} disabled={loading || stations.length === 0} style={{ ...styles.successBtn(loading || stations.length === 0), marginTop: '14px', width: '100%', padding: '11px' }}>حفظ الخلاطة</button>
          </div>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead><tr><th style={styles.th}>الكود</th><th style={styles.th}>الاسم</th><th style={styles.th}>المحطة</th><th style={styles.th}>النوع</th><th style={styles.th}>السعة</th><th style={{ ...styles.th, textAlign: 'center' }}>الإجراءات</th></tr></thead>
              <tbody>
                {mixers.length === 0 && !loading ? (
                  <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: T.text3 }}>🥄 لا توجد خلاطات بعد</td></tr>
                ) : mixers.map((mixer, i) => (
                  <tr key={mixer._id || mixer.id} style={{ background: i % 2 === 0 ? 'transparent' : T.tableStripe }}>
                    <td style={{ ...styles.td, fontWeight: '800', color: T.accent }}>{mixer.code}</td>
                    <td style={styles.td}>{mixer.name || <span style={{ color: T.text3 }}>—</span>}</td>
                    <td style={styles.td}>{getStationName(mixer.stationId)}</td>
                    <td style={styles.td}><span style={{ padding: '2px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '700', background: '#EEF5F3', color: T.accent }}>{mixer.type === 'mobile' ? 'متنقلة' : 'ثابتة'}</span></td>
                    <td style={styles.td}>{mixer.capacity ? `${mixer.capacity} م³` : <span style={{ color: T.text3 }}>—</span>}</td>
                    <td style={{ ...styles.td, textAlign: 'center' }}>
                      <div className="actions-cell">
                        <button className="action-btn-edit" onClick={() => openEditMixer(mixer)}>✏️ تعديل</button>
                        <button className="action-btn-del" onClick={() => deleteMixer(mixer)}>🗑️ حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EMPLOYEES TAB */}
      {canManageAll && activeTab === 'employees' && (
        <div>
          <div style={styles.formCard}>
            <h3 style={styles.formTitle}>➕ تكويد موظف جديد</h3>
            <div style={styles.grid2}>
              <input placeholder="البريد الإلكتروني *" type="email" value={newEmployee.email} onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })} style={styles.input} />
              <input placeholder="اسم الموظف *" value={newEmployee.name} onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })} style={styles.input} />
              <input placeholder="كلمة المرور *" type="password" value={newEmployee.password} onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })} style={styles.input} />
              <select value={newEmployee.stationId} onChange={(e) => setNewEmployee({ ...newEmployee, stationId: e.target.value })} style={styles.select}><option value="">اختر المحطة *</option>{stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}</select>
            </div>
            <button onClick={addEmployee} disabled={loading || stations.length === 0} style={{ ...styles.purpleBtn(loading || stations.length === 0), marginTop: '14px', width: '100%', padding: '11px' }}>تكويد الموظف</button>
          </div>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead><tr><th style={styles.th}>الاسم</th><th style={styles.th}>البريد الإلكتروني</th><th style={styles.th}>المحطة</th><th style={styles.th}>الصلاحية</th><th style={{ ...styles.th, textAlign: 'center' }}>الإجراءات</th></tr></thead>
              <tbody>
                {employees.length === 0 && !loading ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: T.text3 }}>👥 لا توجد موظفين بعد</td></tr>
                ) : employees.map((emp, i) => (
                  <tr key={emp._id || emp.id} style={{ background: i % 2 === 0 ? 'transparent' : T.tableStripe }}>
                    <td style={{ ...styles.td, fontWeight: '700', color: T.text }}>{emp.name}</td>
                    <td style={{ ...styles.td, direction: 'ltr', textAlign: 'right' }}>{emp.email}</td>
                    <td style={styles.td}>{getStationName(emp.stationId)}</td>
                    <td style={styles.td}><span style={{ padding: '2px 9px', borderRadius: '20px', fontSize: '10.5px', fontWeight: '700', background: '#EEF5F3', color: T.accent }}>{emp.role === 'admin' ? '👑 مدير' : emp.role === 'gps' ? '📡 GPS' : '👤 موظف'}</span></td>
                    <td style={{ ...styles.td, textAlign: 'center' }}>
                      <div className="actions-cell">
                        <button className="action-btn-edit" onClick={() => openEditEmployee(emp)}>✏️ تعديل</button>
                        {emp.role !== 'admin' && <button className="action-btn-del" onClick={() => deleteEmployee(emp)}>🗑️ حذف</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRIPS TAB */}
      {(activeTab === 'trips' || (!canManageAll && tabs[0]?.id === 'trips')) && (
        <div>
          <div style={styles.formCard}>
            <h3 style={styles.formTitle}>➕ تسجيل تربة جديدة</h3>
            <div style={styles.gridTrips}>
              <div>
                <label style={styles.label}>المحطة *</label>
                {canManageAll ? (
                  <select value={newTrip.stationId} onChange={(e) => handleStationChange(e.target.value)} style={styles.select}>
                    <option value="">اختر المحطة</option>
                    {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                  </select>
                ) : (
                  <input type="text" value={userStationName || 'محطة غير محددة'} disabled style={styles.inputReadonly} />
                )}
              </div>
              <div>
                <label style={styles.label}>العربية (الخلاطة) *</label>
                <select value={newTrip.mixerId} onChange={(e) => setNewTrip({ ...newTrip, mixerId: e.target.value })} style={styles.select} disabled={!newTrip.stationId && !userStationId}>
                  <option value="">اختر العربية</option>
                  {availableMixers.map(mixer => (
                    <option key={mixer._id} value={mixer._id}>{mixer.code}{mixer.name ? ` - ${mixer.name}` : ''}{mixer.capacity ? ` (${mixer.capacity} م³)` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={styles.label}>كود الموظف المسجل</label>
                <input type="text" value={newTrip.employeeCode} disabled style={styles.inputReadonly} />
              </div>
              <div>
                <label style={styles.label}>كود السائق *</label>
                <input type="text" placeholder="أدخل كود السائق" value={newTrip.driverCode} onChange={(e) => setNewTrip({ ...newTrip, driverCode: e.target.value })} style={styles.input} />
                {newTrip.driverName && (
                  <div style={styles.driverNameHint}>{loadingDriverName ? '⏳ جاري البحث...' : `👤 ${newTrip.driverName}`}</div>
                )}
              </div>
              <div>
                <label style={styles.label}>الكمية (م³) *</label>
                <input type="number" step="0.01" placeholder="مثال: 12.5" value={newTrip.loadMeters} onChange={(e) => setNewTrip({ ...newTrip, loadMeters: e.target.value })} style={styles.input} />
              </div>
              <div>
                <label style={styles.label}>موقع الصبة *</label>
                <input placeholder="مثال: مشروع الإسكان" value={newTrip.pourLocation} onChange={(e) => setNewTrip({ ...newTrip, pourLocation: e.target.value })} style={styles.input} />
              </div>
              <div>
                <label style={styles.label}>صورة البون</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                    <button onClick={() => fileInputRef.current?.click()} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: 'clamp(0.78rem, 1.8vw, 0.86rem)', fontWeight: '600', fontFamily: 'Tajawal, sans-serif', background: T.buttonPrimary, color: 'white', display: 'flex', alignItems: 'center', gap: '5px' }}>📁 رفع صورة</button>
                    <button onClick={openCamera} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: 'clamp(0.78rem, 1.8vw, 0.86rem)', fontWeight: '600', fontFamily: 'Tajawal, sans-serif', background: '#10B981', color: 'white', display: 'flex', alignItems: 'center', gap: '5px' }}>📷 تصوير</button>
                    <input type="file" ref={cameraInputRef} accept="image/*" capture="environment" onChange={handleImageUpload} style={{ display: 'none' }} />
                  </div>
                  {imagePreview && (
                    <div style={{ position: 'relative', display: 'inline-block', marginTop: '6px' }}>
                      <img src={imagePreview} alt="معاينة" style={{ maxWidth: '100%', maxHeight: '100px', borderRadius: '7px', border: `1px solid ${T.border}` }} />
                      <button onClick={removeImage} style={{ position: 'absolute', top: '-7px', right: '-7px', background: '#E53E3E', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <button onClick={registerTrip} disabled={loading || uploadingImage || (!newTrip.stationId && !userStationId) || !newTrip.mixerId || !newTrip.driverCode} style={styles.orangeBtn(loading || uploadingImage || (!newTrip.stationId && !userStationId) || !newTrip.mixerId || !newTrip.driverCode)}>
              {uploadingImage ? '⏳ جاري رفع الصورة...' : loading ? '⏳ جاري التسجيل...' : '📦 تسجيل ترب جديد'}
            </button>
          </div>

          {/* FILTER + STATS + PRINT BAR */}
          <div style={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', padding: '14px 18px', marginBottom: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            {filteredTrips.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '12px', paddingBottom: '12px', borderBottom: `1px solid ${T.border}` }}>
                <span style={{ fontSize: '11px', color: T.text3, fontWeight: '700', marginLeft: '4px' }}>📊 الإجماليات:</span>
                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: '#EEF5F3', color: T.accent, border: '1px solid #E2E8F0' }}>📦 {filteredTrips.length} تربة</span>
                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: '#ECFDF5', color: '#10B981', border: '1px solid #86EFAC' }}>⚖️ {totalMetersUI} م³</span>
                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: '#ECFDF5', color: '#10B981', border: '1px solid #86EFAC' }}>✅ راجع: {reviewedCountUI}</span>
                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: '#FFFBEB', color: '#F59E0B', border: '1px solid #FDE68A' }}>⏳ قيد: {filteredTrips.length - reviewedCountUI}</span>
                {activeFilterCount > 0 && <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '600', background: '#FFFBEB', color: '#F59E0B' }}>🔍 مُفلتر</span>}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={() => setShowFilters(!showFilters)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '9px', border: showFilters ? `1px solid #E2E8F0` : `1px solid ${T.border}`, cursor: 'pointer', background: showFilters ? '#EEF5F3' : '#F8FAFC', color: showFilters ? T.accent : T.text2, fontFamily: 'Tajawal, sans-serif', fontWeight: '700', fontSize: '0.88rem', transition: 'all 0.2s' }}>
                  🔍 الفلاتر
                  {activeFilterCount > 0 && <span style={{ background: T.accent, color: 'white', borderRadius: '50%', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: '800' }}>{activeFilterCount}</span>}
                  <span style={{ fontSize: '11px', opacity: 0.6 }}>{showFilters ? '▲' : '▼'}</span>
                </button>
                {activeFilterCount > 0 && (
                  <button onClick={clearFilters} style={{ padding: '7px 14px', borderRadius: '9px', border: 'none', cursor: 'pointer', background: '#FEF3F2', color: '#E53E3E', fontFamily: 'Tajawal, sans-serif', fontWeight: '700', fontSize: '0.82rem' }}>✕ مسح الفلاتر</button>
                )}
              </div>
              <button onClick={handlePrint} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '8px 20px', borderRadius: '9px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #1E2A3A, #4A7C6F)', color: 'white', fontFamily: 'Tajawal, sans-serif', fontWeight: '700', fontSize: '0.88rem', boxShadow: '0 2px 8px rgba(74,124,111,0.3)', transition: 'all 0.2s' }}>
                🖨️ طباعة التقرير
                {activeFilterCount > 0 && <span style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '5px', padding: '1px 7px', fontSize: '10.5px' }}>مُفلتر</span>}
              </button>
            </div>

            {/* ✅ الفلاتر مع إضافة كود السائق */}
            {showFilters && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: `1px solid ${T.border}`, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>📅 من تاريخ</label>
                  <input type="date" value={filters.dateFrom} onChange={(e) => setFilters(f => ({ ...f, dateFrom: e.target.value }))} style={filterInput} />
                </div>
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>📅 إلى تاريخ</label>
                  <input type="date" value={filters.dateTo} onChange={(e) => setFilters(f => ({ ...f, dateTo: e.target.value }))} style={filterInput} />
                </div>
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>🏭 المحطة</label>
                  <select value={filters.stationId} onChange={(e) => setFilters(f => ({ ...f, stationId: e.target.value, mixerId: '' }))} style={filterInput}>
                    <option value="">كل المحطات</option>
                    {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>🥄 العربية</label>
                  <select value={filters.mixerId} onChange={(e) => setFilters(f => ({ ...f, mixerId: e.target.value, mixerCode: '' }))} style={filterInput}>
                    <option value="">كل العربيات</option>
                    {filterMixerOptions.map(m => <option key={m._id} value={m._id}>{m.code}{m.name ? ` - ${m.name}` : ''}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>🔢 كود العربية</label>
                  <input type="text" placeholder="اكتب كود العربية..." value={filters.mixerCode} onChange={(e) => setFilters(f => ({ ...f, mixerCode: e.target.value, mixerId: '' }))} style={filterInput} />
                </div>
                {/* ✅ فلتر كود السائق الجديد */}
                <div>
                  <label style={{ ...mLabel, marginBottom: '5px' }}>🚗 كود / اسم السائق</label>
                  <input
                    type="text"
                    placeholder="ابحث بكود أو اسم السائق..."
                    value={filters.driverCode}
                    onChange={(e) => setFilters(f => ({ ...f, driverCode: e.target.value }))}
                    style={{ ...filterInput, borderColor: filters.driverCode ? T.accent : T.inputBorder }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* TRIPS TABLE */}
          <div ref={tripsTableRef}>
            <h3 style={{ marginBottom: '10px', fontSize: 'clamp(0.9rem, 2.2vw, 1.05rem)', fontWeight: '800', color: T.text, fontFamily: 'Tajawal, sans-serif', display: 'flex', alignItems: 'center', gap: '8px' }}>
              📋 قائمة التربات المسجلة
              <span style={{ padding: '2px 10px', borderRadius: '20px', fontSize: '0.82rem', background: '#EEF5F3', color: T.accent, fontWeight: '700' }}>{filteredTrips.length}</span>
              <span style={{ fontSize: '10px', color: '#10B981', fontWeight: '600', background: '#ECFDF5', padding: '2px 8px', borderRadius: '20px', border: '1px solid #86EFAC', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#10B981', display: 'inline-block', animation: 'pulse 2s infinite' }} />
                يتجدد تلقائياً
              </span>
            </h3>

            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>#</th><th style={styles.th}>المحطة</th><th style={styles.th}>العربية</th>
                    <th style={styles.th}>الموظف</th><th style={styles.th}>السائق</th><th style={styles.th}>الكمية</th>
                    <th style={styles.th}>موقع الصبة</th><th style={styles.th}>الصورة</th><th style={styles.th}>التاريخ</th>
                    <th style={styles.th}>المراجعة</th>
                    {canManageAll && <th style={{ ...styles.th, textAlign: 'center' }}>إجراءات</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredTrips.length === 0 && !loading ? (
                    <tr>
                      <td colSpan={canManageAll ? 11 : 10} style={{ textAlign: 'center', padding: '50px', color: T.text3 }}>
                        {activeFilterCount > 0 ? '🔍 لا توجد نتائج تطابق الفلاتر' : '📭 لا توجد تربة مسجلة بعد'}
                      </td>
                    </tr>
                  ) : filteredTrips.map((trip, index) => {
                    const isHighlighted = String(highlightedTripId) === String(trip._id);
                    const reviewerName  = getReviewerName(trip);
                    return (
                      <tr
                        key={trip._id || trip.id || index}
                        id={`trip-row-${trip._id}`}
                        className={isHighlighted ? 'trip-highlighted' : ''}
                        style={{ background: isHighlighted ? 'rgba(74,124,111,0.25)' : (index % 2 === 0 ? 'transparent' : T.tableStripe), transition: 'background 0.3s' }}
                      >
                        <td style={{ ...styles.td, fontWeight: '700', color: T.text3 }}>{index + 1}</td>
                        <td style={styles.td}>{getStationName(trip.stationId)}</td>
                        <td style={{ ...styles.td, fontWeight: '600', color: T.accent }}>{getMixerName(trip)}</td>
                        <td style={styles.td}>{getEmployeeName(trip.employeeCode)}</td>
                        <td style={styles.td}>
                          <div style={{ fontWeight: '600' }}>{trip.driverCode}</div>
                          {trip.driverName && <div style={{ fontSize: '10.5px', color: T.text3 }}>{trip.driverName}</div>}
                        </td>
                        <td style={{ ...styles.td, fontWeight: '800', color: '#10B981', fontSize: '0.95rem' }}>{trip.loadMeters} <span style={{ fontSize: '10px', fontWeight: '400' }}>م³</span></td>
                        <td style={styles.td}>{trip.pourLocation}</td>
                        <td style={styles.td}>
                          {(trip.imageUrl || trip.imageData) ? (
                            <img src={trip.imageUrl || trip.imageData} alt="البون" style={{ maxWidth: '42px', maxHeight: '42px', borderRadius: '6px', cursor: 'pointer', objectFit: 'cover', border: `1px solid ${T.border}` }} onClick={() => setModalImage(trip.imageUrl || trip.imageData)} />
                          ) : <span style={{ color: T.text3 }}>—</span>}
                        </td>
                        <td style={{ ...styles.td, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{trip.createdAt ? new Date(trip.createdAt).toLocaleString('ar-EG') : '—'}</td>
                        <td style={styles.td}>
                          {trip.status !== 'reviewed' ? (
                            (isGPS || isAdmin) ? (
                              <button className="action-btn-review" onClick={() => openReviewDialog(trip._id)} disabled={reviewLoading}>✅ مراجعة</button>
                            ) : (
                              <span style={styles.pendingReviewText}>⏳ تحت المراجعة</span>
                            )
                          ) : (
                            <div>
                              <span style={styles.reviewedText}>✅ {reviewerName ? `بواسطة: ${reviewerName}` : 'تمت المراجعة'}</span>
                              {trip.reviewedAt && <div style={{ fontSize: '9.5px', color: T.text3, marginTop: '3px' }}>🕐 {new Date(trip.reviewedAt).toLocaleString('ar-EG')}</div>}
                            </div>
                          )}
                        </td>
                        {canManageAll && (
                          <td style={{ ...styles.td, textAlign: 'center' }}>
                            <div className="actions-cell">
                              <button className="action-btn-del" onClick={() => deleteTrip(trip._id)}>🗑️ حذف</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE MODAL */}
      {modalImage && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1500, cursor: 'zoom-out' }} onClick={() => setModalImage(null)}>
          <img src={modalImage} alt="صورة مكبرة" style={{ maxWidth: '92%', maxHeight: '92vh', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }} />
          <button onClick={() => setModalImage(null)} style={{ position: 'absolute', top: '20px', left: '20px', background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: '40px', height: '40px', cursor: 'pointer', fontSize: '18px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>
      )}
    </div>
  );
};

export default TribMovement;
