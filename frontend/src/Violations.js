// src/Violations.js
// ==================== صفحة المخالفات - NileMix ====================

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const API_URL = process.env.REACT_APP_API_URL || 'http://192.168.127.141:5000';

const formatDateForPDF = (dateString) => {
  if (!dateString) return '—';
  try {
    const clean = dateString.split('T')[0].trim();
    const [y, m, d] = clean.split('-').map(Number);
    return `${d}-${m}-${y}`;
  } catch (e) {
    return '—';
  }
};

// دالة تصدير PDF محسنة مع دعم A4 و A3 وطباعة مباشرة
async function exportViolationsToPDF(filteredViolations, paperSize = 'a4', directPrint = false) {
  if (filteredViolations.length === 0) {
    alert('لا توجد بيانات لتصديرها');
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.style.cssText = `
    position: absolute;
    top: 0;
    left: -99999px;
    width: ${paperSize === 'a3' ? '1600px' : '1200px'};
    background: white;
    direction: rtl;
    overflow: visible;
  `;

  const container = document.createElement('div');
  container.style.cssText = `
    width: ${paperSize === 'a3' ? '1600px' : '1200px'};
    background: white;
    padding: ${paperSize === 'a3' ? '50px' : '30px'};
    direction: rtl;
    font-family: 'Tajawal', 'Cairo', sans-serif;
  `;

  const currentDate = new Date().toLocaleDateString('ar-EG');

  // حساب الملخصات
  const totalAmount = filteredViolations.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
  const fawryViolations = filteredViolations.filter(v => v.violationType && v.violationType.includes('فوري'));
  const modafaViolations = filteredViolations.filter(v => v.violationType && v.violationType.includes('مضاعفة'));
  const companyViolations = filteredViolations.filter(v => v.violationType === 'على الشركة');
  const uniqueEmployees = new Set(filteredViolations.map(v => v.employeeCode)).size;

  let tableHTML = `
    <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #4A7C6F;">
      <h1 style="color: #1E2A3A; margin: 0; font-size: ${paperSize === 'a3' ? '32px' : '26px'};">🚨 تقرير المخالفات</h1>
      <p style="color: #4A5B6E; margin-top: 8px; font-size: ${paperSize === 'a3' ? '16px' : '14px'};">شركة النيل للخرسانة الجاهزة - NileMix</p>
      <p style="color: #8A99AA; font-size: ${paperSize === 'a3' ? '13px' : '11px'};">تاريخ التقرير: ${currentDate}</p>
    </div>

    <div style="display: flex; justify-content: space-between; margin-bottom: 25px; gap: 15px; flex-wrap: wrap;">
      <div style="background: #EEF5F3; padding: 15px; border-radius: 12px; flex: 1; text-align: center;">
        <div style="font-size: 24px;">⚠️</div>
        <div style="font-size: 22px; font-weight: 800; color: #4A7C6F;">${filteredViolations.length}</div>
        <div style="font-size: 12px; color: #6B7A8A;">إجمالي المخالفات</div>
      </div>
      <div style="background: #EEF5F3; padding: 15px; border-radius: 12px; flex: 1; text-align: center;">
        <div style="font-size: 24px;">👥</div>
        <div style="font-size: 22px; font-weight: 800; color: #4A7C6F;">${uniqueEmployees}</div>
        <div style="font-size: 12px; color: #6B7A8A;">عدد الموظفين</div>
      </div>
      <div style="background: #EEF5F3; padding: 15px; border-radius: 12px; flex: 1; text-align: center;">
        <div style="font-size: 24px;">💰</div>
        <div style="font-size: 22px; font-weight: 800; color: #E53E3E;">${totalAmount.toLocaleString()}</div>
        <div style="font-size: 12px; color: #6B7A8A;">إجمالي القيمة (جنيه)</div>
      </div>
    </div>

    <div style="margin-bottom: 25px;">
      <h3 style="color: #4A7C6F; margin-bottom: 12px; font-size: 16px;">📊 ملخص المخالفات حسب النوع</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
        <thead>
          <tr style="background: #4A7C6F; color: white;">
            <th style="padding: 8px; border: 1px solid #6B9E90; text-align: center;">نوع المخالفة</th>
            <th style="padding: 8px; border: 1px solid #6B9E90; text-align: center;">العدد</th>
            <th style="padding: 8px; border: 1px solid #6B9E90; text-align: center;">القيمة (جنيه)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 8px; border: 1px solid #E2E8F0;">المخالفات الفورية</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${fawryViolations.length}</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${fawryViolations.reduce((s, v) => s + (Number(v.amount) || 0), 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #E2E8F0;">المخالفات المضاعفة</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${modafaViolations.length}</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${modafaViolations.reduce((s, v) => s + (Number(v.amount) || 0), 0).toLocaleString()}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #E2E8F0;">على الشركة</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${companyViolations.length}</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center;">${companyViolations.reduce((s, v) => s + (Number(v.amount) || 0), 0).toLocaleString()}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr style="background: #EEF5F3;">
            <td style="padding: 8px; border: 1px solid #E2E8F0; font-weight: 800;">الإجمالي</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; font-weight: 800;">${filteredViolations.length}</td>
            <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; font-weight: 800; color: #E53E3E;">${totalAmount.toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <h3 style="color: #4A7C6F; margin-bottom: 12px; font-size: 16px;">📋 قائمة المخالفات التفصيلية</h3>
    <table style="width: 100%; border-collapse: collapse; font-size: ${paperSize === 'a3' ? '11px' : '9px'};">
      <thead>
        <tr style="background: #4A7C6F; color: white;">
          <th style="padding: 10px; border: 1px solid #6B9E90;">#</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">كود الموظف</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">اسم الموظف</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">كود العربية</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">التاريخ</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">نوع المخالفة</th>
          <th style="padding: 10px; border: 1px solid #6B9E90;">القيمة</th>
        </tr>
      </thead>
      <tbody>
  `;

  filteredViolations.forEach((item, index) => {
    tableHTML += `
      <tr style="border-bottom: 1px solid #E9EDF2;">
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${index + 1}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${item.employeeCode || '-'}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${item.employeeName || '-'}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${item.carCode || '-'}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${formatDateForPDF(item.violationDate)}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0;">${item.violationType || '-'}</td>
        <td style="padding: 8px; text-align: center; border: 1px solid #E2E8F0; font-weight: 800; color: #E53E3E;">${Number(item.amount || 0).toLocaleString()} جنيه</td>
      </tr>
    `;
  });

  tableHTML += `
      </tbody>
    </table>
    <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid #E9EDF2; text-align: center; color: #8A99AA; font-size: ${paperSize === 'a3' ? '11px' : '9px'};">
      <p>نظام إدارة المخالفات - شركة النيل للخرسانة الجاهزة</p>
      <p>تم الإنشاء بواسطة NileMix Management System</p>
    </div>
  `;

  container.innerHTML = tableHTML;
  wrapper.appendChild(container);
  document.body.appendChild(wrapper);

  await new Promise(resolve => setTimeout(resolve, 300));

  const canvas = await html2canvas(container, {
    scale: paperSize === 'a3' ? 2.8 : 2.5,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    windowWidth: container.scrollWidth,
    windowHeight: container.scrollHeight
  });

  if (document.body.contains(wrapper)) {
    document.body.removeChild(wrapper);
  }

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: paperSize,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const imgHeightMM = (canvas.height / canvas.width) * pdfWidth;
  const pageHeightMM = pdf.internal.pageSize.getHeight();

  let heightLeft = imgHeightMM;
  let position = 0;
  pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightMM);
  heightLeft -= pageHeightMM;

  while (heightLeft > 0) {
    position = heightLeft - imgHeightMM;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightMM);
    heightLeft -= pageHeightMM;
  }

  const pageSizeText = paperSize === 'a3' ? 'A3' : 'A4';

  if (directPrint) {
    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, '_blank');
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    } else {
      alert('تم حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مرة أخرى.');
    }
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    alert(`✅ تم فتح ملف PDF (${pageSizeText}) للطباعة المباشرة`);
  } else {
    pdf.save(`NileMix_تقرير_المخالفات_${pageSizeText}_${new Date().toISOString().slice(0, 10)}.pdf`);
    alert(`✅ تم تصدير PDF (${pageSizeText}) بنجاح`);
  }
}

