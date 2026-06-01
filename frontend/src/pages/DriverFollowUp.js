// frontend/src/pages/DriverFollowUp.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ثابت الألوان - نفس تصميم EquipmentSims (وضع نهاري فقط)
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
  tabActiveBg: '#4A7C6F',
  tabActiveText: '#FFFFFF',
  tabInactiveBg: 'transparent',
  tabInactiveText: '#8A99AA',
  tabBorder: '#E9EDF2',
  paginationBorder: '#E2E8F0',
  paginationHover: '#EEF5F3',
  selectBg: '#FFFFFF',
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    }
    return dateString;
  } catch {
    return '—';
  }
};

const getTodayDate = () => {
  const today = new Date();
  const day = today.getDate().toString().padStart(2, '0');
  const month = (today.getMonth() + 1).toString().padStart(2, '0');
  const year = today.getFullYear();
  return `${day} / ${month} / ${year}`;
};

// دالة تصدير PDF مع الحقل الجديد "اتجاهات المندوب"
const exportToPDF = async (drivers) => {
  if (!drivers || drivers.length === 0) {
    alert('لا توجد بيانات للتصدير');
    return;
  }

  try {
    const currentDate = getTodayDate();
    const currentYear = new Date().getFullYear();
    let allRows = '';

    drivers.forEach((item, index) => {
      const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
      allRows += `
        <tr style="background:${rowBg};">
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">${index + 1}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-weight:bold;font-size:12px;color:#4A7C6F;">${item.code || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">${item.carType || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">
            <span style="background:${item.carCategory === 'ملاكي' ? '#dcfce7' : '#fed7aa'};padding:3px 10px;border-radius:14px;font-size:11px;">
              ${item.carCategory || '-'}
            </span>
          </td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">${item.management || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">${item.delegateName || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;">${item.delegateDirections || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-size:12px;direction:ltr;">${item.plateNumber || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;font-weight:bold;font-size:12px;">${item.driverName || 'بدون سائق'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;direction:ltr;font-size:12px;">${item.phoneNumber || '-'}</td>
          <td style="padding:10px 8px;border:1px solid #e2e8f0;text-align:center;">
            <span style="background:${item.status === 'نشطة' ? '#e0f2fe' : item.status === 'تحت الصيانة' ? '#fef3c7' : '#fee2e2'};padding:5px 12px;border-radius:20px;font-size:11px;font-weight:600;color:${item.status === 'نشطة' ? '#1e40af' : '#b45309'};">
              ${item.status || 'نشطة'}
            </span>
          </td>
        </tr>`;
    });

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.top = '-99999px';
    iframe.style.left = '-99999px';
    iframe.style.width = '1480px';
    iframe.style.height = '10000px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800&display=swap');
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family:'Tajawal',sans-serif; background:white; direction:rtl; }
          table { width:100%; border-collapse:collapse; }
          th, td { border:1px solid #e2e8f0; padding:10px 8px; text-align:center; font-size:12px; }
          #section-header { padding:50px 40px 30px 40px; }
          #section-all { padding:0 40px 40px 40px; }
        </style>
      </head>
      <body>
        <div id="section-header">
          <div style="text-align:center;padding-bottom:25px;border-bottom:4px solid #4A7C6F;">
            <h1 style="color:#1E2A3A;margin:0;font-size:28px;font-weight:900;">شركة النيل للخرسانة الجاهزة</h1>
            <h2 style="color:#4A7C6F;margin:12px 0 8px 0;font-size:20px;font-weight:700;">إدارة العلاقات العامة والأمن</h2>
            <p style="color:#6B7A8A;font-size:15px;margin-top:12px;">التاريخ : ${currentDate}</p>
            <h3 style="color:#1E2A3A;margin:20px 0 6px 0;font-size:23px;font-weight:800;">أسماء وأرقام المستلمين لسيارات الشركة</h3>
            <p style="color:#6B7A8A;font-size:13px;margin-top:6px;">إجمالي عدد السيارات: ${drivers.length}</p>
          </div>
        </div>
        <div id="section-all">
          <table style="font-size:12px;">
            <thead>
              <tr style="background:#4A7C6F;color:white;">
                <th style="padding:12px 8px;width:45px;">م</th>
                <th style="padding:12px 8px;">كود</th>
                <th style="padding:12px 8px;">النوع</th>
                <th style="padding:12px 8px;">الفئة</th>
                <th style="padding:12px 8px;">الإدارة</th>
                <th style="padding:12px 8px;">اسم المندوب</th>
                <th style="padding:12px 8px;">اتجاهات المندوب</th>
                <th style="padding:12px 8px;">رقم اللوحة</th>
                <th style="padding:12px 8px;">اسم السائق</th>
                <th style="padding:12px 8px;">رقم الموبيل</th>
                <th style="padding:12px 8px;width:90px;">الحالة</th>
              </tr>
            </thead>
            <tbody>${allRows}</tbody>
          </table>
        </div>
        <div style="padding:30px;text-align:center;color:#6B7A8A;font-size:11px;border-top:1px solid #e2e8f0;">
          نظام متابعة سائقين الإدارة - NileMix Management System © ${currentYear}
        </div>
      </body>
      </html>
    `);
    iframeDoc.close();

    await new Promise(resolve => setTimeout(resolve, 900));

    const scale = 2.6;
    const captureSection = async (sectionId) => {
      const el = iframeDoc.getElementById(sectionId);
      if (!el) return null;
      return await html2canvas(el, {
        scale,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        windowWidth: 1480,
      });
    };

    const canvasHeader = await captureSection('section-header');
    const canvasAll = await captureSection('section-all');
    document.body.removeChild(iframe);

    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const PAGE_W = pdf.internal.pageSize.getWidth();
    const PAGE_H = pdf.internal.pageSize.getHeight();
    const mmHeight = (canvas) => (canvas.height * PAGE_W) / canvas.width;

    const drawCanvas = (canvas, cursorY) => {
      if (!canvas) return cursorY;
      const imgH_mm = mmHeight(canvas);
      let remaining = imgH_mm;
      let srcY = 0;
      let y = cursorY;

      while (remaining > 0) {
        const spaceLeft = PAGE_H - y;
        if (spaceLeft < 5) {
          pdf.addPage();
          y = 0;
          continue;
        }
        const chunkH = Math.min(remaining, spaceLeft);
        const ratio = chunkH / imgH_mm;
        const chunkPx = Math.ceil(canvas.height * ratio);
        const tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = canvas.width;
        tmpCanvas.height = chunkPx;
        const ctx = tmpCanvas.getContext('2d');
        ctx.drawImage(canvas, 0, srcY, canvas.width, chunkPx, 0, 0, canvas.width, chunkPx);
        pdf.addImage(tmpCanvas.toDataURL('image/png'), 'PNG', 0, y, PAGE_W, chunkH);
        y += chunkH;
        srcY += chunkPx;
        remaining -= chunkH;
        if (remaining > 2 && y >= PAGE_H - 2) {
          pdf.addPage();
          y = 0;
        }
      }
      return y;
    };

    let cursorY = 0;
    cursorY = drawCanvas(canvasHeader, cursorY);
    cursorY = drawCanvas(canvasAll, cursorY);

    const fileName = `NileMix_سائقين_الإدارة_${new Date().toISOString().slice(0, 10)}.pdf`;
    pdf.save(fileName);
    alert(`✅ تم تصدير PDF بنجاح\nعدد السيارات: ${drivers.length}`);

  } catch (error) {
    console.error('خطأ في تصدير PDF:', error);
    alert('❌ حدث خطأ أثناء تصدير PDF');
  }
};

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

export default function DriverFollowUp() {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [formData, setFormData] = useState({
    code: '',
    carType: '',
    management: '',
    delegateName: '',
    delegateDirections: '',
    plateNumber: '',
    driverName: '',
    phoneNumber: '',
    notes: '',
    carCategory: 'ملاكي',
    status: 'نشطة'
  });

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/driver-followup`);
      if (!res.ok) throw new Error('فشل في تحميل البيانات');
      const data = await res.json();
      setDrivers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDrivers(); }, []);

  const handleSave = async () => {
    if (!formData.code || !formData.carType || !formData.plateNumber) {
      alert('يرجى ملء الحقول المطلوبة: الكود، نوع السيارة، ورقم اللوحة');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        code: formData.code.trim().toUpperCase(),
        carType: formData.carType.trim(),
        management: formData.management?.trim() || '',
        delegateName: formData.delegateName?.trim() || '',
        delegateDirections: formData.delegateDirections?.trim() || '',
        plateNumber: formData.plateNumber.trim(),
        driverName: formData.driverName?.trim() || '',
        phoneNumber: formData.phoneNumber?.trim() || '',
        notes: formData.notes?.trim() || '',
        carCategory: formData.carCategory,
        status: formData.status
      };

      const method = editingDriver ? 'PUT' : 'POST';
      const url = editingDriver
        ? `${API_URL}/api/driver-followup/${editingDriver._id}`
        : `${API_URL}/api/driver-followup`;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'فشل في الحفظ');

      await fetchDrivers();
      setShowModal(false);
      setSuccess(editingDriver ? '✅ تم تعديل البيانات بنجاح' : '✅ تم إضافة السائق بنجاح');
      setTimeout(() => setSuccess(''), 3000);

      setFormData({
        code: '', carType: '', management: '', delegateName: '', delegateDirections: '',
        plateNumber: '', driverName: '', phoneNumber: '', notes: '',
        carCategory: 'ملاكي', status: 'نشطة'
      });
      setEditingDriver(null);
    } catch (err) {
      console.error('Save error:', err);
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/driver-followup/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('فشل في الحذف');
      await fetchDrivers();
      setDeleteConfirm(null);
      setSuccess('✅ تم الحذف بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (drivers.length === 0) { alert('⚠️ لا توجد بيانات للتصدير'); return; }
    setPdfLoading(true);
    try { await exportToPDF(drivers); } catch (err) { alert('❌ حدث خطأ أثناء تصدير PDF'); } finally { setPdfLoading(false); }
  };

  const openModal = (driver = null) => {
    setError('');
    if (driver) {
      setEditingDriver(driver);
      setFormData({
        code: driver.code || '',
        carType: driver.carType || '',
        management: driver.management || '',
        delegateName: driver.delegateName || '',
        delegateDirections: driver.delegateDirections || '',
        plateNumber: driver.plateNumber || '',
        driverName: driver.driverName || '',
        phoneNumber: driver.phoneNumber || '',
        notes: driver.notes || '',
        carCategory: driver.carCategory || 'ملاكي',
        status: driver.status || 'نشطة'
      });
    } else {
      setEditingDriver(null);
      setFormData({
        code: '', carType: '', management: '', delegateName: '', delegateDirections: '',
        plateNumber: '', driverName: '', phoneNumber: '', notes: '',
        carCategory: 'ملاكي', status: 'نشطة'
      });
    }
    setShowModal(true);
  };

  // إحصائيات
  const activeCars = drivers.filter(d => d.status === 'نشطة').length;
  const maintenanceCars = drivers.filter(d => d.status === 'تحت الصيانة').length;
  const noDriverCars = drivers.filter(d => !d.driverName || d.driverName.trim() === '').length;

  // فلترة حسب التاب
  const filteredDrivers = drivers.filter(d => {
    if (activeTab === 'active') return d.status === 'نشطة';
    if (activeTab === 'maintenance') return d.status === 'تحت الصيانة';
    return true;
  });

  // pagination
  const totalPages = Math.ceil(filteredDrivers.length / rowsPerPage);
  const paginatedDrivers = filteredDrivers.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const handleTabChange = (tab) => { setActiveTab(tab); setCurrentPage(1); };

  const statusBadge = (status) => {
    const map = {
      'نشطة': { bg: '#ECFDF5', color: '#10B981', border: '#86EFAC' },
      'تحت الصيانة': { bg: '#FEF3E8', color: '#F59E0B', border: '#FDE68A' },
      'موقوفة': { bg: '#FEF3F2', color: '#E53E3E', border: '#FECACA' },
      'مباعة': { bg: '#EEF5F3', color: '#4A7C6F', border: '#E2E8F0' },
      'بدون سائق': { bg: '#FEF3F2', color: '#E53E3E', border: '#FECACA' },
    };
    const s = map[status] || { bg: '#F1F5F9', color: '#6B7A8A', border: '#E2E8F0' };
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
        display: 'inline-block'
      }}>
        {status}
      </span>
    );
  };

  const categoryBadge = (cat) => {
    const map = {
      'ملاكي': { bg: '#ECFDF5', color: '#10B981' },
      'نقل': { bg: '#FEF3E8', color: '#F59E0B' },
      'أجرة': { bg: '#EFF6FF', color: '#3B82F6' },
      'ميني باص': { bg: '#EEF5F3', color: '#4A7C6F' },
      'أخرى': { bg: '#F1F5F9', color: '#6B7A8A' },
    };
    const s = map[cat] || { bg: '#F1F5F9', color: '#6B7A8A' };
    return (
      <span style={{
        background: s.bg,
        color: s.color,
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: '600',
        whiteSpace: 'nowrap',
        display: 'inline-block'
      }}>
        {cat}
      </span>
    );
  };

  const handlePressEffect = (e, callback, disabled = false) => {
    if (disabled) return;
    e.currentTarget.style.transform = 'scale(0.96)';
    const timer = setTimeout(() => {
      if (e.currentTarget) e.currentTarget.style.transform = 'scale(1)';
    }, 100);
    callback();
    return () => clearTimeout(timer);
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
        .stat-card, .table-card { animation: fadeInUp 0.3s ease both; }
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
              transition: 'all 0.2s ease',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            ←
          </button>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: '900', color: styles.titleColor }}>
              🚗 متابعة سائقين الإدارة
            </div>
            <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '2px' }}>
              أسماء وأرقام المستلمين لسيارات الشركة
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={handleExportPDF}
            disabled={pdfLoading || drivers.length === 0}
            style={{
              background: styles.primaryBtn,
              color: 'white',
              border: 'none',
              padding: '10px 22px',
              borderRadius: '12px',
              fontWeight: '700',
              cursor: pdfLoading || drivers.length === 0 ? 'not-allowed' : 'pointer',
              opacity: pdfLoading || drivers.length === 0 ? 0.6 : 1,
              fontFamily: 'Tajawal, sans-serif',
              fontSize: '14px',
              transition: 'all 0.2s ease',
            }}
            onMouseDown={e => { if (!pdfLoading && drivers.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
            onMouseUp={e => { if (!pdfLoading && drivers.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
          >
            {pdfLoading ? '⏳ جاري...' : '📄 PDF'}
          </button>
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
              transition: 'all 0.2s ease',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            ➕ إضافة
          </button>
        </div>
      </div>

      {/* Company Header */}
      <div style={{
        background: styles.cardBg,
        borderRadius: '24px',
        border: `1px solid ${styles.cardBorder}`,
        padding: '20px 24px',
        marginBottom: '20px',
        textAlign: 'center',
        boxShadow: `0 2px 8px ${styles.shadow}`,
      }}>
        <div style={{ fontSize: '1.2rem', fontWeight: '900', color: styles.titleColor }}>شركة النيل للخرسانة الجاهزة</div>
        <div style={{ fontSize: '0.95rem', color: styles.subtitleColor, marginTop: '4px' }}>إدارة العلاقات العامة والأمن</div>
        <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '4px' }}>التاريخ : {getTodayDate()}</div>
        <div style={{ fontSize: '1rem', fontWeight: '800', color: styles.titleColor, marginTop: '8px' }}>أسماء وأرقام المستلمين لسيارات الشركة</div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        {[
          { icon: '🚗', label: 'إجمالي السيارات', value: drivers.length, color: styles.titleColor },
          { icon: '✅', label: 'سيارات نشطة', value: activeCars, color: '#10B981' },
          { icon: '🔧', label: 'تحت الصيانة', value: maintenanceCars, color: '#F59E0B' },
          { icon: '👤', label: 'بدون سائق', value: noDriverCars, color: '#E53E3E' },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{
            background: styles.statBg,
            border: `1px solid ${styles.statBorder}`,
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

      {/* Alerts */}
      {error && (
        <div style={{ background: styles.errorBg, color: styles.errorText, padding: '12px 16px', borderRadius: '12px', marginBottom: '16px', borderRight: `4px solid ${styles.errorText}`, fontSize: '0.85rem', fontWeight: '600' }}>
          ⚠️ {error}
        </div>
      )}
      {success && (
        <div style={{ background: styles.successBg, color: styles.successText, padding: '12px 16px', borderRadius: '12px', marginBottom: '16px', borderRight: `4px solid ${styles.successText}`, fontSize: '0.85rem', fontWeight: '600' }}>
          ✓ {success}
        </div>
      )}

      {/* Table Card */}
      <div className="table-card" style={{
        background: styles.cardBg,
        borderRadius: '24px',
        border: `1px solid ${styles.cardBorder}`,
        overflow: 'hidden',
        boxShadow: `0 2px 8px ${styles.shadow}`,
      }}>
        {/* Tabs */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0',
          borderBottom: `1px solid ${styles.tabBorder}`,
          padding: '0 20px',
          background: styles.cardBg,
        }}>
          {[
            { key: 'all', label: `🚗 الكل (${drivers.length})` },
            { key: 'active', label: `✅ نشطة (${activeCars})` },
            { key: 'maintenance', label: `🔧 تحت الصيانة (${maintenanceCars})` },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              style={{
                padding: '14px 20px',
                border: 'none',
                borderBottom: activeTab === tab.key ? `3px solid ${styles.primaryBtn}` : '3px solid transparent',
                background: 'transparent',
                color: activeTab === tab.key ? styles.titleColor : styles.text3,
                fontWeight: activeTab === tab.key ? '800' : '600',
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '13px',
                cursor: 'pointer',
                marginBottom: '-1px',
                transition: 'all 0.2s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
            <thead>
              <tr style={{ background: styles.tableHeaderBg }}>
                {['#', 'نوع السيارة', 'كود السيارة', 'الفئة', 'الإدارة', 'اسم المندوب', 'اتجاهات المندوب', 'رقم اللوحة', 'اسم السائق', 'رقم الموبيل', 'الحالة', 'إجراءات'].map((h, i) => (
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
                  <td colSpan="12" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '15px' }}>
                    ⏳ جاري التحميل...
                  </td>
                </tr>
              ) : paginatedDrivers.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '14px' }}>
                    📭 لا توجد بيانات مسجلة
                  </td>
                </tr>
              ) : (
                paginatedDrivers.map((driver, idx) => {
                  const globalIdx = (currentPage - 1) * rowsPerPage + idx;
                  const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
                  return (
                    <tr
                      key={driver._id}
                      style={{ background: rowBg, transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover}
                      onMouseLeave={e => e.currentTarget.style.background = rowBg}
                    >
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text3, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{globalIdx + 1}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.carType}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', color: styles.primaryBtn, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.code}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>{categoryBadge(driver.carCategory)}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.management || '-'}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text, fontSize: '13px', fontWeight: driver.delegateName ? '600' : 'normal', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.delegateName || '-'}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.delegateDirections || '-'}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', direction: 'ltr', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.plateNumber}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: driver.driverName ? 'bold' : 'normal', color: driver.driverName ? styles.primaryBtn : styles.text3, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.driverName || 'بدون سائق'}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', direction: 'ltr', color: styles.text, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{driver.phoneNumber || '-'}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>{statusBadge(driver.status)}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button
                            onClick={() => openModal(driver)}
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
                            onClick={() => setDeleteConfirm(driver)}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredDrivers.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 20px',
            borderTop: `1px solid ${styles.tableBorder}`,
            flexWrap: 'wrap',
            gap: '12px',
            background: styles.cardBg,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: styles.text3, fontSize: '13px' }}>
              <span>عرض</span>
              <select
                value={rowsPerPage}
                onChange={e => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: `1.5px solid ${styles.inputBorder}`,
                  background: styles.selectBg,
                  color: styles.text,
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                {ROWS_PER_PAGE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              <span>صفوف</span>
            </div>
            <div style={{ color: styles.text3, fontSize: '13px' }}>
              صفحة {currentPage} من {totalPages || 1}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${styles.paginationBorder}`,
                  background: styles.cardBg,
                  color: currentPage === 1 ? styles.text3 : styles.titleColor,
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1,
                  transition: 'all 0.2s',
                }}
              >
                السابق
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let page;
                if (totalPages <= 5) page = i + 1;
                else if (currentPage <= 3) page = i + 1;
                else if (currentPage >= totalPages - 2) page = totalPages - 4 + i;
                else page = currentPage - 2 + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    style={{
                      padding: '7px 13px',
                      borderRadius: '8px',
                      border: `1px solid ${currentPage === page ? styles.primaryBtn : styles.paginationBorder}`,
                      background: currentPage === page ? styles.primaryBtn : styles.cardBg,
                      color: currentPage === page ? '#ffffff' : styles.text,
                      fontFamily: 'Tajawal, sans-serif',
                      fontSize: '13px',
                      fontWeight: currentPage === page ? '800' : '500',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                style={{
                  padding: '7px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${styles.paginationBorder}`,
                  background: styles.cardBg,
                  color: currentPage === totalPages ? styles.text3 : styles.titleColor,
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: currentPage === totalPages || totalPages === 0 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages || totalPages === 0 ? 0.5 : 1,
                  transition: 'all 0.2s',
                }}
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div
          onClick={() => !loading && setShowModal(false)}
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
              maxWidth: '820px',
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
              <span>{editingDriver ? '✏️ تعديل' : '🚗 إضافة'}</span>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: styles.text3 }}
              >✕</button>
            </div>

            <div style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الكود *</label>
                    <input
                      type="text"
                      placeholder="مثال: A-12"
                      value={formData.code}
                      onChange={e => setFormData({ ...formData, code: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>نوع السيارة *</label>
                    <input
                      type="text"
                      placeholder="مثال: هيونداي إلنترا"
                      value={formData.carType}
                      onChange={e => setFormData({ ...formData, carType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الإدارة</label>
                    <input
                      type="text"
                      placeholder="مثال: إدارة الحركة"
                      value={formData.management}
                      onChange={e => setFormData({ ...formData, management: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اسم المندوب</label>
                    <input
                      type="text"
                      placeholder="مثال: أحمد محمد"
                      value={formData.delegateName}
                      onChange={e => setFormData({ ...formData, delegateName: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اتجاهات المندوب</label>
                    <input
                      type="text"
                      placeholder="مثال: الهرم - فيصل - شارع الهرم الرئيسي"
                      value={formData.delegateDirections}
                      onChange={e => setFormData({ ...formData, delegateDirections: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم اللوحة *</label>
                    <input
                      type="text"
                      placeholder="مثال: ط ط 178"
                      value={formData.plateNumber}
                      onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                        direction: 'ltr',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اسم السائق</label>
                    <input
                      type="text"
                      placeholder="مثال: محمد علي"
                      value={formData.driverName}
                      onChange={e => setFormData({ ...formData, driverName: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم الموبيل</label>
                    <input
                      type="text"
                      placeholder="مثال: 0123456789"
                      value={formData.phoneNumber}
                      onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                        direction: 'ltr',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الفئة</label>
                    <select
                      value={formData.carCategory}
                      onChange={e => setFormData({ ...formData, carCategory: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    >
                      <option value="ملاكي">🚗 ملاكي</option>
                      <option value="نقل">🚛 نقل</option>
                      <option value="أجرة">🚕 أجرة</option>
                      <option value="ميني باص">🚐 ميني باص</option>
                      <option value="أخرى">🔧 أخرى</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الحالة</label>
                    <select
                      value={formData.status}
                      onChange={e => setFormData({ ...formData, status: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: `1.5px solid ${styles.inputBorder}`,
                        borderRadius: '12px',
                        background: styles.inputBg,
                        color: styles.text,
                        fontSize: '15px',
                        fontFamily: 'Tajawal, sans-serif',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    >
                      <option value="نشطة">✅ نشطة</option>
                      <option value="تحت الصيانة">🔧 تحت الصيانة</option>
                      <option value="موقوفة">⏸ موقوفة</option>
                      <option value="مباعة">💰 مباعة</option>
                      <option value="بدون سائق">👤 بدون سائق</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>ملاحظات</label>
                  <textarea
                    placeholder="أدخل أي ملاحظات إضافية..."
                    value={formData.notes}
                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      border: `1.5px solid ${styles.inputBorder}`,
                      borderRadius: '12px',
                      background: styles.inputBg,
                      color: styles.text,
                      fontSize: '15px',
                      fontFamily: 'Tajawal, sans-serif',
                      outline: 'none',
                      boxSizing: 'border-box',
                      transition: 'all 0.2s ease',
                      minHeight: '80px',
                      resize: 'vertical',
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
                onClick={() => setShowModal(false)}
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
                onClick={handleSave}
                disabled={loading}
                style={{
                  background: styles.primaryBtn,
                  color: 'white',
                  border: 'none',
                  padding: '10px 28px',
                  borderRadius: '12px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                  fontWeight: '700',
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px',
                  transition: 'all 0.2s',
                }}
                onMouseDown={e => { if (!loading) e.currentTarget.style.transform = 'scale(0.96)'; }}
                onMouseUp={e => { if (!loading) e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {loading ? '⏳ جاري الحفظ...' : editingDriver ? '💾 حفظ' : '➕ إضافة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div
          onClick={() => setDeleteConfirm(null)}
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
              <strong style={{ color: styles.dangerBtn }}>{deleteConfirm.code} - {deleteConfirm.carType}</strong>؟<br />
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
