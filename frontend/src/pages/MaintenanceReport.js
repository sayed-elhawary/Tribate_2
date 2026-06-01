// frontend/src/pages/MaintenanceReport.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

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
  noteBg: '#EEF5F3',
};

// تنسيق التاريخ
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

// الحصول على تاريخ اليوم
const getTodayDate = () => {
  const today = new Date();
  return `${today.getDate().toString().padStart(2, '0')} / ${(today.getMonth() + 1).toString().padStart(2, '0')} / ${today.getFullYear()}`;
};

// دالة تصدير PDF
const exportToPDF = async (reports, customNote) => {
  if (!reports || reports.length === 0) {
    alert('لا توجد بيانات للتصدير');
    return;
  }
  try {
    const container = document.createElement('div');
    const currentDate = getTodayDate();
    const currentYear = new Date().getFullYear();
    container.style.cssText = `
      position: absolute;
      top: -9999px;
      left: -9999px;
      width: 1300px;
      background: white;
      padding: 30px;
      direction: rtl;
      font-family: 'Tajawal', 'Segoe UI', 'Arial', sans-serif;
      z-index: -1;
    `;
    let tableRows = '';
    reports.forEach((item, index) => {
      const statusColor = item.deviceStatus && item.deviceStatus.includes('لا يعمل') ? '#fee2e2' : '#dcfce7';
     
      tableRows += `
        <tr style="border-bottom: 1px solid #e2e8f0; background: ${statusColor};">
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${index + 1}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold; color: #4A7C6F;">${item.equipmentCode || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.station || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.deviceStatus || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.stopReason || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.maintenanceType || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.location || '-'}</td>
          <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.stopDuration || '-'}</td>
        </tr>
      `;
    });
    container.innerHTML = `
      <div style="text-align: center; margin-bottom: 25px; border-bottom: 3px solid #4A7C6F; padding-bottom: 20px;">
        <h1 style="color: #1E2A3A; margin: 0; font-size: 22px; font-weight: 800;">شركة النيل للخرسانة الجاهزة</h1>
        <h2 style="color: #4A7C6F; margin: 5px 0; font-size: 18px;">إدارة العلاقات العامة والأمن</h2>
        <p style="color: #6B7A8A; font-size: 14px; margin-top: 10px;">التاريخ : ${currentDate}</p>
        <h3 style="color: #1E2A3A; margin: 10px 0; font-size: 20px;">تقرير متابعة يومي</h3>
        <p style="color: #4A5B6E; font-size: 14px; font-weight: bold;">تقرير يومي لمعدات الشركة بالصيانة الخارجية وخارج التغطية ( قسم متابعة GPS )</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
        <thead>
          <tr style="background: #4A7C6F; color: white;">
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">م</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">كود المعدة</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">المحطه التابع لها</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">موقف الجهاز</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">سبب الإيقاف</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">نوع الصيانة</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">الموقع</th>
            <th style="padding: 12px 8px; border: 1px solid #4A7C6F; text-align: center;">مدة الإيقاف</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
      <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid #E9EDF2;">
        <p style="color: #4A7C6F; font-weight: bold; margin: 0;">ملاحظة :</p>
        <p style="color: #4A5B6E; font-size: 12px; margin: 8px 0 0 0; line-height: 1.6; white-space: pre-wrap;">${customNote || 'لا توجد ملاحظات'}</p>
      </div>
      <div style="margin-top: 20px; text-align: center; color: #8A99AA; font-size: 9px;">
        <p>نظام إدارة تقارير الصيانة - NileMix Management System © ${currentYear}</p>
      </div>
    `;
    document.body.appendChild(container);
    await new Promise(resolve => setTimeout(resolve, 300));
    const canvas = await html2canvas(container, {
      scale: 2.5,
      backgroundColor: '#ffffff',
      logging: false,
      useCORS: true,
      windowWidth: container.scrollWidth,
      windowHeight: container.scrollHeight
    });
    document.body.removeChild(container);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
    let remainingHeight = imgHeight - pdf.internal.pageSize.getHeight();
    position = -pdf.internal.pageSize.getHeight();
    while (remainingHeight > 0) {
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      remainingHeight -= pdf.internal.pageSize.getHeight();
      position -= pdf.internal.pageSize.getHeight();
    }
    const fileName = `NileMix_تقرير_الصيانة_${new Date().toISOString().slice(0, 10)}.pdf`;
    pdf.save(fileName);
    alert(`✅ تم تصدير PDF بنجاح\nعدد المعدات: ${reports.length}`);
  } catch (error) {
    console.error('خطأ في تصدير PDF:', error);
    alert('❌ حدث خطأ أثناء تصدير PDF: ' + error.message);
  }
};

