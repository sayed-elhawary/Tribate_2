// src/pages/EmployeeHousing.js
import React, { useState, useEffect, useRef } from 'react';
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
  statBg: '#FFFFFF',
  statBorder: '#4A7C6F',
  statValue: '#4A7C6F',
  modalBg: '#FFFFFF',
  modalBorder: '#4A7C6F',
  shadow: 'rgba(0, 0, 0, 0.04)',
  warningBtn: '#F59E0B',
  warningBtnHover: '#D97706',
  infoBtn: '#3B82F6',
  infoBtnHover: '#2563EB',
};

export default function EmployeeHousing() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const reportPrintRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);

  // كشف حجم الشاشة
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // ===== حالات البيانات الأساسية =====
  const [formData, setFormData] = useState({
    ownerName: '',
    ownerPhone: '',
    alternativePhone: '',
    location: '',
    contractStart: '',
    contractEnd: '',
    notes: '',
    contractImage: null,
  });

  const [previewImage, setPreviewImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [housings, setHousings] = useState([]);

  // ===== حالات إدارة المصروفات =====
  const [showExpenseForm, setShowExpenseForm] = useState(null);
  const [expenseData, setExpenseData] = useState({
    expenseName: '',
    expenseAmount: '',
  });

  // ===== حالات إدارة الموظفين =====
  const [showEmployeeForm, setShowEmployeeForm] = useState(null);
  const [employeeData, setEmployeeData] = useState({
    employeeCode: '',
    employeeName: '',
    employeeJob: '',
    employeePhone: '',
  });

  // ===== حالات إدارة تجهيزات السكن =====
  const [showEquipmentForm, setShowEquipmentForm] = useState(null);
  const [equipmentData, setEquipmentData] = useState({
    equipmentType: '',
    equipmentCount: '',
    equipmentNotes: '',
  });

  // ===== حالات عرض التفاصيل =====
  const [selectedHousing, setSelectedHousing] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('employees');

  // ===== حالات التقارير =====
  const [reportFromDate, setReportFromDate] = useState('');
  const [reportToDate, setReportToDate] = useState('');
  const [reportLocationFilter, setReportLocationFilter] = useState('');
  const [reportData, setReportData] = useState([]);
  const [showReport, setShowReport] = useState(false);
  const [showImageMap, setShowImageMap] = useState({});
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDetailsPdf, setExportingDetailsPdf] = useState(false);
  const [exportingExpensesPdf, setExportingExpensesPdf] = useState(false);

  // ===== تحميل بيانات السكن عند فتح الصفحة =====
  useEffect(() => {
    fetchHousings();
  }, []);

  // ===== دالة جلب بيانات السكن من الخادم =====
  const fetchHousings = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/housing`);
      if (res.data.success) {
        setHousings(res.data.data);
        if (selectedHousing && showDetailsModal) {
          const updatedHousing = res.data.data.find(h => h._id === selectedHousing._id);
          if (updatedHousing) {
            setSelectedHousing(updatedHousing);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching housings:', err);
    }
  };

  // ===== معالج تغيير حقول النموذج =====
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ===== معالج تحميل الصور =====
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('يرجى رفع صورة فقط');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم الصورة يجب ألا يتجاوز 5 ميجا بايت');
      return;
    }
    setFormData(prev => ({ ...prev, contractImage: file }));
    setPreviewImage(URL.createObjectURL(file));
    setError('');
  };

  // ===== معالج إرسال نموذج السكن الجديد =====
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    const data = new FormData();
    data.append('ownerName', formData.ownerName);
    data.append('ownerPhone', formData.ownerPhone);
    data.append('alternativePhone', formData.alternativePhone || '');
    data.append('location', formData.location || '');
    data.append('contractStart', formData.contractStart);
    data.append('contractEnd', formData.contractEnd);
    data.append('notes', formData.notes || '');
    if (formData.contractImage) {
      data.append('contractImage', formData.contractImage);
    }

    try {
      const res = await axios.post(`${API_URL}/api/housing`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        setSuccess(true);
        fetchHousings();
        setFormData({
          ownerName: '',
          ownerPhone: '',
          alternativePhone: '',
          location: '',
          contractStart: '',
          contractEnd: '',
          notes: '',
          contractImage: null
        });
        setPreviewImage(null);
        setTimeout(() => setSuccess(false), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'حدث خطأ أثناء حفظ بيانات السكن');
    } finally {
      setLoading(false);
    }
  };

  // ===== دالة حذف السكن =====
  const handleDeleteHousing = async (housingId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا السكن نهائياً؟')) return;
    try {
      const res = await axios.delete(`${API_URL}/api/housing/${housingId}`);
      if (res.data.success) {
        fetchHousings();
        alert('✅ تم حذف السكن بنجاح');
      }
    } catch (err) {
      alert('حدث خطأ أثناء حذف السكن');
    }
  };

  // ===== دالة إضافة مصروف جديد =====
  const handleAddExpense = async (housingId) => {
    if (!expenseData.expenseName || !expenseData.expenseAmount) {
      alert('يرجى إدخال اسم المصروف وقيمته');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/housing/${housingId}/expenses`, {
        expenseName: expenseData.expenseName,
        expenseAmount: parseFloat(expenseData.expenseAmount),
      });
      await fetchHousings();
      setExpenseData({ expenseName: '', expenseAmount: '' });
      setShowExpenseForm(null);
      alert('✅ تم إضافة المصروف بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء إضافة المصروف');
    }
  };

  // ===== دالة حذف مصروف =====
  const handleDeleteExpense = async (housingId, expenseId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المصروف؟')) return;
    try {
      await axios.delete(`${API_URL}/api/housing/${housingId}/expenses/${expenseId}`);
      await fetchHousings();
      alert('✅ تم حذف المصروف بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء حذف المصروف');
    }
  };

  // ===== دالة إضافة موظف جديد =====
  const handleAddEmployee = async (housingId) => {
    if (!employeeData.employeeName || !employeeData.employeeJob) {
      alert('يرجى إدخال اسم الموظف والوظيفة');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/housing/${housingId}/employees`, employeeData);
      await fetchHousings();
      setEmployeeData({
        employeeCode: '',
        employeeName: '',
        employeeJob: '',
        employeePhone: '',
      });
      setShowEmployeeForm(null);
      alert('✅ تم إضافة الموظف بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء إضافة الموظف');
    }
  };

  // ===== دالة حذف موظف =====
  const handleDeleteEmployee = async (housingId, employeeId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) return;
    try {
      await axios.delete(`${API_URL}/api/housing/${housingId}/employees/${employeeId}`);
      await fetchHousings();
      alert('✅ تم حذف الموظف بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء حذف الموظف');
    }
  };

  // ===== دالة إضافة تجهيز جديد =====
  const handleAddEquipment = async (housingId) => {
    if (!equipmentData.equipmentType || !equipmentData.equipmentCount) {
      alert('يرجى إدخال نوع التجهيز والعدد');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/housing/${housingId}/equipment`, equipmentData);
      await fetchHousings();
      setEquipmentData({
        equipmentType: '',
        equipmentCount: '',
        equipmentNotes: '',
      });
      setShowEquipmentForm(null);
      alert('✅ تم إضافة التجهيز بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء إضافة التجهيز');
    }
  };

  // ===== دالة حذف تجهيز =====
  const handleDeleteEquipment = async (housingId, equipmentId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا التجهيز؟')) return;
    try {
      await axios.delete(`${API_URL}/api/housing/${housingId}/equipment/${equipmentId}`);
      await fetchHousings();
      alert('✅ تم حذف التجهيز بنجاح');
    } catch (err) {
      alert('حدث خطأ أثناء حذف التجهيز');
    }
  };

  // ===== فتح نافذة التفاصيل =====
  const openDetailsModal = (housing) => {
    setSelectedHousing(housing);
    setShowDetailsModal(true);
    setActiveTab('employees');
  };

  // ===== إغلاق نافذة التفاصيل =====
  const closeDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedHousing(null);
    setShowEmployeeForm(null);
    setShowEquipmentForm(null);
    setShowExpenseForm(null);
  };

  // ===== تصدير المصروفات فقط إلى PDF =====
  const exportExpensesToPDF = async () => {
    if (!selectedHousing || !selectedHousing.expenses || selectedHousing.expenses.length === 0) {
      alert('لا توجد مصروفات لتصديرها');
      return;
    }
    
    setExportingExpensesPdf(true);
    try {
      const currentDate = new Date().toLocaleDateString('ar-EG');
      const totalExpenses = selectedHousing.expenses.reduce((sum, exp) => sum + exp.expenseAmount, 0);
      
      const container = document.createElement('div');
      container.style.cssText = `
        position: fixed;
        top: -99999px;
        left: -99999px;
        width: 800px;
        background: white;
        padding: 40px;
        font-family: 'Tajawal', Arial, sans-serif;
        direction: rtl;
        z-index: -9999;
      `;

      const expensesRows = selectedHousing.expenses.map((exp, idx) => `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${exp.expenseName}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center; color: ${styles.primaryBtn}; font-weight: bold;">${exp.expenseAmount} جنيه</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${new Date(exp.expenseDate).toLocaleDateString('ar-EG')}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${exp.notes || '—'}</td>
        </tr>
      `).join('');

      container.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid ${styles.primaryBtn};">
          <h1 style="color: ${styles.titleColor}; margin: 0;">تقرير المصروفات</h1>
          <p style="color: ${styles.text2};">سكن: ${selectedHousing.ownerName}</p>
          <p style="color: ${styles.text2};">الموقع: ${selectedHousing.location || 'غير محدد'}</p>
          <p style="color: ${styles.text3};">تاريخ التقرير: ${currentDate}</p>
        </div>

        <div style="background: ${styles.successBg}; border: 2px solid ${styles.primaryBtn}; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 28px;">
          <div style="font-size: 15px; color: ${styles.titleColor}; font-weight: 700; margin-bottom: 8px;">إجمالي المصروفات</div>
          <div style="font-size: 30px; font-weight: 900; color: ${styles.primaryBtn};">${totalExpenses} جنيه</div>
        </div>

        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: ${styles.tableHeaderBg}; color: white;">
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">#</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">نوع المصروف</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">المبلغ</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">التاريخ</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">ملاحظات</th>
            </tr>
          </thead>
          <tbody>${expensesRows}</tbody>
        </table>

        <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid ${styles.cardBorder}; text-align: center; color: ${styles.text3}; font-size: 12px;">
          <p>نظام سكن الموظفين - شركة النيل للخرسانة الجاهزة</p>
        </div>
      `;

      document.body.appendChild(container);
      await new Promise(resolve => setTimeout(resolve, 400));

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      if (document.body.contains(container)) document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgHeightMM = (canvas.height / canvas.width) * pdfWidth;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeightMM);
      pdf.save(`مصروفات_${selectedHousing.ownerName}_${Date.now()}.pdf`);
      alert('✅ تم تصدير تقرير المصروفات بنجاح');
    } catch (err) {
      console.error('PDF export error:', err);
      alert('حدث خطأ أثناء تصدير PDF: ' + err.message);
    } finally {
      setExportingExpensesPdf(false);
    }
  };

  // ===== تصدير تفاصيل السكن كامل إلى PDF =====
  const exportHousingDetailsToPDF = async () => {
    if (!selectedHousing) return;
    
    setExportingDetailsPdf(true);
    try {
      const currentDate = new Date().toLocaleDateString('ar-EG');
      const totalExpenses = selectedHousing.expenses ? selectedHousing.expenses.reduce((sum, exp) => sum + exp.expenseAmount, 0) : 0;
      
      const container = document.createElement('div');
      container.style.cssText = `
        position: fixed;
        top: -99999px;
        left: -99999px;
        width: 800px;
        background: white;
        padding: 40px;
        font-family: 'Tajawal', Arial, sans-serif;
        direction: rtl;
        z-index: -9999;
      `;

      let employeesHTML = '';
      if (selectedHousing.employees && selectedHousing.employees.length > 0) {
        employeesHTML = `
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
            <thead><tr style="background: ${styles.tableHeaderBg}; color: white;">
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">#</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">كود الموظف</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">الاسم</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">الوظيفة</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">رقم الهاتف</th>
            </tr></thead>
            <tbody>${selectedHousing.employees.map((emp, idx) => `
              <tr>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${emp.employeeCode || '—'}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${emp.employeeName}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${emp.employeeJob}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${emp.employeePhone || '—'}</td>
              </tr>`).join('')}</tbody>
          </table>`;
      } else {
        employeesHTML = `<div style="text-align: center; padding: 20px; background: ${styles.bg}; margin-bottom: 20px; border-radius: 10px;">لا يوجد موظفين في هذا السكن</div>`;
      }

      let equipmentHTML = '';
      if (selectedHousing.equipment && selectedHousing.equipment.length > 0) {
        equipmentHTML = `
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
            <thead><tr style="background: ${styles.tableHeaderBg}; color: white;">
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">#</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">نوع التجهيز</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">العدد</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">ملاحظات</th>
            </tr></thead>
            <tbody>${selectedHousing.equipment.map((eq, idx) => `
              <tr>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${eq.equipmentType}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${eq.equipmentCount}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${eq.equipmentNotes || '—'}</td>
              </tr>`).join('')}</tbody>
          </table>`;
      } else {
        equipmentHTML = `<div style="text-align: center; padding: 20px; background: ${styles.bg}; margin-bottom: 20px; border-radius: 10px;">لا توجد تجهيزات مسجلة</div>`;
      }

      let expensesHTML = '';
      if (selectedHousing.expenses && selectedHousing.expenses.length > 0) {
        expensesHTML = `
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <thead><tr style="background: ${styles.tableHeaderBg}; color: white;">
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">#</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">اسم المصروف</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">المبلغ</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">التاريخ</th>
              <th style="padding: 10px; border: 1px solid ${styles.primaryBtn};">ملاحظات</th>
            </tr></thead>
            <tbody>${selectedHousing.expenses.map((exp, idx) => `
              <tr>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${exp.expenseName}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${exp.expenseAmount} جنيه</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${new Date(exp.expenseDate).toLocaleDateString('ar-EG')}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${exp.notes || '—'}</td>
              </tr>`).join('')}
              <tr style="background: ${styles.successBg}; font-weight: bold;">
                <td colspan="2" style="padding: 10px; text-align: center;">الإجمالي</td>
                <td colspan="3" style="padding: 10px; text-align: center; color: ${styles.primaryBtn};">${totalExpenses} جنيه</td>
              </tr>
            </tbody>
          </table>`;
      } else {
        expensesHTML = `<div style="text-align: center; padding: 20px; background: ${styles.bg}; margin-bottom: 20px; border-radius: 10px;">لا توجد مصروفات مسجلة</div>`;
      }

      container.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid ${styles.primaryBtn};">
          <h1 style="color: ${styles.titleColor}; margin: 0;">سكن الموظفين</h1>
          <p style="color: ${styles.text2};">شركة النيل للخرسانة الجاهزة</p>
          <p style="color: ${styles.text3};">تاريخ التقرير: ${currentDate}</p>
        </div>

        <div style="background: ${styles.bg}; padding: 20px; border-radius: 12px; margin-bottom: 30px;">
          <h2 style="color: ${styles.titleColor}; margin-bottom: 20px;">بيانات السكن</h2>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
            <div><strong>👤 صاحب العقار:</strong> ${selectedHousing.ownerName}</div>
            <div><strong>📞 رقم الهاتف:</strong> ${selectedHousing.ownerPhone}</div>
            ${selectedHousing.alternativePhone ? `<div><strong>📱 رقم بديل:</strong> ${selectedHousing.alternativePhone}</div>` : ''}
            <div><strong>📍 الموقع:</strong> ${selectedHousing.location || 'غير محدد'}</div>
            <div><strong>📅 بداية العقد:</strong> ${new Date(selectedHousing.contractStart).toLocaleDateString('ar-EG')}</div>
            <div><strong>📅 انتهاء العقد:</strong> ${new Date(selectedHousing.contractEnd).toLocaleDateString('ar-EG')}</div>
          </div>
          ${selectedHousing.notes ? `<div style="margin-top: 15px;"><strong>📝 ملاحظات:</strong> ${selectedHousing.notes}</div>` : ''}
        </div>

        <h2 style="color: ${styles.titleColor}; margin-bottom: 15px;">👥 الموظفين</h2>
        ${employeesHTML}

        <h2 style="color: ${styles.titleColor}; margin-bottom: 15px;">🛠️ تجهيزات السكن</h2>
        ${equipmentHTML}

        <h2 style="color: ${styles.titleColor}; margin-bottom: 15px;">💰 المصروفات</h2>
        ${expensesHTML}

        <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid ${styles.cardBorder}; text-align: center; color: ${styles.text3}; font-size: 12px;">
          <p>نظام سكن الموظفين - شركة النيل للخرسانة الجاهزة</p>
        </div>
      `;

      document.body.appendChild(container);
      await new Promise(resolve => setTimeout(resolve, 400));

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      if (document.body.contains(container)) document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgHeightMM = (canvas.height / canvas.width) * pdfWidth;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeightMM);
      pdf.save(`سكن_${selectedHousing.ownerName}_${Date.now()}.pdf`);
      alert('✅ تم تصدير تقرير السكن بنجاح');
    } catch (err) {
      console.error('PDF export error:', err);
      alert('حدث خطأ أثناء تصدير PDF: ' + err.message);
    } finally {
      setExportingDetailsPdf(false);
    }
  };

  // ===== دالة توليد التقرير =====
  const generateReport = () => {
    if (!reportFromDate || !reportToDate) {
      alert('يرجى اختيار تاريخ البداية والنهاية');
      return;
    }
    const from = new Date(reportFromDate);
    const to = new Date(reportToDate);
    to.setHours(23, 59, 59, 999);
    let filtered = [];

    housings.forEach(housing => {
      if (reportLocationFilter && housing.location !== reportLocationFilter) return;
      if (housing.expenses && housing.expenses.length > 0) {
        housing.expenses.forEach(exp => {
          const expDate = new Date(exp.expenseDate);
          if (expDate >= from && expDate <= to) {
            filtered.push({
              housingName: housing.ownerName,
              location: housing.location || 'غير محدد',
              expenseName: exp.expenseName,
              expenseAmount: exp.expenseAmount,
              expenseDate: exp.expenseDate
            });
          }
        });
      }
    });

    setReportData(filtered);
    setShowReport(true);
  };

  // ===== دالة تصدير التقرير إلى PDF =====
  const exportReportToPDF = async () => {
    if (reportData.length === 0) {
      alert('لا توجد بيانات لتصديرها');
      return;
    }

    setExportingPdf(true);
    try {
      const totalAmount = reportData.reduce((sum, item) => sum + item.expenseAmount, 0);
      const fromDateFormatted = new Date(reportFromDate).toLocaleDateString('ar-EG');
      const toDateFormatted = new Date(reportToDate).toLocaleDateString('ar-EG');
      const currentDate = new Date().toLocaleDateString('ar-EG');

      const container = document.createElement('div');
      container.style.cssText = `
        position: fixed;
        top: -99999px;
        left: -99999px;
        width: 794px;
        background: #ffffff;
        padding: 40px;
        font-family: 'Tajawal', Arial, sans-serif;
        direction: rtl;
        z-index: -9999;
      `;

      const rowsHTML = reportData.map((item, index) => `
        <tr>
          <td style="padding: 10px; text-align: center; border: 1px solid ${styles.tableBorder};">${index + 1}</td>
          <td style="padding: 10px; text-align: right; border: 1px solid ${styles.tableBorder};">${item.housingName}</td>
          <td style="padding: 10px; text-align: right; border: 1px solid ${styles.tableBorder};">${item.location}</td>
          <td style="padding: 10px; text-align: right; border: 1px solid ${styles.tableBorder};">${item.expenseName}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid ${styles.tableBorder}; font-weight: 700; color: ${styles.primaryBtn};">${item.expenseAmount.toFixed(2)}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid ${styles.tableBorder};">${new Date(item.expenseDate).toLocaleDateString('ar-EG')}</td>
        </tr>
      `).join('');

      container.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid ${styles.primaryBtn};">
          <div style="font-size: 24px; font-weight: 900; color: ${styles.titleColor}; margin-bottom: 8px;">تقرير المصروفات - سكن الموظفين</div>
          <div style="font-size: 14px; color: ${styles.text2}; margin-bottom: 6px;">شركة النيل للخرسانة الجاهزة</div>
          <div style="font-size: 14px; color: ${styles.text3}; font-weight: 600;">الفترة من ${fromDateFormatted} إلى ${toDateFormatted}${reportLocationFilter ? ' | الموقع: ' + reportLocationFilter : ''}</div>
        </div>

        <div style="background: ${styles.successBg}; border: 2px solid ${styles.primaryBtn}; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 28px;">
          <div style="font-size: 15px; color: ${styles.titleColor}; font-weight: 700; margin-bottom: 8px;">إجمالي المصروفات في الفترة المحددة</div>
          <div style="font-size: 30px; font-weight: 900; color: ${styles.primaryBtn};">${totalAmount.toFixed(2)} جنيه</div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <thead>
            <tr style="background: ${styles.tableHeaderBg}; color: #ffffff;">
              <th style="padding: 12px; text-align: center; border: 1px solid ${styles.primaryBtn};">#</th>
              <th style="padding: 12px; text-align: right; border: 1px solid ${styles.primaryBtn};">صاحب العقار</th>
              <th style="padding: 12px; text-align: right; border: 1px solid ${styles.primaryBtn};">الموقع</th>
              <th style="padding: 12px; text-align: right; border: 1px solid ${styles.primaryBtn};">نوع المصروف</th>
              <th style="padding: 12px; text-align: center; border: 1px solid ${styles.primaryBtn};">المبلغ (جنيه)</th>
              <th style="padding: 12px; text-align: center; border: 1px solid ${styles.primaryBtn};">التاريخ</th>
            </tr>
          </thead>
          <tbody>${rowsHTML}</tbody>
        </table>

        <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid ${styles.cardBorder}; display: flex; justify-content: space-between; font-size: 12px; color: ${styles.text3};">
          <span>نظام سكن الموظفين - شركة النيل للخرسانة الجاهزة</span>
          <span>تاريخ الإنشاء: ${currentDate}</span>
        </div>
      `;

      document.body.appendChild(container);
      await new Promise(resolve => setTimeout(resolve, 400));

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 794,
        windowWidth: 794,
      });

      if (document.body.contains(container)) document.body.removeChild(container);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgHeightMM = (canvas.height / canvas.width) * pdfWidth;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeightMM);
      pdf.save(`تقرير_المصروفات_${Date.now()}.pdf`);
      alert('✅ تم تصدير التقرير بنجاح');
    } catch (err) {
      console.error('PDF export error:', err);
      alert('حدث خطأ أثناء تصدير PDF: ' + err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  const totalReport = reportData.reduce((sum, item) => sum + item.expenseAmount, 0);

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
      padding: isMobile ? '12px' : '20px',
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
        @media (max-width: 768px) {
          .modal-content-full { width: 95% !important; height: 90vh !important; }
          .modal-body-full { padding: 16px !important; }
          .employee-item-full, .equipment-item-full, .expense-item-full { flex-direction: column; gap: 10px; text-align: center; }
          .btn-small-delete { width: 100%; }
          .add-form { flex-direction: column; }
          .add-form input, .add-form button { width: 100%; }
        }
      `}</style>

      {/* Header - متجاوب */}
      <div className="card-animate" style={{
        background: styles.cardBg,
        borderRadius: isMobile ? '20px' : '24px',
        border: `1px solid ${styles.cardBorder}`,
        padding: isMobile ? '14px 16px' : '20px 24px',
        marginBottom: isMobile ? '16px' : '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        boxShadow: `0 4px 12px ${styles.shadow}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '12px' : '16px' }}>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              background: styles.secondaryBtn,
              color: '#FFFFFF',
              border: 'none',
              width: isMobile ? '40px' : '46px',
              height: isMobile ? '40px' : '46px',
              borderRadius: '50%',
              fontSize: isMobile ? '18px' : '22px',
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
            <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem', fontWeight: '900', color: styles.titleColor }}>
              🏠 سكن الموظفين
            </div>
            <div style={{ color: styles.text3, fontSize: isMobile ? '0.7rem' : '0.85rem', marginTop: '2px' }}>
              شركة النيل للخرسانة الجاهزة
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* قسم إضافة سكن جديد - متجاوب */}
        <div className="card-animate" style={{
          background: styles.cardBg,
          borderRadius: isMobile ? '20px' : '24px',
          border: `1px solid ${styles.cardBorder}`,
          padding: isMobile ? '20px' : '28px',
          marginBottom: isMobile ? '24px' : '32px',
          boxShadow: `0 4px 12px ${styles.shadow}`,
        }}>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.3rem', fontWeight: '800', color: styles.titleColor, marginBottom: '20px', textAlign: 'center' }}>
            📝 إضافة سكن جديد
          </h2>
          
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
              ✅ تم حفظ بيانات السكن بنجاح
            </div>
          )}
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
          
          <form onSubmit={handleSubmit}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(280px, 1fr))', 
              gap: '16px', 
              marginBottom: '16px' 
            }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>اسم صاحب العقار *</label>
                <input
                  type="text"
                  name="ownerName"
                  value={formData.ownerName}
                  onChange={handleChange}
                  required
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
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم هاتف صاحب العقار *</label>
                <input
                  type="tel"
                  name="ownerPhone"
                  value={formData.ownerPhone}
                  onChange={handleChange}
                  required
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
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>رقم هاتف بديل (اختياري)</label>
                <input
                  type="tel"
                  name="alternativePhone"
                  value={formData.alternativePhone}
                  onChange={handleChange}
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
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>موقع السكن</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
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

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(250px, 1fr))', 
              gap: '16px', 
              marginBottom: '16px' 
            }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>بداية العقد *</label>
                <input
                  type="date"
                  name="contractStart"
                  value={formData.contractStart}
                  onChange={handleChange}
                  required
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
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>تاريخ انتهاء العقد *</label>
                <input
                  type="date"
                  name="contractEnd"
                  value={formData.contractEnd}
                  onChange={handleChange}
                  required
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

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>صورة العقد (اختياري)</label>
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${styles.primaryBtn}`,
                  borderRadius: '12px',
                  padding: isMobile ? '20px 15px' : '30px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: styles.inputBg,
                  transition: 'all 0.2s ease',
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div style={{ fontSize: isMobile ? '36px' : '48px', marginBottom: '8px' }}>📄</div>
                <div style={{ fontWeight: '700', color: styles.primaryBtn, marginBottom: '5px', fontSize: isMobile ? '13px' : '14px' }}>اضغط لرفع صورة العقد</div>
                <div style={{ fontSize: '11px', color: styles.text3 }}>PNG أو JPG - الحد الأقصى 5 ميجا بايت</div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" hidden />
              </div>
              {previewImage && (
                <div style={{ textAlign: 'center', marginTop: '15px' }}>
                  <img src={previewImage} alt="معاينة" style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '12px', border: `1px solid ${styles.cardBorder}` }} />
                </div>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>ملاحظات إضافية</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="أي ملاحظات إضافية عن السكن..."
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
                  minHeight: '80px',
                  resize: 'vertical',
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
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                fontFamily: 'Tajawal, sans-serif',
              }}
              onMouseDown={e => { if (!loading) e.currentTarget.style.transform = 'scale(0.98)'; }}
              onMouseUp={e => { if (!loading) e.currentTarget.style.transform = 'scale(1)'; }}
            >
              {loading ? '⏳ جاري الحفظ...' : '💾 حفظ بيانات السكن'}
            </button>
          </form>
        </div>

        {/* قسم عرض السكن المسجل - متجاوب */}
        <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.3rem', fontWeight: '800', color: styles.titleColor, marginBottom: '16px', textAlign: 'center' }}>🏘️ السكن المسجل</h2>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(380px, 1fr))',
          gap: '20px',
          marginBottom: '32px',
        }}>
          {housings.length === 0 ? (
            <div style={{
              gridColumn: '1 / -1',
              textAlign: 'center',
              padding: isMobile ? '40px' : '60px',
              background: styles.cardBg,
              borderRadius: '24px',
              border: `1px solid ${styles.cardBorder}`,
              color: styles.text3,
            }}>
              📭 لا توجد بيانات سكن مسجلة بعد
            </div>
          ) : (
            housings.map((housing) => (
              <div
                key={housing._id}
                className="card-animate"
                style={{
                  background: styles.cardBg,
                  border: `1px solid ${styles.cardBorder}`,
                  borderRadius: '20px',
                  overflow: 'hidden',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{
                  padding: isMobile ? '12px 16px' : '16px 20px',
                  background: styles.tableHeaderBg,
                  color: styles.tableHeaderText,
                  fontWeight: '700',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: isMobile ? '13px' : '14px' }}>{housing.ownerName}</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => openDetailsModal(housing)}
                      style={{
                        background: styles.infoBtn,
                        color: 'white',
                        border: 'none',
                        padding: isMobile ? '5px 12px' : '6px 14px',
                        borderRadius: '8px',
                        fontSize: isMobile ? '11px' : '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                      onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
                      onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      👥 عرض التفاصيل
                    </button>
                    <button
                      onClick={() => handleDeleteHousing(housing._id)}
                      style={{
                        background: styles.dangerBtn,
                        color: 'white',
                        border: 'none',
                        padding: isMobile ? '5px 12px' : '6px 14px',
                        borderRadius: '8px',
                        fontSize: isMobile ? '11px' : '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                      }}
                      onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
                      onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>

                <div style={{ padding: isMobile ? '16px' : '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${styles.cardBorder}` }}>
                    <span style={{ fontWeight: '700', color: styles.titleColor, fontSize: isMobile ? '12px' : '13px' }}>📍 الموقع:</span>
                    <span style={{ color: styles.text2, fontSize: isMobile ? '12px' : '13px' }}>{housing.location || 'غير محدد'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${styles.cardBorder}` }}>
                    <span style={{ fontWeight: '700', color: styles.titleColor, fontSize: isMobile ? '12px' : '13px' }}>📞 الهاتف:</span>
                    <span style={{ color: styles.text2, fontSize: isMobile ? '12px' : '13px' }}>{housing.ownerPhone}</span>
                  </div>
                  {housing.alternativePhone && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${styles.cardBorder}` }}>
                      <span style={{ fontWeight: '700', color: styles.titleColor, fontSize: isMobile ? '12px' : '13px' }}>📱 رقم بديل:</span>
                      <span style={{ color: styles.text2, fontSize: isMobile ? '12px' : '13px' }}>{housing.alternativePhone}</span>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px', margin: '15px 0' }}>
                    <div style={{ background: styles.inputBg, padding: '10px', borderRadius: '12px', borderRight: `3px solid ${styles.primaryBtn}` }}>
                      <div style={{ fontWeight: '700', color: styles.titleColor, fontSize: '11px' }}>📅 بداية العقد</div>
                      <div style={{ color: styles.text2, fontSize: '12px', marginTop: '5px' }}>
                        {new Date(housing.contractStart).toLocaleDateString('ar-EG')}
                      </div>
                    </div>
                    <div style={{ background: styles.inputBg, padding: '10px', borderRadius: '12px', borderRight: `3px solid ${styles.primaryBtn}` }}>
                      <div style={{ fontWeight: '700', color: styles.titleColor, fontSize: '11px' }}>📅 انتهاء العقد</div>
                      <div style={{ color: styles.text2, fontSize: '12px', marginTop: '5px' }}>
                        {new Date(housing.contractEnd).toLocaleDateString('ar-EG')}
                      </div>
                    </div>
                  </div>

                  {housing.contractImage && (
                    <>
                      <button
                        onClick={() => setShowImageMap(prev => ({ ...prev, [housing._id]: !prev[housing._id] }))}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: styles.inputBg,
                          color: styles.primaryBtn,
                          border: `1.5px solid ${styles.inputBorder}`,
                          borderRadius: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          marginTop: '10px',
                          fontFamily: 'Tajawal, sans-serif',
                          fontSize: isMobile ? '12px' : '13px',
                        }}
                        onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
                        onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        {showImageMap[housing._id] ? '🔼 إخفاء الصورة' : '🔽 عرض صورة العقد'}
                      </button>
                      {showImageMap[housing._id] && (
                        <div style={{ textAlign: 'center', marginTop: '15px' }}>
                          <img
                            src={`${API_URL}${housing.contractImage}`}
                            alt="صورة العقد"
                            style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '10px' }}
                          />
                        </div>
                      )}
                    </>
                  )}

                  <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: `2px solid ${styles.cardBorder}` }}>
                    <div style={{ fontWeight: '700', color: styles.titleColor, marginBottom: '10px', fontSize: isMobile ? '13px' : '14px' }}>💰 المصروفات الشهرية</div>
                    <div>
                      {housing.expenses && housing.expenses.length > 0 ? (
                        housing.expenses.map((exp, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '8px 12px',
                              background: styles.inputBg,
                              borderRadius: '10px',
                              marginBottom: '8px',
                              fontSize: isMobile ? '12px' : '13px',
                              flexWrap: isMobile ? 'wrap' : 'nowrap',
                              gap: isMobile ? '8px' : '0',
                            }}
                          >
                            <span>{exp.expenseName}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ fontWeight: '700', color: styles.primaryBtn }}>{exp.expenseAmount} جنيه</span>
                              <button
                                onClick={() => handleDeleteExpense(housing._id, exp._id)}
                                style={{
                                  background: styles.dangerBtn,
                                  color: 'white',
                                  border: 'none',
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '11px',
                                }}
                                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
                                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                              >
                                حذف
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div style={{ textAlign: 'center', padding: '10px', color: styles.text3 }}>لا توجد مصروفات</div>
                      )}
                    </div>

                    {showExpenseForm === housing._id ? (
                      <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                        <input
                          type="text"
                          placeholder="اسم المصروف"
                          value={expenseData.expenseName}
                          onChange={(e) => setExpenseData({ ...expenseData, expenseName: e.target.value })}
                          style={{
                            flex: 2,
                            padding: '10px',
                            border: `1.5px solid ${styles.inputBorder}`,
                            borderRadius: '10px',
                            fontFamily: 'Tajawal, sans-serif',
                            background: styles.inputBg,
                            color: styles.text,
                            fontSize: isMobile ? '13px' : '14px',
                          }}
                        />
                        <input
                          type="number"
                          placeholder="القيمة"
                          value={expenseData.expenseAmount}
                          onChange={(e) => setExpenseData({ ...expenseData, expenseAmount: e.target.value })}
                          style={{
                            flex: 1,
                            padding: '10px',
                            border: `1.5px solid ${styles.inputBorder}`,
                            borderRadius: '10px',
                            fontFamily: 'Tajawal, sans-serif',
                            background: styles.inputBg,
                            color: styles.text,
                            fontSize: isMobile ? '13px' : '14px',
                          }}
                        />
                        <button
                          onClick={() => handleAddExpense(housing._id)}
                          style={{
                            background: styles.primaryBtn,
                            color: 'white',
                            border: 'none',
                            padding: '10px 16px',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontWeight: '700',
                            fontSize: isMobile ? '12px' : '13px',
                          }}
                        >
                          إضافة
                        </button>
                        <button
                          onClick={() => setShowExpenseForm(null)}
                          style={{
                            background: styles.secondaryBtn,
                            color: 'white',
                            border: 'none',
                            padding: '10px 16px',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontWeight: '700',
                            fontSize: isMobile ? '12px' : '13px',
                          }}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowExpenseForm(housing._id)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          background: styles.inputBg,
                          color: styles.primaryBtn,
                          border: `1.5px solid ${styles.inputBorder}`,
                          borderRadius: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          marginTop: '10px',
                          fontFamily: 'Tajawal, sans-serif',
                          fontSize: isMobile ? '12px' : '13px',
                        }}
                        onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
                        onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        ➕ إضافة مصروف جديد
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* مودال عرض التفاصيل - متجاوب */}
        {showDetailsModal && selectedHousing && (
          <div
            onClick={closeDetailsModal}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: isMobile ? '10px' : '20px',
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="modal-content-full"
              style={{
                background: styles.modalBg,
                borderRadius: '24px',
                width: '100%',
                maxWidth: isMobile ? '95%' : '1000px',
                height: isMobile ? '90vh' : '85vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                border: `1px solid ${styles.modalBorder}`,
                boxShadow: '0 25px 50px rgba(0, 0, 0, 0.3)',
              }}
            >
              <div style={{
                padding: isMobile ? '16px' : '20px 24px',
                background: styles.tableHeaderBg,
                color: styles.tableHeaderText,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}>
                <h3 style={{ margin: 0, fontSize: isMobile ? '1rem' : '1.2rem' }}>🏠 {selectedHousing.ownerName}</h3>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={exportExpensesToPDF}
                    disabled={exportingExpensesPdf}
                    style={{
                      background: styles.warningBtn,
                      color: 'white',
                      border: 'none',
                      padding: isMobile ? '6px 12px' : '8px 18px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: isMobile ? '11px' : '13px',
                    }}
                  >
                    {exportingExpensesPdf ? '⏳ جاري...' : '💰 طباعة المصروفات PDF'}
                  </button>
                  <button
                    onClick={exportHousingDetailsToPDF}
                    disabled={exportingDetailsPdf}
                    style={{
                      background: styles.primaryBtn,
                      color: 'white',
                      border: 'none',
                      padding: isMobile ? '6px 12px' : '8px 18px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: isMobile ? '11px' : '13px',
                    }}
                  >
                    {exportingDetailsPdf ? '⏳ جاري...' : '📄 طباعة التقرير كامل PDF'}
                  </button>
                  <button
                    onClick={closeDetailsModal}
                    style={{
                      background: styles.dangerBtn,
                      color: 'white',
                      border: 'none',
                      padding: isMobile ? '6px 12px' : '8px 18px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: isMobile ? '11px' : '13px',
                    }}
                  >
                    ✕ إغلاق
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', borderBottom: `1px solid ${styles.cardBorder}`, background: styles.inputBg, padding: isMobile ? '0 12px' : '0 20px', overflowX: 'auto' }}>
                {[
                  { key: 'employees', label: '👥 الموظفين', count: selectedHousing.employees?.length || 0 },
                  { key: 'equipment', label: '🛠️ تجهيزات السكن', count: selectedHousing.equipment?.length || 0 },
                  { key: 'expenses', label: '💰 المصروفات', count: selectedHousing.expenses?.length || 0 },
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    style={{
                      padding: isMobile ? '12px 12px' : '15px 20px',
                      border: 'none',
                      borderBottom: activeTab === tab.key ? `3px solid ${styles.primaryBtn}` : '3px solid transparent',
                      background: 'transparent',
                      color: activeTab === tab.key ? styles.titleColor : styles.text3,
                      fontWeight: activeTab === tab.key ? '800' : '600',
                      cursor: 'pointer',
                      fontSize: isMobile ? '12px' : '14px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>

              <div className="modal-body-full" style={{ padding: isMobile ? '16px' : '24px', overflowY: 'auto', flex: 1 }}>
                {activeTab === 'employees' && (
                  <>
                    <div>
                      {selectedHousing.employees && selectedHousing.employees.length > 0 ? (
                        selectedHousing.employees.map((emp, idx) => (
                          <div
                            key={idx}
                            className="employee-item-full"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '15px',
                              background: styles.inputBg,
                              borderRadius: '12px',
                              marginBottom: '12px',
                              borderRight: `4px solid ${styles.primaryBtn}`,
                              flexWrap: isMobile ? 'wrap' : 'nowrap',
                              gap: isMobile ? '10px' : '0',
                              textAlign: isMobile ? 'center' : 'right',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: '700', color: styles.primaryBtn, fontSize: isMobile ? '14px' : '16px' }}>
                                {emp.employeeCode && `[${emp.employeeCode}] `}{emp.employeeName}
                              </div>
                              <div style={{ fontSize: '13px', color: styles.text3, marginTop: '5px' }}>
                                📋 {emp.employeeJob} • 📞 {emp.employeePhone || 'غير متوفر'}
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteEmployee(selectedHousing._id, emp._id)}
                              className="btn-small-delete"
                              style={{
                                background: styles.dangerBtn,
                                color: 'white',
                                border: 'none',
                                padding: '6px 14px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '700',
                                width: isMobile ? '100%' : 'auto',
                              }}
                            >
                              حذف
                            </button>
                          </div>
                        ))
                      ) : (
                        <div style={{ textAlign: 'center', padding: '40px', color: styles.text3 }}>📭 لا يوجد موظفين في هذا السكن</div>
                      )}
                    </div>

                    {showEmployeeForm === selectedHousing._id ? (
                      <div className="add-form" style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                        <input
                          type="text"
                          placeholder="كود الموظف"
                          value={employeeData.employeeCode}
                          onChange={(e) => setEmployeeData({ ...employeeData, employeeCode: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="text"
                          placeholder="اسم الموظف"
                          value={employeeData.employeeName}
                          onChange={(e) => setEmployeeData({ ...employeeData, employeeName: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="text"
                          placeholder="الوظيفة"
                          value={employeeData.employeeJob}
                          onChange={(e) => setEmployeeData({ ...employeeData, employeeJob: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="tel"
                          placeholder="رقم التلفون"
                          value={employeeData.employeePhone}
                          onChange={(e) => setEmployeeData({ ...employeeData, employeePhone: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <button
                          onClick={() => handleAddEmployee(selectedHousing._id)}
                          style={{ background: styles.primaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إضافة
                        </button>
                        <button
                          onClick={() => setShowEmployeeForm(null)}
                          style={{ background: styles.secondaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowEmployeeForm(selectedHousing._id)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: styles.inputBg,
                          color: styles.primaryBtn,
                          border: `1.5px solid ${styles.inputBorder}`,
                          borderRadius: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          marginTop: '20px',
                        }}
                      >
                        ➕ إضافة موظف جديد
                      </button>
                    )}
                  </>
                )}

                {activeTab === 'equipment' && (
                  <>
                    <div>
                      {selectedHousing.equipment && selectedHousing.equipment.length > 0 ? (
                        selectedHousing.equipment.map((eq, idx) => (
                          <div
                            key={idx}
                            className="equipment-item-full"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '15px',
                              background: styles.inputBg,
                              borderRadius: '12px',
                              marginBottom: '12px',
                              borderRight: `4px solid ${styles.primaryBtn}`,
                              flexWrap: isMobile ? 'wrap' : 'nowrap',
                              gap: isMobile ? '10px' : '0',
                              textAlign: isMobile ? 'center' : 'right',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: '700', color: styles.primaryBtn, fontSize: isMobile ? '14px' : '16px' }}>{eq.equipmentType}</div>
                              <div style={{ fontSize: '14px', color: styles.primaryBtn, fontWeight: '700', marginTop: '5px' }}>العدد: {eq.equipmentCount}</div>
                              {eq.equipmentNotes && <div style={{ fontSize: '13px', color: styles.text3, marginTop: '5px' }}>📝 {eq.equipmentNotes}</div>}
                            </div>
                            <button
                              onClick={() => handleDeleteEquipment(selectedHousing._id, eq._id)}
                              className="btn-small-delete"
                              style={{
                                background: styles.dangerBtn,
                                color: 'white',
                                border: 'none',
                                padding: '6px 14px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '700',
                                width: isMobile ? '100%' : 'auto',
                              }}
                            >
                              حذف
                            </button>
                          </div>
                        ))
                      ) : (
                        <div style={{ textAlign: 'center', padding: '40px', color: styles.text3 }}>🛠️ لا توجد تجهيزات مسجلة</div>
                      )}
                    </div>

                    {showEquipmentForm === selectedHousing._id ? (
                      <div className="add-form" style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                        <input
                          type="text"
                          placeholder="نوع التجهيز"
                          value={equipmentData.equipmentType}
                          onChange={(e) => setEquipmentData({ ...equipmentData, equipmentType: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="number"
                          placeholder="العدد"
                          value={equipmentData.equipmentCount}
                          onChange={(e) => setEquipmentData({ ...equipmentData, equipmentCount: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="text"
                          placeholder="ملاحظات"
                          value={equipmentData.equipmentNotes}
                          onChange={(e) => setEquipmentData({ ...equipmentData, equipmentNotes: e.target.value })}
                          style={{ flex: 2, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <button
                          onClick={() => handleAddEquipment(selectedHousing._id)}
                          style={{ background: styles.primaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إضافة
                        </button>
                        <button
                          onClick={() => setShowEquipmentForm(null)}
                          style={{ background: styles.secondaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowEquipmentForm(selectedHousing._id)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: styles.inputBg,
                          color: styles.primaryBtn,
                          border: `1.5px solid ${styles.inputBorder}`,
                          borderRadius: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          marginTop: '20px',
                        }}
                      >
                        ➕ إضافة تجهيز جديد
                      </button>
                    )}
                  </>
                )}

                {activeTab === 'expenses' && (
                  <>
                    <div>
                      {selectedHousing.expenses && selectedHousing.expenses.length > 0 ? (
                        selectedHousing.expenses.map((exp, idx) => (
                          <div
                            key={idx}
                            className="expense-item-full"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '15px',
                              background: styles.inputBg,
                              borderRadius: '12px',
                              marginBottom: '12px',
                              borderRight: `4px solid ${styles.primaryBtn}`,
                              flexWrap: isMobile ? 'wrap' : 'nowrap',
                              gap: isMobile ? '10px' : '0',
                              textAlign: isMobile ? 'center' : 'right',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: '700', color: styles.primaryBtn, fontSize: isMobile ? '14px' : '16px' }}>{exp.expenseName}</div>
                              <div style={{ fontSize: '14px', color: styles.dangerBtn, fontWeight: '700', marginTop: '5px' }}>{exp.expenseAmount} جنيه</div>
                              <div style={{ fontSize: '12px', color: styles.text3, marginTop: '5px' }}>
                                📅 {new Date(exp.expenseDate).toLocaleDateString('ar-EG')}
                                {exp.notes && ` • 📝 ${exp.notes}`}
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteExpense(selectedHousing._id, exp._id)}
                              className="btn-small-delete"
                              style={{
                                background: styles.dangerBtn,
                                color: 'white',
                                border: 'none',
                                padding: '6px 14px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '700',
                                width: isMobile ? '100%' : 'auto',
                              }}
                            >
                              حذف
                            </button>
                          </div>
                        ))
                      ) : (
                        <div style={{ textAlign: 'center', padding: '40px', color: styles.text3 }}>💰 لا توجد مصروفات مسجلة</div>
                      )}
                    </div>

                    {showExpenseForm === selectedHousing._id ? (
                      <div className="add-form" style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
                        <input
                          type="text"
                          placeholder="اسم المصروف"
                          value={expenseData.expenseName}
                          onChange={(e) => setExpenseData({ ...expenseData, expenseName: e.target.value })}
                          style={{ flex: 2, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <input
                          type="number"
                          placeholder="القيمة"
                          value={expenseData.expenseAmount}
                          onChange={(e) => setExpenseData({ ...expenseData, expenseAmount: e.target.value })}
                          style={{ flex: 1, padding: '10px', border: `1.5px solid ${styles.inputBorder}`, borderRadius: '10px', fontFamily: 'Tajawal, sans-serif' }}
                        />
                        <button
                          onClick={() => handleAddExpense(selectedHousing._id)}
                          style={{ background: styles.primaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إضافة
                        </button>
                        <button
                          onClick={() => setShowExpenseForm(null)}
                          style={{ background: styles.secondaryBtn, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '700' }}
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowExpenseForm(selectedHousing._id)}
                        style={{
                          width: '100%',
                          padding: '12px',
                          background: styles.inputBg,
                          color: styles.primaryBtn,
                          border: `1.5px solid ${styles.inputBorder}`,
                          borderRadius: '10px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          marginTop: '20px',
                        }}
                      >
                        ➕ إضافة مصروف جديد
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* قسم التقارير - متجاوب */}
        <div className="card-animate" style={{
          background: styles.cardBg,
          borderRadius: isMobile ? '20px' : '24px',
          border: `1px solid ${styles.cardBorder}`,
          padding: isMobile ? '20px' : '28px',
          marginTop: '20px',
          marginBottom: isMobile ? '20px' : '40px',
          boxShadow: `0 4px 12px ${styles.shadow}`,
        }}>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.3rem', fontWeight: '800', color: styles.titleColor, marginBottom: '20px', textAlign: 'center' }}>
            📊 تقرير المصروفات
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>📅 من تاريخ</label>
              <input
                type="date"
                value={reportFromDate}
                onChange={(e) => setReportFromDate(e.target.value)}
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
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>📅 إلى تاريخ</label>
              <input
                type="date"
                value={reportToDate}
                onChange={(e) => setReportToDate(e.target.value)}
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
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '700', color: styles.text2, fontSize: '14px' }}>📍 موقع السكن</label>
              <select
                value={reportLocationFilter}
                onChange={(e) => setReportLocationFilter(e.target.value)}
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
              >
                <option value="">جميع المواقع</option>
                {[...new Set(housings.map(h => h.location).filter(Boolean))].map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <button
              onClick={generateReport}
              style={{
                flex: 1,
                background: styles.primaryBtn,
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: isMobile ? '13px' : '15px',
                cursor: 'pointer',
              }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              🔍 عرض التقرير
            </button>
            <button
              onClick={exportReportToPDF}
              disabled={!showReport || reportData.length === 0 || exportingPdf}
              style={{
                flex: 1,
                background: styles.warningBtn,
                color: 'white',
                border: 'none',
                padding: '14px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: isMobile ? '13px' : '15px',
                cursor: !showReport || reportData.length === 0 || exportingPdf ? 'not-allowed' : 'pointer',
                opacity: !showReport || reportData.length === 0 || exportingPdf ? 0.6 : 1,
              }}
            >
              {exportingPdf ? '⏳ جاري التصدير...' : '📥 تصدير PDF'}
            </button>
          </div>

          {showReport && (
            <>
              <div style={{
                background: styles.successBg,
                border: `2px solid ${styles.primaryBtn}`,
                borderRadius: '16px',
                padding: '20px',
                textAlign: 'center',
                marginBottom: '20px',
              }}>
                <div style={{ fontWeight: '700', color: styles.titleColor, marginBottom: '10px' }}>إجمالي المصروفات في الفترة</div>
                <div style={{ fontSize: isMobile ? '28px' : '32px', fontWeight: '900', color: styles.primaryBtn }}>{totalReport.toFixed(2)} جنيه</div>
              </div>

              {reportData.length > 0 ? (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }} ref={reportPrintRef}>
                  {reportData.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: isMobile ? '12px' : '15px',
                        background: styles.inputBg,
                        borderRadius: '12px',
                        marginBottom: '10px',
                        borderRight: `3px solid ${styles.primaryBtn}`,
                        flexDirection: isMobile ? 'column' : 'row',
                        gap: isMobile ? '8px' : '0',
                        textAlign: isMobile ? 'center' : 'right',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '700', color: styles.primaryBtn }}>{item.housingName}</div>
                        <div style={{ fontSize: '12px', color: styles.text3 }}>{item.location}</div>
                        <div style={{ fontSize: '12px', color: styles.text3 }}>{item.expenseName}</div>
                      </div>
                      <div style={{ textAlign: isMobile ? 'center' : 'left' }}>
                        <div style={{ fontWeight: '700', color: styles.primaryBtn }}>{item.expenseAmount} جنيه</div>
                        <div style={{ fontSize: '11px', color: styles.text3 }}>{new Date(item.expenseDate).toLocaleDateString('ar-EG')}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: styles.text3 }}>📭 لا توجد مصروفات في الفترة المحددة</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
