// src/pages/GPSDevices.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// ثابت الألوان - نفس تصميم EquipmentSims و DriverFollowUp (وضع نهاري فقط)
const styles = {
  bg: '#F5F7FA',
  cardBg: '#FFFFFF',
  cardBorder: '#E9EDF2',
  cardHoverBorder: '#4A7C6F',
  text: '#1E2A3A',
  text2: '#4A5B6E',
  text3: '#8A99AA',
  titleColor: '#1E2A3A',
  subtitleColor: '#6B7A8A',
  inputBg: '#FFFFFF',
  inputBorder: '#E2E8F0',
  inputFocusBorder: '#4A7C6F',
  tableHeaderBg: '#4A7C6F',
  tableHeaderText: '#FFFFFF',
  tableBorder: '#E2E8F0',
  tableRowHover: 'rgba(74, 124, 111, 0.04)',
  primaryBtn: '#4A7C6F',
  primaryBtnHover: '#3d6b5f',
  secondaryBtn: '#8A99AA',
  secondaryBtnHover: '#6B7A8A',
  dangerBtn: '#E53E3E',
  dangerBtnHover: '#C0392B',
  errorBg: '#FEF3F2',
  errorText: '#E53E3E',
  successBg: '#ECFDF5',
  successText: '#10B981',
  statBg: '#FFFFFF',
  statBorder: '#4A7C6F',
  statValue: '#4A7C6F',
  modalBg: '#FFFFFF',
  modalBorder: '#4A7C6F',
  shadow: 'rgba(0, 0, 0, 0.04)',
  addBtn: '#4A7C6F',
  addBtnHover: '#3d6b5f',
  useBtn: '#F59E0B',
  useBtnHover: '#D97706',
  deleteBtn: '#E53E3E',
  deleteBtnHover: '#C0392B',
  editBtn: '#4A7C6F',
  editBtnHover: '#3d6b5f',
  tabActiveBg: '#4A7C6F',
  tabActiveText: '#FFFFFF',
  tabInactiveBg: 'transparent',
  tabInactiveText: '#8A99AA',
  tabBorder: '#E9EDF2',
  paginationBorder: '#E2E8F0',
  selectBg: '#FFFFFF',
};

