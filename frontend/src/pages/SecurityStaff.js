// src/pages/SecurityStaff.js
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
  printBtn: '#10B981',
  printBtnHover: '#059669',
};

// دالة تنسيق التاريخ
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
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateString;
  } catch {
    return '—';
  }
};

// دالة تصدير PDF
const exportToPDF = async (staff) => {
  if (!staff || staff.length === 0) {
    alert('لا توجد بيانات للتصدير');
    return;
  }
  try {
    const container = document.createElement('div');
    const currentDate = new Date();
    const today = `${currentDate.getDate().toString().padStart(2, '0')}/${(currentDate.getMonth() + 1).toString().padStart(2, '0')}/${currentDate.getFullYear()}`;
    const uniqueLocations = [...new Set(staff.map(s => s.location).filter(l => l))];

    container.style.cssText = `
      position: absolute;
      top: -9999px;
      left: -9999px;
      width: 1200px;
      background: white;
      padding: 30px;
      direction: rtl;
      font-family: 'Tajawal', 'Segoe UI', 'Arial', sans-serif;
      z-index: -1;
    `;

    let tableRows = '';
    staff.forEach((item, index) => {
      tableRows += `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center;">${index + 1}</td>
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold; color: ${styles.primaryBtn};">${item.employeeCode || '-'}</td>
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.employeeName || '-'}</td>
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center;">${formatDate(item.appointmentDate)}</td>
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.location || '-'}</td>
          <td style="padding: 12px 8px; border: 1px solid #cbd5e1; text-align: center; direction: ltr;">${item.phoneNumber || '-'}</td>
        </tr>
      `;
    });

    container.innerHTML = `
      <div style="text-align: center; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid ${styles.primaryBtn};">
        <h1 style="color: ${styles.titleColor}; margin: 0; font-size: 24px; font-weight: 800;">تقرير بيانات موظفي الأمن</h1>
        <p style="color: ${styles.text2}; margin-top: 8px; font-size: 14px;">شركة النيل للخرسانة الجاهزة - NileMix</p>
        <p style="color: ${styles.text3}; font-size: 12px; margin-top: 5px;">تاريخ التقرير: ${today}</p>
        <p style="color: ${styles.text3}; font-size: 11px;">إجمالي الموظفين: ${staff.length} موظف</p>
      </div>
      <div style="margin-bottom: 20px; padding: 12px; background: ${styles.successBg}; border-radius: 12px; border-right: 4px solid ${styles.primaryBtn};">
        <p style="margin: 0; color: ${styles.titleColor}; font-weight: bold;">📊 ملخص سريع:</p>
        <p style="margin: 5px 0 0 0; color: ${styles.text2}; font-size: 12px;">عدد المواقع: ${uniqueLocations.length} موقع</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        <thead>
          <tr style="background: ${styles.tableHeaderBg}; color: white;">
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">#</th>
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">كود الموظف</th>
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">اسم الموظف</th>
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">تاريخ التعيين</th>
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">الموقع</th>
            <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">رقم التليفون</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
      <div style="margin-top: 25px; padding-top: 10px; border-top: 2px solid ${styles.cardBorder}; text-align: center; color: ${styles.text3}; font-size: 9px;">
        <p>نظام إدارة موظفي الأمن - NileMix Management System</p>
        <p>تم الإنشاء بواسطة NileMix © ${currentDate.getFullYear()}</p>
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
      orientation: 'portrait',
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

    const fileName = `NileMix_تقرير_موظفي_الأمن_${currentDate.toISOString().slice(0, 10)}.pdf`;
    pdf.save(fileName);
    alert(`✅ تم تصدير PDF بنجاح\nعدد الموظفين: ${staff.length}`);
  } catch (error) {
    console.error('خطأ في تصدير PDF:', error);
    alert('❌ حدث خطأ أثناء تصدير PDF: ' + error.message);
  }
};

export default function SecurityStaff() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [fetchingEmployee, setFetchingEmployee] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    employeeCode: '',
    employeeName: '',
    appointmentDate: '',
    location: '',
    phoneNumber: ''
  });

  // جلب جميع أفراد الأمن
  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API_URL}/api/security-staff`);
      if (!res.ok) throw new Error('فشل في تحميل البيانات');
      const data = await res.json();
      setStaff(Array.isArray(data) ? data : []);
      setFilteredStaff(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
      console.error('خطأ في جلب البيانات:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  // فلترة البيانات حسب البحث
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredStaff(staff);
      return;
    }

    const term = searchTerm.toLowerCase().trim();
    const filtered = staff.filter(item =>
      (item.employeeCode || '').toLowerCase().includes(term) ||
      (item.employeeName || '').toLowerCase().includes(term) ||
      (item.location || '').toLowerCase().includes(term)
    );
    setFilteredStaff(filtered);
  }, [searchTerm, staff]);

  // جلب اسم الموظف تلقائياً حسب الكود
  const fetchEmployeeByName = async (employeeCode) => {
    if (!employeeCode || employeeCode.trim() === '') return;

    setFetchingEmployee(true);
    try {
      const res = await fetch(`${API_URL}/api/employees/by-code/${employeeCode.trim()}`);
      const data = await res.json();

      if (res.ok && data.success) {
        setFormData(prev => ({
          ...prev,
          employeeName: data.data.employeeName
        }));
        setError('');
      } else {
        setFormData(prev => ({
          ...prev,
          employeeName: ''
        }));
        setError(`❌ لم يتم العثور على موظف بالكود: ${employeeCode}`);
      }
    } catch (err) {
      console.error('خطأ في جلب بيانات الموظف:', err);
      setFormData(prev => ({
        ...prev,
        employeeName: ''
      }));
      setError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setFetchingEmployee(false);
    }
  };

  const handleEmployeeCodeChange = (e) => {
    const code = e.target.value;
    setFormData(prev => ({ ...prev, employeeCode: code }));

    if (code && code.trim() !== '') {
      fetchEmployeeByName(code);
    } else {
      setFormData(prev => ({ ...prev, employeeName: '' }));
      setError('');
    }
  };

  const handleSave = async () => {
    if (!formData.employeeCode || !formData.employeeName || !formData.phoneNumber) {
      alert('يرجى ملء الحقول المطلوبة: الكود، الاسم، ورقم التليفون');
      return;
    }

    try {
      setLoading(true);
      const method = editingStaff ? 'PUT' : 'POST';
      const url = editingStaff
        ? `${API_URL}/api/security-staff/${editingStaff._id}`
        : `${API_URL}/api/security-staff`;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'فشل في الحفظ');
      }

      await fetchStaff();
      setShowModal(false);
      setSuccess(editingStaff ? '✅ تم تعديل البيانات بنجاح' : '✅ تم إضافة الموظف بنجاح');
      setTimeout(() => setSuccess(''), 3000);

      setFormData({
        employeeCode: '',
        employeeName: '',
        appointmentDate: '',
        location: '',
        phoneNumber: ''
      });
      setEditingStaff(null);
    } catch (err) {
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/security-staff/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('فشل في الحذف');
      await fetchStaff();
      setDeleteConfirm(null);
      setSuccess('✅ تم حذف الموظف بنجاح');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert('❌ حدث خطأ: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    if (filteredStaff.length === 0) {
      alert('⚠️ لا توجد بيانات للتصدير');
      return;
    }
    setPdfLoading(true);
    try {
      await exportToPDF(filteredStaff);
    } catch (err) {
      alert('❌ حدث خطأ أثناء تصدير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  // دالة الطباعة (Print)
  const handlePrint = () => {
    if (filteredStaff.length === 0) {
      alert('لا توجد بيانات للطباعة');
      return;
    }

    setPrintLoading(true);

    const printWindow = window.open('', '_blank');
    const currentDate = new Date();
    const today = `${currentDate.getDate().toString().padStart(2, '0')}/${(currentDate.getMonth() + 1).toString().padStart(2, '0')}/${currentDate.getFullYear()}`;

    let tableRows = '';
    filteredStaff.forEach((item, index) => {
      tableRows += `
        <tr>
          <td style="border: 1px solid #333; padding: 10px; text-align: center;">${index + 1}</td>
          <td style="border: 1px solid #333; padding: 10px; text-align: center; font-weight: bold; color: ${styles.primaryBtn};">${item.employeeCode || '-'}</td>
          <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.employeeName || '-'}</td>
          <td style="border: 1px solid #333; padding: 10px; text-align: center;">${formatDate(item.appointmentDate)}</td>
          <td style="border: 1px solid #333; padding: 10px; text-align: center;">${item.location || '-'}</td>
          <td style="border: 1px solid #333; padding: 10px; text-align: center; direction: ltr;">${item.phoneNumber || '-'}</td>
        </tr>
      `;
    });

    printWindow.document.write(`
      <html dir="rtl">
        <head>
          <title>تقرير موظفي الأمن - NileMix</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Tajawal', Arial, sans-serif; padding: 30px; }
            h1 { text-align: center; color: ${styles.titleColor}; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #333; padding: 12px; text-align: center; }
            th { background-color: ${styles.primaryBtn}; color: white; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid ${styles.primaryBtn}; padding-bottom: 20px; }
            @media print {
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>تقرير بيانات موظفي الأمن</h1>
            <p style="color: ${styles.text2};">شركة النيل للخرسانة الجاهزة - NileMix</p>
            <p style="color: ${styles.text3};">تاريخ الطباعة: ${today}</p>
            <p style="color: ${styles.text3};">إجمالي الموظفين: ${filteredStaff.length}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>كود الموظف</th>
                <th>اسم الموظف</th>
                <th>تاريخ التعيين</th>
                <th>الموقع</th>
                <th>رقم التليفون</th>
              </table>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
          <div style="margin-top: 30px; text-align: center; color: ${styles.text3}; font-size: 11px; border-top: 1px solid #ddd; padding-top: 15px;">
            نظام إدارة موظفي الأمن - NileMix Management System
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
      setPrintLoading(false);
    }, 500);
  };

  const openModal = (staffMember = null) => {
    setError('');
    if (staffMember) {
      setEditingStaff(staffMember);
      setFormData({
        employeeCode: staffMember.employeeCode || '',
        employeeName: staffMember.employeeName || '',
        appointmentDate: staffMember.appointmentDate ? staffMember.appointmentDate.split('T')[0] : '',
        location: staffMember.location || '',
        phoneNumber: staffMember.phoneNumber || ''
      });
    } else {
      setEditingStaff(null);
      setFormData({
        employeeCode: '',
        employeeName: '',
        appointmentDate: '',
        location: '',
        phoneNumber: ''
      });
    }
    setShowModal(true);
  };

  const uniqueLocations = [...new Set(staff.map(s => s.location).filter(l => l))].length;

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
                👮 بيانات موظفي الأمن
              </div>
              <div style={{ color: styles.text3, fontSize: '0.85rem', marginTop: '2px' }}>
                إدارة بيانات قسم الأمن والحراسة
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handlePrint}
              disabled={printLoading || filteredStaff.length === 0}
              style={{
                background: styles.printBtn,
                color: 'white',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '12px',
                fontWeight: '700',
                cursor: printLoading || filteredStaff.length === 0 ? 'not-allowed' : 'pointer',
                opacity: printLoading || filteredStaff.length === 0 ? 0.6 : 1,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
              }}
              onMouseDown={e => { if (!printLoading && filteredStaff.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
              onMouseUp={e => { if (!printLoading && filteredStaff.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {printLoading ? '⏳ جاري...' : '🖨️ طباعة'}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={pdfLoading || filteredStaff.length === 0}
              style={{
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '12px',
                fontWeight: '700',
                cursor: pdfLoading || filteredStaff.length === 0 ? 'not-allowed' : 'pointer',
                opacity: pdfLoading || filteredStaff.length === 0 ? 0.6 : 1,
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '14px',
              }}
              onMouseDown={e => { if (!pdfLoading && filteredStaff.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
              onMouseUp={e => { if (!pdfLoading && filteredStaff.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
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
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              ➕ إضافة
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div style={{ marginBottom: '24px' }}>
          <input
            type="text"
            placeholder="🔍 ابحث بالكود أو الاسم أو الموقع..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '14px 18px',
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

        {/* Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '16px',
          marginBottom: '28px'
        }}>
          <div style={{
            background: styles.statBg,
            border: `1px solid ${styles.statBorder}`,
            borderRadius: '16px',
            padding: '20px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '28px', marginBottom: '6px' }}>👥</div>
            <div style={{ fontSize: '24px', fontWeight: '900', color: styles.statValue }}>{filteredStaff.length}</div>
            <div style={{ fontSize: '12px', color: styles.text3, marginTop: '4px' }}>إجمالي الموظفين (المعروض)</div>
          </div>
          <div style={{
            background: styles.statBg,
            border: `1px solid ${styles.statBorder}`,
            borderRadius: '16px',
            padding: '20px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '28px', marginBottom: '6px' }}>📍</div>
            <div style={{ fontSize: '24px', fontWeight: '900', color: styles.statValue }}>{uniqueLocations}</div>
            <div style={{ fontSize: '12px', color: styles.text3, marginTop: '4px' }}>عدد المواقع</div>
          </div>
        </div>

        {/* Table */}
        <div style={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          borderRadius: '16px',
          border: `1px solid ${styles.tableBorder}`
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead>
              <tr style={{ background: styles.tableHeaderBg }}>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>#</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>كود الموظف</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>اسم الموظف</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>تاريخ التعيين</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>الموقع</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>رقم التليفون</th>
                <th style={{ padding: '14px 10px', color: styles.tableHeaderText, textAlign: 'center', fontWeight: '800', fontSize: '13px', border: `1px solid ${styles.tableHeaderBg}` }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '15px' }}>
                    ⏳ جاري التحميل...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '80px', color: styles.text3, fontSize: '14px' }}>
                    {searchTerm ? '📭 لا توجد نتائج مطابقة للبحث' : '📭 لا توجد بيانات مسجلة'}
                  </td>
                </tr>
              ) : (
                filteredStaff.map((person, idx) => (
                  <tr
                    key={person._id}
                    style={{ transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text3, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{idx + 1}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', fontWeight: 'bold', color: styles.primaryBtn, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{person.employeeCode}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{person.employeeName}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{formatDate(person.appointmentDate)}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{person.location || '-'}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', direction: 'ltr', color: styles.text2, fontSize: '13px', borderBottom: `1px solid ${styles.tableBorder}` }}>{person.phoneNumber}</td>
                    <td style={{ padding: '12px 10px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => openModal(person)}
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
                          }}
                          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
                          onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(person)}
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

        {!loading && filteredStaff.length > 0 && (
          <div style={{ marginTop: '16px', textAlign: 'center', color: styles.text3, fontSize: '0.8rem' }}>
            إجمالي {filteredStaff.length} موظف معروض من أصل {staff.length}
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
              maxWidth: '550px',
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
              <span>{editingStaff ? '✏️ تعديل الموظف' : '👮 إضافة موظف أمن'}</span>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer', color: styles.text3 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px' }}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>كود الموظف *</label>
                <input
                  type="text"
                  placeholder="مثال: 3343"
                  value={formData.employeeCode}
                  onChange={handleEmployeeCodeChange}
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
                {fetchingEmployee && <small style={{ color: styles.text3, marginTop: '4px', display: 'block' }}>⏳ جاري جلب البيانات...</small>}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اسم الموظف *</label>
                <input
                  type="text"
                  placeholder="سيتم جلب الاسم تلقائياً"
                  value={formData.employeeName}
                  readOnly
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
                    opacity: 0.8,
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>تاريخ التعيين *</label>
                <input
                  type="date"
                  value={formData.appointmentDate}
                  onChange={e => setFormData({ ...formData, appointmentDate: e.target.value })}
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

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>الموقع *</label>
                <input
                  type="text"
                  placeholder="مثال: المشير"
                  value={formData.location}
                  onChange={e => setFormData({ ...formData, location: e.target.value })}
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

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم التليفون *</label>
                <input
                  type="tel"
                  placeholder="مثال: 01023189757"
                  value={formData.phoneNumber}
                  onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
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
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                إلغاء
              </button>
              <button
                onClick={handleSave}
                disabled={loading || fetchingEmployee}
                style={{
                  background: styles.primaryBtn,
                  color: 'white',
                  border: 'none',
                  padding: '10px 28px',
                  borderRadius: '12px',
                  cursor: loading || fetchingEmployee ? 'not-allowed' : 'pointer',
                  opacity: loading || fetchingEmployee ? 0.7 : 1,
                  fontWeight: '700',
                  fontFamily: 'Tajawal, sans-serif',
                  fontSize: '14px',
                }}
                onMouseDown={e => { if (!loading && !fetchingEmployee) e.currentTarget.style.transform = 'scale(0.96)'; }}
                onMouseUp={e => { if (!loading && !fetchingEmployee) e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {loading ? '⏳ جاري...' : (editingStaff ? '💾 حفظ' : '➕ إضافة')}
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
                  fontSize: '14px', fontWeight: '600',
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
                  fontSize: '14px', fontWeight: '700',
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
