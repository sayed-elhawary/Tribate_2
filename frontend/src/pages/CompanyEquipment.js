// src/pages/CompanyEquipment.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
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
  warningBg: '#FEF3E8',
  warningText: '#F59E0B',
  statBg: '#FFFFFF',
  statBorder: '#4A7C6F',
  statValue: '#4A7C6F',
  modalBg: '#FFFFFF',
  modalBorder: '#4A7C6F',
  shadow: 'rgba(0, 0, 0, 0.04)',
  expiredColor: '#E53E3E',
  expiringColor: '#F59E0B',
  validColor: '#10B981',
};

const vehicleTypes = [
  'خلاط خرسانة', 'ونش', 'لودر', 'حفار', 'أوناش',
  'نصف نقل', 'كلارك', 'تريلا', 'مقطورة', 'ميني باص', 'غير ذلك'
];

const permitOptions = ['رخصه', 'تصريح', 'لا يوجد', ''];

const CompanyEquipment = () => {
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [alert, setAlert] = useState({ show: false, type: '', message: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [activeCard, setActiveCard] = useState(null);

  const [formData, setFormData] = useState({
    vehicleType: 'خلاط خرسانة',
    carCode: '',
    carNumber: '',
    engineNumber: '',
    chassisNumber: '',
    licenseExpiryDate: '',
    purchaseDate: '',
    taxExpiryDate: '',
    insuranceExpiryDate: '',
    insuranceCompany: '',
    permitLicense: '',
    notes: ''
  });

  const token = localStorage.getItem('token');

  const fetchEquipment = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/company-equipment`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEquipment(response.data.data);
    } catch (error) {
      showAlert('error', 'خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEquipment(); }, []);

  const showAlert = (type, message) => {
    setAlert({ show: true, type, message });
    setTimeout(() => setAlert({ show: false, type: '', message: '' }), 4000);
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        vehicleType: item.vehicleType,
        carCode: item.carCode,
        carNumber: item.carNumber || '',
        engineNumber: item.engineNumber || '',
        chassisNumber: item.chassisNumber || '',
        licenseExpiryDate: item.licenseExpiryDate ? item.licenseExpiryDate.split('T')[0] : '',
        purchaseDate: item.purchaseDate ? item.purchaseDate.split('T')[0] : '',
        taxExpiryDate: item.taxExpiryDate ? item.taxExpiryDate.split('T')[0] : '',
        insuranceExpiryDate: item.insuranceExpiryDate ? item.insuranceExpiryDate.split('T')[0] : '',
        insuranceCompany: item.insuranceCompany || '',
        permitLicense: item.permitLicense || '',
        notes: item.notes || ''
      });
    } else {
      setEditingItem(null);
      setFormData({
        vehicleType: 'خلاط خرسانة', carCode: '', carNumber: '',
        engineNumber: '', chassisNumber: '', licenseExpiryDate: '',
        purchaseDate: '', taxExpiryDate: '', insuranceExpiryDate: '',
        insuranceCompany: '', permitLicense: '', notes: ''
      });
    }
    setOpenDialog(true);
  };

  const handleSave = async () => {
    try {
      if (editingItem) {
        await axios.put(`${API_URL}/api/company-equipment/${editingItem._id}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showAlert('success', 'تم التعديل بنجاح');
      } else {
        await axios.post(`${API_URL}/api/company-equipment`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showAlert('success', 'تم الإضافة بنجاح');
      }
      setOpenDialog(false);
      fetchEquipment();
    } catch (error) {
      showAlert('error', error.response?.data?.message || 'حدث خطأ');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذه المعدة؟')) {
      try {
        await axios.delete(`${API_URL}/api/company-equipment/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showAlert('success', 'تم الحذف بنجاح');
        fetchEquipment();
      } catch (error) {
        showAlert('error', 'خطأ في الحذف');
      }
    }
  };

  const handleDeleteAll = async () => {
    if (window.confirm('⚠️ تحذير: سيتم حذف جميع المعدات! هل أنت متأكد؟')) {
      try {
        await axios.delete(`${API_URL}/api/company-equipment/delete-all`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        showAlert('success', 'تم حذف جميع المعدات');
        fetchEquipment();
      } catch (error) {
        showAlert('error', error.response?.data?.message || 'خطأ في حذف البيانات');
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) { showAlert('warning', 'الرجاء اختيار ملف'); return; }
    const formDataUpload = new FormData();
    formDataUpload.append('file', selectedFile);
    try {
      const response = await axios.post(`${API_URL}/api/company-equipment/upload-excel`, formDataUpload, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      showAlert('success', response.data.message);
      setOpenUploadDialog(false);
      setSelectedFile(null);
      fetchEquipment();
    } catch (error) {
      showAlert('error', error.response?.data?.message || 'خطأ في رفع الملف');
    }
  };

  const isExpiring = (date) => {
    if (!date) return false;
    const diffDays = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays > 0;
  };

  const isExpired = (date) => {
    if (!date) return false;
    return new Date(date) < new Date();
  };

  const getStatusColor = (date) => {
    if (!date) return styles.text3;
    if (isExpired(date)) return styles.expiredColor;
    if (isExpiring(date)) return styles.expiringColor;
    return styles.validColor;
  };

  const getFilteredEquipment = () => {
    let filtered = [...equipment];
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.carCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.carNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.vehicleType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.engineNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (tabValue === 1) {
      filtered = filtered.filter(item =>
        isExpired(item.licenseExpiryDate) || isExpired(item.insuranceExpiryDate) || isExpired(item.taxExpiryDate)
      );
    } else if (tabValue === 2) {
      filtered = filtered.filter(item =>
        isExpiring(item.licenseExpiryDate) || isExpiring(item.insuranceExpiryDate) || isExpiring(item.taxExpiryDate)
      );
    }
    return filtered;
  };

  const filteredEquipment = getFilteredEquipment();
  const paginatedEquipment = filteredEquipment.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const exportToPDF = async () => {
    if (filteredEquipment.length === 0) { showAlert('warning', 'لا توجد بيانات لتصديرها'); return; }
    setExportingPdf(true);
    try {
      const currentDate = new Date().toLocaleDateString('ar-EG');
      const container = document.createElement('div');
      container.style.cssText = `
        position: fixed;
        top: -99999px;
        left: -99999px;
        width: 1300px;
        background: white;
        padding: 40px;
        font-family: 'Tajawal', Arial, sans-serif;
        direction: rtl;
        z-index: -9999;
      `;

      let tableRows = '';
      filteredEquipment.forEach((item, index) => {
        const licenseColor = getStatusColor(item.licenseExpiryDate);
        const taxColor = getStatusColor(item.taxExpiryDate);
        const insuranceColor = getStatusColor(item.insuranceExpiryDate);
        
        tableRows += `
          <tr style="background: ${index % 2 === 0 ? '#fff' : '#f8fafc'};">
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${index + 1}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.vehicleType || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold; color: ${styles.primaryBtn};">${item.carCode || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.carNumber || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.engineNumber || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.chassisNumber || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; color: ${licenseColor}; font-weight: 700;">${item.licenseExpiryDate ? new Date(item.licenseExpiryDate).toLocaleDateString('ar-EG') : '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.purchaseDate ? new Date(item.purchaseDate).toLocaleDateString('ar-EG') : '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; color: ${taxColor}; font-weight: 700;">${item.taxExpiryDate ? new Date(item.taxExpiryDate).toLocaleDateString('ar-EG') : '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center; color: ${insuranceColor}; font-weight: 700;">${item.insuranceExpiryDate ? new Date(item.insuranceExpiryDate).toLocaleDateString('ar-EG') : '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.insuranceCompany || '-'}</td>
            <td style="padding: 10px 8px; border: 1px solid #cbd5e1; text-align: center;">${item.permitLicense || '-'}</td>
          </tr>
        `;
      });

      container.innerHTML = `
        <div style="text-align: center; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid ${styles.primaryBtn};">
          <h1 style="color: ${styles.titleColor}; margin: 0; font-size: 24px; font-weight: 800;">معدات الشركة</h1>
          <p style="color: ${styles.text2}; margin-top: 8px; font-size: 14px;">شركة النيل للخرسانة الجاهزة - NileMix</p>
          <p style="color: ${styles.text3}; font-size: 12px; margin-top: 5px;">تاريخ التقرير: ${currentDate}</p>
          <p style="color: ${styles.text3}; font-size: 11px;">إجمالي المعدات: ${filteredEquipment.length}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
          <thead>
            <tr style="background: ${styles.tableHeaderBg}; color: white;">
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">#</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">نوع السيارة</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">كود السيارة</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">رقم السيارة</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">رقم الموتور</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">رقم الشاسيه</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">انتهاء الترخيص</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">تاريخ الشراء</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">انتهاء الضريبة</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">انتهاء التأمين</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">جهة التأمين</th>
              <th style="padding: 12px 8px; border: 1px solid ${styles.primaryBtn}; text-align: center;">رخصة/تصريح</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
        <div style="margin-top: 25px; padding-top: 10px; border-top: 2px solid ${styles.cardBorder}; text-align: center; color: ${styles.text3}; font-size: 9px;">
          <p>نظام إدارة معدات الشركة - NileMix Management System</p>
        </div>
      `;

      document.body.appendChild(container);
      await new Promise(resolve => setTimeout(resolve, 400));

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
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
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
      pdf.save(`معدات_الشركة_${new Date().toISOString().split('T')[0]}.pdf`);
      showAlert('success', '✅ تم تصدير PDF بنجاح');
    } catch (err) {
      console.error('PDF export error:', err);
      showAlert('error', '❌ حدث خطأ أثناء تصدير PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  const getStats = () => ({
    total: equipment.length,
    expired: equipment.filter(i => isExpired(i.licenseExpiryDate) || isExpired(i.insuranceExpiryDate) || isExpired(i.taxExpiryDate)).length,
    expiring: equipment.filter(i => isExpiring(i.licenseExpiryDate) || isExpiring(i.insuranceExpiryDate) || isExpiring(i.taxExpiryDate)).length,
    valid: equipment.filter(i => !isExpired(i.licenseExpiryDate) && !isExpired(i.insuranceExpiryDate) && !isExpired(i.taxExpiryDate) && (i.licenseExpiryDate || i.insuranceExpiryDate || i.taxExpiryDate)).length
  });

  const stats = getStats();

  const handlePressEffect = (e, callback, disabled = false) => {
    if (disabled) return;
    e.currentTarget.style.transform = 'scale(0.96)';
    setTimeout(() => {
      if (e.currentTarget) e.currentTarget.style.transform = 'scale(1)';
    }, 100);
    callback();
  };

  // Mobile Card Component
  const EquipmentCard = ({ item, index }) => {
    const expired = isExpired(item.licenseExpiryDate) || isExpired(item.insuranceExpiryDate) || isExpired(item.taxExpiryDate);
    const expiring = !expired && (isExpiring(item.licenseExpiryDate) || isExpiring(item.insuranceExpiryDate) || isExpiring(item.taxExpiryDate));
    const cardColor = expired ? styles.expiredColor : expiring ? styles.expiringColor : styles.validColor;
    const cardBg = expired ? styles.errorBg : expiring ? styles.warningBg : styles.successBg;

    return (
      <div
        style={{
          background: styles.cardBg,
          borderRadius: 20,
          marginBottom: 12,
          overflow: 'hidden',
          boxShadow: `0 2px 12px ${styles.shadow}`,
          border: `1px solid ${styles.cardBorder}`,
          borderRight: `4px solid ${cardColor}`,
          transition: 'transform 0.15s ease',
          transform: activeCard === item._id ? 'scale(0.98)' : 'scale(1)',
        }}
        onTouchStart={() => setActiveCard(item._id)}
        onTouchEnd={() => setActiveCard(null)}
      >
        <div style={{ background: cardBg, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: cardColor + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🚛</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: styles.text }}>{item.carCode || '—'}</div>
              <div style={{ fontSize: 12, color: styles.text3, marginTop: 1 }}>{item.vehicleType}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => handleOpenDialog(item)}
              style={{
                width: 34, height: 34, borderRadius: 10, border: 'none',
                background: 'rgba(74, 124, 111, 0.1)', color: styles.primaryBtn,
                fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >✏️</button>
            <button
              onClick={() => handleDelete(item._id)}
              style={{
                width: 34, height: 34, borderRadius: 10, border: 'none',
                background: 'rgba(229, 62, 62, 0.1)', color: styles.dangerBtn,
                fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >🗑️</button>
          </div>
        </div>

        <div style={{ padding: '12px 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {[
              { label: 'رقم السيارة', value: item.carNumber },
              { label: 'رقم الموتور', value: item.engineNumber },
              { label: 'رقم الشاسيه', value: item.chassisNumber },
              { label: 'جهة التأمين', value: item.insuranceCompany },
            ].map(({ label, value }) => value ? (
              <div key={label} style={{ background: styles.inputBg, borderRadius: 10, padding: '7px 10px' }}>
                <div style={{ fontSize: 10, color: styles.text3, marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: styles.text2 }}>{value}</div>
              </div>
            ) : null)}
          </div>

          <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { label: 'الترخيص', date: item.licenseExpiryDate },
              { label: 'الضريبة', date: item.taxExpiryDate },
              { label: 'التأمين', date: item.insuranceExpiryDate },
            ].map(({ label, date }) => date ? (
              <div key={label} style={{
                flex: 1, minWidth: 90, borderRadius: 10, padding: '6px 10px', textAlign: 'center',
                background: getStatusColor(date) + '15', border: `1px solid ${getStatusColor(date)}30`
              }}>
                <div style={{ fontSize: 10, color: styles.text3 }}>{label}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: getStatusColor(date), marginTop: 2 }}>
                  {new Date(date).toLocaleDateString('ar-EG')}
                </div>
              </div>
            ) : null)}
          </div>

          {item.permitLicense && item.permitLicense !== 'لا يوجد' && (
            <div style={{ marginTop: 8 }}>
              <span style={{
                display: 'inline-block', padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700,
                background: item.permitLicense === 'رخصه' ? styles.successBg : styles.warningBg,
                color: item.permitLicense === 'رخصه' ? styles.successText : styles.warningText,
              }}>{item.permitLicense}</span>
            </div>
          )}
        </div>
      </div>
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
        @media (min-width: 768px) {
          .mobile-cards { display: none !important; }
          .mobile-pagination { display: none !important; }
          .desktop-table { display: block !important; }
        }
        @media (max-width: 767px) {
          .desktop-table { display: none !important; }
          .mobile-cards { display: block !important; }
        }
      `}</style>

      {/* Header */}
      <div className="card-animate" style={{
        background: styles.cardBg,
        borderRadius: '24px',
        border: `1px solid ${styles.cardBorder}`,
        padding: '16px 20px',
        marginBottom: '20px',
        boxShadow: `0 4px 12px ${styles.shadow}`,
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => navigate('/dashboard')}
              style={{
                background: styles.secondaryBtn,
                color: '#FFFFFF',
                border: 'none',
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                fontSize: '20px',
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
              <div style={{ fontSize: '1.3rem', fontWeight: '900', color: styles.titleColor }}>🚛 معدات الشركة</div>
              <div style={{ color: styles.text3, fontSize: '0.75rem', marginTop: '2px' }}>إدارة أسطول المعدات والمركبات</div>
            </div>
          </div>
          <button
            onClick={exportToPDF}
            disabled={exportingPdf || filteredEquipment.length === 0}
            style={{
              background: styles.primaryBtn,
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '12px',
              fontWeight: '700',
              cursor: exportingPdf || filteredEquipment.length === 0 ? 'not-allowed' : 'pointer',
              opacity: exportingPdf || filteredEquipment.length === 0 ? 0.6 : 1,
              fontFamily: 'Tajawal, sans-serif',
              fontSize: '14px',
            }}
            onMouseDown={e => { if (!exportingPdf && filteredEquipment.length !== 0) e.currentTarget.style.transform = 'scale(0.96)'; }}
            onMouseUp={e => { if (!exportingPdf && filteredEquipment.length !== 0) e.currentTarget.style.transform = 'scale(1)'; }}
          >
            {exportingPdf ? '⏳ جاري...' : '📄 PDF'}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Alert */}
        {alert.show && (
          <div className="card-animate" style={{
            padding: '12px 16px',
            borderRadius: '12px',
            marginBottom: '16px',
            borderRight: `4px solid ${alert.type === 'success' ? styles.successText : alert.type === 'error' ? styles.errorText : styles.warningText}`,
            fontSize: '0.85rem',
            fontWeight: '600',
            background: alert.type === 'success' ? styles.successBg : alert.type === 'error' ? styles.errorBg : styles.warningBg,
            color: alert.type === 'success' ? styles.successText : alert.type === 'error' ? styles.errorText : styles.warningText,
          }}>
            {alert.type === 'success' ? '✓' : alert.type === 'error' ? '⚠️' : '⚠️'} {alert.message}
          </div>
        )}

        {/* Stats */}
        <div className="card-animate" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}>
          {[
            { icon: '🚛', label: 'الكل', value: stats.total, color: styles.text, borderColor: styles.primaryBtn },
            { icon: '⏰', label: 'وشيكة', value: stats.expiring, color: styles.expiringColor, borderColor: styles.expiringColor },
            { icon: '⚠️', label: 'منتهية', value: stats.expired, color: styles.expiredColor, borderColor: styles.expiredColor },
            { icon: '✅', label: 'سارية', value: stats.valid, color: styles.validColor, borderColor: styles.validColor },
          ].map((s, i) => (
            <div key={i} style={{
              background: styles.statBg,
              border: `1px solid ${s.borderColor}`,
              borderRadius: '16px',
              padding: '14px 8px',
              textAlign: 'center',
              boxShadow: `0 2px 6px ${styles.shadow}`,
            }}>
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>{s.icon}</div>
              <div style={{ fontSize: '20px', fontWeight: '900', color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '11px', color: styles.text3, marginTop: '2px' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="card-animate" style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '16px',
          flexWrap: 'wrap',
        }}>
          <button
            onClick={() => handleOpenDialog()}
            style={{
              flex: 1,
              background: styles.primaryBtn,
              color: 'white',
              border: 'none',
              padding: '12px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
              fontFamily: 'Tajawal, sans-serif',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >➕ إضافة</button>
          <button
            onClick={() => setOpenUploadDialog(true)}
            style={{
              flex: 1,
              background: styles.secondaryBtn,
              color: 'white',
              border: 'none',
              padding: '12px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
              fontFamily: 'Tajawal, sans-serif',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >📂 Excel</button>
          <button
            onClick={fetchEquipment}
            style={{
              flex: 0.3,
              background: styles.secondaryBtn,
              color: 'white',
              border: 'none',
              padding: '12px',
              borderRadius: '12px',
              fontWeight: '700',
              fontSize: '14px',
              cursor: 'pointer',
              fontFamily: 'Tajawal, sans-serif',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
            onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
          >🔄</button>
          {equipment.length > 0 && (
            <button
              onClick={handleDeleteAll}
              style={{
                flex: 1,
                background: styles.dangerBtn,
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '14px',
                cursor: 'pointer',
                fontFamily: 'Tajawal, sans-serif',
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >🗑️ حذف الكل</button>
          )}
        </div>

        {/* Search */}
        <div className="card-animate" style={{ position: 'relative', marginBottom: '16px' }}>
          <input
            type="text"
            placeholder="🔍 بحث بكود، رقم، نوع المعدة..."
            value={searchTerm}
            onChange={e => { setSearchTerm(e.target.value); setPage(0); }}
            style={{
              width: '100%',
              padding: '14px 18px 14px 45px',
              border: `1.5px solid ${styles.inputBorder}`,
              borderRadius: '14px',
              background: styles.inputBg,
              color: styles.text,
              fontSize: '14px',
              fontFamily: 'Tajawal, sans-serif',
              outline: 'none',
            }}
            onFocus={e => { e.target.style.borderColor = styles.inputFocusBorder; e.target.style.boxShadow = `0 0 0 3px rgba(74, 124, 111, 0.1)`; }}
            onBlur={e => { e.target.style.borderColor = styles.inputBorder; e.target.style.boxShadow = 'none'; }}
          />
          <span style={{
            position: 'absolute',
            left: '16px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: styles.text3,
            fontSize: '16px'
          }}>🔎</span>
        </div>

        {/* Tabs */}
        <div className="card-animate" style={{
          display: 'flex',
          background: styles.cardBg,
          borderRadius: '16px',
          padding: '4px',
          marginBottom: '16px',
          boxShadow: `0 2px 8px ${styles.shadow}`,
          gap: '4px',
        }}>
          {[
            { key: 0, label: '🚛 الكل', count: equipment.length },
            { key: 1, label: '❌ منتهية', count: stats.expired },
            { key: 2, label: '⏰ وشيكة', count: stats.expiring },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => { setTabValue(tab.key); setPage(0); }}
              style={{
                flex: 1,
                padding: '10px 6px',
                borderRadius: '12px',
                border: 'none',
                background: tabValue === tab.key ? styles.primaryBtn : 'transparent',
                color: tabValue === tab.key ? '#FFFFFF' : styles.text3,
                fontWeight: tabValue === tab.key ? '800' : '600',
                fontSize: '12px',
                cursor: 'pointer',
                fontFamily: 'Tajawal, sans-serif',
              }}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        {/* Count */}
        <div className="card-animate" style={{
          fontSize: '12px',
          color: styles.text3,
          marginBottom: '12px',
          fontWeight: '600',
        }}>إجمالي النتائج: {filteredEquipment.length} معدة</div>

        {/* Loading / Empty */}
        {loading ? (
          <div className="card-animate" style={{
            textAlign: 'center',
            padding: '60px',
            background: styles.cardBg,
            borderRadius: '20px',
            color: styles.text3,
          }}>⏳ جاري التحميل...</div>
        ) : filteredEquipment.length === 0 ? (
          <div className="card-animate" style={{
            textAlign: 'center',
            padding: '60px',
            background: styles.cardBg,
            borderRadius: '20px',
            color: styles.text3,
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📭</div>
            <div>{searchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'لا توجد بيانات'}</div>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mobile-cards">
              {paginatedEquipment.map((item, index) => (
                <EquipmentCard key={item._id} item={item} index={index} />
              ))}
            </div>

            {/* Desktop Table */}
            <div className="desktop-table card-animate" style={{
              background: styles.cardBg,
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: `0 2px 12px ${styles.shadow}`,
            }}>
              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
                  <thead>
                    <tr style={{ background: styles.tableHeaderBg }}>
                      {['#', 'نوع السيارة', 'كود', 'رقم السيارة', 'رقم الموتور', 'رقم الشاسيه', 'انتهاء الترخيص', 'تاريخ الشراء', 'انتهاء الضريبة', 'انتهاء التأمين', 'جهة التأمين', 'رخصة/تصريح', 'إجراءات'].map((h, i) => (
                        <th key={i} style={{
                          padding: '14px 10px',
                          color: styles.tableHeaderText,
                          textAlign: 'center',
                          fontWeight: '800',
                          fontSize: '12px',
                          whiteSpace: 'nowrap',
                          border: `1px solid ${styles.tableHeaderBg}`,
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedEquipment.map((item, index) => (
                      <tr key={item._id} style={{ transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = styles.tableRowHover} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text3, fontSize: '12px' }}>{page * rowsPerPage + index + 1}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.vehicleType || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: 'bold', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.primaryBtn, fontSize: '12px' }}>{item.carCode || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.carNumber || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.engineNumber || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.chassisNumber || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: getStatusColor(item.licenseExpiryDate), fontWeight: '700', fontSize: '12px' }}>
                          {item.licenseExpiryDate ? new Date(item.licenseExpiryDate).toLocaleDateString('ar-EG') : '-'}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>
                          {item.purchaseDate ? new Date(item.purchaseDate).toLocaleDateString('ar-EG') : '-'}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: getStatusColor(item.taxExpiryDate), fontWeight: '700', fontSize: '12px' }}>
                          {item.taxExpiryDate ? new Date(item.taxExpiryDate).toLocaleDateString('ar-EG') : '-'}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: getStatusColor(item.insuranceExpiryDate), fontWeight: '700', fontSize: '12px' }}>
                          {item.insuranceExpiryDate ? new Date(item.insuranceExpiryDate).toLocaleDateString('ar-EG') : '-'}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.insuranceCompany || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}`, color: styles.text2, fontSize: '12px' }}>{item.permitLicense || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', borderBottom: `1px solid ${styles.tableBorder}` }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                            <button onClick={() => handleOpenDialog(item)} style={{ background: 'rgba(74, 124, 111, 0.1)', border: 'none', width: '30px', height: '30px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', color: styles.primaryBtn }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'} onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}>✏️</button>
                            <button onClick={() => handleDelete(item._id)} style={{ background: 'rgba(229, 62, 62, 0.1)', border: 'none', width: '30px', height: '30px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', color: styles.dangerBtn }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.92)'} onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Desktop Pagination */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderTop: `1px solid ${styles.tableBorder}`,
                flexWrap: 'wrap',
                gap: '10px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13px', color: styles.text3, fontWeight: '600' }}>عرض</span>
                  <select value={rowsPerPage} onChange={e => { setRowsPerPage(parseInt(e.target.value)); setPage(0); }} style={{ padding: '6px 10px', borderRadius: '8px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }}>
                    {[5, 10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ padding: '6px 14px', borderRadius: '8px', border: `1px solid ${styles.inputBorder}`, background: styles.cardBg, cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.5 : 1 }}>السابق</button>
                  <span style={{ fontSize: '13px', color: styles.text3, fontWeight: '600' }}>صفحة {page + 1} / {Math.ceil(filteredEquipment.length / rowsPerPage) || 1}</span>
                  <button onClick={() => setPage(p => Math.min(Math.ceil(filteredEquipment.length / rowsPerPage) - 1, p + 1))} disabled={page >= Math.ceil(filteredEquipment.length / rowsPerPage) - 1} style={{ padding: '6px 14px', borderRadius: '8px', border: `1px solid ${styles.inputBorder}`, background: styles.cardBg, cursor: 'pointer' }}>التالي</button>
                </div>
              </div>
            </div>

            {/* Mobile Pagination */}
            <div className="mobile-pagination" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '12px',
              background: styles.cardBg,
              borderRadius: '16px',
              padding: '10px 16px',
              boxShadow: `0 2px 8px ${styles.shadow}`,
            }}>
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ padding: '8px 16px', borderRadius: '10px', border: `1.5px solid ${styles.inputBorder}`, background: page === 0 ? styles.inputBg : styles.cardBg, fontFamily: 'Tajawal, sans-serif', fontSize: '13px', fontWeight: '700', color: styles.text2, cursor: page === 0 ? 'default' : 'pointer', opacity: page === 0 ? 0.5 : 1 }}>السابق</button>
              <span style={{ fontSize: '13px', color: styles.text3, fontWeight: '700' }}>{page + 1} / {Math.ceil(filteredEquipment.length / rowsPerPage) || 1}</span>
              <button onClick={() => setPage(p => Math.min(Math.ceil(filteredEquipment.length / rowsPerPage) - 1, p + 1))} disabled={page >= Math.ceil(filteredEquipment.length / rowsPerPage) - 1} style={{ padding: '8px 16px', borderRadius: '10px', border: `1.5px solid ${styles.inputBorder}`, background: styles.cardBg, fontFamily: 'Tajawal, sans-serif', fontSize: '13px', fontWeight: '700', color: styles.text2, cursor: 'pointer' }}>التالي</button>
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {openDialog && (
        <div
          onClick={() => setOpenDialog(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end',
            justifyContent: 'center', zIndex: 200,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: styles.modalBg,
              borderRadius: '24px 24px 0 0',
              width: '100%',
              maxWidth: '700px',
              maxHeight: '85vh',
              overflow: 'auto',
              borderTop: `1px solid ${styles.modalBorder}`,
              boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{
              position: 'sticky',
              top: 0,
              background: styles.modalBg,
              padding: '16px 20px',
              borderBottom: `1px solid ${styles.cardBorder}`,
              fontSize: '1.1rem',
              fontWeight: '800',
              color: styles.titleColor,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              zIndex: 1,
            }}>
              <span>{editingItem ? '✏️ تعديل معدة' : '➕ إضافة معدة جديدة'}</span>
              <button onClick={() => setOpenDialog(false)} style={{ marginRight: 'auto', background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: styles.text3 }}>✕</button>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>نوع السيارة *</label>
                  <select className="ceq-form-input" value={formData.vehicleType} onChange={e => setFormData({ ...formData, vehicleType: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }}>
                    {vehicleTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>كود السيارة *</label>
                  <input className="ceq-form-input" type="text" value={formData.carCode} onChange={e => setFormData({ ...formData, carCode: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>رقم السيارة</label>
                  <input className="ceq-form-input" type="text" value={formData.carNumber} onChange={e => setFormData({ ...formData, carNumber: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>رقم الموتور</label>
                  <input className="ceq-form-input" type="text" value={formData.engineNumber} onChange={e => setFormData({ ...formData, engineNumber: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>رقم الشاسيه</label>
                  <input className="ceq-form-input" type="text" value={formData.chassisNumber} onChange={e => setFormData({ ...formData, chassisNumber: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>انتهاء الترخيص</label>
                  <input className="ceq-form-input" type="date" value={formData.licenseExpiryDate} onChange={e => setFormData({ ...formData, licenseExpiryDate: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>تاريخ الشراء</label>
                  <input className="ceq-form-input" type="date" value={formData.purchaseDate} onChange={e => setFormData({ ...formData, purchaseDate: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>انتهاء الضريبة</label>
                  <input className="ceq-form-input" type="date" value={formData.taxExpiryDate} onChange={e => setFormData({ ...formData, taxExpiryDate: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>نهاية التأمين</label>
                  <input className="ceq-form-input" type="date" value={formData.insuranceExpiryDate} onChange={e => setFormData({ ...formData, insuranceExpiryDate: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>جهة التأمين</label>
                  <input className="ceq-form-input" type="text" value={formData.insuranceCompany} onChange={e => setFormData({ ...formData, insuranceCompany: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>رخصة / تصريح</label>
                  <select className="ceq-form-input" value={formData.permitLicense} onChange={e => setFormData({ ...formData, permitLicense: e.target.value })} style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif' }}>
                    {permitOptions.map(o => <option key={o} value={o}>{o || '---'}</option>)}
                  </select>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', color: styles.text2, fontSize: '12px' }}>ملاحظات</label>
                  <textarea rows="3" style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: `1.5px solid ${styles.inputBorder}`, background: styles.inputBg, fontFamily: 'Tajawal, sans-serif', resize: 'vertical' }} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              </div>
            </div>

            <div style={{
              padding: '16px 20px',
              borderTop: `1px solid ${styles.cardBorder}`,
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end',
            }}>
              <button onClick={() => setOpenDialog(false)} style={{ background: styles.secondaryBtn, color: 'white', border: 'none', padding: '10px 24px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontFamily: 'Tajawal, sans-serif' }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'} onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}>إلغاء</button>
              <button onClick={handleSave} style={{ background: styles.primaryBtn, color: 'white', border: 'none', padding: '10px 28px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700', fontFamily: 'Tajawal, sans-serif' }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'} onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}>💾 حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {openUploadDialog && (
        <div
          onClick={() => setOpenUploadDialog(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end',
            justifyContent: 'center', zIndex: 200,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: styles.modalBg,
              borderRadius: '24px 24px 0 0',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '80vh',
              overflow: 'auto',
              borderTop: `1px solid ${styles.modalBorder}`,
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: `1px solid ${styles.cardBorder}`, fontSize: '1.1rem', fontWeight: '800', color: styles.titleColor, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📂 رفع ملف Excel</span>
              <button onClick={() => setOpenUploadDialog(false)} style={{ marginRight: 'auto', background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: styles.text3 }}>✕</button>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px', padding: '12px', background: styles.successBg, borderRadius: '14px', border: `1px solid ${styles.successText}30` }}>
                <div style={{ fontWeight: '800', fontSize: '13px', color: styles.successText, marginBottom: '8px' }}>📌 هيكل الملف المطلوب:</div>
                <div style={{ fontSize: '12px', color: styles.text2, lineHeight: 2 }}>نوع السيارة • كود السياره • رقم سيارة • رقم الموتور • رقم الشاسيه • تاريخ انتهاء الترخيص • تاريخ الشراء • تاريخ انتهاء الضريبة • نهاية وثيقة التامين • جهة التامين • رخصة تصريح • ملاحظات</div>
              </div>
              <div
                onClick={() => document.getElementById('ceq-file-input').click()}
                style={{
                  border: `2px dashed ${styles.inputBorder}`,
                  borderRadius: '16px',
                  padding: '28px',
                  textAlign: 'center',
                  background: styles.inputBg,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>📄</div>
                <div style={{ fontWeight: '700', color: styles.primaryBtn }}>اضغط لرفع ملف Excel</div>
                <input id="ceq-file-input" type="file" accept=".xlsx,.xls" onChange={e => setSelectedFile(e.target.files[0])} style={{ display: 'none' }} />
              </div>
              {selectedFile && (
                <div style={{ marginTop: '12px', padding: '10px 14px', background: styles.successBg, borderRadius: '12px', fontSize: '13px', fontWeight: '700', color: styles.successText }}>
                  ✅ {selectedFile.name}
                </div>
              )}
            </div>

            <div style={{ padding: '16px 20px', borderTop: `1px solid ${styles.cardBorder}`, display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button onClick={() => setOpenUploadDialog(false)} style={{ background: styles.secondaryBtn, color: 'white', border: 'none', padding: '10px 24px', borderRadius: '12px', cursor: 'pointer', fontWeight: '700' }} onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'} onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}>إلغاء</button>
              <button onClick={handleUpload} disabled={!selectedFile} style={{ background: styles.primaryBtn, color: 'white', border: 'none', padding: '10px 28px', borderRadius: '12px', cursor: !selectedFile ? 'not-allowed' : 'pointer', opacity: !selectedFile ? 0.6 : 1, fontWeight: '700' }} onMouseDown={e => { if (selectedFile) e.currentTarget.style.transform = 'scale(0.96)'; }} onMouseUp={e => { if (selectedFile) e.currentTarget.style.transform = 'scale(1)'; }}>📤 رفع</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyEquipment;
