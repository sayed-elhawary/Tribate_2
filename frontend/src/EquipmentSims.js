import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const formatDateSafe = (dateString) => {
  if (!dateString) return '—';
  try {
    const cleanDate = dateString.split('T')[0].trim();
    const [year, month, day] = cleanDate.split('-').map(Number);
    if (year && month && day) return `${day}-${month}-${year}`;
  } catch (e) {}
  return '—';
};

const formatDateForPDF = (dateString) => {
  if (!dateString) return '-';
  try {
    const cleanDate = dateString.split('T')[0].trim();
    const [year, month, day] = cleanDate.split('-').map(Number);
    if (year && month && day) return `${day}-${month}-${year}`;
  } catch (e) {}
  return '-';
};

async function exportEquipmentToPDF(filteredEquipment) {
  if (filteredEquipment.length === 0) {
    alert('لا توجد بيانات لتصديرها');
    return;
  }

  try {
    const currentDate = new Date().toLocaleDateString('ar-EG');

    const printDiv = document.createElement('div');
    printDiv.style.cssText = `
      position: absolute;
      left: -9999px;
      top: 0;
      width: 1400px;
      background: #ffffff;
      font-family: Arial, sans-serif;
      direction: rtl;
      padding: 30px;
      box-sizing: border-box;
    `;

    const tableRows = filteredEquipment.map((item, index) => `
      <tr style="background: ${index % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${index + 1}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px; font-weight: bold;">${item.equipmentName || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.location || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.deviceType || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.simType || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.simNumber || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.simSerial || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.deviceSerial || '-'}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${formatDateForPDF(item.packageRenewalDate)}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${formatDateForPDF(item.subscriptionRenewalDate)}</td>
        <td style="padding: 8px 6px; text-align: center; border: 1px solid #1e293b; color: #000000; font-size: 9px;">${item.notes || '-'}</td>
      </tr>
    `).join('');

    printDiv.innerHTML = `
      <div style="text-align: center; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 3px solid #4A7C6F; display: block; width: 100%;">
        <h1 style="color: #1E2A3A; margin: 0 0 8px 0; font-size: 26px; font-weight: bold;">📡 تقرير شرايح المعدات</h1>
        <p style="color: #4A5B6E; margin: 0 0 4px 0; font-size: 14px;">شركة النيل للخرسانة الجاهزة - NileMix</p>
        <p style="color: #8A99AA; margin: 0; font-size: 12px;">تاريخ التقرير: ${currentDate}</p>
      </div>
      <div style="display: block; width: 100%;">
        <table style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <colgroup>
            <col style="width: 3%"><col style="width: 12%"><col style="width: 10%"><col style="width: 9%">
            <col style="width: 8%"><col style="width: 10%"><col style="width: 11%"><col style="width: 10%">
            <col style="width: 8%"><col style="width: 9%"><col style="width: 10%">
          </colgroup>
          <thead>
            <tr style="background: #4A7C6F;">
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">#</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">اسم المعدة</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">الموقع</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">نوع الجهاز</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">نوع الشريحة</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">رقم الشريحة</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">سيريال الشريحة</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">سيريال الجهاز</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">تجديد الباقة</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">تجديد الاشتراك</th>
              <th style="padding: 10px 6px; text-align: center; border: 1px solid #4A7C6F; color: #ffffff; font-size: 9px; font-weight: bold;">الملاحظات</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      <div style="margin-top: 20px; padding-top: 15px; border-top: 2px solid #E9EDF2; text-align: center; color: #8A99AA; font-size: 10px;">
        <p>نظام إدارة شرايح المعدات - شركة النيل للخرسانة الجاهزة</p>
        <p>تم الإنشاء بواسطة NileMix Management System</p>
      </div>
    `;

    document.body.appendChild(printDiv);
    await new Promise(resolve => setTimeout(resolve, 600));
    const canvas = await html2canvas(printDiv, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
    if (document.body.contains(printDiv)) document.body.removeChild(printDiv);

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgHeightMM = (canvas.height / canvas.width) * pdfWidth;

    let heightLeft = imgHeightMM;
    let position = 0;
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightMM);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeightMM;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeightMM);
      heightLeft -= pdfHeight;
    }

    pdf.save(`NileMix_شرايح_المعدات_${new Date().toISOString().slice(0, 10)}.pdf`);
    alert('✅ تم تصدير PDF بنجاح');
  } catch (err) {
    console.error('PDF export error:', err);
    alert('❌ حدث خطأ أثناء تصدير PDF: ' + err.message);
  }
}