export default function Violations() {
  const [violations, setViolations] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [filteredViolations, setFilteredViolations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deductionModalOpen, setDeductionModalOpen] = useState(false);
  const [deductionForm, setDeductionForm] = useState({
    employeeCode: '',
    employeeName: '',
    deductionDate: '',
    amount: '',
    notes: ''
  });
  const [statementOpen, setStatementOpen] = useState(false);
  const [selectedEmployeeCode, setSelectedEmployeeCode] = useState(null);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState('');
  const [statementStartDate, setStatementStartDate] = useState('');
  const [statementEndDate, setStatementEndDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [selectedPaperSize, setSelectedPaperSize] = useState('a4');
  const [printDirect, setPrintDirect] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [currentImages, setCurrentImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    employeeCode: '',
    employeeName: '',
    carCode: '',
    violationDate: '',
    violationType: '',
    amount: '',
    images: [],
  });
  const [previewImages, setPreviewImages] = useState([]);

  // Clean light theme - consistent with Dashboard
  const T = {
    pageBg: '#F5F7FA',
    sideAccent: '#FFFFFF',
    cardBg: '#FFFFFF',
    cardBorder: '#E9EDF2',
    cardBorderHover: '#4A7C6F',
    panelBg: '#F8FAFC',
    panelBorder: '#E9EDF2',
    text: '#1E2A3A',
    text2: '#4A5B6E',
    text3: '#8A99AA',
    titleGradStart: '#1E2A3A',
    titleGradEnd: '#4A7C6F',
    inputBg: '#FFFFFF',
    inputBorder: '#E2E8F0',
    inputText: '#1E2A3A',
    inputPlaceholder: '#8A99AA',
    tableHeadBg: '#F8FAFC',
    tableHeadText: '#4A5B6E',
    tableRowEven: '#FFFFFF',
    tableRowOdd: '#FAFBFD',
    tableRowHover: 'rgba(74, 124, 111, 0.04)',
    tableBorder: '#E9EDF2',
    btnPrimary: '#4A7C6F',
    btnPrimaryHover: '#3d6b5f',
    btnPrimaryText: '#fff',
    btnOutlineBorder: '#E2E8F0',
    btnOutlineText: '#4A5B6E',
    btnOutlineHover: '#F8FAFC',
    modalBg: '#FFFFFF',
    modalBorder: '#E9EDF2',
    modalOverlay: 'rgba(0, 0, 0, 0.5)',
    statBg: '#FFFFFF',
    statBorder: '#E9EDF2',
    globalCardBg: '#FFFFFF',
    globalCardBorder: '#E9EDF2',
    badgeBg: '#EEF5F3',
    badgeText: '#4A7C6F',
    amountColor: '#4A7C6F',
    successGreen: '#10B981',
    dangerRed: '#E53E3E',
    warningOrange: '#F59E0B',
    scrollbarThumb: '#E2E8F0',
    shadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
    shadowHover: '0 8px 24px rgba(0, 0, 0, 0.08)',
    readonlyBg: '#F8FAFC',
    readonlyText: '#8A99AA',
    statementBg: '#F8FAFC',
  };

  const fetchAllViolations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/violations`);
      setViolations(res.data);
    } catch (err) {
      setError('فشل في جلب بيانات المخالفات');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllDeductions = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/violations/deductions`);
      setDeductions(res.data);
    } catch (err) {
      console.error('فشل في جلب الخصومات:', err);
    }
  };

  useEffect(() => {
    fetchAllViolations();
    fetchAllDeductions();
  }, []);

  useEffect(() => {
    let result = violations;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(item =>
        (item.employeeCode || '').toLowerCase().includes(term) ||
        (item.employeeName || '').toLowerCase().includes(term) ||
        (item.carCode || '').toLowerCase().includes(term) ||
        (item.violationType || '').toLowerCase().includes(term)
      );
    }
    if (startDate || endDate) {
      result = result.filter(item => {
        if (!item.violationDate) return false;
        const itemDate = item.violationDate.split('T')[0];
        if (startDate && itemDate < startDate) return false;
        if (endDate && itemDate > endDate) return false;
        return true;
      });
    }
    setFilteredViolations(result);
  }, [searchTerm, startDate, endDate, violations]);

  const calculateGlobalSummary = () => {
    const totalViolationsAmount = violations.reduce((sum, v) => sum + Number(v.amount || 0), 0);
    const totalDeductionsAmount = deductions.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const remainingBalance = totalViolationsAmount - totalDeductionsAmount;
    return { totalViolationsAmount, totalDeductionsAmount, remainingBalance };
  };

  const globalSummary = calculateGlobalSummary();

  const calculateSummary = () => {
    const fawryViolations = filteredViolations.filter(v => v.violationType && v.violationType.includes('فوري'));
    const modafaViolations = filteredViolations.filter(v => v.violationType && v.violationType.includes('مضاعفة'));
    const companyViolations = filteredViolations.filter(v => v.violationType === 'على الشركة');
    const totalAmount = filteredViolations.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
    const fawryAmount = fawryViolations.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
    const modafaAmount = modafaViolations.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
    const companyAmount = companyViolations.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
    return {
      totalCount: filteredViolations.length, totalAmount,
      fawryCount: fawryViolations.length, fawryAmount,
      modafaCount: modafaViolations.length, modafaAmount,
      companyCount: companyViolations.length, companyAmount
    };
  };

  const summary = calculateSummary();

  const handleEmployeeCodeChange = async (e) => {
    const code = e.target.value.trim();
    setFormData(prev => ({ ...prev, employeeCode: code, employeeName: '' }));
    if (code.length < 2) return;
    try {
      const res = await axios.get(`${API_URL}/api/client-data/employees?employeeCode=${code}`);
      if (res.data && res.data.length > 0) {
        setFormData(prev => ({ ...prev, employeeName: res.data[0].employeeName }));
      }
    } catch (err) {}
  };

  const handleDeductionEmployeeCodeChange = async (e) => {
    const code = e.target.value.trim();
    setDeductionForm(prev => ({ ...prev, employeeCode: code, employeeName: '' }));
    if (code.length < 2) return;
    try {
      const res = await axios.get(`${API_URL}/api/client-data/employees?employeeCode=${code}`);
      if (res.data && res.data.length > 0) {
        setDeductionForm(prev => ({ ...prev, employeeName: res.data[0].employeeName }));
      }
    } catch (err) {}
  };

  const openModal = (item = null) => {
    setError('');
    setSuccess('');
    setPreviewImages([]);
    if (item) {
      setEditingItem(item);
      setFormData({
        employeeCode: item.employeeCode || '',
        employeeName: item.employeeName || '',
        carCode: item.carCode || '',
        violationDate: item.violationDate ? item.violationDate.split('T')[0] : '',
        violationType: item.violationType || '',
        amount: item.amount || '',
        images: [],
      });
    } else {
      setEditingItem(null);
      setFormData({ employeeCode: '', employeeName: '', carCode: '', violationDate: '', violationType: '', amount: '', images: [] });
    }
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setFormData(prev => ({ ...prev, images: [...prev.images, ...files] }));
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviewImages(prev => [...prev, ...newPreviews]);
  };

  const removeImage = (index) => {
    setFormData(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
    setPreviewImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');

    if (!formData.employeeCode || !formData.carCode || !formData.violationDate || !formData.violationType || !formData.amount) {
      setError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    const data = new FormData();
    data.append('employeeCode', formData.employeeCode);
    data.append('employeeName', formData.employeeName);
    data.append('carCode', formData.carCode);
    data.append('violationDate', formData.violationDate);
    data.append('violationType', formData.violationType);
    data.append('amount', formData.amount);
    formData.images.forEach((img) => data.append('images', img));

    try {
      if (editingItem) {
        await axios.put(`${API_URL}/api/violations/${editingItem._id}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccess('تم تعديل المخالفة بنجاح');
      } else {
        await axios.post(`${API_URL}/api/violations`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setSuccess('تم إضافة المخالفة بنجاح');
      }
      setModalOpen(false);
      await fetchAllViolations();
    } catch (err) {
      setError(err.response?.data?.message || 'حدث خطأ أثناء الحفظ');
    }
  };

  const handleSaveDeduction = async () => {
    setError('');
    setSuccess('');

    if (!deductionForm.employeeCode || !deductionForm.deductionDate || !deductionForm.amount) {
      setError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      await axios.post(`${API_URL}/api/violations/deductions`, deductionForm);
      setSuccess('تم إضافة الخصم بنجاح');
      setDeductionModalOpen(false);
      await fetchAllDeductions();
    } catch (err) {
      setError(err.response?.data?.message || 'حدث خطأ أثناء حفظ الخصم');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/violations/${id}`);
      setSuccess('تم الحذف بنجاح');
      setDeleteConfirm(null);
      await fetchAllViolations();
      await fetchAllDeductions();
    } catch (err) {
      setError('فشل في الحذف');
      setDeleteConfirm(null);
    }
  };

  const openDeductionModal = () => {
    setDeductionForm({ employeeCode: '', employeeName: '', deductionDate: '', amount: '', notes: '' });
    setDeductionModalOpen(true);
  };

  const openStatement = (item) => {
    setSelectedEmployeeCode(item.employeeCode);
    setSelectedEmployeeName(item.employeeName || '');
    setStatementStartDate('');
    setStatementEndDate('');
    setStatementOpen(true);
  };

  const employeeViolations = violations.filter(v =>
    v.employeeCode === selectedEmployeeCode &&
    (!statementStartDate || v.violationDate.split('T')[0] >= statementStartDate) &&
    (!statementEndDate || v.violationDate.split('T')[0] <= statementEndDate)
  );

  const employeeDeductions = deductions.filter(d =>
    d.employeeCode === selectedEmployeeCode &&
    (!statementStartDate || d.deductionDate.split('T')[0] >= statementStartDate) &&
    (!statementEndDate || d.deductionDate.split('T')[0] <= statementEndDate)
  );

  const totalViolationsAmount = employeeViolations.reduce((sum, v) => sum + Number(v.amount || 0), 0);
  const totalDeductionsAmount = employeeDeductions.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const balance = totalViolationsAmount - totalDeductionsAmount;

  const openImageViewer = (images) => {
    if (!images || images.length === 0) return;
    setCurrentImages(images);
    setCurrentImageIndex(0);
    setImageViewerOpen(true);
  };

  const closeImageViewer = () => {
    setImageViewerOpen(false);
    setCurrentImages([]);
    setCurrentImageIndex(0);
  };

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % currentImages.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + currentImages.length) % currentImages.length);

  const getImageUrl = (imagePath) => {
    if (!imagePath) return '';
    let path = imagePath.toString().trim().replace(/\\/g, '/');
    if (path.startsWith('/uploads/violations/')) return `${API_URL}${path}`;
    if (path.startsWith('uploads/violations/')) return `${API_URL}/${path}`;
    if (path.startsWith('/uploads')) return `${API_URL}${path}`;
    if (path.startsWith('uploads')) return `${API_URL}/${path}`;
    return `${API_URL}/uploads/violations/${path.replace(/^\/+/, '')}`;
  };

  const handleExportPDF = async (paperSize = 'a4', directPrint = false) => {
    setPdfLoading(true);
    try {
      await exportViolationsToPDF(filteredViolations, paperSize, directPrint);
    } catch (err) {
      console.error('PDF error:', err);
      setError('حدث خطأ أثناء تصدير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  const openPrintOptions = () => {
    setPrintModalOpen(true);
  };

  const handlePrintWithOptions = () => {
    setPrintModalOpen(false);
    handleExportPDF(selectedPaperSize, printDirect);
  };

  const violationTypes = [
    'سرعة فوري', 'حزام فوري', 'تلفون فوري',
    'سرعة مضاعفة', 'حزام مضاعفة', 'تلفون مضاعفة',
    'على الشركة'
  ];

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }

    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.scrollbarThumb}; border-radius: 4px; }

    .vp { min-height: 100vh; background: ${T.pageBg}; font-family: 'Tajawal', sans-serif; direction: rtl; color: ${T.text}; }

    .vc { max-width: 1500px; margin: 0 auto; padding: 24px 20px; }
    @media (min-width: 768px) { .vc { padding: 28px 32px; } }

    /* Header */
    .vh { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: 14px; }
    .vb { display: flex; align-items: center; gap: 14px; }
    .vi { width: 50px; height: 50px; background: ${T.btnPrimary}; border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 22px; box-shadow: 0 2px 8px rgba(74,124,111,0.2); flex-shrink: 0; }
    .vb h1 { font-size: 1.6rem; font-weight: 800; color: ${T.text}; line-height: 1.1; }
    @media (min-width: 768px) { .vb h1 { font-size: 1.8rem; } }
    .vb p { font-size: 0.75rem; color: ${T.text3}; margin-top: 2px; font-family: 'JetBrains Mono', monospace; letter-spacing: 0.5px; }
    .vaa { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

    /* Buttons */
    .btn { display: inline-flex; align-items: center; gap: 7px; padding: 9px 18px; border-radius: 10px; font-weight: 700; font-size: 0.82rem; cursor: pointer; transition: all 0.2s ease; border: none; font-family: 'Tajawal', sans-serif; white-space: nowrap; }
    .btn-p { background: ${T.btnPrimary}; color: #fff; }
    .btn-p:active { transform: scale(0.96); background: ${T.btnPrimaryHover}; }
    .btn-o { background: transparent; color: ${T.btnOutlineText}; border: 1px solid ${T.btnOutlineBorder}; }
    .btn-o:active { background: ${T.btnOutlineHover}; }
    .btn-danger { background: ${T.dangerRed}; color: #fff; }
    .btn-danger:active { background: #c0392b; transform: scale(0.96); }
    .btn-sm { padding: 6px 12px; font-size: 0.78rem; }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }

    /* Messages */
    .msg { padding: 11px 16px; border-radius: 10px; margin-bottom: 18px; font-weight: 600; font-size: 0.88rem; }
    .msg-e { background: #FEF3F2; color: ${T.dangerRed}; border: 1px solid #FECACA; }
    .msg-s { background: #ECFDF5; color: ${T.successGreen}; border: 1px solid #86EFAC; }

    /* Global summary */
    .gs { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .gc { background: ${T.globalCardBg}; border: 1px solid ${T.globalCardBorder}; border-radius: 16px; padding: 20px 24px; display: flex; align-items: center; gap: 16px; box-shadow: ${T.shadow}; transition: all 0.2s; }
    .gc:active { transform: scale(0.98); }
    .gc-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
    .gc-icon-b { background: #EEF5F3; }
    .gc-icon-g { background: #ECFDF5; }
    .gc-icon-r { background: #FEF3F2; }
    .gc-info { flex: 1; }
    .gc-label { font-size: 0.78rem; color: ${T.text3}; font-weight: 500; margin-bottom: 4px; }
    .gc-val { font-size: 1.5rem; font-weight: 800; font-family: 'JetBrains Mono', monospace; color: ${T.text}; }

    /* Stats */
    .sg { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 22px; }
    .sc { background: ${T.statBg}; border: 1px solid ${T.statBorder}; border-radius: 14px; padding: 18px; text-align: center; transition: all 0.2s; }
    .sc:active { transform: scale(0.98); }
    .si { font-size: 26px; margin-bottom: 6px; }
    .sn { font-size: 1.9rem; font-weight: 800; color: ${T.amountColor}; font-family: 'JetBrains Mono', monospace; }
    .sl { font-size: 0.78rem; color: ${T.text3}; margin-top: 4px; font-weight: 500; }

    /* Search bar */
    .sb { background: ${T.cardBg}; border: 1px solid ${T.cardBorder}; border-radius: 14px; padding: 16px 18px; margin-bottom: 20px; }
    .sr { position: relative; }
    .si2 { width: 100%; padding: 10px 14px 10px 40px; border: 1.5px solid ${T.inputBorder}; border-radius: 10px; font-family: 'Tajawal', sans-serif; font-size: 0.88rem; direction: rtl; background: ${T.inputBg}; color: ${T.inputText}; transition: border-color 0.2s; }
    .si2:focus { outline: none; border-color: ${T.btnPrimary}; box-shadow: 0 0 0 3px rgba(74,124,111,0.1); }
    .si2::placeholder { color: ${T.inputPlaceholder}; }
    .sico { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: ${T.text3}; font-size: 15px; pointer-events: none; }
    .dr { display: flex; gap: 12px; margin-top: 12px; flex-wrap: wrap; align-items: flex-end; }
    .drg { flex: 1; min-width: 150px; }
    .drl { display: block; font-size: 0.72rem; font-weight: 700; color: ${T.text3}; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px; }
    .di { width: 100%; padding: 9px 12px; border: 1.5px solid ${T.inputBorder}; border-radius: 10px; font-family: 'Tajawal', sans-serif; background: ${T.inputBg}; color: ${T.inputText}; font-size: 0.85rem; }
    .di:focus { outline: none; border-color: ${T.btnPrimary}; box-shadow: 0 0 0 3px rgba(74,124,111,0.1); }

    /* Summary table */
    .stc { background: ${T.cardBg}; border: 1px solid ${T.cardBorder}; border-radius: 14px; overflow: hidden; margin-bottom: 20px; }
    .sth { padding: 14px 18px; background: ${T.panelBg}; border-bottom: 1px solid ${T.panelBorder}; }
    .sth h3 { color: ${T.text2}; font-size: 0.95rem; font-weight: 700; }
    .st { width: 100%; border-collapse: collapse; }
    .st th { padding: 11px 14px; text-align: center; background: ${T.tableHeadBg}; color: ${T.tableHeadText}; font-weight: 700; font-size: 0.77rem; border-bottom: 1px solid ${T.tableBorder}; }
    .st td { padding: 10px 14px; text-align: center; border-bottom: 1px solid ${T.tableBorder}; color: ${T.text2}; font-size: 0.85rem; }
    .st tr:last-child td { border-bottom: none; }
    .at { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: ${T.amountColor}; }

    /* Main table */
    .mtc { background: ${T.cardBg}; border: 1px solid ${T.cardBorder}; border-radius: 14px; overflow: hidden; }
    .th { padding: 14px 18px; background: ${T.panelBg}; border-bottom: 1px solid ${T.panelBorder}; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ttl { font-weight: 700; color: ${T.text2}; font-size: 0.92rem; }
    .tbdg { background: ${T.badgeBg}; color: ${T.badgeText}; padding: 3px 11px; border-radius: 20px; font-size: 0.73rem; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
    .dt { width: 100%; border-collapse: collapse; }
    .dt th { padding: 12px 10px; text-align: right; font-size: 0.73rem; font-weight: 700; color: ${T.tableHeadText}; background: ${T.tableHeadBg}; border-bottom: 1px solid ${T.tableBorder}; white-space: nowrap; }
    .dt td { padding: 11px 10px; font-size: 0.83rem; color: ${T.text2}; border-bottom: 1px solid ${T.tableBorder}; }
    .dt tbody tr:nth-child(even) td { background: ${T.tableRowOdd}; }
    .dt tbody tr:active td { background: ${T.tableRowHover}; }
    .mn { font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; }
    .ab { display: flex; gap: 5px; justify-content: center; }
    .axb { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; border: none; font-size: 0.88rem; }
    .axb:active { transform: scale(0.92); }
    .axe { background: #EEF5F3; color: ${T.btnPrimary}; }
    .axv { background: #EFF6FF; color: #3B82F6; }
    .axd { background: #FEF3F2; color: ${T.dangerRed}; }
    .ibdg { background: ${T.badgeBg}; color: ${T.badgeText}; padding: 3px 9px; border-radius: 20px; font-size: 0.7rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
    .ibdg:active { opacity: 0.7; }
    .es { text-align: center; padding: 50px; }
    .ei { font-size: 2.5rem; margin-bottom: 10px; }
    .et { color: ${T.text3}; font-size: 0.88rem; }

    /* Modal */
    .mo { position: fixed; inset: 0; background: ${T.modalOverlay}; backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
    .mc { background: ${T.modalBg}; border: 1px solid ${T.modalBorder}; border-radius: 20px; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 24px; box-shadow: ${T.shadowHover}; }
    .mc-sm { max-width: 420px; }
    .mc-lg { max-width: 1200px; width: 95vw; }
    .mti { font-size: 1.2rem; font-weight: 800; color: ${T.text}; text-align: center; margin-bottom: 22px; }
    .fg { display: grid; grid-template-columns: 1fr; gap: 14px; }
    @media (min-width: 640px) { .fg { grid-template-columns: 1fr 1fr; } }
    .ff { grid-column: 1 / -1; }
    .fl { display: block; font-size: 0.72rem; font-weight: 700; color: ${T.text3}; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px; }
    .fi, .fsel, .fta { width: 100%; padding: 9px 12px; border: 1.5px solid ${T.inputBorder}; border-radius: 10px; font-family: 'Tajawal', sans-serif; font-size: 0.85rem; background: ${T.inputBg}; color: ${T.inputText}; transition: all 0.2s; }
    .fi:focus, .fsel:focus, .fta:focus { outline: none; border-color: ${T.btnPrimary}; box-shadow: 0 0 0 3px rgba(74,124,111,0.1); }
    .fi::placeholder { color: ${T.inputPlaceholder}; }
    .ro { background: ${T.readonlyBg} !important; color: ${T.readonlyText} !important; cursor: default; }
    .fta { resize: vertical; min-height: 70px; }
    .ipg { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
    .pi { position: relative; width: 90px; height: 90px; border-radius: 10px; overflow: hidden; border: 2px solid ${T.cardBorder}; }
    .pi img { width: 100%; height: 100%; object-fit: cover; }
    .rib { position: absolute; top: 3px; right: 3px; background: ${T.dangerRed}; color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; cursor: pointer; border: none; }
    .rib:active { transform: scale(0.92); }
    .ma { display: flex; gap: 10px; margin-top: 22px; }

    /* Print options modal */
    .print-options { display: flex; flex-direction: column; gap: 20px; }
    .print-paper { display: flex; gap: 15px; justify-content: center; flex-wrap: wrap; }
    .paper-option { flex: 1; min-width: 100px; text-align: center; padding: 16px; border: 2px solid ${T.cardBorder}; border-radius: 14px; cursor: pointer; transition: all 0.2s; }
    .paper-option:active { transform: scale(0.98); }
    .paper-option.selected { border-color: ${T.btnPrimary}; background: ${T.badgeBg}; }
    .paper-size { font-size: 1.1rem; font-weight: 800; color: ${T.text}; }
    .paper-desc { font-size: 0.7rem; color: ${T.text3}; margin-top: 5px; }
    .print-mode { display: flex; gap: 15px; justify-content: center; margin-top: 10px; }
    .mode-option { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border: 2px solid ${T.cardBorder}; border-radius: 14px; cursor: pointer; transition: all 0.2s; }
    .mode-option:active { transform: scale(0.98); }
    .mode-option.selected { border-color: ${T.btnPrimary}; background: ${T.badgeBg}; }

    /* Delete modal */
    .dm { text-align: center; }
    .dm-i { font-size: 2.8rem; margin-bottom: 10px; }
    .dm-t { font-size: 1.1rem; font-weight: 800; color: ${T.text}; margin-bottom: 7px; }
    .dm-m { color: ${T.text3}; margin-bottom: 20px; font-size: 0.9rem; line-height: 1.5; }

    /* Statement */
    .ss { display: grid; grid-template-columns: 1fr; gap: 16px; margin-bottom: 20px; }
    @media (min-width: 768px) { .ss { grid-template-columns: 1fr 1fr; } }
    .ssc { background: ${T.statementBg}; border: 1px solid ${T.panelBorder}; border-radius: 12px; padding: 18px; }
    .ssc h4 { color: ${T.text2}; margin-bottom: 14px; font-size: 0.95rem; font-weight: 700; }
    .sst { width: 100%; border-collapse: collapse; }
    .sst th, .sst td { padding: 9px 10px; text-align: right; border-bottom: 1px solid ${T.tableBorder}; font-size: 0.82rem; color: ${T.text}; }
    .sst th { color: ${T.text3}; font-weight: 600; }
    .bb { background: ${T.panelBg}; border: 1px solid ${T.panelBorder}; padding: 18px; border-radius: 12px; text-align: center; margin-top: 16px; }
    .bl { font-size: 0.85rem; color: ${T.text3}; margin-bottom: 6px; }
    .bv { font-size: 1.7rem; font-weight: 900; font-family: 'JetBrains Mono', monospace; }
    .bv-p { color: ${T.dangerRed}; }
    .bv-n { color: ${T.successGreen}; }

    /* Image viewer */
    .ivo { position: fixed; inset: 0; background: rgba(0,0,0,0.9); display: flex; align-items: center; justify-content: center; z-index: 1100; }
    .ivc { position: relative; max-width: 90%; max-height: 90vh; }
    .ivi { max-width: 100%; max-height: 80vh; border-radius: 12px; }
    .ivcl { position: absolute; top: -18px; right: -18px; background: ${T.dangerRed}; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: none; font-size: 1.1rem; }
    .ivcl:active { transform: scale(0.92); }
    .ivn { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(74,124,111,0.8); color: white; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: none; font-size: 1.3rem; }
    .ivn:active { transform: translateY(-50%) scale(0.92); background: ${T.btnPrimary}; }
    .ivp { left: -22px; }
    .ivnx { right: -22px; }
    .ivco { text-align: center; margin-top: 12px; color: #8A99AA; font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; }

    /* Loading bar */
    .lb { position: fixed; top: 0; left: 0; right: 0; height: 3px; background: ${T.btnPrimary}; animation: ls 1s linear infinite; z-index: 2000; }
    @keyframes ls { to { opacity: 0.5; } }

    .sp { display: inline-block; width: 13px; height: 13px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spp 0.6s linear infinite; }
    @keyframes spp { to { transform: rotate(360deg); } }

    @media (max-width: 480px) {
      .vc { padding: 16px; }
      .vh { flex-direction: column; align-items: flex-start; }
      .vaa { width: 100%; justify-content: flex-start; }
      .btn { padding: 7px 14px; }
    }
  `;

  return (
    <>
      <style>{css}</style>
      {pdfLoading && <div className="lb" />}

      <div className="vp">
        <div className="vc">

          {/* Header */}
          <div className="vh">
            <div className="vb">
              <div className="vi">⚠️</div>
              <div>
                <h1>المخالفات</h1>
                <p>NileMix · Violations Management</p>
              </div>
            </div>
            <div className="vaa">
              <button className="btn btn-p btn-sm" onClick={openPrintOptions} disabled={pdfLoading}>
                {pdfLoading ? <><span className="sp" /> جاري...</> : '🖨️ طباعة / PDF'}
              </button>
              <button className="btn btn-p btn-sm" onClick={openDeductionModal}>➖ خصم</button>
              <button className="btn btn-p btn-sm" onClick={() => openModal()}>➕ مخالفة</button>
              <button className="btn btn-o btn-sm" onClick={() => navigate('/dashboard')}>← لوحة التحكم</button>
            </div>
          </div>

          {error && <div className="msg msg-e">⚠️ {error}</div>}
          {success && <div className="msg msg-s">✓ {success}</div>}

          {/* Global Summary */}
          <div className="gs">
            <div className="gc">
              <div className="gc-icon gc-icon-b">📊</div>
              <div className="gc-info">
                <div className="gc-label">إجمالي المخالفات</div>
                <div className="gc-val">{globalSummary.totalViolationsAmount.toLocaleString()} <span style={{fontSize:'0.75rem',color:T.text3}}>جنيه</span></div>
              </div>
            </div>
            <div className="gc">
              <div className="gc-icon gc-icon-g">💳</div>
              <div className="gc-info">
                <div className="gc-label">إجمالي التسديدات</div>
                <div className="gc-val" style={{color:T.successGreen}}>{globalSummary.totalDeductionsAmount.toLocaleString()} <span style={{fontSize:'0.75rem',color:T.text3}}>جنيه</span></div>
              </div>
            </div>
            <div className="gc">
              <div className="gc-icon gc-icon-r">⚖️</div>
              <div className="gc-info">
                <div className="gc-label">المتبقي</div>
                <div className="gc-val" style={{color: globalSummary.remainingBalance > 0 ? T.dangerRed : T.successGreen}}>
                  {globalSummary.remainingBalance.toLocaleString()} <span style={{fontSize:'0.75rem',color:T.text3}}>جنيه</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="sg">
            <div className="sc">
              <div className="si">⚠️</div>
              <div className="sn">{violations.length}</div>
              <div className="sl">إجمالي المخالفات</div>
            </div>
            <div className="sc">
              <div className="si">👥</div>
              <div className="sn">{new Set(violations.map(v => v.employeeCode)).size}</div>
              <div className="sl">موظفين مخالفين</div>
            </div>
          </div>

          {/* Search */}
          <div className="sb">
            <div className="sr">
              <input
                className="si2"
                type="text"
                placeholder="ابحث بكود الموظف، الاسم، كود العربية، أو نوع المخالفة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="sico">🔎</span>
            </div>
            <div className="dr">
              <div className="drg">
                <label className="drl">من تاريخ</label>
                <input type="date" className="di" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="drg">
                <label className="drl">إلى تاريخ</label>
                <input type="date" className="di" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <button className="btn btn-o btn-sm" style={{alignSelf:'flex-end'}} onClick={() => { setStartDate(''); setEndDate(''); }}>مسح</button>
            </div>
          </div>

          {/* Summary Table */}
          <div className="stc">
            <div className="sth"><h3>📊 ملخص المخالفات حسب النوع</h3></div>
            <table className="st">
              <thead><tr><th>النوع</th><th>عدد المخالفات</th><th>إجمالي القيمة</th></tr></thead>
              <tbody>
                {[
                  { label: 'الإجمالي', count: summary.totalCount, amount: summary.totalAmount, bold: true },
                  { label: 'المخالفات الفورية', count: summary.fawryCount, amount: summary.fawryAmount },
                  { label: 'المخالفات المضاعفة', count: summary.modafaCount, amount: summary.modafaAmount },
                  { label: 'على الشركة', count: summary.companyCount, amount: summary.companyAmount },
                ].map((row) => (
                  <tr key={row.label}>
                    <td style={{fontWeight: row.bold ? 700 : 400, color: row.bold ? T.text : T.text2}}>{row.label}</td>
                    <td className="mn" style={{fontWeight: 700}}>{row.count}</td>
                    <td className="at">{row.amount.toLocaleString()} جنيه</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Main Table */}
          <div className="mtc">
            <div className="th">
              <span className="ttl">
                جميع المخالفات
                {loading && <span style={{marginRight:8}}><span className="sp" style={{borderColor:'#4A7C6F',borderTopColor:'transparent'}} /></span>}
              </span>
              <span className="tbdg">{filteredViolations.length}</span>
            </div>
            <div style={{overflowX:'auto'}}>
              <table className="dt">
                <thead>
                  <tr>
                    <th style={{width:36}}>#</th>
                    <th>كود الموظف</th>
                    <th>اسم الموظف</th>
                    <th>كود العربية</th>
                    <th>التاريخ</th>
                    <th>نوع المخالفة</th>
                    <th>القيمة</th>
                    <th style={{textAlign:'center',width:60}}>صور</th>
                    <th style={{textAlign:'center',width:110}}>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredViolations.length > 0 ? (
                    filteredViolations.map((item, idx) => (
                      <tr key={item._id}>
                        <td className="mn">{idx + 1}</td>
                        <td className="mn">{item.employeeCode}</td>
                        <td style={{fontWeight:600}}>{item.employeeName}</td>
                        <td className="mn">{item.carCode}</td>
                        <td className="mn">{formatDateForPDF(item.violationDate)}</td>
                        <td style={{fontSize:'0.82rem'}}>{item.violationType}</td>
                        <td className="mn at" style={{fontWeight:700}}>{Number(item.amount).toLocaleString()} جنيه</td>
                        <td style={{textAlign:'center'}}>
                          {item.images && item.images.length > 0 && (
                            <span className="ibdg" onClick={() => openImageViewer(item.images)}>🖼 {item.images.length}</span>
                          )}
                        </td>
                        <td style={{textAlign:'center'}}>
                          <div className="ab">
                            <button className="axb axe" onClick={() => openModal(item)} title="تعديل">✏️</button>
                            <button className="axb axv" onClick={() => openStatement(item)} title="بيان الموظف">📋</button>
                            <button className="axb axd" onClick={() => setDeleteConfirm(item)} title="حذف">🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="9"><div className="es"><div className="ei">📭</div><div className="et">{searchTerm || startDate || endDate ? 'لا توجد نتائج تطابق البحث' : 'لا توجد مخالفات حالياً'}</div></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Print Options Modal */}
        {printModalOpen && (
          <div className="mo" onClick={() => setPrintModalOpen(false)}>
            <div className="mc" style={{maxWidth:'500px'}} onClick={e => e.stopPropagation()}>
              <div className="mti">🖨️ خيارات الطباعة والتصدير</div>
              <div className="print-options">
                <div>
                  <label className="fl" style={{textAlign:'center',marginBottom:12}}>حجم الورق</label>
                  <div className="print-paper">
                    <div className={`paper-option ${selectedPaperSize === 'a4' ? 'selected' : ''}`} onClick={() => setSelectedPaperSize('a4')}>
                      <div className="paper-size">A4</div>
                      <div className="paper-desc">21 × 29.7 سم</div>
                    </div>
                    <div className={`paper-option ${selectedPaperSize === 'a3' ? 'selected' : ''}`} onClick={() => setSelectedPaperSize('a3')}>
                      <div className="paper-size">A3</div>
                      <div className="paper-desc">29.7 × 42 سم</div>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="fl" style={{textAlign:'center',marginBottom:12}}>طريقة التصدير</label>
                  <div className="print-mode">
                    <div className={`mode-option ${!printDirect ? 'selected' : ''}`} onClick={() => setPrintDirect(false)}>
                      <span>💾</span>
                      <span>حفظ PDF</span>
                    </div>
                    <div className={`mode-option ${printDirect ? 'selected' : ''}`} onClick={() => setPrintDirect(true)}>
                      <span>🖨️</span>
                      <span>طباعة مباشرة</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="ma" style={{marginTop:24}}>
                <button className="btn btn-o" style={{flex:1}} onClick={() => setPrintModalOpen(false)}>إلغاء</button>
                <button className="btn btn-p" style={{flex:1}} onClick={handlePrintWithOptions}>
                  {printDirect ? '🖨️ طباعة' : '💾 تصدير'} ({selectedPaperSize.toUpperCase()})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deduction Modal */}
        {deductionModalOpen && (
          <div className="mo" onClick={() => setDeductionModalOpen(false)}>
            <div className="mc" onClick={e => e.stopPropagation()}>
              <div className="mti">➖ إضافة خصم / تسديد</div>
              <div className="fg">
                <div>
                  <label className="fl">كود الموظف *</label>
                  <input className="fi" type="text" placeholder="مثال: 1" value={deductionForm.employeeCode} onChange={handleDeductionEmployeeCodeChange} />
                </div>
                <div>
                  <label className="fl">اسم الموظف</label>
                  <input className="fi ro" type="text" value={deductionForm.employeeName} readOnly />
                </div>
                <div>
                  <label className="fl">تاريخ الخصم *</label>
                  <input className="fi" type="date" value={deductionForm.deductionDate} onChange={(e) => setDeductionForm({ ...deductionForm, deductionDate: e.target.value })} />
                </div>
                <div>
                  <label className="fl">قيمة الخصم (جنيه) *</label>
                  <input className="fi" type="number" placeholder="مثال: 200" value={deductionForm.amount} onChange={(e) => setDeductionForm({ ...deductionForm, amount: e.target.value })} />
                </div>
                <div className="ff">
                  <label className="fl">ملاحظات</label>
                  <textarea className="fta" value={deductionForm.notes} onChange={(e) => setDeductionForm({ ...deductionForm, notes: e.target.value })} placeholder="مثال: تسديد جزئي لمخالفات السرعة" />
                </div>
              </div>
              <div className="ma">
                <button className="btn btn-o" style={{flex:1}} onClick={() => setDeductionModalOpen(false)}>إلغاء</button>
                <button className="btn btn-p" style={{flex:1}} onClick={handleSaveDeduction}>💰 حفظ الخصم</button>
              </div>
            </div>
          </div>
        )}

        {/* Employee Statement */}
        {statementOpen && selectedEmployeeCode && (
          <div className="mo" onClick={() => setStatementOpen(false)}>
            <div className="mc mc-lg" onClick={e => e.stopPropagation()}>
              <div className="mti">📋 بيان حساب: <span style={{color:T.amountColor}}>{selectedEmployeeName}</span> ({selectedEmployeeCode})</div>
              <div className="dr" style={{marginBottom:18}}>
                <div className="drg"><label className="drl">من تاريخ</label><input type="date" className="di" value={statementStartDate} onChange={(e) => setStatementStartDate(e.target.value)} /></div>
                <div className="drg"><label className="drl">إلى تاريخ</label><input type="date" className="di" value={statementEndDate} onChange={(e) => setStatementEndDate(e.target.value)} /></div>
              </div>
              <div className="ss">
                <div className="ssc">
                  <h4>المخالفات ({employeeViolations.length})</h4>
                  <table className="sst">
                    <thead><tr><th>التاريخ</th><th>النوع</th><th>القيمة</th></tr></thead>
                    <tbody>
                      {employeeViolations.map((v, i) => (
                        <tr key={i}><td>{formatDateForPDF(v.violationDate)}</td><td>{v.violationType}</td><td className="mn" style={{fontWeight:700,color:T.amountColor}}>{v.amount} جنيه</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{marginTop:10,fontWeight:700,fontSize:'0.85rem',color:T.text2}}>الإجمالي: <span className="at">{totalViolationsAmount.toLocaleString()} جنيه</span></div>
                </div>
                <div className="ssc">
                  <h4>الخصومات ({employeeDeductions.length})</h4>
                  <table className="sst">
                    <thead><tr><th>التاريخ</th><th>القيمة</th><th>ملاحظات</th></tr></thead>
                    <tbody>
                      {employeeDeductions.map((d, i) => (
                        <tr key={i}><td>{formatDateForPDF(d.deductionDate)}</td><td className="mn" style={{fontWeight:700,color:T.successGreen}}>{d.amount} جنيه</td><td>{d.notes || '—'}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{marginTop:10,fontWeight:700,fontSize:'0.85rem',color:T.text2}}>الإجمالي: <span style={{color:T.successGreen,fontFamily:'JetBrains Mono',fontWeight:700}}>{totalDeductionsAmount.toLocaleString()} جنيه</span></div>
                </div>
              </div>
              <div className="bb">
                <div className="bl">الرصيد الباقي</div>
                <div className={`bv ${balance > 0 ? 'bv-p' : 'bv-n'}`}>{balance.toLocaleString()} جنيه</div>
              </div>
              <div className="ma" style={{marginTop:18}}>
                <button className="btn btn-o" style={{flex:1}} onClick={() => setStatementOpen(false)}>إغلاق</button>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Violation Modal */}
        {modalOpen && (
          <div className="mo" onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
            <div className="mc" onClick={e => e.stopPropagation()}>
              <div className="mti">{editingItem ? '✏️ تعديل مخالفة' : '⚠️ إضافة مخالفة جديدة'}</div>
              <div className="fg">
                <div>
                  <label className="fl">كود الموظف *</label>
                  <input className="fi" type="text" placeholder="مثال: 1" value={formData.employeeCode} onChange={handleEmployeeCodeChange} />
                </div>
                <div>
                  <label className="fl">اسم الموظف</label>
                  <input className="fi ro" type="text" value={formData.employeeName} readOnly />
                </div>
                <div>
                  <label className="fl">كود العربية *</label>
                  <input className="fi" type="text" placeholder="مثال: ABC-4567" value={formData.carCode} onChange={(e) => setFormData({ ...formData, carCode: e.target.value })} />
                </div>
                <div>
                  <label className="fl">تاريخ المخالفة *</label>
                  <input className="fi" type="date" value={formData.violationDate} onChange={(e) => setFormData({ ...formData, violationDate: e.target.value })} />
                </div>
                <div className="ff">
                  <label className="fl">نوع المخالفة *</label>
                  <select className="fsel" value={formData.violationType} onChange={(e) => setFormData({ ...formData, violationType: e.target.value })}>
                    <option value="">اختر نوع المخالفة</option>
                    {violationTypes.map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <div>
                  <label className="fl">قيمة المخالفة (جنيه) *</label>
                  <input className="fi" type="number" placeholder="مثال: 500" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
                </div>
                <div className="ff">
                  <label className="fl">صور المخالفة</label>
                  <input type="file" multiple accept="image/*" onChange={handleImageChange} className="fi" />
                  <div className="ipg">
                    {previewImages.map((src, index) => (
                      <div key={index} className="pi">
                        <img src={src} alt="preview" />
                        <button className="rib" onClick={() => removeImage(index)}>×</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="ma">
                <button className="btn btn-o" style={{flex:1}} onClick={() => setModalOpen(false)}>إلغاء</button>
                <button className="btn btn-p" style={{flex:1}} onClick={handleSave}>
                  {editingItem ? '💾 حفظ التعديلات' : '➕ إضافة المخالفة'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        {deleteConfirm && (
          <div className="mo" onClick={(e) => { if (e.target === e.currentTarget) setDeleteConfirm(null); }}>
            <div className="mc mc-sm">
              <div className="dm">
                <div className="dm-i">🗑️</div>
                <div className="dm-t">تأكيد الحذف</div>
                <div className="dm-m">هل أنت متأكد من حذف مخالفة<br /><strong style={{color:T.amountColor}}>{deleteConfirm.employeeName}</strong>؟</div>
                <div className="ma">
                  <button className="btn btn-o" style={{flex:1}} onClick={() => setDeleteConfirm(null)}>إلغاء</button>
                  <button className="btn btn-danger" style={{flex:1}} onClick={() => handleDelete(deleteConfirm._id)}>تأكيد الحذف</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Image Viewer */}
        {imageViewerOpen && currentImages.length > 0 && (
          <div className="ivo" onClick={closeImageViewer}>
            <div className="ivc" onClick={(e) => e.stopPropagation()}>
              <button className="ivcl" onClick={closeImageViewer}>×</button>
              <img
                className="ivi"
                src={getImageUrl(currentImages[currentImageIndex])}
                alt={`صورة ${currentImageIndex + 1}`}
                onError={(e) => { e.target.src = "https://via.placeholder.com/800x500?text=خطأ+في+تحميل+الصورة"; }}
              />
              {currentImages.length > 1 && (
                <>
                  <button className="ivn ivp" onClick={prevImage}>‹</button>
                  <button className="ivn ivnx" onClick={nextImage}>›</button>
                </>
              )}
              <div className="ivco">{currentImageIndex + 1} / {currentImages.length}</div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