const GPSDevices = () => {
  const navigate = useNavigate();

  const [stock, setStock] = useState({ total: 0, used: 0, remaining: 0 });
  const [damaged, setDamaged] = useState(0);
  const [maintenance, setMaintenance] = useState(0);

  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);

  const [mode, setMode] = useState('add');

  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [deviceCode, setDeviceCode] = useState('');
  const [serial, setSerial] = useState('');
  const [installDate, setInstallDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState('شغال');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('الكل');

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let result = transactions;
    if (statusFilter !== 'الكل') {
      result = result.filter(t => t.status === statusFilter);
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(t =>
        (t.notes && t.notes.toLowerCase().includes(term)) ||
        (t.serial && t.serial.toLowerCase().includes(term)) ||
        (t.deviceCode && t.deviceCode.toLowerCase().includes(term))
      );
    }
    setFilteredTransactions(result);
  }, [transactions, searchTerm, statusFilter]);

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/gps-stock`);
      setStock(res.data.stock || { total: 0, used: 0, remaining: 0 });
      setTransactions(res.data.transactions || []);
      const allTrans = res.data.transactions || [];
      const damagedCount = allTrans.filter(t => t.status === 'تالف').length;
      const maintenanceCount = allTrans.filter(t => t.status === 'صيانة').length;
      setDamaged(damagedCount);
      setMaintenance(maintenanceCount);
    } catch (err) {
      console.error('Error fetching GPS stock data:', err);
      setMessage('فشل في تحميل البيانات من السيرفر');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (quantity <= 0) {
      setMessage('الكمية يجب أن تكون رقم أكبر من صفر');
      return;
    }
    setLoading(true);
    setMessage('');
    const payload = {
      quantity: parseInt(quantity),
      notes: notes.trim(),
      deviceCode: deviceCode.trim(),
      serial: serial.trim(),
      installDate: installDate,
      status: status
    };
    try {
      if (editingId) {
        await axios.put(`${API_URL}/api/gps-stock/transaction/${editingId}`, payload);
        setMessage('تم تعديل العملية بنجاح');
        setEditingId(null);
      } else if (mode === 'add') {
        await axios.post(`${API_URL}/api/gps-stock/add`, payload);
        setMessage(`تم إضافة ${quantity} جهاز إلى الرصيد بنجاح`);
      } else {
        if (stock.remaining < quantity) {
          setMessage(`❌ الرصيد غير كافي! الرصيد المتبقي حالياً: ${stock.remaining} جهاز`);
          setLoading(false);
          return;
        }
        await axios.post(`${API_URL}/api/gps-stock/use`, payload);
        setMessage(`تم صرف ${quantity} جهاز بنجاح`);
      }
      setQuantity(1);
      setNotes('');
      setDeviceCode('');
      setSerial('');
      setInstallDate(new Date().toISOString().split('T')[0]);
      setStatus('شغال');
      fetchData();
    } catch (err) {
      console.error(err);
      setMessage(err.response?.data?.message || 'حدث خطأ أثناء حفظ البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (trans) => {
    setEditingId(trans._id);
    setMode(trans.type);
    setQuantity(trans.quantity);
    setNotes(trans.notes || '');
    setDeviceCode(trans.deviceCode || '');
    setSerial(trans.serial || '');
    if (trans.installDate) {
      setInstallDate(new Date(trans.installDate).toISOString().split('T')[0]);
    } else {
      setInstallDate(new Date().toISOString().split('T')[0]);
    }
    setStatus(trans.status || 'شغال');
  };

  const handleDelete = async (id) => {
    if (!id) {
      setMessage('خطأ: معرف العملية غير موجود');
      return;
    }
    const confirmDelete = window.confirm('هل أنت متأكد من حذف هذه العملية؟\nسيؤثر ذلك على الرصيد الحالي.');
    if (!confirmDelete) return;
    try {
      setLoading(true);
      await axios.delete(`${API_URL}/api/gps-stock/transaction/${id}`);
      setMessage('تم حذف العملية بنجاح');
      fetchData();
    } catch (err) {
      console.error('Delete error:', err);
      setMessage(err.response?.data?.message || 'فشل في حذف العملية');
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    navigate(-1);
  };

  const handlePressEffect = (e, callback, disabled = false) => {
    if (disabled) return;
    e.currentTarget.style.transform = 'scale(0.96)';
    setTimeout(() => {
      if (e.currentTarget) e.currentTarget.style.transform = 'scale(1)';
    }, 100);
    callback();
  };

  const statusBadge = (status) => {
    const map = {
      'شغال': { bg: '#ECFDF5', color: '#10B981', border: '#86EFAC', icon: '🟢' },
      'تالف': { bg: '#FEF3F2', color: '#E53E3E', border: '#FECACA', icon: '🔴' },
      'صيانة': { bg: '#FEF3E8', color: '#F59E0B', border: '#FDE68A', icon: '🟡' },
    };
    const s = map[status] || { bg: '#F1F5F9', color: '#6B7A8A', border: '#E2E8F0', icon: '⚪' };
    return (
      <span style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        padding: '4px 12px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: '700',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        <span>{s.icon}</span>
        {status}
      </span>
    );
  };

  const typeBadge = (type) => {
    if (type === 'add') {
      return (
        <span style={{
          background: '#ECFDF5',
          color: '#10B981',
          padding: '4px 12px',
          borderRadius: '9999px',
          fontSize: '12px',
          fontWeight: '700',
          whiteSpace: 'nowrap',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          ➕ إضافة رصيد
        </span>
      );
    }
    return (
      <span style={{
        background: '#FEF3E8',
        color: '#F59E0B',
        padding: '4px 12px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: '700',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px'
      }}>
        📤 صرف
      </span>
    );
  };

  return (
    <div style={{
      background: styles.bg,
      minHeight: '100vh',
      direction: 'rtl',
      padding: '20px',
      fontFamily: "'Tajawal', sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800;900&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { background: ${styles.bg}; font-family: 'Tajawal', sans-serif; }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .stat-card, .filter-card, .form-card, .table-card { animation: fadeInUp 0.3s ease both; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${styles.cardBorder}; }
        ::-webkit-scrollbar-thumb { background: ${styles.primaryBtn}; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={goBack}
            style={{
              background: styles.secondaryBtn,
              color: '#FFFFFF',
              border: 'none',
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              fontSize: '22px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.2s ease',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            ←
          </button>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: '900', color: styles.titleColor }}>
              📍 إدارة رصيد أجهزة GPS
            </div>
            <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '2px' }}>
              صرف وإدارة أجهزة التتبع
            </div>
          </div>
        </div>
        <button
          onClick={fetchData}
          style={{
            background: styles.primaryBtn,
            color: 'white',
            border: 'none',
            padding: '10px 22px',
            borderRadius: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            fontFamily: 'Tajawal, sans-serif',
            fontSize: '14px',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
          onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          🔄 تحديث
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        {[
          { icon: '📦', label: 'إجمالي المضاف', value: stock.total, color: styles.statValue, borderColor: '#4A7C6F' },
          { icon: '📤', label: 'المستخدم / المصروف', value: stock.used, color: '#F59E0B', borderColor: '#F59E0B' },
          { icon: '✅', label: 'الرصيد المتبقي', value: stock.remaining, color: '#10B981', borderColor: '#10B981' },
          { icon: '🔴', label: 'الأجهزة التالفة', value: damaged, color: '#E53E3E', borderColor: '#E53E3E' },
          { icon: '🟡', label: 'في الصيانة', value: maintenance, color: '#F59E0B', borderColor: '#F59E0B' },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{
            background: styles.statBg,
            border: `1px solid ${s.borderColor}`,
            borderRadius: '16px',
            padding: '16px',
            textAlign: 'center',
            boxShadow: `0 2px 6px ${styles.shadow}`,
            transition: 'all 0.2s ease',
          }}
          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
          onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ fontSize: '26px', marginBottom: '6px' }}>{s.icon}</div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '12px', color: styles.text3, marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filter-card" style={{
        background: styles.cardBg,
        borderRadius: '16px',
        border: `1px solid ${styles.cardBorder}`,
        padding: '20px',
        marginBottom: '20px',
        boxShadow: `0 2px 6px ${styles.shadow}`,
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'flex-end' }}>
          <div style={{ flex: 2, minWidth: '200px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '13px' }}>🔍 بحث</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث في الملاحظات أو السيريال أو كود المعدة..."
              style={{
                width: '100%',
                padding: '12px 16px',
                border: `1.5px solid ${styles.inputBorder}`,
                borderRadius: '12px',
                background: styles.inputBg,
                color: styles.text,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.2s ease',
              }}
              onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
              onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
            />
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '13px' }}>📊 الحالة</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                border: `1.5px solid ${styles.inputBorder}`,
                borderRadius: '12px',
                background: styles.inputBg,
                color: styles.text,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="الكل">جميع الحالات</option>
              <option value="شغال">🟢 شغال فقط</option>
              <option value="تالف">🔴 تالف فقط</option>
              <option value="صيانة">🟡 في الصيانة فقط</option>
            </select>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="form-card" style={{
        background: styles.cardBg,
        borderRadius: '16px',
        border: `1px solid ${styles.cardBorder}`,
        marginBottom: '20px',
        overflow: 'hidden',
        boxShadow: `0 2px 6px ${styles.shadow}`,
      }}>
        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: `1px solid ${styles.tabBorder}`,
          background: styles.cardBg,
        }}>
          <button
            onClick={() => { setMode('add'); setEditingId(null); }}
            style={{
              flex: 1,
              padding: '14px 20px',
              border: 'none',
              borderBottom: mode === 'add' && !editingId ? `3px solid ${styles.addBtn}` : '3px solid transparent',
              background: mode === 'add' && !editingId ? 'rgba(74, 124, 111, 0.05)' : 'transparent',
              color: mode === 'add' && !editingId ? styles.addBtn : styles.text3,
              fontWeight: mode === 'add' && !editingId ? '800' : '600',
              fontFamily: 'Tajawal, sans-serif',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            ➕ إضافة رصيد (مشتريات)
          </button>
          <button
            onClick={() => { setMode('use'); setEditingId(null); }}
            style={{
              flex: 1,
              padding: '14px 20px',
              border: 'none',
              borderBottom: mode === 'use' && !editingId ? `3px solid ${styles.useBtn}` : '3px solid transparent',
              background: mode === 'use' && !editingId ? 'rgba(245, 158, 11, 0.05)' : 'transparent',
              color: mode === 'use' && !editingId ? styles.useBtn : styles.text3,
              fontWeight: mode === 'use' && !editingId ? '800' : '600',
              fontFamily: 'Tajawal, sans-serif',
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            📤 صرف / استخدام جهاز
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ padding: '24px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الكمية *</label>
                <input 
                  type="number" 
                  value={quantity} 
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  min="1" 
                  required
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: `1.5px solid ${styles.inputBorder}`,
                    borderRadius: '12px',
                    background: styles.inputBg,
                    color: styles.text,
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                  onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الحالة</label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: `1.5px solid ${styles.inputBorder}`,
                    borderRadius: '12px',
                    background: styles.inputBg,
                    color: styles.text,
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="شغال">🟢 شغال (افتراضي)</option>
                  <option value="تالف">🔴 تالف</option>
                  <option value="صيانة">🟡 في الصيانة</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>كود المعدة (اختياري)</label>
                <input 
                  type="text" 
                  value={deviceCode} 
                  onChange={(e) => setDeviceCode(e.target.value)}
                  placeholder="مثال: EQ-2026-001"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: `1.5px solid ${styles.inputBorder}`,
                    borderRadius: '12px',
                    background: styles.inputBg,
                    color: styles.text,
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                  onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>سيريال الجهاز (اختياري)</label>
                <input 
                  type="text" 
                  value={serial} 
                  onChange={(e) => setSerial(e.target.value)}
                  placeholder="GPS-123456"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: `1.5px solid ${styles.inputBorder}`,
                    borderRadius: '12px',
                    background: styles.inputBg,
                    color: styles.text,
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                  onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>
                {mode === 'add' ? 'ملاحظات عن الإضافة (اختياري)' : 'أين تم استخدام / تركيب الجهاز؟'}
              </label>
              <textarea 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)}
                placeholder={mode === 'add' ? "شراء جديد من المورد ..." : "تركيب على سيارة عميل محمد - لوحة 1234 - مشروع المهندسين"}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: `1.5px solid ${styles.inputBorder}`,
                  borderRadius: '12px',
                  background: styles.inputBg,
                  color: styles.text,
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  minHeight: '80px',
                  resize: 'vertical',
                }}
                onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>تاريخ التركيب (للصرف فقط)</label>
              <input 
                type="date" 
                value={installDate} 
                onChange={(e) => setInstallDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: `1.5px solid ${styles.inputBorder}`,
                  borderRadius: '12px',
                  background: styles.inputBg,
                  color: styles.text,
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                }}
                onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '700',
                color: 'white',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                fontFamily: 'Tajawal, sans-serif',
                transition: 'all 0.2s ease',
                background: editingId ? styles.editBtn : (mode === 'add' ? styles.addBtn : styles.useBtn),
              }}
              onMouseDown={e => { if (!loading) e.currentTarget.style.transform = 'scale(0.98)'; }}
              onMouseUp={e => { if (!loading) e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {loading ? '⏳ جاري الحفظ...' : editingId ? '💾 حفظ التعديل' : mode === 'add' ? '➕ إضافة إلى الرصيد' : '✅ تأكيد الصرف'}
            </button>
          </div>
        </form>

        {message && (
          <div style={{
            margin: '0 24px 24px 24px',
            padding: '12px 16px',
            borderRadius: '12px',
            textAlign: 'center',
            fontWeight: '600',
            fontSize: '14px',
            background: message.includes('تم') || message.includes('نجاح') ? styles.successBg : styles.errorBg,
            color: message.includes('تم') || message.includes('نجاح') ? styles.successText : styles.errorText,
            borderRight: `4px solid ${message.includes('تم') || message.includes('نجاح') ? styles.successText : styles.errorText}`,
          }}>
            {message.includes('تم') || message.includes('نجاح') ? '✓' : '⚠️'} {message}
          </div>
        )}
      </div>

      {/* Table Card */}
      <div className="table-card" style={{
        background: styles.cardBg,
        borderRadius: '16px',
        border: `1px solid ${styles.cardBorder}`,
        overflow: 'hidden',
        boxShadow: `0 2px 6px ${styles.shadow}`,
      }}>
        <div style={{
          padding: '20px 24px',
          borderBottom: `1px solid ${styles.cardBorder}`,
          background: styles.cardBg,
        }}>
          <div style={{ fontSize: '1.1rem', fontWeight: '800', color: styles.titleColor }}>سجل العمليات والصرف</div>
          <div style={{ fontSize: '0.8rem', color: styles.text3, marginTop: '4px' }}>إجمالي العمليات: {filteredTransactions.length}</div>
        </div>

        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
            <thead>
              <tr style={{ background: styles.tableHeaderBg }}>
                {['التاريخ', 'النوع', 'الكمية', 'كود المعدة', 'سيريال', 'الحالة', 'الملاحظات / المكان', 'إجراءات'].map((h, i) => (
                  <th key={i} style={{
                    padding: '14px 10px',
                    color: styles.tableHeaderText,
                    textAlign: 'center',
                    fontWeight: '800',
                    fontSize: '13px',
                    whiteSpace: 'nowrap',
                    border: `1px solid ${styles.tableHeaderBg}`,
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '14px' }}>
                    <div>📭</div>
                    <div style={{ marginTop: '8px' }}>لا توجد عمليات مطابقة للفلاتر المختارة</div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr
                    key={t._id}
                    style={{ transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {new Date(t.createdAt || t.date).toLocaleDateString('ar-EG')}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {typeBadge(t.type)}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {t.quantity}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', fontFamily: 'monospace', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {t.deviceCode || '-'}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', fontFamily: 'monospace', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {t.serial || '-'}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      {statusBadge(t.status)}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}`, maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={t.notes}>
                      {t.notes || '-'}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => handleEdit(t)}
                          title="تعديل"
                          style={{
                            background: 'rgba(74, 124, 111, 0.1)',
                            border: 'none',
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            color: styles.primaryBtn,
                            transition: 'all 0.2s ease'
                          }}
                          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
                          onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(t._id)}
                          title="حذف"
                          style={{
                            background: 'rgba(229, 62, 62, 0.1)',
                            border: 'none',
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            color: styles.dangerBtn,
                            transition: 'all 0.2s ease'
                          }}
                          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
                          onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GPSDevices;