// دالة الطباعة المباشرة
const printReport = (reports, customNote) => {
  if (!reports || reports.length === 0) {
    alert('لا توجد بيانات للطباعة');
    return;
  }

  const printWindow = window.open('', '_blank');
  const currentDate = getTodayDate();
  const currentYear = new Date().getFullYear();

  let tableRows = '';
  reports.forEach((item, index) => {
    const statusColor = item.deviceStatus && item.deviceStatus.includes('لا يعمل') ? '#fee2e2' : '#dcfce7';
    tableRows += `
      <tr style="background: ${statusColor};">
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${index + 1}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center; font-weight: bold; color: #4A7C6F;">${item.equipmentCode || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.station || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.deviceStatus || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.stopReason || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.maintenanceType || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.location || '-'}</td>
        <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.stopDuration || '-'}</td>
      </tr>
    `;
  });

  printWindow.document.write(`
    <!DOCTYPE html>
    <html dir="rtl">
    <head>
      <title>تقرير الصيانة - ${currentDate}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Tajawal', Arial, sans-serif; padding: 30px; margin: 0; }
        h1, h2, h3 { text-align: center; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid #333; padding: 12px; text-align: center; }
        th { background: #4A7C6F; color: white; }
        .note { margin-top: 40px; padding: 20px; border-top: 3px solid #4A7C6F; }
        @media print {
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <div style="text-align: center; margin-bottom: 30px;">
        <h1>شركة النيل للخرسانة الجاهزة</h1>
        <h2 style="color: #4A7C6F;">إدارة العلاقات العامة والأمن</h2>
        <p>التاريخ: ${currentDate}</p>
        <h3>تقرير متابعة يومي</h3>
        <p>تقرير يومي لمعدات الشركة بالصيانة الخارجية وخارج التغطية ( قسم متابعة GPS )</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>م</th>
            <th>كود المعدة</th>
            <th>المحطة التابع لها</th>
            <th>موقف الجهاز</th>
            <th>سبب الإيقاف</th>
            <th>نوع الصيانة</th>
            <th>الموقع</th>
            <th>مدة الإيقاف</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
       </table>

      <div class="note">
        <strong>ملاحظة :</strong><br><br>
        ${customNote || 'لا توجد ملاحظات'}
      </div>

      <div style="margin-top: 50px; text-align: center; color: #8A99AA; font-size: 12px;">
        نظام إدارة تقارير الصيانة - NileMix Management System © ${currentYear}
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
  setTimeout(() => printWindow.print(), 600);
};

export default function MaintenanceReport() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [customNote, setCustomNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const [formData, setFormData] = useState({
    equipmentCode: '',
    station: '',
    deviceStatus: 'يعمل / الجهاز بالمعدة',
    stopReason: '',
    maintenanceType: '',
    location: '',
    stopDuration: '',
    notes: ''
  });

  // تحميل الملاحظة
  useEffect(() => {
    const savedNote = localStorage.getItem('maintenanceReportNote');
    if (savedNote) {
      setCustomNote(savedNote);
    }
  }, []);

  const saveNote = () => {
    localStorage.setItem('maintenanceReportNote', customNote);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 3000);
  };

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/maintenance-reports`);
      if (!res.ok) throw new Error('فشل في تحميل البيانات');
      const data = await res.json();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
      console.error('خطأ في جلب البيانات:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleSave = async () => {
    if (!formData.equipmentCode || !formData.station || !formData.stopReason || !formData.maintenanceType || !formData.location || !formData.stopDuration) {
      alert('يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    try {
      setLoading(true);
      const method = editingReport ? 'PUT' : 'POST';
      const url = editingReport
        ? `${API_URL}/api/maintenance-reports/${editingReport._id}`
        : `${API_URL}/api/maintenance-reports`;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'فشل في الحفظ');

      await fetchReports();
      setShowModal(false);
      setSuccess(editingReport ? '✅ تم تعديل التقرير بنجاح' : '✅ تم إضافة التقرير بنجاح');
      setTimeout(() => setSuccess(''), 3000);

      setFormData({
        equipmentCode: '',
        station: '',
        deviceStatus: 'يعمل / الجهاز بالمعدة',
        stopReason: '',
        maintenanceType: '',
        location: '',
        stopDuration: '',
        notes: ''
      });
      setEditingReport(null);
    } catch (err) {
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/maintenance-reports/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('فشل في الحذف');
      await fetchReports();
      setDeleteConfirm(null);
      setSuccess('✅ تم حذف التقرير بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (reports.length === 0) {
      alert('⚠️ لا توجد بيانات للتصدير');
      return;
    }
    setPdfLoading(true);
    try {
      await exportToPDF(reports, customNote);
    } catch (err) {
      console.error('خطأ في PDF:', err);
      alert('❌ حدث خطأ أثناء تصدير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  const handlePrint = () => {
    if (reports.length === 0) {
      alert('⚠️ لا توجد بيانات للطباعة');
      return;
    }
    setPrintLoading(true);
    try {
      printReport(reports, customNote);
    } catch (err) {
      alert('❌ حدث خطأ أثناء الطباعة');
    } finally {
      setPrintLoading(false);
    }
  };

  const openModal = (report = null) => {
    setError('');
    if (report) {
      setEditingReport(report);
      setFormData({
        equipmentCode: report.equipmentCode || '',
        station: report.station || '',
        deviceStatus: report.deviceStatus || 'يعمل / الجهاز بالمعدة',
        stopReason: report.stopReason || '',
        maintenanceType: report.maintenanceType || '',
        location: report.location || '',
        stopDuration: report.stopDuration || '',
        notes: report.notes || ''
      });
    } else {
      setEditingReport(null);
      setFormData({
        equipmentCode: '',
        station: '',
        deviceStatus: 'يعمل / الجهاز بالمعدة',
        stopReason: '',
        maintenanceType: '',
        location: '',
        stopDuration: '',
        notes: ''
      });
    }
    setShowModal(true);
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
        .stat-card, .table-card { animation: fadeInUp 0.3s ease both; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${styles.cardBorder}; }
        ::-webkit-scrollbar-thumb { background: ${styles.primaryBtn}; border-radius: 4px; }
      `}</style>

      <div style={{
        background: styles.cardBg,
        borderRadius: '24px',
        border: `1px solid ${styles.cardBorder}`,
        padding: '24px',
        boxShadow: `0 4px 12px ${styles.shadow}`,
      }}>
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
                🔧 تقرير الصيانة
              </div>
              <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '2px' }}>
                متابعة معدات الشركة بالصيانة الخارجية وخارج التغطية
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handlePrint}
              disabled={printLoading || reports.length === 0}
              style={{
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '12px',
                fontWeight: '700',
                cursor: printLoading || reports.length === 0 ? 'not-allowed' : 'pointer',
                opacity: printLoading || reports.length === 0 ? 0.6 : 1,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
                transition: 'all 0.2s ease',
              }}
              onMouseDown={e => { if (!printLoading && reports.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
              onMouseUp={e => { if (!printLoading && reports.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {printLoading ? '⏳ جاري...' : '🖨️ طباعة'}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={pdfLoading || reports.length === 0}
              style={{
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '12px',
                fontWeight: '700',
                cursor: pdfLoading || reports.length === 0 ? 'not-allowed' : 'pointer',
                opacity: pdfLoading || reports.length === 0 ? 0.6 : 1,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
                transition: 'all 0.2s ease',
              }}
              onMouseDown={e => { if (!pdfLoading && reports.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
              onMouseUp={e => { if (!pdfLoading && reports.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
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
          textAlign: 'center',
          marginBottom: '24px',
          paddingBottom: '16px',
          borderBottom: `2px solid ${styles.cardBorder}`
        }}>
          <div style={{ fontSize: '1.2rem', fontWeight: '900', color: styles.titleColor }}>شركة النيل للخرسانة الجاهزة</div>
          <div style={{ fontSize: '0.95rem', color: styles.subtitleColor, marginTop: '4px' }}>إدارة العلاقات العامة والأمن</div>
          <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '4px' }}>التاريخ : {getTodayDate()}</div>
          <div style={{ fontSize: '1rem', fontWeight: '800', color: styles.titleColor, marginTop: '8px' }}>تقرير متابعة يومي</div>
          <div style={{ fontSize: '0.8rem', color: styles.text2, marginTop: '4px' }}>تقرير يومي لمعدات الشركة بالصيانة الخارجية وخارج التغطية ( قسم متابعة GPS )</div>
        </div>

        {/* Alerts */}
        {error && (
          <div style={{
            background: styles.errorBg,
            color: styles.errorText,
            padding: '12px 16px',
            borderRadius: '12px',
            marginBottom: '16px',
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
            marginBottom: '16px',
            borderRight: `4px solid ${styles.successText}`,
            fontSize: '0.85rem',
            fontWeight: '600'
          }}>
            ✓ {success}
          </div>
        )}

        {/* Table */}
        <div style={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          borderRadius: '16px',
          border: `1px solid ${styles.tableBorder}`
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
            <thead>
              <tr style={{ background: styles.tableHeaderBg }}>
                {['م', 'كود المعدة', 'المحطه التابع لها', 'موقف الجهاز', 'سبب الإيقاف', 'نوع الصيانة', 'الموقع', 'مدة الإيقاف', 'إجراءات'].map((h, i) => (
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
                  <td colSpan="9" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '15px' }}>
                    ⏳ جاري التحميل...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '14px' }}>
                    📭 لا توجد بيانات
                  </td>
                </tr>
              ) : (
                reports.map((report, idx) => {
                  const isNotWorking = report.deviceStatus && report.deviceStatus.includes('لا يعمل');
                  return (
                    <tr
                      key={report._id}
                      style={{
                        background: isNotWorking ? '#FEF3F2' : '#ECFDF5',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover}
                      onMouseLeave={e => e.currentTarget.style.background = isNotWorking ? '#FEF3F2' : '#ECFDF5'}
                    >
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text3, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{idx + 1}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', color: styles.primaryBtn, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.equipmentCode}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.station}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.deviceStatus}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.stopReason}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.maintenanceType}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.location}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{report.stopDuration}</td>
                      <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button
                            onClick={() => openModal(report)}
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
                            onClick={() => setDeleteConfirm(report)}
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

        {/* Note Section */}
        <div style={{
          marginTop: '24px',
          padding: '20px',
          background: styles.noteBg,
          borderRadius: '16px',
          borderRight: `4px solid ${styles.primaryBtn}`,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <p style={{ color: styles.titleColor, fontWeight: 'bold', margin: 0, fontSize: '15px' }}>📝 ملاحظة :</p>
            {noteSaved && <span style={{ color: styles.successText, fontSize: '12px', fontWeight: 'bold' }}>✓ تم حفظ الملاحظة</span>}
          </div>
          
          <textarea
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="اكتب ملاحظاتك هنا..."
            style={{
              width: '100%',
              minHeight: '100px',
              padding: '12px 16px',
              border: `1.5px solid ${styles.inputBorder}`,
              borderRadius: '12px',
              background: styles.inputBg,
              color: styles.text,
              fontFamily: 'Tajawal, sans-serif',
              fontSize: '14px',
              resize: 'vertical',
              outline: 'none',
              transition: 'all 0.2s ease',
            }}
            onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
            onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
          />
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
            <button
              onClick={saveNote}
              style={{
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '8px 20px',
                borderRadius: '10px',
                fontWeight: '600',
                cursor: 'pointer',
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '13px',
                transition: 'all 0.2s ease',
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              💾 حفظ الملاحظة
            </button>
          </div>
        </div>

        {!loading && reports.length > 0 && (
          <div style={{ marginTop: '16px', textAlign: 'center', color: styles.text3, fontSize: '0.8rem' }}>
            إجمالي {reports.length} معدة تحت الصيانة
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
              maxWidth: '700px',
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
              <span>{editingReport ? '✏️ تعديل تقرير الصيانة' : '🔧 إضافة تقرير صيانة جديد'}</span>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: styles.text3 }}
              >✕</button>
            </div>

            <div style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>كود المعدة *</label>
                    <input
                      type="text"
                      placeholder="مثال: EQ-2026-001"
                      value={formData.equipmentCode}
                      onChange={e => setFormData({ ...formData, equipmentCode: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>المحطة التابع لها *</label>
                    <input
                      type="text"
                      placeholder="مثال: محطة القاهرة"
                      value={formData.station}
                      onChange={e => setFormData({ ...formData, station: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>موقف الجهاز</label>
                    <select
                      value={formData.deviceStatus}
                      onChange={e => setFormData({ ...formData, deviceStatus: e.target.value })}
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
                      }}
                    >
                      <option value="يعمل / الجهاز بالمعدة">🟢 يعمل / الجهاز بالمعدة</option>
                      <option value="لا يعمل / الجهاز خارج الخدمة">🔴 لا يعمل / الجهاز خارج الخدمة</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>سبب الإيقاف *</label>
                    <input
                      type="text"
                      placeholder="سبب الإيقاف"
                      value={formData.stopReason}
                      onChange={e => setFormData({ ...formData, stopReason: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>نوع الصيانة *</label>
                    <input
                      type="text"
                      placeholder="نوع الصيانة"
                      value={formData.maintenanceType}
                      onChange={e => setFormData({ ...formData, maintenanceType: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الموقع *</label>
                    <input
                      type="text"
                      placeholder="الموقع"
                      value={formData.location}
                      onChange={e => setFormData({ ...formData, location: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>مدة الإيقاف *</label>
                    <input
                      type="text"
                      placeholder="مثال: 3 أيام"
                      value={formData.stopDuration}
                      onChange={e => setFormData({ ...formData, stopDuration: e.target.value })}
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
                    <label style={{ display: 'block', marginBottom: '7px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>ملاحظات إضافية</label>
                    <input
                      type="text"
                      placeholder="ملاحظات"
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
                      }}
                      onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
                      onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
                    />
                  </div>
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
                {loading ? '⏳ جاري الحفظ...' : editingReport ? '💾 حفظ' : '➕ إضافة'}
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
              هل أنت متأكد من حذف معدة<br />
              <strong style={{ color: styles.dangerBtn }}>{deleteConfirm.equipmentCode}</strong>؟<br />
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