export default function EquipmentSims() {
  const [equipment, setEquipment] = useState([]);
  const [filteredEquipment, setFilteredEquipment] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [duplicates, setDuplicates] = useState({ simNumber: new Set(), simSerial: new Set() });
  
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    equipmentName: '',
    location: '',
    deviceType: '',
    simType: '',
    deviceSerial: '',
    simNumber: '',
    simSerial: '',
    packageRenewalDate: '',
    subscriptionRenewalDate: '',
    notes: '',
  });

  // ثابت - ألوان هادئة ومتناسقة (وضع نهاري فقط)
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
    duplicateBg: '#FEF3F2',
  };

  const fetchAllEquipment = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/equipment-sims`);
      const data = Array.isArray(res.data) ? res.data : [];
      const reversedData = [...data].reverse();
      setEquipment(reversedData);
      setFilteredEquipment(reversedData);

      const simNumSet = new Set();
      const simSerSet = new Set();
      const duplicateSimNum = new Set();
      const duplicateSimSer = new Set();

      reversedData.forEach(item => {
        if (item.simNumber) {
          if (simNumSet.has(item.simNumber)) duplicateSimNum.add(item.simNumber);
          else simNumSet.add(item.simNumber);
        }
        if (item.simSerial) {
          if (simSerSet.has(item.simSerial)) duplicateSimSer.add(item.simSerial);
          else simSerSet.add(item.simSerial);
        }
      });
      setDuplicates({ simNumber: duplicateSimNum, simSerial: duplicateSimSer });
    } catch (err) {
      setError('فشل في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEquipment();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredEquipment(equipment);
      return;
    }
    const term = searchTerm.toLowerCase().trim();
    setFilteredEquipment(equipment.filter((item) =>
      (item.equipmentName || '').toLowerCase().includes(term) ||
      (item.location || '').toLowerCase().includes(term) ||
      (item.deviceSerial || '').toLowerCase().includes(term) ||
      (item.simNumber || '').toLowerCase().includes(term) ||
      (item.deviceType || '').toLowerCase().includes(term) ||
      (item.simType || '').toLowerCase().includes(term)
    ));
  }, [searchTerm, equipment]);

  const parseExcelDate = (value) => {
    if (!value || value === '') return null;
    if (value instanceof Date) {
      if (isNaN(value.getTime())) return null;
      return value.toISOString().split('T')[0];
    }
    if (typeof value === 'number') {
      try {
        const date = new Date(Math.round((value - 25569) * 86400 * 1000));
        if (isNaN(date.getTime())) return null;
        return date.toISOString().split('T')[0];
      } catch (e) { return null; }
    }
    let str = String(value).trim();
    if (!str) return null;
    if (str.includes(' ')) str = str.split(' ')[0];
    if (str.includes('/')) {
      const parts = str.split('/');
      if (parts.length === 3) {
        const first = parseInt(parts[0]);
        const second = parseInt(parts[1]);
        let year = parseInt(parts[2]);
        if (year < 100) year += 2000;
        let date1 = new Date(year, first - 1, second);
        if (!isNaN(date1.getTime()) && date1.getMonth() === first - 1) return date1.toISOString().split('T')[0];
        let date2 = new Date(year, second - 1, first);
        if (!isNaN(date2.getTime()) && date2.getMonth() === second - 1) return date2.toISOString().split('T')[0];
      }
    }
    if (str.includes('-')) {
      const parts = str.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]);
        const day = parseInt(parts[2]);
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
          const date = new Date(year, month - 1, day);
          if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
        }
      }
    }
    const parsedDate = new Date(str);
    if (!isNaN(parsedDate.getTime())) return parsedDate.toISOString().split('T')[0];
    return null;
  };

  const handleExcelImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportLoading(true);
    setError('');
    setSuccess('');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "", raw: false, header: 1 });

        let headerRowIndex = -1;
        let headers = [];

        for (let i = 0; i < Math.min(jsonData.length, 15); i++) {
          const row = jsonData[i];
          if (!row || row.length === 0) continue;
          const rowStr = row.join(' ').toLowerCase();
          if (rowStr.includes('اسم المعدة') || rowStr.includes('اسم المعده') || 
              rowStr.includes('سيريل') || rowStr.includes('رقم الشريحة') ||
              rowStr.includes('سيريال الجهاز')) {
            headerRowIndex = i;
            headers = row.map(cell => String(cell || '').trim());
            break;
          }
        }

        if (headerRowIndex === -1) {
          throw new Error('لم يتم العثور على صف العناوين في الملف');
        }

        const columnMapping = {};
        headers.forEach((header, idx) => {
          const headerLower = header.toLowerCase();
          if (headerLower.includes('اسم المعدة') || headerLower.includes('اسم المعده')) columnMapping.equipmentName = idx;
          else if (headerLower.includes('الموقع')) columnMapping.location = idx;
          else if (headerLower.includes('نوع الجهاز')) columnMapping.deviceType = idx;
          else if (headerLower.includes('نوع الشريحة') || headerLower.includes('نوع الشبكة')) columnMapping.simType = idx;
          else if (headerLower.includes('سيريل الجهاز') || headerLower.includes('سيريال الجهاز')) columnMapping.deviceSerial = idx;
          else if (headerLower.includes('رقم الشريحة')) columnMapping.simNumber = idx;
          else if (headerLower.includes('سيريل الشريحة') || headerLower.includes('سيريال الشريحة')) columnMapping.simSerial = idx;
          else if (headerLower.includes('تجديد الباقة')) columnMapping.packageRenewalDate = idx;
          else if (headerLower.includes('تجديد الاشتراك')) columnMapping.subscriptionRenewalDate = idx;
          else if (headerLower.includes('ملاحظات')) columnMapping.notes = idx;
        });

        let successCount = 0;
        let failedCount = 0;
        const dataRows = jsonData.slice(headerRowIndex + 1);

        for (let i = 0; i < dataRows.length; i++) {
          const row = dataRows[i];
          if (!row || row.length === 0 || row.every(cell => !cell || String(cell).trim() === '')) continue;

          try {
            const newItem = {
              equipmentName: columnMapping.equipmentName !== undefined ? String(row[columnMapping.equipmentName] || '').trim() : '',
              location: columnMapping.location !== undefined ? String(row[columnMapping.location] || '').trim() : '',
              deviceType: columnMapping.deviceType !== undefined ? String(row[columnMapping.deviceType] || '').trim() : '',
              simType: columnMapping.simType !== undefined ? String(row[columnMapping.simType] || '').trim() : '',
              deviceSerial: columnMapping.deviceSerial !== undefined ? String(row[columnMapping.deviceSerial] || '').trim() : '',
              simNumber: columnMapping.simNumber !== undefined ? String(row[columnMapping.simNumber] || '').trim() : '',
              simSerial: columnMapping.simSerial !== undefined ? String(row[columnMapping.simSerial] || '').trim() : '',
              packageRenewalDate: columnMapping.packageRenewalDate !== undefined ? parseExcelDate(row[columnMapping.packageRenewalDate]) : null,
              subscriptionRenewalDate: columnMapping.subscriptionRenewalDate !== undefined ? parseExcelDate(row[columnMapping.subscriptionRenewalDate]) : null,
              notes: columnMapping.notes !== undefined ? String(row[columnMapping.notes] || '').trim() : '',
            };

            if (!newItem.equipmentName) {
              failedCount++;
              continue;
            }

            await axios.post(`${API_URL}/api/equipment-sims`, newItem);
            successCount++;
          } catch (err) {
            failedCount++;
          }
        }

        if (successCount > 0) {
          setSuccess(`✅ تم استيراد ${successCount} سجل بنجاح${failedCount > 0 ? `، ❌ فشل ${failedCount} سجل` : ''}`);
        } else {
          setError(`❌ لم يتم استيراد أي سجل`);
        }

        await fetchAllEquipment();
      } catch (err) {
        console.error('Import error:', err);
        setError(`❌ حدث خطأ: ${err.message}`);
      } finally {
        setImportLoading(false);
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const openModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        equipmentName: item.equipmentName || '',
        location: item.location || '',
        deviceType: item.deviceType || '',
        simType: item.simType || '',
        deviceSerial: item.deviceSerial || '',
        simNumber: item.simNumber || '',
        simSerial: item.simSerial || '',
        packageRenewalDate: item.packageRenewalDate ? item.packageRenewalDate.split('T')[0] : '',
        subscriptionRenewalDate: item.subscriptionRenewalDate ? item.subscriptionRenewalDate.split('T')[0] : '',
        notes: item.notes || '',
      });
    } else {
      setEditingItem(null);
      setFormData({
        equipmentName: '', location: '', deviceType: '', simType: '',
        deviceSerial: '', simNumber: '', simSerial: '',
        packageRenewalDate: '', subscriptionRenewalDate: '', notes: ''
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await axios.put(`${API_URL}/api/equipment-sims/${editingItem._id}`, formData);
        setSuccess('تم تعديل البيانات بنجاح');
      } else {
        await axios.post(`${API_URL}/api/equipment-sims`, formData);
        setSuccess('تم إضافة الشريحة بنجاح');
      }
      setModalOpen(false);
      await fetchAllEquipment();
    } catch (err) {
      setError('حدث خطأ أثناء الحفظ');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/equipment-sims/${id}`);
      setSuccess('تم الحذف بنجاح');
      setDeleteConfirm(null);
      await fetchAllEquipment();
    } catch (err) {
      setError('فشل في الحذف');
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('⚠️ هل أنت متأكد من حذف جميع السجلات؟\nهذا الإجراء لا يمكن التراجع عنه!')) return;
    try {
      setDeleteAllConfirm(false);
      const res = await axios.delete(`${API_URL}/api/equipment-sims/all`);
      if (res.status === 200 || res.status === 204) {
        setSuccess('✅ تم حذف جميع السجلات بنجاح');
        setEquipment([]);
        setFilteredEquipment([]);
        setDuplicates({ simNumber: new Set(), simSerial: new Set() });
      } else {
        setError('حدث خطأ أثناء حذف السجلات');
      }
    } catch (err) {
      console.error(err);
      setError('فشل في حذف جميع السجلات.');
    }
  };

  const handleExportPDF = async () => {
    setPdfLoading(true);
    try {
      await exportEquipmentToPDF(filteredEquipment);
    } catch (err) {
      setError('حدث خطأ أثناء تصدير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  const uniqueLocations = new Set(equipment.map(item => item.location)).size;
  const uniqueEquipment = new Set(equipment.map(item => item.equipmentName)).size;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800;900&display=swap');
        
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        
        body { background: ${styles.bg}; font-family: 'Tajawal', sans-serif; }
        
        .equipment-root {
          min-height: 100vh;
          background: ${styles.bg};
          direction: rtl;
          padding: 20px;
        }
        
        @media (min-width: 768px) {
          .equipment-root { padding: 30px 40px; }
        }
        
        .content-card {
          background: ${styles.cardBg};
          border: 1px solid ${styles.cardBorder};
          border-radius: 24px;
          box-shadow: 0 4px 12px ${styles.shadow};
          padding: 20px;
          min-height: 85vh;
        }
        
        @media (min-width: 768px) {
          .content-card { padding: 28px 32px; }
        }
        
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 2px solid ${styles.cardBorder};
          flex-wrap: wrap;
          gap: 15px;
        }
        
        .header-left { display: flex; align-items: center; gap: 16px; }
        
        .back-btn {
          background: ${styles.secondaryBtn};
          color: white;
          border: none;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          font-size: 20px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        
        .back-btn:active { transform: scale(0.95); background: ${styles.secondaryBtnHover}; }
        
        .title {
          font-size: 1.5rem;
          font-weight: 800;
          color: ${styles.titleColor};
        }
        
        @media (min-width: 768px) {
          .title { font-size: 1.8rem; }
        }
        
        .subtitle {
          color: ${styles.subtitleColor};
          font-size: 0.8rem;
          margin-top: 4px;
        }
        
        .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        
        .btn-primary {
          background: ${styles.primaryBtn};
          color: white;
          border: none;
          padding: 8px 18px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        
        .btn-primary:active { transform: scale(0.96); background: ${styles.primaryBtnHover}; }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
        
        .btn-danger {
          background: ${styles.dangerBtn};
          color: white;
          border: none;
          padding: 8px 18px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        
        .btn-danger:active { transform: scale(0.96); background: ${styles.dangerBtnHover}; }
        
        .btn-secondary {
          background: ${styles.secondaryBtn};
          color: white;
          border: none;
          padding: 8px 18px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
        }
        
        .btn-secondary:active { transform: scale(0.96); background: ${styles.secondaryBtnHover}; }
        
        .error-message {
          background: ${styles.errorBg};
          color: ${styles.errorText};
          padding: 12px 16px;
          border-radius: 12px;
          margin-bottom: 20px;
          border-right: 4px solid ${styles.errorText};
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .success-message {
          background: ${styles.successBg};
          color: ${styles.successText};
          padding: 12px 16px;
          border-radius: 12px;
          margin-bottom: 20px;
          border-right: 4px solid ${styles.successText};
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .warning-message {
          background: ${styles.errorBg};
          color: ${styles.errorText};
          padding: 12px 16px;
          border-radius: 12px;
          margin-bottom: 20px;
          border-right: 4px solid #f59e0b;
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 14px;
          margin-bottom: 24px;
        }
        
        @media (min-width: 768px) {
          .stats-grid { gap: 20px; }
        }
        
        .stat-card {
          background: ${styles.statBg};
          border: 1px solid ${styles.statBorder};
          border-radius: 16px;
          padding: 16px;
          text-align: center;
          transition: all 0.2s ease;
        }
        
        .stat-card:active { transform: scale(0.98); }
        
        .stat-icon { font-size: 1.8rem; margin-bottom: 8px; }
        .stat-value {
          font-size: 1.8rem;
          font-weight: 900;
          color: ${styles.statValue};
          line-height: 1;
        }
        .stat-label { font-size: 0.7rem; color: ${styles.text3}; margin-top: 6px; }
        
        .search-wrapper {
          position: relative;
          margin-bottom: 20px;
        }
        
        .search-input {
          width: 100%;
          padding: 12px 16px 12px 44px;
          border: 1.5px solid ${styles.inputBorder};
          border-radius: 14px;
          font-size: 0.85rem;
          outline: none;
          transition: all 0.2s ease;
          background: ${styles.inputBg};
          color: ${styles.text};
          font-family: 'Tajawal', sans-serif;
          text-align: right;
        }
        
        .search-input:focus {
          border-color: ${styles.inputFocusBorder};
          box-shadow: 0 0 0 3px rgba(74, 124, 111, 0.1);
        }
        
        .search-input::placeholder { color: ${styles.text3}; }
        
        .search-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: ${styles.text3};
          font-size: 1rem;
        }
        
        .table-container {
          overflow-x: auto;
          border-radius: 14px;
          border: 1px solid ${styles.tableBorder};
        }
        
        table { width: 100%; border-collapse: collapse; min-width: 1000px; }
        
        th {
          background: ${styles.tableHeaderBg};
          color: ${styles.tableHeaderText};
          padding: 12px 10px;
          text-align: center;
          font-weight: 800;
          font-size: 0.75rem;
          border: 1px solid ${styles.tableHeaderBg};
          position: sticky;
          top: 0;
        }
        
        td {
          padding: 10px 8px;
          text-align: center;
          border: 1px solid ${styles.tableBorder};
          font-size: 0.75rem;
          color: ${styles.text2};
        }
        
        tr:active td { background: ${styles.tableRowHover}; }
        
        .equipment-name { font-weight: 800; color: ${styles.statValue}; }
        
        .duplicate-cell {
          background: ${styles.duplicateBg};
          color: ${styles.errorText};
          font-weight: 700;
        }
        
        .duplicate-cell::before { content: '⚠️'; margin-left: 5px; }
        
        .action-buttons { display: flex; gap: 6px; justify-content: center; }
        
        .edit-btn, .delete-btn {
          border: none;
          width: 30px;
          height: 30px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-size: 0.9rem;
        }
        
        .edit-btn {
          background: rgba(74, 124, 111, 0.1);
          color: ${styles.primaryBtn};
        }
        
        .edit-btn:active { transform: scale(0.92); background: rgba(74, 124, 111, 0.2); }
        
        .delete-btn {
          background: rgba(229, 62, 62, 0.1);
          color: ${styles.dangerBtn};
        }
        
        .delete-btn:active { transform: scale(0.92); background: rgba(229, 62, 62, 0.2); }
        
        .empty-state { text-align: center; padding: 50px 20px; color: ${styles.text3}; }
        .empty-icon { font-size: 3rem; margin-bottom: 12px; }
        
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .modal {
          background: ${styles.modalBg};
          border: 1px solid ${styles.modalBorder};
          border-radius: 24px;
          width: 100%;
          max-width: 800px;
          max-height: 90vh;
          overflow-y: auto;
          margin: 16px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
        }
        
        .modal-header {
          font-size: 1.2rem;
          font-weight: 800;
          padding: 20px 24px;
          border-bottom: 1px solid ${styles.cardBorder};
          color: ${styles.statValue};
          display: flex;
          align-items: center;
          gap: 8px;
          position: sticky;
          top: 0;
          background: ${styles.modalBg};
          z-index: 1;
        }
        
        .modal-body { padding: 24px; }
        
        .form-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }
        
        @media (min-width: 640px) {
          .form-grid { grid-template-columns: repeat(2, 1fr); }
        }
        
        .form-full { grid-column: 1 / -1; }
        
        .form-label {
          display: block;
          margin-bottom: 6px;
          font-weight: 700;
          color: ${styles.text2};
          font-size: 0.8rem;
        }
        
        .form-input, .form-select, .form-textarea {
          width: 100%;
          padding: 10px 14px;
          border: 1.5px solid ${styles.inputBorder};
          border-radius: 12px;
          font-size: 0.85rem;
          outline: none;
          transition: all 0.2s ease;
          background: ${styles.inputBg};
          color: ${styles.text};
          font-family: 'Tajawal', sans-serif;
        }
        
        .form-input:focus, .form-select:focus, .form-textarea:focus {
          border-color: ${styles.inputFocusBorder};
          box-shadow: 0 0 0 3px rgba(74, 124, 111, 0.1);
        }
        
        .form-textarea { min-height: 80px; resize: vertical; }
        
        .modal-footer {
          padding: 16px 24px;
          background: ${styles.cardBorder};
          border-top: 1px solid ${styles.cardBorder};
          display: flex;
          gap: 12px;
          justify-content: flex-end;
        }
        
        .delete-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          z-index: 300;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .delete-modal {
          background: ${styles.modalBg};
          border: 1px solid ${styles.dangerBtn};
          border-radius: 24px;
          padding: 28px 24px;
          max-width: 360px;
          text-align: center;
          margin: 16px;
        }
        
        .delete-icon { font-size: 2.5rem; margin-bottom: 12px; }
        .delete-title { font-size: 1.1rem; font-weight: 800; margin-bottom: 10px; color: ${styles.dangerBtn}; }
        .delete-message { margin-bottom: 20px; line-height: 1.5; color: ${styles.text2}; }
        .delete-location { color: ${styles.dangerBtn}; font-weight: 800; }
        .delete-actions { display: flex; gap: 12px; }
        
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${styles.cardBorder}; }
        ::-webkit-scrollbar-thumb { background: ${styles.primaryBtn}; border-radius: 4px; }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .stat-card, .content-card { animation: fadeInUp 0.3s ease both; }
        
        @media (hover: none) {
          .stat-card:hover { transform: none; }
          .btn-primary:hover { transform: none; }
        }
      `}</style>

      {pdfLoading && <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: '3px', background: styles.primaryBtn, zIndex: 9999 }} />}

      <div className="equipment-root">
        <div className="content-card">
          <div className="header">
            <div className="header-left">
              <button className="back-btn" onClick={() => navigate('/dashboard')}>←</button>
              <div>
                <div className="title">📡 شرايح المعدات</div>
                <div className="subtitle">إدارة شرايح الأجهزة والمعدات</div>
              </div>
            </div>
            <div className="header-actions">
              <button className="btn-primary" onClick={handleExportPDF} disabled={pdfLoading}>
                {pdfLoading ? '⏳ جاري التصدير...' : '📄 PDF'}
              </button>
              <label className="btn-primary" style={{ cursor: 'pointer' }}>
                {importLoading ? '⏳ جاري الاستيراد...' : '📊 إكسيل'}
                <input type="file" accept=".xlsx,.xls" onChange={handleExcelImport} style={{ display: 'none' }} />
              </label>
              <button className="btn-primary" onClick={() => openModal()}>➕ إضافة</button>
              <button className="btn-danger" onClick={() => setDeleteAllConfirm(true)}>🗑️ حذف الكل</button>
            </div>
          </div>

          {error && <div className="error-message">⚠️ {error}</div>}
          {success && <div className="success-message">✓ {success}</div>}
          
          {(duplicates.simNumber.size > 0 || duplicates.simSerial.size > 0) && (
            <div className="warning-message">⚠️ تم اكتشاف تكرار في البيانات! (رقم الشريحة أو سيريال الشريحة)</div>
          )}

          <div className="stats-grid">
            <div className="stat-card"><div className="stat-icon">📍</div><div className="stat-value">{uniqueLocations}</div><div className="stat-label">المواقع</div></div>
            <div className="stat-card"><div className="stat-icon">🔧</div><div className="stat-value">{uniqueEquipment}</div><div className="stat-label">المعدات</div></div>
            <div className="stat-card"><div className="stat-icon">📋</div><div className="stat-value">{equipment.length}</div><div className="stat-label">السجلات</div></div>
          </div>

          <div className="search-wrapper">
            <input className="search-input" type="text" placeholder="ابحث باسم المعدة أو الموقع أو رقم الشريحة..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            <span className="search-icon">🔎</span>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>اسم المعدة</th><th>الموقع</th><th>نوع الجهاز</th><th>نوع الشريحة</th>
                  <th>رقم الشريحة</th><th>سيريال الشريحة</th><th>سيريال الجهاز</th>
                  <th>تجديد الباقة</th><th>تجديد الاشتراك</th><th>الملاحظات</th><th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredEquipment.length > 0 ? (
                  filteredEquipment.map((item, idx) => (
                    <tr key={item._id}>
                      <td>{idx + 1}</td>
                      <td className="equipment-name">{item.equipmentName}</td>
                      <td>{item.location || '—'}</td>
                      <td>{item.deviceType || '—'}</td>
                      <td>{item.simType || '—'}</td>
                      <td className={duplicates.simNumber.has(item.simNumber) ? 'duplicate-cell' : ''}>{item.simNumber || '—'}</td>
                      <td className={duplicates.simSerial.has(item.simSerial) ? 'duplicate-cell' : ''}>{item.simSerial || '—'}</td>
                      <td>{item.deviceSerial || '—'}</td>
                      <td>{formatDateSafe(item.packageRenewalDate)}</td>
                      <td>{formatDateSafe(item.subscriptionRenewalDate)}</td>
                      <td>{item.notes || '—'}</td>
                      <td>
                        <div className="action-buttons">
                          <button className="edit-btn" onClick={() => openModal(item)}>✏️</button>
                          <button className="delete-btn" onClick={() => setDeleteConfirm(item)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="12"><div className="empty-state"><div className="empty-icon">📭</div><div>{searchTerm ? 'لا توجد نتائج' : 'لا توجد بيانات'}</div></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <div className="modal">
            <div className="modal-header">{editingItem ? '✏️ تعديل' : '📡 إضافة شريحة'}</div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-full"><label className="form-label">اسم المعدة *</label><input className="form-input" type="text" required placeholder="مثال: خلاطة خرسانة" value={formData.equipmentName} onChange={(e) => setFormData({ ...formData, equipmentName: e.target.value })} /></div>
                  <div><label className="form-label">الموقع</label><input className="form-input" type="text" placeholder="المصنع" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} /></div>
                  <div><label className="form-label">نوع الجهاز</label><input className="form-input" type="text" placeholder="Huawei, ZTE" value={formData.deviceType} onChange={(e) => setFormData({ ...formData, deviceType: e.target.value })} /></div>
                  <div><label className="form-label">نوع الشريحة</label><input className="form-input" type="text" placeholder="4G, 5G" value={formData.simType} onChange={(e) => setFormData({ ...formData, simType: e.target.value })} /></div>
                  <div><label className="form-label">رقم الشريحة</label><input className="form-input" type="text" placeholder="010XXXXXXXX" value={formData.simNumber} onChange={(e) => setFormData({ ...formData, simNumber: e.target.value })} /></div>
                  <div><label className="form-label">سيريال الجهاز</label><input className="form-input" type="text" placeholder="SN123456" value={formData.deviceSerial} onChange={(e) => setFormData({ ...formData, deviceSerial: e.target.value })} /></div>
                  <div><label className="form-label">سيريال الشريحة</label><input className="form-input" type="text" placeholder="8920XXXX" value={formData.simSerial} onChange={(e) => setFormData({ ...formData, simSerial: e.target.value })} /></div>
                  <div><label className="form-label">تجديد الباقة</label><input className="form-input" type="date" value={formData.packageRenewalDate} onChange={(e) => setFormData({ ...formData, packageRenewalDate: e.target.value })} /></div>
                  <div><label className="form-label">تجديد الاشتراك</label><input className="form-input" type="date" value={formData.subscriptionRenewalDate} onChange={(e) => setFormData({ ...formData, subscriptionRenewalDate: e.target.value })} /></div>
                  <div className="form-full"><label className="form-label">الملاحظات</label><textarea className="form-textarea" placeholder="ملاحظات..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} /></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>إلغاء</button>
                <button type="submit" className="btn-primary">{editingItem ? '💾 حفظ' : '➕ إضافة'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete All */}
      {deleteAllConfirm && (
        <div className="delete-overlay" onClick={(e) => { if (e.target === e.currentTarget) setDeleteAllConfirm(false); }}>
          <div className="delete-modal">
            <div className="delete-icon">⚠️</div>
            <div className="delete-title">تحذير هام</div>
            <div className="delete-message">هل أنت متأكد من حذف <strong>جميع</strong> السجلات؟<br /><span style={{ color: styles.dangerBtn, fontWeight: 'bold' }}>لا يمكن التراجع!</span></div>
            <div className="delete-actions"><button className="btn-secondary" style={{ flex: 1 }} onClick={() => setDeleteAllConfirm(false)}>إلغاء</button><button className="btn-primary" style={{ flex: 1, background: styles.dangerBtn }} onClick={handleDeleteAll}>نعم، حذف الكل</button></div>
          </div>
        </div>
      )}

      {/* Single Delete */}
      {deleteConfirm && (
        <div className="delete-overlay" onClick={(e) => { if (e.target === e.currentTarget) setDeleteConfirm(null); }}>
          <div className="delete-modal">
            <div className="delete-icon">🗑️</div>
            <div className="delete-title">تأكيد الحذف</div>
            <div className="delete-message">هل أنت متأكد من حذف شريحة<br /><span className="delete-location">{deleteConfirm.equipmentName}</span>؟</div>
            <div className="delete-actions"><button className="btn-secondary" style={{ flex: 1 }} onClick={() => setDeleteConfirm(null)}>إلغاء</button><button className="btn-primary" style={{ flex: 1, background: styles.dangerBtn }} onClick={() => handleDelete(deleteConfirm._id)}>تأكيد</button></div>
          </div>
        </div>
      )}
    </>
  );
}
