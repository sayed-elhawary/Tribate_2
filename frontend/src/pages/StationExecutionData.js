// frontend/src/pages/StationExecutionData.js
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ثابت الألوان - نفس تصميم الملفات السابقة (وضع نهاري فقط)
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
};

export default function StationExecutionData() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Fetch Data
  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/station-execution`);
      const result = res.data;
      const list = result.success ? result.data || [] : [];
      setData(list);
      setFilteredData(list);
    } catch (err) {
      console.error(err);
      setError('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Search
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredData(data);
      return;
    }
    const term = searchTerm.toLowerCase().trim();
    setFilteredData(data.filter(item =>
      item.employeeName?.toLowerCase().includes(term) ||
      item.employeeCode?.toLowerCase().includes(term) ||
      item.location?.toLowerCase().includes(term)
    ));
  }, [searchTerm, data]);

  const [formData, setFormData] = useState({
    employeeCode: '',
    employeeName: '',
    phone: '',
    location: ''
  });

  const openModal = (item = null) => {
    setError('');
    setSuccess('');
    if (item) {
      setEditingItem(item);
      setFormData({
        employeeCode: item.employeeCode || '',
        employeeName: item.employeeName || '',
        phone: item.phone || '',
        location: item.location || ''
      });
    } else {
      setEditingItem(null);
      setFormData({ employeeCode: '', employeeName: '', phone: '', location: '' });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (editingItem) {
        await axios.put(`${API_URL}/api/station-execution/${editingItem._id}`, formData);
        setSuccess('✅ تم تعديل البيانات بنجاح');
      } else {
        await axios.post(`${API_URL}/api/station-execution`, formData);
        setSuccess('✅ تم إضافة السجل بنجاح');
      }
      setModalOpen(false);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/station-execution/${id}`);
      setSuccess('✅ تم الحذف بنجاح');
      setDeleteConfirm(null);
      await fetchData();
    } catch (err) {
      setError('فشل في عملية الحذف');
    }
  };

  // تأثير الضغط للأزرار
  const handlePressEffect = (e, callback, disabled = false) => {
    if (disabled) return;
    e.currentTarget.style.transform = 'scale(0.96)';
    setTimeout(() => {
      if (e.currentTarget) e.currentTarget.style.transform = 'scale(1)';
    }, 100);
    callback();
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
        .card-animate { animation: fadeInUp 0.3s ease both; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${styles.cardBorder}; }
        ::-webkit-scrollbar-thumb { background: ${styles.primaryBtn}; border-radius: 4px; }
        button { transition: all 0.2s ease; }
        button:active { transform: scale(0.96); }
        input, select, textarea { transition: all 0.2s ease; }
        input:focus, select:focus, textarea:focus {
          border-color: ${styles.inputFocusBorder} !important;
          box-shadow: 0 0 0 3px rgba(74, 124, 111, 0.1) !important;
          outline: none;
        }
      `}</style>

      <div className="card-animate" style={{
        background: styles.cardBg,
        borderRadius: '24px',
        border: `1px solid ${styles.cardBorder}`,
        padding: '28px',
        boxShadow: `0 4px 12px ${styles.shadow}`,
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
          paddingBottom: '20px',
          borderBottom: `2px solid ${styles.cardBorder}`,
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => navigate('/dashboard')}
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
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              ←
            </button>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: '900', color: styles.titleColor }}>
                📍 بيانات تنفيذ المحطة
              </div>
              <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '2px' }}>
                إدارة بيانات الموظفين المنفذين في المحطات
              </div>
            </div>
          </div>
          <button
            onClick={() => openModal()}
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
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            ➕ إضافة سجل جديد
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div style={{
            background: styles.errorBg,
            color: styles.errorText,
            padding: '12px 16px',
            borderRadius: '12px',
            marginBottom: '20px',
            borderRight: `4px solid ${styles.errorText}`,
            fontSize: '0.85rem',
            fontWeight: '600'
          }}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div style={{
            background: styles.successBg,
            color: styles.successText,
            padding: '12px 16px',
            borderRadius: '12px',
            marginBottom: '20px',
            borderRight: `4px solid ${styles.successText}`,
            fontSize: '0.85rem',
            fontWeight: '600'
          }}>
            ✓ {success}
          </div>
        )}

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '24px' }}>
          <input
            type="text"
            placeholder="🔍 ابحث باسم الموظف أو الكود أو الموقع..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '14px 20px 14px 48px',
              border: `1.5px solid ${styles.inputBorder}`,
              borderRadius: '14px',
              background: styles.inputBg,
              color: styles.text,
              fontSize: '15px',
              fontFamily: 'Tajawal, sans-serif',
              outline: 'none',
            }}
            onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
            onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
          />
          <span style={{
            position: 'absolute',
            left: '18px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: styles.text3,
            fontSize: '1.1rem'
          }}>🔎</span>
        </div>

        {/* Table */}
        <div style={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          borderRadius: '16px',
          border: `1px solid ${styles.tableBorder}`
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
            <thead>
              <tr style={{ background: styles.tableHeaderBg }}>
                {['#', 'كود الموظف', 'اسم الموظف', 'رقم التلفون', 'الموقع / المحطة', 'إجراءات'].map((h, i) => (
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
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '15px' }}>
                    ⏳ جاري التحميل...
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '14px' }}>
                    {searchTerm ? '📭 لا توجد نتائج تطابق البحث' : '📭 لا توجد بيانات حتى الآن'}
                  </td>
                </tr>
              ) : (
                filteredData.map((item, idx) => (
                  <tr
                    key={item._id}
                    style={{ transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text3, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{idx + 1}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', color: styles.primaryBtn, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{item.employeeCode}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{item.employeeName}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', direction: 'ltr', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{item.phone}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{item.location}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => openModal(item)}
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
                          onClick={() => setDeleteConfirm(item)}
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

      {/* Modal Add/Edit */}
      {modalOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', zIndex: 200, padding: '16px',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: styles.modalBg,
              borderRadius: '24px',
              width: '100%',
              maxWidth: '800px',
              maxHeight: '90vh',
              overflow: 'auto',
              border: `1px solid ${styles.modalBorder}`,
              boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
            }}
          >
            <div style={{
              padding: '20px 24px',
              borderBottom: `1px solid ${styles.cardBorder}`,
              fontSize: '1.2rem',
              fontWeight: '800',
              color: styles.titleColor,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'sticky',
              top: 0,
              background: styles.modalBg,
              zIndex: 1,
            }}>
              <span>{editingItem ? '✏️ تعديل بيانات الموظف' : '➕ إضافة موظف جديد'}</span>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: styles.text3 }}
              >✕</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>كود الموظف *</label>
                    <input
                      type="text"
                      required
                      value={formData.employeeCode}
                      onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '14px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اسم الموظف *</label>
                    <input
                      type="text"
                      required
                      value={formData.employeeName}
                      onChange={(e) => setFormData({ ...formData, employeeName: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '14px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم التلفون *</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '14px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        direction: 'ltr',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الموقع / المحطة *</label>
                    <input
                      type="text"
                      required
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '14px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                </div>
              </div>

              <div style={{
                padding: '16px 24px',
                borderTop: `1px solid ${styles.cardBorder}`,
                display: 'flex',
                gap: '12px',
                justifyContent: 'flex-end',
              }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{
                    background: styles.secondaryBtn,
                    color: 'white',
                    border: 'none',
                    padding: '10px 24px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                  }}
                  onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
                  onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    background: styles.primaryBtn,
                    color: 'white',
                    border: 'none',
                    padding: '10px 28px',
                    borderRadius: '12px',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                    fontWeight: '700',
                    fontFamily: 'Tajawal, sans-serif',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                  }}
                  onMouseDown={e => { if (!submitting) e.currentTarget.style.transform = 'scale(0.96)'; }}
                  onMouseUp={e => { if (!submitting) e.currentTarget.style.transform = 'scale(1)'; }}
                >
                  {submitting ? '⏳ جاري الحفظ...' : (editingItem ? '💾 حفظ التعديلات' : '➕ إضافة السجل')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setDeleteConfirm(null); }}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', zIndex: 200,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: styles.modalBg,
              borderRadius: '24px',
              padding: '28px 24px',
              maxWidth: '360px',
              width: '90%',
              textAlign: 'center',
              border: `1px solid ${styles.dangerBtn}`,
              boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
            }}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🗑️</div>
            <div style={{ fontSize: '1.1rem', fontWeight: '800', color: styles.dangerBtn, marginBottom: '10px' }}>تأكيد الحذف</div>
            <div style={{ marginBottom: '20px', color: styles.text2, lineHeight: '1.5' }}>
              هل أنت متأكد من حذف<br />
              <strong style={{ color: styles.dangerBtn }}>{deleteConfirm.employeeName}</strong>؟<br />
              <span style={{ color: styles.text3, fontSize: '12px' }}>لا يمكن التراجع</span>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setDeleteConfirm(null)}
                style={{
                  flex: 1, background: styles.secondaryBtn, color: 'white',
                  border: 'none', padding: '12px',
                  borderRadius: '12px', cursor: 'pointer', fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px', fontWeight: '600', transition: 'all 0.2s',
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                إلغاء
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm._id)}
                style={{
                  flex: 1, background: styles.dangerBtn, color: 'white',
                  border: 'none', padding: '12px',
                  borderRadius: '12px', cursor: 'pointer', fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px', fontWeight: '700', transition: 'all 0.2s',
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                نعم، حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
