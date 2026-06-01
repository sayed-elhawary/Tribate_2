// src/pages/PRAccounts.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const PRAccounts = () => {
  const navigate = useNavigate();
  
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // نموذج إضافة فاتورة
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceDescription, setInvoiceDescription] = useState('');
  const [invoiceTotal, setInvoiceTotal] = useState('');

  // نموذج إضافة صرف جانبي
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenseNotes, setExpenseNotes] = useState('');
  const [expenseReceipt, setExpenseReceipt] = useState(null);
  const [expenseReceiptPreview, setExpenseReceiptPreview] = useState('');

  // نموذج إضافة صرف داخل الـ Modal
  const [modalExpenseAmount, setModalExpenseAmount] = useState('');
  const [modalExpenseDate, setModalExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [modalExpenseNotes, setModalExpenseNotes] = useState('');
  const [modalExpenseReceipt, setModalExpenseReceipt] = useState(null);
  const [modalExpenseReceiptPreview, setModalExpenseReceiptPreview] = useState('');

  // متغيرات البحث
  const [searchDescription, setSearchDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // متغيرات التعديل والحذف والصلاحيات
  const [userRole, setUserRole] = useState('user');
  const [userName, setUserName] = useState('');
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState('');

  // خيارات الطباعة
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [selectedPaperSize, setSelectedPaperSize] = useState('a4');
  const [printDirect, setPrintDirect] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // Clean light theme - consistent with Dashboard
  const T = {
    bg: '#F5F7FA',
    cardBg: '#FFFFFF',
    cardBorder: '#E9EDF2',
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
    headerBg: '#FFFFFF',
    headerText: '#1E2A3A',
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(window.atob(base64));
        setUserRole(payload.role || 'user');
        setUserName(payload.name || '');
      } catch (error) {
        console.error('Error parsing token:', error);
        setUserRole('user');
      }
    }
    fetchAllData();
  }, []);

  const canView = () => true;
  const canAdd = () => userRole === 'admin' || userRole === 'gps';
  const canEdit = () => userRole === 'admin';
  const canDelete = () => userRole === 'admin';

  const fetchAllData = async () => {
    try {
      const [invRes, expRes] = await Promise.all([
        axios.get(`${API_URL}/api/pr-accounts/invoices`),
        axios.get(`${API_URL}/api/pr-accounts/expenses`)
      ]);
      setInvoices(invRes.data.invoices || []);
      setExpenses(expRes.data.expenses || []);
    } catch (err) {
      console.error(err);
      setMessage('فشل في تحميل البيانات');
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesDescription = searchDescription === '' || 
      inv.description.toLowerCase().includes(searchDescription.toLowerCase());
    
    let matchesDate = true;
    if (startDate && endDate) {
      const invDate = new Date(inv.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      matchesDate = invDate >= start && invDate <= end;
    } else if (startDate) {
      const invDate = new Date(inv.date);
      const start = new Date(startDate);
      matchesDate = invDate >= start;
    } else if (endDate) {
      const invDate = new Date(inv.date);
      const end = new Date(endDate);
      matchesDate = invDate <= end;
    }
    return matchesDescription && matchesDate;
  });

  const handleDeleteInvoice = async (invoiceId) => {
    if (!canDelete()) {
      setMessage('❌ هذا الإجراء متاح للمسؤول فقط');
      return;
    }
    if (window.confirm('هل أنت متأكد من حذف هذه الفاتورة؟ سيتم حذف جميع المصروفات المرتبطة بها')) {
      setLoading(true);
      try {
        await axios.delete(`${API_URL}/api/pr-accounts/invoices/${invoiceId}`);
        setMessage('✅ تم حذف الفاتورة بنجاح');
        fetchAllData();
      } catch (err) {
        setMessage('❌ حدث خطأ أثناء حذف الفاتورة');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!canDelete()) {
      setMessage('❌ هذا الإجراء متاح للمسؤول فقط');
      return;
    }
    if (window.confirm('هل أنت متأكد من حذف هذا المصروف؟')) {
      setLoading(true);
      try {
        await axios.delete(`${API_URL}/api/pr-accounts/expenses/${expenseId}`);
        setMessage('✅ تم حذف المصروف بنجاح');
        fetchAllData();
      } catch (err) {
        setMessage('❌ حدث خطأ أثناء حذف المصروف');
      } finally {
        setLoading(false);
      }
    }
  };

  const openEditInvoice = (invoice) => {
    if (!canEdit()) {
      setMessage('❌ هذا الإجراء متاح للمسؤول فقط');
      return;
    }
    setEditingInvoice(invoice);
    setShowEditModal(true);
  };

  const openEditExpense = (expense) => {
    if (!canEdit()) {
      setMessage('❌ هذا الإجراء متاح للمسؤول فقط');
      return;
    }
    setEditingExpense(expense);
    setShowEditModal(true);
  };

  const handleUpdateInvoice = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.put(`${API_URL}/api/pr-accounts/invoices/${editingInvoice._id}`, {
        date: editingInvoice.date,
        description: editingInvoice.description,
        totalAmount: editingInvoice.totalAmount
      });
      setMessage('✅ تم تعديل الفاتورة بنجاح');
      setShowEditModal(false);
      setEditingInvoice(null);
      fetchAllData();
    } catch (err) {
      setMessage('❌ حدث خطأ أثناء تعديل الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateExpense = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.put(`${API_URL}/api/pr-accounts/expenses/${editingExpense._id}`, {
        amount: editingExpense.amount,
        date: editingExpense.date,
        notes: editingExpense.notes
      });
      setMessage('✅ تم تعديل المصروف بنجاح');
      setShowEditModal(false);
      setEditingExpense(null);
      fetchAllData();
    } catch (err) {
      setMessage('❌ حدث خطأ أثناء تعديل المصروف');
    } finally {
      setLoading(false);
    }
  };

  const handleAddInvoice = async (e) => {
    e.preventDefault();
    if (!canAdd()) {
      setMessage('❌ ليس لديك صلاحية لإضافة فواتير');
      return;
    }
    if (!invoiceDescription || !invoiceTotal) return;

    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/pr-accounts/invoices`, {
        date: invoiceDate,
        description: invoiceDescription,
        totalAmount: parseFloat(invoiceTotal)
      });
      setMessage('تم إضافة الفاتورة بنجاح ✅');
      setInvoiceDescription('');
      setInvoiceTotal('');
      fetchAllData();
    } catch (err) {
      setMessage('حدث خطأ أثناء إضافة الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e, isModal = false) => {
    const file = e.target.files[0];
    if (file) {
      if (isModal) {
        setModalExpenseReceipt(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setModalExpenseReceiptPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        setExpenseReceipt(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setExpenseReceiptPreview(reader.result);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const uploadReceipt = async (file) => {
    if (!file) return null;
    const formData = new FormData();
    formData.append('receipt', file);
    try {
      const response = await axios.post(`${API_URL}/api/pr-accounts/upload/receipt`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data.filePath || null;
    } catch (err) {
      console.error('Error uploading file:', err);
      return null;
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!canAdd()) {
      setMessage('❌ ليس لديك صلاحية لإضافة مصروفات');
      return;
    }
    if (!selectedInvoiceId || !expenseAmount) return;

    setLoading(true);
    try {
      let receiptPath = null;
      if (expenseReceipt) {
        receiptPath = await uploadReceipt(expenseReceipt);
      }

      await axios.post(`${API_URL}/api/pr-accounts/expenses`, {
        invoiceId: selectedInvoiceId,
        amount: parseFloat(expenseAmount),
        date: expenseDate,
        notes: expenseNotes,
        receipt: receiptPath
      });
      setMessage('تم تسجيل الصرف بنجاح ✅');
      setExpenseAmount('');
      setExpenseNotes('');
      setExpenseReceipt(null);
      setExpenseReceiptPreview('');
      fetchAllData();
    } catch (err) {
      setMessage('حدث خطأ أثناء تسجيل الصرف');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpenseInModal = async (e) => {
    e.preventDefault();
    if (!canAdd()) {
      setMessage('❌ ليس لديك صلاحية لإضافة مصروفات');
      return;
    }
    if (!selectedInvoice || !modalExpenseAmount) return;

    setLoading(true);
    try {
      let receiptPath = null;
      if (modalExpenseReceipt) {
        receiptPath = await uploadReceipt(modalExpenseReceipt);
      }

      await axios.post(`${API_URL}/api/pr-accounts/expenses`, {
        invoiceId: selectedInvoice._id,
        amount: parseFloat(modalExpenseAmount),
        date: modalExpenseDate,
        notes: modalExpenseNotes,
        receipt: receiptPath
      });
      setMessage('تم تسجيل الصرف بنجاح ✅');
      setModalExpenseAmount('');
      setModalExpenseNotes('');
      setModalExpenseReceipt(null);
      setModalExpenseReceiptPreview('');
      fetchAllData();
      closeModal();
    } catch (err) {
      setMessage('حدث خطأ أثناء تسجيل الصرف');
    } finally {
      setLoading(false);
    }
  };

  const getRemaining = (invoice) => {
    const invoiceExpenses = expenses.filter(exp => exp.invoiceId === invoice._id);
    const totalPaid = invoiceExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    return invoice.totalAmount - totalPaid;
  };

  const totalInvoices = filteredInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalPaid = expenses.filter(exp => filteredInvoices.some(inv => inv._id === exp.invoiceId)).reduce((sum, exp) => sum + exp.amount, 0);
  const totalRemaining = totalInvoices - totalPaid;

  const openInvoiceDetails = (inv) => setSelectedInvoice(inv);
  const closeModal = () => {
    setSelectedInvoice(null);
    setModalExpenseReceipt(null);
    setModalExpenseReceiptPreview('');
  };

  const resetSearch = () => {
    setSearchDescription('');
    setStartDate('');
    setEndDate('');
  };

  const getRoleText = () => {
    switch(userRole) {
      case 'admin': return 'مدير النظام';
      case 'gps': return 'مسؤول GPS';
      default: return 'مستخدم';
    }
  };

  const goBack = () => {
    navigate(-1);
  };

  const viewReceipt = (receiptPath) => {
    if (!receiptPath) {
      setMessage('❌ لا يوجد إيصال لهذا المصروف');
      return;
    }

    let fullUrl;

    if (receiptPath.startsWith('http://') || receiptPath.startsWith('https://')) {
      fullUrl = receiptPath;
    } else if (receiptPath.startsWith('/uploads/receipts/')) {
      fullUrl = `${API_URL}${receiptPath}`;
    } else if (receiptPath.startsWith('/uploads/')) {
      fullUrl = `${API_URL}${receiptPath}`;
    } else if (!receiptPath.includes('/')) {
      fullUrl = `${API_URL}/uploads/receipts/${receiptPath}`;
    } else {
      const filename = receiptPath.split('/').pop();
      fullUrl = `${API_URL}/uploads/receipts/${filename}`;
    }

    setSelectedReceipt(fullUrl);
    setShowReceiptModal(true);
  };

  // بناء HTML التقرير الإجمالي مع دعم A3/A4
  const buildTotalReportHTML = (paperSize = 'a4') => {
    const currentDate = new Date().toLocaleDateString('ar-EG');
    const titleSize = paperSize === 'a3' ? '32px' : '28px';
    const tableFontSize = paperSize === 'a3' ? '13px' : '11px';
    
    return `
      <div style="text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 3px solid #4A7C6F;">
        <h1 style="color: #1E2A3A; font-size: ${titleSize}; margin: 0; font-weight: 800;">NileMix</h1>
        <p style="color: #4A5B6E; font-size: 16px; margin-top: 8px; font-weight: 600;">إدارة العلاقات العامة والأمن</p>
        <p style="color: #8A99AA; font-size: 14px; margin-top: 12px;">📅 تاريخ التقرير: ${currentDate}</p>
      </div>
      <div style="margin-bottom: 30px;">
        <h2 style="color: #1E2A3A; font-size: 20px; margin-bottom: 20px; font-weight: 700;">📋 قائمة الفواتير</h2>
        <table style="width: 100%; border-collapse: collapse; border: 2px solid #4A7C6F;">
          <thead>
            <tr style="background-color: #4A7C6F;">
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">#</th>
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">التاريخ</th>
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">وصف الفاتورة</th>
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">القيمة (ج.م)</th>
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">المدفوع (ج.م)</th>
              <th style="padding: 12px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">المتبقي (ج.م)</th>
            </tr>
          </thead>
          <tbody>
            ${filteredInvoices.map((inv, index) => {
              const remaining = getRemaining(inv);
              const paid = inv.totalAmount - remaining;
              return `
                <tr>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">${index + 1}</td>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">${new Date(inv.date).toLocaleDateString('ar-EG')}</td>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-weight: 600; font-size: ${tableFontSize};">${inv.description}</td>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #4A7C6F; font-weight: bold; font-size: ${tableFontSize};">${inv.totalAmount.toLocaleString('ar-EG')}</td>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #F59E0B; font-weight: bold; font-size: ${tableFontSize};">${paid.toLocaleString('ar-EG')}</td>
                  <td style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #10B981; font-weight: bold; font-size: ${tableFontSize};">${remaining.toLocaleString('ar-EG')}</td>
                </tr>
              `;
            }).join('')}
            ${filteredInvoices.length === 0 ? `
              <tr>
                <td colspan="6" style="padding: 40px; text-align: center; color: #8A99AA; font-size: ${tableFontSize};">لا توجد فواتير</td>
              </tr>
            ` : ''}
          </tbody>
          <tfoot>
            <tr style="background-color: #EEF5F3; font-weight: bold;">
              <td colspan="3" style="padding: 12px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">الإجمالي</td>
              <td style="padding: 12px; border: 1px solid #E2E8F0; text-align: center; color: #4A7C6F; font-weight: bold; font-size: ${tableFontSize};">${totalInvoices.toLocaleString('ar-EG')}</td>
              <td style="padding: 12px; border: 1px solid #E2E8F0; text-align: center; color: #F59E0B; font-weight: bold; font-size: ${tableFontSize};">${totalPaid.toLocaleString('ar-EG')}</td>
              <td style="padding: 12px; border: 1px solid #E2E8F0; text-align: center; color: #10B981; font-weight: bold; font-size: ${tableFontSize};">${totalRemaining.toLocaleString('ar-EG')}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid #E9EDF2; text-align: center; color: #8A99AA; font-size: 11px;">
        <p>تم إنشاء هذا التقرير بواسطة NileMix - إدارة العلاقات العامة والأمن</p>
      </div>
    `;
  };

  // بناء HTML تقرير فاتورة فردية مع دعم A3/A4
  const buildInvoiceReportHTML = (invoice, paperSize = 'a4') => {
    const invoiceExpenses = expenses.filter(exp => exp.invoiceId === invoice._id);
    const remaining = getRemaining(invoice);
    const paid = invoice.totalAmount - remaining;
    const titleSize = paperSize === 'a3' ? '28px' : '24px';
    const tableFontSize = paperSize === 'a3' ? '12px' : '10px';
    
    return `
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #1E2A3A; font-size: ${titleSize}; margin: 0; font-weight: 800;">NileMix</h1>
        <p style="color: #4A5B6E; font-size: 14px; margin-top: 5px;">إدارة العلاقات العامة والأمن</p>
        <div style="height: 3px; background: #4A7C6F; margin: 15px auto; width: 120px;"></div>
      </div>
      <div style="margin-bottom: 25px;">
        <table style="width: 100%; border-collapse: collapse; border: 2px solid #4A7C6F;">
          <tr>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">تاريخ الفاتورة</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; color: #1E2A3A; font-size: ${tableFontSize};">${new Date(invoice.date).toLocaleDateString('ar-EG')}</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">تاريخ التقرير</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; color: #1E2A3A; font-size: ${tableFontSize};">${new Date().toLocaleDateString('ar-EG')}</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">وصف الفاتورة</td>
            <td colspan="3" style="padding: 12px; border: 1px solid #E2E8F0; color: #1E2A3A; font-weight: 600; font-size: ${tableFontSize};">${invoice.description}</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">القيمة الكلية</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; color: #4A7C6F; font-weight: bold; font-size: ${tableFontSize};">${invoice.totalAmount.toLocaleString('ar-EG')} ج.م</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">المدفوع</td>
            <td style="padding: 12px; border: 1px solid #E2E8F0; color: #F59E0B; font-weight: bold; font-size: ${tableFontSize};">${paid.toLocaleString('ar-EG')} ج.م</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #E2E8F0; font-weight: bold; color: #1E2A3A; background-color: #EEF5F3; font-size: ${tableFontSize};">المتبقي</td>
            <td colspan="3" style="padding: 12px; border: 1px solid #E2E8F0; color: #10B981; font-weight: bold; font-size: ${tableFontSize};">${remaining.toLocaleString('ar-EG')} ج.م</td>
          </tr>
        </table>
      </div>
      <div style="margin-bottom: 20px;">
        <h3 style="color: #1E2A3A; font-size: 18px; margin-bottom: 15px; font-weight: 700;">💳 المدفوعات على هذه الفاتورة</h3>
        <table style="width: 100%; border-collapse: collapse; border: 2px solid #4A7C6F;">
          <thead>
            <tr style="background-color: #4A7C6F;">
              <th style="padding: 10px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">#</th>
              <th style="padding: 10px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">تاريخ الصرف</th>
              <th style="padding: 10px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">المبلغ (ج.م)</th>
              <th style="padding: 10px; border: 1px solid #6B9E90; text-align: center; font-weight: bold; color: #ffffff; font-size: ${tableFontSize};">الملاحظات</th>
            </tr>
          </thead>
          <tbody>
            ${invoiceExpenses.map((exp, index) => `
              <tr>
                <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">${index + 1}</td>
                <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">${new Date(exp.date).toLocaleDateString('ar-EG')}</td>
                <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; color: #F59E0B; font-weight: bold; font-size: ${tableFontSize};">${exp.amount.toLocaleString('ar-EG')}</td>
                <td style="padding: 8px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">${exp.notes || '—'}</td>
              </tr>
            `).join('')}
            ${invoiceExpenses.length === 0 ? `
              <tr>
                <td colspan="4" style="padding: 40px; text-align: center; color: #8A99AA; font-size: ${tableFontSize};">لا توجد مدفوعات</td>
              </tr>
            ` : ''}
          </tbody>
          <tfoot>
            <tr style="background-color: #EEF5F3; font-weight: bold;">
              <td colspan="2" style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #1E2A3A; font-size: ${tableFontSize};">الإجمالي</td>
              <td colspan="2" style="padding: 10px; border: 1px solid #E2E8F0; text-align: center; color: #10B981; font-weight: bold; font-size: ${tableFontSize};">${paid.toLocaleString('ar-EG')} ج.م</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div style="margin-top: 25px; padding-top: 12px; border-top: 2px solid #E9EDF2; text-align: center; color: #8A99AA; font-size: 10px;">
        <p>NileMix - إدارة العلاقات العامة والأمن</p>
      </div>
    `;
  };

  // تصدير التقرير الإجمالي PDF مع دعم A3/A4
  const exportTotalReport = async (paperSize = 'a4', directPrint = false) => {
    if (filteredInvoices.length === 0) {
      setMessage('❌ لا توجد بيانات لتصديرها');
      return;
    }
    
    setLoading(true);
    try {
      const reportElement = document.createElement('div');
      reportElement.style.cssText = `
        position: fixed; top: -99999px; left: -99999px; width: ${paperSize === 'a3' ? '1600px' : '1200px'};
        background: white; padding: ${paperSize === 'a3' ? '50px' : '40px'}; direction: rtl;
        font-family: 'Tajawal', 'Cairo', 'Arial', sans-serif; color: #000000; z-index: -9999;
      `;
      reportElement.innerHTML = buildTotalReportHTML(paperSize);
      document.body.appendChild(reportElement);
      await new Promise(resolve => setTimeout(resolve, 500));
      const canvas = await html2canvas(reportElement, { 
        scale: paperSize === 'a3' ? 2.8 : 2.5, 
        backgroundColor: '#ffffff', 
        logging: false, 
        useCORS: true 
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ 
        orientation: 'landscape', 
        unit: 'mm', 
        format: paperSize 
      });
      const imgWidth = pdf.internal.pageSize.getWidth();
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      document.body.removeChild(reportElement);
      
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
        setMessage(`✅ تم فتح التقرير (${paperSize.toUpperCase()}) للطباعة`);
      } else {
        pdf.save(`NileMix_تقرير_الحسابات_${paperSize.toUpperCase()}_${new Date().toISOString().split('T')[0]}.pdf`);
        setMessage(`✅ تم تصدير التقرير (${paperSize.toUpperCase()}) بنجاح`);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      setMessage('❌ حدث خطأ أثناء تصدير التقرير');
    } finally {
      setLoading(false);
    }
  };

  // تصدير فاتورة PDF مع دعم A3/A4
  const exportInvoiceReport = async (invoice, paperSize = 'a4', directPrint = false) => {
    setLoading(true);
    try {
      const reportElement = document.createElement('div');
      reportElement.style.cssText = `
        position: fixed; top: -99999px; left: -99999px; width: ${paperSize === 'a3' ? '1200px' : '900px'};
        background: white; padding: ${paperSize === 'a3' ? '45px' : '35px'}; direction: rtl;
        font-family: 'Tajawal', 'Cairo', 'Arial', sans-serif; color: #000000; z-index: -9999;
      `;
      reportElement.innerHTML = buildInvoiceReportHTML(invoice, paperSize);
      document.body.appendChild(reportElement);
      await new Promise(resolve => setTimeout(resolve, 500));
      const canvas = await html2canvas(reportElement, { 
        scale: paperSize === 'a3' ? 2.8 : 2.5, 
        backgroundColor: '#ffffff', 
        logging: false, 
        useCORS: true 
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ 
        orientation: 'portrait', 
        unit: 'mm', 
        format: paperSize 
      });
      const imgWidth = pdf.internal.pageSize.getWidth();
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      document.body.removeChild(reportElement);
      
      if (directPrint) {
        const blob = pdf.output('blob');
        const url = URL.createObjectURL(blob);
        const printWindow = window.open(url, '_blank');
        if (printWindow) {
          printWindow.onload = () => {
            printWindow.print();
          };
        } else {
          alert('تم حظر النافذة المنبثقة');
        }
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage(`✅ تم فتح الفاتورة (${paperSize.toUpperCase()}) للطباعة`);
      } else {
        pdf.save(`NileMix_فاتورة_${invoice.description.replace(/[^a-zA-Z0-9]/g, '_')}_${paperSize.toUpperCase()}.pdf`);
        setMessage(`✅ تم تصدير الفاتورة (${paperSize.toUpperCase()}) بنجاح`);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      setMessage('❌ حدث خطأ أثناء تصدير الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  // فتح نافذة خيارات الطباعة
  const openPrintOptions = () => {
    setPrintModalOpen(true);
  };

  const handlePrintWithOptions = (isTotalReport = true, invoice = null) => {
    setPrintModalOpen(false);
    if (isTotalReport) {
      exportTotalReport(selectedPaperSize, printDirect);
    } else {
      exportInvoiceReport(invoice, selectedPaperSize, printDirect);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800;900&display=swap');

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        body {
          background: ${T.bg};
          font-family: 'Tajawal', sans-serif;
        }

        .pr-root {
          min-height: 100vh;
          background: ${T.bg};
          font-family: 'Tajawal', sans-serif;
          direction: rtl;
        }

        .pr-header {
          background: ${T.headerBg};
          border-bottom: 1px solid ${T.cardBorder};
          box-shadow: 0 2px 8px ${T.shadow};
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .header-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 16px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
        }

        @media (min-width: 768px) {
          .header-container {
            padding: 20px 32px;
          }
        }

        .back-button {
          background: ${T.secondaryBtn};
          color: white;
          border: none;
          padding: 8px 18px;
          border-radius: 12px;
          cursor: pointer;
          font-weight: 700;
          font-family: 'Tajawal', sans-serif;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all 0.2s ease;
        }

        .back-button:active {
          transform: scale(0.96);
          background: ${T.secondaryBtnHover};
        }

        .header-title {
          text-align: center;
        }

        .header-title h1 {
          font-size: 1.3rem;
          font-weight: 800;
          margin: 0;
          color: ${T.headerText};
        }

        @media (min-width: 768px) {
          .header-title h1 {
            font-size: 1.6rem;
          }
        }

        .header-title p {
          font-size: 0.75rem;
          color: ${T.text3};
          margin-top: 4px;
        }

        .user-role-badge {
          background: #EEF5F3;
          padding: 8px 16px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          color: ${T.text2};
        }

        .pr-container {
          max-width: 1400px;
          margin: 0 auto;
          padding: 20px;
        }

        @media (min-width: 768px) {
          .pr-container {
            padding: 30px;
          }
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 18px;
          margin-bottom: 28px;
        }

        .stat-card {
          background: ${T.cardBg};
          border: 1px solid ${T.cardBorder};
          border-radius: 20px;
          padding: 20px;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px ${T.shadow};
        }

        .stat-card:active {
          transform: scale(0.98);
        }

        .stat-card.total { border-right: 4px solid #4A7C6F; }
        .stat-card.paid { border-right: 4px solid #F59E0B; }
        .stat-card.remaining { border-right: 4px solid #10B981; }

        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          margin-bottom: 12px;
        }

        .stat-card.total .stat-icon { background: #EEF5F3; color: #4A7C6F; }
        .stat-card.paid .stat-icon { background: #FEF3E8; color: #F59E0B; }
        .stat-card.remaining .stat-icon { background: #ECFDF5; color: #10B981; }

        .stat-label {
          font-size: 0.8rem;
          color: ${T.text3};
          margin-bottom: 6px;
        }

        .stat-value {
          font-size: 1.6rem;
          font-weight: 900;
          color: ${T.text};
          line-height: 1;
        }

        @media (min-width: 768px) {
          .stat-value {
            font-size: 1.8rem;
          }
        }

        .stat-unit {
          font-size: 0.7rem;
          color: ${T.text3};
          margin-top: 4px;
        }

        .search-card {
          background: ${T.cardBg};
          border: 1px solid ${T.cardBorder};
          border-radius: 18px;
          padding: 20px;
          margin-bottom: 28px;
          box-shadow: 0 2px 8px ${T.shadow};
        }

        .search-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        @media (min-width: 640px) {
          .search-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }

        .search-group {
          display: flex;
          flex-direction: column;
        }

        .search-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: ${T.text2};
          margin-bottom: 6px;
        }

        .search-input {
          padding: 10px 14px;
          border: 1.5px solid ${T.inputBorder};
          border-radius: 12px;
          background: ${T.inputBg};
          color: ${T.text};
          font-family: 'Tajawal', sans-serif;
          font-size: 0.85rem;
          transition: all 0.2s ease;
        }

        .search-input:focus {
          outline: none;
          border-color: ${T.inputFocusBorder};
          box-shadow: 0 0 0 3px rgba(74, 124, 111, 0.1);
        }

        .reset-btn, .export-btn, .print-btn {
          padding: 10px 18px;
          border: none;
          border-radius: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 0.8rem;
        }

        .reset-btn {
          background: ${T.secondaryBtn};
          color: white;
        }
        .reset-btn:active { transform: scale(0.96); background: ${T.secondaryBtnHover}; }

        .export-btn {
          background: #10B981;
          color: white;
        }
        .export-btn:active { transform: scale(0.96); background: #059669; }
        .export-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        .print-btn {
          background: #3B82F6;
          color: white;
        }
        .print-btn:active { transform: scale(0.96); background: #2563EB; }
        .print-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        .forms-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
          margin-bottom: 28px;
        }

        @media (min-width: 768px) {
          .forms-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .form-card {
          background: ${T.cardBg};
          border: 1px solid ${T.cardBorder};
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 2px 8px ${T.shadow};
        }

        .form-header {
          padding: 14px 20px;
          text-align: center;
          font-weight: 800;
          font-size: 0.95rem;
        }

        .form-header.add { background: #10B981; color: white; }
        .form-header.expense { background: #F59E0B; color: white; }

        .form-body {
          padding: 20px;
        }

        .form-group {
          margin-bottom: 14px;
        }

        .form-group label {
          display: block;
          font-size: 0.75rem;
          font-weight: 700;
          color: ${T.text2};
          margin-bottom: 6px;
        }

        .form-group input, .form-group select, .form-group textarea {
          width: 100%;
          padding: 10px 14px;
          border: 1.5px solid ${T.inputBorder};
          border-radius: 12px;
          background: ${T.inputBg};
          color: ${T.text};
          font-family: 'Tajawal', sans-serif;
          font-size: 0.85rem;
          transition: all 0.2s ease;
        }

        .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
          outline: none;
          border-color: ${T.inputFocusBorder};
          box-shadow: 0 0 0 3px rgba(74, 124, 111, 0.1);
        }

        .form-group textarea {
          min-height: 70px;
          resize: vertical;
        }

        .file-input {
          padding: 8px !important;
          cursor: pointer;
        }

        .receipt-preview {
          margin-top: 10px;
          max-width: 100%;
          max-height: 100px;
          border-radius: 8px;
          border: 1px solid ${T.cardBorder};
        }

        .submit-btn {
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 12px;
          font-size: 0.9rem;
          font-weight: 700;
          color: white;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
        }

        .submit-btn.add { background: #10B981; }
        .submit-btn.add:active { transform: scale(0.96); background: #059669; }
        .submit-btn.expense { background: #F59E0B; }
        .submit-btn.expense:active { transform: scale(0.96); background: #EA580C; }
        .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        .table-card {
          background: ${T.cardBg};
          border: 1px solid ${T.cardBorder};
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 2px 8px ${T.shadow};
        }

        .table-header {
          padding: 16px 20px;
          background: #F8FAFC;
          border-bottom: 1px solid ${T.cardBorder};
        }

        .table-header h3 {
          font-size: 1rem;
          font-weight: 800;
          color: ${T.text};
          margin-bottom: 4px;
        }

        .table-header p {
          font-size: 0.75rem;
          color: ${T.text3};
        }

        .table-wrapper {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 800px;
        }

        th {
          background: ${T.tableHeaderBg};
          color: ${T.tableHeaderText};
          padding: 12px 10px;
          text-align: center;
          font-weight: 800;
          font-size: 0.75rem;
          border: 1px solid ${T.tableBorder};
        }

        td {
          padding: 10px 8px;
          text-align: center;
          border: 1px solid ${T.tableBorder};
          font-size: 0.75rem;
          color: ${T.text2};
        }

        tr:active td {
          background: ${T.tableRowHover};
        }

        .action-btn {
          background: none;
          border: none;
          font-size: 0.9rem;
          cursor: pointer;
          padding: 5px 8px;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .view-btn { color: #3B82F6; }
        .view-btn:active { background: rgba(59, 130, 246, 0.1); transform: scale(1.1); }
        .edit-btn { color: #F59E0B; }
        .edit-btn:active { background: rgba(245, 158, 11, 0.1); transform: scale(1.1); }
        .delete-btn { color: #EF4444; }
        .delete-btn:active { background: rgba(239, 68, 68, 0.1); transform: scale(1.1); }
        .receipt-btn { color: #8B5CF6; }
        .receipt-btn:active { background: rgba(139, 92, 246, 0.1); transform: scale(1.1); }
        .pdf-action-btn { color: #10B981; }
        .pdf-action-btn:active { background: rgba(16, 185, 129, 0.1); transform: scale(1.1); }
        .print-action-btn { color: #3B82F6; }
        .print-action-btn:active { background: rgba(59, 130, 246, 0.1); transform: scale(1.1); }

        .empty-state {
          text-align: center;
          padding: 50px 20px;
          color: ${T.text3};
        }

        .empty-icon {
          font-size: 2.5rem;
          margin-bottom: 12px;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 16px;
        }

        .modal-content {
          background: ${T.modalBg};
          border: 1px solid ${T.modalBorder};
          border-radius: 20px;
          width: 95%;
          max-width: 1000px;
          max-height: 90vh;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
        }

        .modal-header {
          padding: 16px 24px;
          background: ${T.tableHeaderBg};
          color: ${T.tableHeaderText};
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }

        .modal-header h3 { margin: 0; font-size: 1.1rem; }
        .modal-close { background: #EF4444; color: white; border: none; padding: 6px 16px; border-radius: 8px; cursor: pointer; font-weight: 700; font-family: 'Tajawal', sans-serif; }
        .modal-export { background: #10B981; color: white; border: none; padding: 6px 16px; border-radius: 8px; cursor: pointer; font-weight: 700; font-family: 'Tajawal', sans-serif; }
        .modal-print { background: #3B82F6; color: white; border: none; padding: 6px 16px; border-radius: 8px; cursor: pointer; font-weight: 700; font-family: 'Tajawal', sans-serif; }

        .modal-body {
          padding: 24px;
          overflow-y: auto;
          max-height: calc(90vh - 70px);
        }

        .receipt-image {
          max-width: 100%;
          max-height: 70vh;
          object-fit: contain;
        }

        .message {
          margin-top: 20px;
          padding: 12px;
          border-radius: 12px;
          text-align: center;
          font-weight: 600;
          font-size: 0.85rem;
        }

        .message.success {
          background: ${T.successBg};
          color: ${T.successText};
          border: 1px solid #86EFAC;
        }

        .message.error {
          background: ${T.errorBg};
          color: ${T.errorText};
          border: 1px solid #FECACA;
        }

        .receipt-status-yes {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #EEF5F3;
          color: #8B5CF6;
          border: 1px solid #E2E8F0;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .receipt-status-yes:active {
          background: rgba(139, 92, 246, 0.2);
          transform: scale(0.96);
        }

        .receipt-status-no {
          color: ${T.text3};
          font-size: 0.7rem;
        }

        /* Print Options Modal */
        .print-options { display: flex; flex-direction: column; gap: 20px; }
        .print-paper { display: flex; gap: 15px; justify-content: center; flex-wrap: wrap; }
        .paper-option { flex: 1; min-width: 100px; text-align: center; padding: 14px; border: 2px solid ${T.cardBorder}; border-radius: 14px; cursor: pointer; transition: all 0.2s; }
        .paper-option:active { transform: scale(0.96); }
        .paper-option.selected { border-color: ${T.inputFocusBorder}; background: #EEF5F3; }
        .paper-size { font-size: 1rem; font-weight: 800; color: ${T.text}; }
        .paper-desc { font-size: 0.65rem; color: ${T.text3}; margin-top: 4px; }
        .print-mode { display: flex; gap: 15px; justify-content: center; margin-top: 10px; }
        .mode-option { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px; border: 2px solid ${T.cardBorder}; border-radius: 14px; cursor: pointer; transition: all 0.2s; }
        .mode-option:active { transform: scale(0.96); }
        .mode-option.selected { border-color: ${T.inputFocusBorder}; background: #EEF5F3; }
      `}</style>

      <div className="pr-root">
        {/* Header */}
        <div className="pr-header">
          <div className="header-container">
            <button onClick={goBack} className="back-button">
              ← رجوع
            </button>
            <div className="header-title">
              <h1>حسابات العلاقات العامة والأمن</h1>
              <p>إدارة الفواتير والمصروفات مع إمكانية رفع الإيصالات</p>
            </div>
            <div className="user-role-badge">
              👤 {userName || 'مستخدم'} | 🔑 {getRoleText()}
            </div>
          </div>
        </div>

        <div className="pr-container">
          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="stat-card total">
              <div className="stat-icon">📋</div>
              <div className="stat-label">إجمالي الفواتير</div>
              <div className="stat-value">{totalInvoices.toLocaleString('ar-EG')}</div>
              <div className="stat-unit">جنيه مصري</div>
            </div>
            <div className="stat-card paid">
              <div className="stat-icon">💸</div>
              <div className="stat-label">إجمالي المدفوع</div>
              <div className="stat-value">{totalPaid.toLocaleString('ar-EG')}</div>
              <div className="stat-unit">جنيه مصري</div>
            </div>
            <div className="stat-card remaining">
              <div className="stat-icon">⚡</div>
              <div className="stat-label">الرصيد المتبقي</div>
              <div className="stat-value" style={{ color: totalRemaining >= 0 ? '#10B981' : '#EF4444' }}>
                {totalRemaining.toLocaleString('ar-EG')}
              </div>
              <div className="stat-unit">جنيه مصري</div>
            </div>
          </div>

          {/* Search Section */}
          <div className="search-card">
            <div className="search-grid">
              <div className="search-group">
                <label className="search-label">🔍 بحث بالوصف</label>
                <input
                  type="text"
                  value={searchDescription}
                  onChange={(e) => setSearchDescription(e.target.value)}
                  placeholder="ابحث عن فاتورة..."
                  className="search-input"
                />
              </div>
              <div className="search-group">
                <label className="search-label">📅 من تاريخ</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="search-input" />
              </div>
              <div className="search-group">
                <label className="search-label">📅 إلى تاريخ</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="search-input" />
              </div>
              <div className="search-group" style={{ flexDirection: 'row', gap: '8px', alignItems: 'flex-end' }}>
                <button onClick={resetSearch} className="reset-btn">🔄 مسح</button>
                <button onClick={openPrintOptions} disabled={loading || filteredInvoices.length === 0} className="export-btn">
                  {loading ? '⏳ جاري...' : '📄 طباعة / PDF'}
                </button>
              </div>
            </div>
          </div>

          {/* Add Forms */}
          {canAdd() && (
            <div className="forms-grid">
              <div className="form-card">
                <div className="form-header add">➕ إضافة فاتورة جديدة</div>
                <form onSubmit={handleAddInvoice} className="form-body">
                  <div className="form-group">
                    <label>📅 تاريخ الفاتورة</label>
                    <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>📝 وصف الفاتورة</label>
                    <input type="text" value={invoiceDescription} onChange={(e) => setInvoiceDescription(e.target.value)} placeholder="شراء أجهزة..." required />
                  </div>
                  <div className="form-group">
                    <label>💰 القيمة الكلية (جنيه)</label>
                    <input type="number" value={invoiceTotal} onChange={(e) => setInvoiceTotal(e.target.value)} required />
                  </div>
                  <button type="submit" disabled={loading} className="submit-btn add">
                    {loading ? '⏳ جاري الحفظ...' : '✅ إضافة الفاتورة'}
                  </button>
                </form>
              </div>

              <div className="form-card">
                <div className="form-header expense">💸 إضافة صرف من فاتورة</div>
                <form onSubmit={handleAddExpense} className="form-body">
                  <div className="form-group">
                    <label>📋 اختر الفاتورة</label>
                    <select value={selectedInvoiceId} onChange={(e) => setSelectedInvoiceId(e.target.value)} required>
                      <option value="">-- اختر فاتورة --</option>
                      {invoices.map(inv => (
                        <option key={inv._id} value={inv._id}>
                          {inv.description} - {inv.totalAmount.toLocaleString('ar-EG')} ج.م
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>💰 المبلغ المصروف</label>
                    <input type="number" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>📅 تاريخ الصرف</label>
                    <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>📝 ملاحظات</label>
                    <textarea value={expenseNotes} onChange={(e) => setExpenseNotes(e.target.value)} placeholder="دفعت للمورد..." />
                  </div>
                  <div className="form-group">
                    <label>🖼️ إرفاق إيصال (صورة)</label>
                    <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, false)} className="file-input" />
                    {expenseReceiptPreview && (
                      <img src={expenseReceiptPreview} alt="Preview" className="receipt-preview" />
                    )}
                  </div>
                  <button type="submit" disabled={loading} className="submit-btn expense">
                    {loading ? '⏳ جاري الحفظ...' : '✅ تسجيل الصرف'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Invoices Table */}
          <div className="table-card">
            <div className="table-header">
              <h3>📋 الفواتير ({filteredInvoices.length})</h3>
              <p>عرض جميع الفواتير المسجلة</p>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>التاريخ</th>
                    <th>وصف الفاتورة</th>
                    <th>القيمة الكلية</th>
                    <th>المدفوع</th>
                    <th>المتبقي</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv, index) => {
                    const remaining = getRemaining(inv);
                    const paid = inv.totalAmount - remaining;
                    return (
                      <tr key={inv._id}>
                        <td>{index + 1}</td>
                        <td>{new Date(inv.date).toLocaleDateString('ar-EG')}</td>
                        <td style={{ fontWeight: '600' }}>{inv.description}</td>
                        <td style={{ color: '#4A7C6F', fontWeight: 'bold' }}>{inv.totalAmount.toLocaleString('ar-EG')} ج.م</td>
                        <td style={{ color: '#F59E0B', fontWeight: 'bold' }}>{paid.toLocaleString('ar-EG')} ج.م</td>
                        <td style={{ color: '#10B981', fontWeight: 'bold' }}>{remaining.toLocaleString('ar-EG')} ج.م</td>
                        <td>
                          <button onClick={() => openInvoiceDetails(inv)} className="action-btn view-btn" title="عرض التفاصيل">👁️</button>
                          <button onClick={() => { setSelectedPaperSize('a4'); setPrintDirect(false); exportInvoiceReport(inv, 'a4', false); }} className="action-btn pdf-action-btn" title="تصدير PDF">📄</button>
                          <button onClick={() => { setSelectedInvoice(inv); setPrintModalOpen(true); }} className="action-btn print-action-btn" title="طباعة">🖨️</button>
                          {canEdit() && (
                            <>
                              <button onClick={() => openEditInvoice(inv)} className="action-btn edit-btn" title="تعديل">✏️</button>
                              <button onClick={() => handleDeleteInvoice(inv._id)} className="action-btn delete-btn" title="حذف">🗑️</button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan="7">
                        <div className="empty-state">
                          <div className="empty-icon">📭</div>
                          <div>لا توجد فواتير مطابقة للبحث</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {message && (
            <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
              {message}
            </div>
          )}
        </div>

        {/* Print Options Modal */}
        {printModalOpen && (
          <div className="modal-overlay" onClick={() => setPrintModalOpen(false)}>
            <div className="modal-content" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>🖨️ خيارات الطباعة</h3>
                <button className="modal-close" onClick={() => setPrintModalOpen(false)}>✕ إغلاق</button>
              </div>
              <div className="modal-body">
                <div className="print-options">
                  <div>
                    <label className="search-label" style={{ textAlign: 'center', marginBottom: '12px', display: 'block' }}>حجم الورق</label>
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
                    <label className="search-label" style={{ textAlign: 'center', marginBottom: '12px', display: 'block' }}>طريقة التصدير</label>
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
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                  <button className="reset-btn" style={{ flex: 1 }} onClick={() => setPrintModalOpen(false)}>إلغاء</button>
                  <button className="export-btn" style={{ flex: 1 }} onClick={() => handlePrintWithOptions(true, null)}>
                    {printDirect ? '🖨️ طباعة' : '💾 تصدير'} ({selectedPaperSize.toUpperCase()})
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && (
          <div className="modal-overlay" onClick={() => { setShowEditModal(false); setEditingInvoice(null); setEditingExpense(null); }}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editingInvoice ? '✏️ تعديل الفاتورة' : '✏️ تعديل المصروف'}</h3>
                <button className="modal-close" onClick={() => { setShowEditModal(false); setEditingInvoice(null); setEditingExpense(null); }}>✕ إغلاق</button>
              </div>
              <div className="modal-body">
                {editingInvoice ? (
                  <form onSubmit={handleUpdateInvoice}>
                    <div className="form-group">
                      <label>📅 التاريخ</label>
                      <input type="date" value={editingInvoice.date?.split('T')[0] || ''} onChange={(e) => setEditingInvoice({...editingInvoice, date: e.target.value})} required />
                    </div>
                    <div className="form-group">
                      <label>📝 الوصف</label>
                      <input type="text" value={editingInvoice.description} onChange={(e) => setEditingInvoice({...editingInvoice, description: e.target.value})} required />
                    </div>
                    <div className="form-group">
                      <label>💰 القيمة</label>
                      <input type="number" value={editingInvoice.totalAmount} onChange={(e) => setEditingInvoice({...editingInvoice, totalAmount: parseFloat(e.target.value)})} required />
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                      <button type="submit" disabled={loading} className="submit-btn add" style={{ flex: 1 }}>💾 حفظ</button>
                      <button type="button" className="reset-btn" onClick={() => { setShowEditModal(false); setEditingInvoice(null); }} style={{ flex: 1 }}>إلغاء</button>
                    </div>
                  </form>
                ) : editingExpense ? (
                  <form onSubmit={handleUpdateExpense}>
                    <div className="form-group">
                      <label>💰 المبلغ</label>
                      <input type="number" value={editingExpense.amount} onChange={(e) => setEditingExpense({...editingExpense, amount: parseFloat(e.target.value)})} required />
                    </div>
                    <div className="form-group">
                      <label>📅 التاريخ</label>
                      <input type="date" value={editingExpense.date?.split('T')[0] || ''} onChange={(e) => setEditingExpense({...editingExpense, date: e.target.value})} required />
                    </div>
                    <div className="form-group">
                      <label>📝 ملاحظات</label>
                      <input type="text" value={editingExpense.notes || ''} onChange={(e) => setEditingExpense({...editingExpense, notes: e.target.value})} />
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                      <button type="submit" disabled={loading} className="submit-btn expense" style={{ flex: 1 }}>💾 حفظ</button>
                      <button type="button" className="reset-btn" onClick={() => { setShowEditModal(false); setEditingExpense(null); }} style={{ flex: 1 }}>إلغاء</button>
                    </div>
                  </form>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* Invoice Details Modal */}
        {selectedInvoice && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>📄 تفاصيل الفاتورة - {selectedInvoice.description}</h3>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button onClick={() => { exportInvoiceReport(selectedInvoice, 'a4', false); }} disabled={loading} className="modal-export">📄 PDF</button>
                  <button onClick={() => { setSelectedInvoice(selectedInvoice); setPrintModalOpen(true); }} className="modal-print">🖨️ طباعة</button>
                  <button onClick={closeModal} className="modal-close">✕ إغلاق</button>
                </div>
              </div>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '25px' }}>
                  <div style={{ background: '#F8FAFC', padding: '15px', borderRadius: '12px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: T.text3 }}>📅 التاريخ</p>
                    <p style={{ fontWeight: 'bold' }}>{new Date(selectedInvoice.date).toLocaleDateString('ar-EG')}</p>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '15px', borderRadius: '12px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: T.text3 }}>💰 القيمة الكلية</p>
                    <p style={{ fontWeight: 'bold', color: '#4A7C6F' }}>{selectedInvoice.totalAmount.toLocaleString('ar-EG')} ج.م</p>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '15px', borderRadius: '12px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: T.text3 }}>⚡ المتبقي</p>
                    <p style={{ fontWeight: 'bold', color: '#10B981' }}>{getRemaining(selectedInvoice).toLocaleString('ar-EG')} ج.م</p>
                  </div>
                </div>

                <h4 style={{ marginBottom: '15px', color: T.text }}>💳 المدفوعات على هذه الفاتورة</h4>
                <div className="table-wrapper">
                  <table style={{ minWidth: 'auto' }}>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>تاريخ الصرف</th>
                        <th>المبلغ</th>
                        <th>الملاحظات</th>
                        <th>الإيصال</th>
                        {canEdit() && <th>إجراءات</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {expenses
                        .filter(exp => {
                          const expInvoiceId = exp.invoiceId?._id || exp.invoiceId;
                          const selectedId = selectedInvoice._id;
                          return String(expInvoiceId) === String(selectedId);
                        })
                        .map((exp, index) => (
                          <tr key={exp._id}>
                            <td>{index + 1}</td>
                            <td>{new Date(exp.date).toLocaleDateString('ar-EG')}</td>
                            <td style={{ color: '#F59E0B', fontWeight: 'bold' }}>{exp.amount.toLocaleString('ar-EG')} ج.م</td>
                            <td>{exp.notes || '—'}</td>
                            <td>
                              {exp.receipt ? (
                                <button onClick={() => viewReceipt(exp.receipt)} className="receipt-status-yes">🖼️ عرض الإيصال</button>
                              ) : <span className="receipt-status-no">لا يوجد إيصال</span>}
                            </td>
                            {canEdit() && (
                              <td>
                                <button onClick={() => openEditExpense(exp)} className="action-btn edit-btn">✏️</button>
                                <button onClick={() => handleDeleteExpense(exp._id)} className="action-btn delete-btn">🗑️</button>
                              </td>
                            )}
                          </tr>
                        ))}
                      {expenses.filter(exp => {
                        const expInvoiceId = exp.invoiceId?._id || exp.invoiceId;
                        return String(expInvoiceId) === String(selectedInvoice._id);
                      }).length === 0 && (
                        <tr>
                          <td colSpan={canEdit() ? 6 : 5}>
                            <div className="empty-state">
                              <div className="empty-icon">📭</div>
                              <div>لا توجد مدفوعات</div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {canAdd() && (
                  <>
                    <h4 style={{ margin: '20px 0 15px', color: T.text }}>➕ إضافة صرف جديد</h4>
                    <form onSubmit={handleAddExpenseInModal} style={{ background: '#F8FAFC', padding: '20px', borderRadius: '16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                        <div>
                          <label className="search-label">💰 المبلغ</label>
                          <input type="number" value={modalExpenseAmount} onChange={(e) => setModalExpenseAmount(e.target.value)} className="search-input" required />
                        </div>
                        <div>
                          <label className="search-label">📅 التاريخ</label>
                          <input type="date" value={modalExpenseDate} onChange={(e) => setModalExpenseDate(e.target.value)} className="search-input" />
                        </div>
                        <div>
                          <label className="search-label">📝 ملاحظات</label>
                          <input type="text" value={modalExpenseNotes} onChange={(e) => setModalExpenseNotes(e.target.value)} className="search-input" placeholder="دفعت لـ..." />
                        </div>
                        <div>
                          <label className="search-label">🖼️ إرفاق إيصال</label>
                          <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, true)} className="file-input" />
                          {modalExpenseReceiptPreview && <img src={modalExpenseReceiptPreview} alt="Preview" className="receipt-preview" />}
                        </div>
                      </div>
                      <button type="submit" disabled={loading} className="submit-btn expense" style={{ marginTop: '15px' }}>
                        {loading ? '⏳ جاري الحفظ...' : '✅ تسجيل الصرف'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Receipt Modal */}
        {showReceiptModal && selectedReceipt && (
          <div className="modal-overlay" onClick={() => setShowReceiptModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h3>🖼️ عرض الإيصال</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <a href={selectedReceipt} target="_blank" rel="noopener noreferrer" style={{ background: '#3B82F6', color: 'white', border: 'none', padding: '6px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', textDecoration: 'none', fontSize: '0.8rem' }}>🔗 فتح في تاب جديد</a>
                  <button className="modal-close" onClick={() => setShowReceiptModal(false)}>✕ إغلاق</button>
                </div>
              </div>
              <div className="modal-body" style={{ textAlign: 'center' }}>
                <img src={selectedReceipt} alt="الإيصال" className="receipt-image" />
                <p style={{ marginTop: '10px', fontSize: '0.7rem', color: T.text3, wordBreak: 'break-all' }}>{selectedReceipt}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default PRAccounts;
