// src/CameraData.js
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://192.168.127.141:5000';
const switchPortsOptions = ['8', '16', '24'];

const formatDateForPDF = (dateString) => {
  if (!dateString) return '—';
  try {
    const cleanDate = dateString.split('T')[0].trim();
    const [year, month, day] = cleanDate.split('-').map(Number);
    if (year && month && day) {
      return `${day}-${month}-${year}`;
    }
  } catch (e) {
    console.warn('خطأ في تنسيق التاريخ:', dateString);
  }
  return '—';
};

async function exportCamerasToPDF(filteredCameras) {
  if (filteredCameras.length === 0) {
    alert('لا توجد بيانات لتصديرها');
    return;
  }
  try {
    const currentDate = new Date().toLocaleDateString('ar-EG');

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      top: 0;
      left: -99999px;
      width: 1500px;
      background: white;
      direction: rtl;
      overflow: visible;
    `;

    const container = document.createElement('div');
    container.style.cssText = `
      width: 1500px;
      background: white;
      padding: 40px;
      direction: rtl;
    `;

    let tableHTML = `
      <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #4A7C6F;">
        <h1 style="color: #1A1D23; margin: 0; font-size: 28px;">📹 تقرير بيانات الكاميرات</h1>
        <p style="color: #4A5568; margin-top: 8px;">شركة النيل للخرسانة الجاهزة - NileMix</p>
        <p style="color: #9AA5B4; font-size: 12px;">تاريخ التقرير: ${currentDate}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 9px;">
        <thead>
          <tr style="background: #4A7C6F; color: white;">
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">#</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">الموقع</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">إجمالي الكاميرات</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">mm</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">4m</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">5m</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">6m</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">استبريزر</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">USB</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">انفرتر</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">نوع الروتر</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">نوع الشاشة</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">السويتش فولت</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">السويتش مخرج</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">رقم الشريحة</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">سيريال الشريحة</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">تاريخ التجديد</th>
            <th style="padding: 10px; border: 1px solid #6B9E90; color: white; font-weight: bold;">الملاحظات</th>
           </>
        </thead>
        <tbody>
    `;

    filteredCameras.forEach((cam, index) => {
      tableHTML += `
        <tr style="border-bottom: 1px solid #E8ECF0;">
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${index + 1}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: bold;">${cam.location || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.numCameras || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.cameraType_mm || '0'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.cameraType_4m || '0'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.cameraType_5m || '0'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.cameraType_6m || '0'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.stabilizer || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.usb || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.inverter || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.routerType || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.screenType || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.switchVoltage || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.switchPorts || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.simNumber || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.simSerial || '-'}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${formatDateForPDF(cam.renewalDate)}</td>
          <td style="padding: 10px; text-align: center; border: 1px solid #D4DAE4; color: #1A1D23; font-weight: normal;">${cam.notes || '-'}</td>
        </tr>
      `;
    });

    tableHTML += `
        </tbody>
      </table>
      <div style="margin-top: 30px; padding-top: 15px; border-top: 2px solid #E8ECF0; text-align: center; color: #9AA5B4; font-size: 10px;">
        <p>نظام إدارة الكاميرات - شركة النيل للخرسانة الجاهزة</p>
        <p>تم الإنشاء بواسطة NileMix Management System</p>
      </div>
    `;

    container.innerHTML = tableHTML;
    wrapper.appendChild(container);
    document.body.appendChild(wrapper);

    await new Promise(resolve => setTimeout(resolve, 500));

    const canvas = await html2canvas(container, {
      scale: 2.5,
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
      format: 'a4',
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

    pdf.save(`NileMix_تقرير_الكاميرات_${new Date().toISOString().slice(0, 10)}.pdf`);
    alert('✅ تم تصدير PDF بنجاح');
  } catch (err) {
    console.error('PDF export error:', err);
    alert('❌ حدث خطأ أثناء تصدير PDF: ' + err.message);
  }
}

export default function CameraData() {
  const [cameras, setCameras] = useState([]);
  const [filteredCameras, setFilteredCameras] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    location: '',
    numCameras: '',
    cameraType_mm: '',
    cameraType_4m: '',
    cameraType_5m: '',
    cameraType_6m: '',
    stabilizer: '',
    usb: '',
    inverter: '',
    routerType: '',
    screenType: '',
    switchVoltage: '',
    switchPorts: '',
    simNumber: '',
    simSerial: '',
    renewalDate: '',
    notes: '',
  });

  const calculateTotalFromValues = (mm, m4, m5, m6) => {
    const numMm = parseInt(mm) || 0;
    const num4m = parseInt(m4) || 0;
    const num5m = parseInt(m5) || 0;
    const num6m = parseInt(m6) || 0;
    return numMm + num4m + num5m + num6m;
  };

  const handleCameraTypeChange = (field, value) => {
    setFormData(prev => {
      const newMm = field === 'cameraType_mm' ? value : prev.cameraType_mm;
      const new4m = field === 'cameraType_4m' ? value : prev.cameraType_4m;
      const new5m = field === 'cameraType_5m' ? value : prev.cameraType_5m;
      const new6m = field === 'cameraType_6m' ? value : prev.cameraType_6m;
      const total = calculateTotalFromValues(newMm, new4m, new5m, new6m);
      return {
        ...prev,
        [field]: value,
        numCameras: total.toString()
      };
    });
  };

  const getCurrentTotal = () => {
    const mm = parseInt(formData.cameraType_mm) || 0;
    const m4 = parseInt(formData.cameraType_4m) || 0;
    const m5 = parseInt(formData.cameraType_5m) || 0;
    const m6 = parseInt(formData.cameraType_6m) || 0;
    return mm + m4 + m5 + m6;
  };

  const fetchAllCameras = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/cameras`);
      const data = Array.isArray(res.data) ? res.data : [];
      setCameras(data);
      setFilteredCameras(data);
    } catch (err) {
      console.error('خطأ في جلب البيانات:', err);
      setError('فشل في جلب بيانات الكاميرات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllCameras();
  }, []);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredCameras(cameras);
      return;
    }
    const term = searchTerm.toLowerCase().trim();
    setFilteredCameras(cameras.filter((cam) =>
      (cam.location || '').toLowerCase().includes(term) ||
      (cam.simNumber || '').toLowerCase().includes(term) ||
      (cam.routerType || '').toLowerCase().includes(term) ||
      (cam.notes || '').toLowerCase().includes(term)
    ));
  }, [searchTerm, cameras]);

  const openModal = (camera = null) => {
    setError('');
    setSuccess('');
    if (camera) {
      setEditingCamera(camera);
      setFormData({
        location: camera.location || '',
        numCameras: camera.numCameras || '',
        cameraType_mm: camera.cameraType_mm || '',
        cameraType_4m: camera.cameraType_4m || '',
        cameraType_5m: camera.cameraType_5m || '',
        cameraType_6m: camera.cameraType_6m || '',
        stabilizer: camera.stabilizer || '',
        usb: camera.usb || '',
        inverter: camera.inverter || '',
        routerType: camera.routerType || '',
        screenType: camera.screenType || '',
        switchVoltage: camera.switchVoltage || '',
        switchPorts: camera.switchPorts || '',
        simNumber: camera.simNumber || '',
        simSerial: camera.simSerial || '',
        renewalDate: camera.renewalDate ? camera.renewalDate.split('T')[0] : '',
        notes: camera.notes || '',
      });
    } else {
      setEditingCamera(null);
      setFormData({
        location: '', numCameras: '', cameraType_mm: '', cameraType_4m: '', cameraType_5m: '', cameraType_6m: '',
        stabilizer: '', usb: '', inverter: '',
        routerType: '', screenType: '', switchVoltage: '', switchPorts: '',
        simNumber: '', simSerial: '', renewalDate: '', notes: ''
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const totalCameras = getCurrentTotal();

    const dataToSave = {
      location: formData.location.trim(),
      cameraType_mm: parseInt(formData.cameraType_mm) || 0,
      cameraType_4m: parseInt(formData.cameraType_4m) || 0,
      cameraType_5m: parseInt(formData.cameraType_5m) || 0,
      cameraType_6m: parseInt(formData.cameraType_6m) || 0,
      numCameras: totalCameras,
      stabilizer: formData.stabilizer.trim(),
      usb: formData.usb.trim(),
      inverter: formData.inverter.trim(),
      routerType: formData.routerType.trim(),
      screenType: formData.screenType.trim(),
      switchVoltage: formData.switchVoltage.trim(),
      switchPorts: formData.switchPorts.trim(),
      simNumber: formData.simNumber.trim(),
      simSerial: formData.simSerial.trim(),
      renewalDate: formData.renewalDate || null,
      notes: formData.notes.trim(),
    };

    if (!dataToSave.location) {
      setError('الموقع مطلوب');
      return;
    }
    if (!dataToSave.simNumber) {
      setError('رقم الشريحة مطلوب');
      return;
    }

    try {
      if (editingCamera) {
        await axios.put(`${API_BASE_URL}/api/cameras/${editingCamera._id}`, dataToSave);
        setSuccess('✅ تم تعديل بيانات الكاميرا بنجاح');
      } else {
        await axios.post(`${API_BASE_URL}/api/cameras`, dataToSave);
        setSuccess('✅ تم إضافة الكاميرا الجديدة بنجاح');
      }
      setModalOpen(false);
      setEditingCamera(null);
      await fetchAllCameras();
    } catch (err) {
      console.error('❌ خطأ أثناء الحفظ:', err);
      const errorMsg = err.response?.data?.message || err.message || 'حدث خطأ غير متوقع أثناء الحفظ';
      setError(`❌ ${errorMsg}`);
    }
  };

  const handleDelete = async (id) => {
    if (!id) {
      setError('معرف الكاميرا غير صحيح');
      setDeleteConfirm(null);
      return;
    }
    try {
      await axios.delete(`${API_BASE_URL}/api/cameras/${id}`);
      setSuccess('✅ تم حذف البيانات بنجاح');
      setDeleteConfirm(null);
      await fetchAllCameras();
    } catch (err) {
      console.error('❌ خطأ أثناء الحذف:', err);
      const errorMsg = err.response?.data?.message || 'فشل في حذف البيانات';
      setError(`❌ ${errorMsg}`);
      setDeleteConfirm(null);
    }
  };

  const handleExportPDF = async () => {
    setPdfLoading(true);
    try {
      await exportCamerasToPDF(filteredCameras);
    } catch (err) {
      console.error('PDF error:', err);
      setError('حدث خطأ أثناء تصدير PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  const totalCameras = cameras.reduce((s, c) => s + (parseInt(c.numCameras) || 0), 0);
  const uniqueLocations = new Set(cameras.map(c => c.location)).size;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800;900&display=swap');

        *, *::before, *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        :root {
          --bg: #F7F8FA;
          --surface: #FFFFFF;
          --surface2: #F0F2F5;
          --border: #E8ECF0;
          --border2: #D4DAE4;
          --text1: #1A1D23;
          --text2: #4A5568;
          --text3: #9AA5B4;
          --accent: #4A7C6F;
          --accent2: #6B9E90;
          --accent-bg: #EDF4F2;
          --danger: #C0392B;
          --danger-bg: #FDF3F2;
          --success: #276749;
          --success-bg: #EDF7F2;
          --radius-sm: 10px;
          --radius-md: 16px;
          --radius-lg: 22px;
          --shadow-sm: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
          --shadow-md: 0 4px 16px rgba(0,0,0,0.07), 0 1px 4px rgba(0,0,0,0.04);
          --font: 'Tajawal', sans-serif;
          --transition: 0.18s ease;
        }

        body {
          background: var(--bg);
          font-family: var(--font);
          direction: rtl;
        }

        .camera-root {
          min-height: 100vh;
          background: var(--bg);
          font-family: var(--font);
          direction: rtl;
          padding: 0;
        }

        /* ─── TOP BAR ───────────────────────────── */
        .cd-topbar {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(247,248,250,0.88);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-bottom: 1px solid var(--border);
          padding: 12px 20px;
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .cd-back-btn {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          border: 1.5px solid var(--border2);
          background: var(--surface);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background var(--transition), transform var(--transition);
          box-shadow: var(--shadow-sm);
        }

        .cd-back-btn:active {
          transform: scale(0.93);
          background: var(--surface2);
        }

        .cd-back-icon {
          width: 18px;
          height: 18px;
          stroke: var(--text2);
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .cd-topbar-titles {
          flex: 1;
          min-width: 0;
        }

        .cd-page-title {
          font-size: 1.05rem;
          font-weight: 800;
          color: var(--text1);
          letter-spacing: 0.01em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cd-page-sub {
          font-size: 0.72rem;
          color: var(--text3);
          margin-top: 1px;
          font-weight: 400;
        }

        .cd-count-chip {
          background: var(--accent-bg);
          color: var(--accent);
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 12px;
          border-radius: 20px;
          flex-shrink: 0;
          border: 1px solid rgba(74,124,111,0.2);
        }

        /* ─── BODY SCROLL ───────────────────────── */
        .cd-body {
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-width: 1600px;
          margin: 0 auto;
          padding-bottom: 32px;
        }

        /* ─── SECTION CARD ──────────────────────── */
        .cd-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow: hidden;
          box-shadow: var(--shadow-sm);
          transition: box-shadow var(--transition);
        }

        .cd-card-header {
          padding: 16px 18px 12px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .cd-card-title-row {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .cd-card-icon {
          width: 34px;
          height: 34px;
          border-radius: var(--radius-sm);
          background: var(--accent-bg);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .cd-card-icon svg {
          width: 17px;
          height: 17px;
          stroke: var(--accent);
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .cd-card-title {
          font-size: 0.9rem;
          font-weight: 800;
          color: var(--text1);
        }

        .cd-card-body {
          padding: 16px 18px;
        }

        /* ─── STATS GRID ────────────────────────── */
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 14px;
          margin-bottom: 0;
        }

        .stat-card {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 16px;
          text-align: center;
          transition: all var(--transition);
        }

        .stat-card:active {
          transform: scale(0.98);
        }

        .stat-icon {
          font-size: 1.6rem;
          margin-bottom: 6px;
        }

        .stat-value {
          font-size: 1.6rem;
          font-weight: 800;
          color: var(--accent);
          line-height: 1.2;
        }

        .stat-label {
          font-size: 0.7rem;
          color: var(--text3);
          margin-top: 6px;
          font-weight: 500;
        }

        /* ─── SEARCH BAR ────────────────────────── */
        .cd-search-wrap {
          position: relative;
          flex: 1;
        }

        .cd-search {
          width: 100%;
          padding: 11px 14px 11px 40px;
          border: 1.5px solid var(--border);
          border-radius: var(--radius-md);
          background: var(--surface2);
          font-family: var(--font);
          font-size: 0.83rem;
          color: var(--text1);
          outline: none;
          transition: border-color var(--transition), background var(--transition);
          text-align: right;
        }

        .cd-search:focus {
          border-color: var(--accent2);
          background: var(--surface);
        }

        .cd-search::placeholder { color: var(--text3); }

        .cd-search-icon {
          position: absolute;
          left: 13px;
          top: 50%;
          transform: translateY(-50%);
        }

        .cd-search-icon svg {
          width: 15px;
          height: 15px;
          stroke: var(--text3);
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* ─── ACTION ROW ────────────────────────── */
        .cd-action-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .cd-add-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 16px;
          border: 1.5px solid rgba(74,124,111,0.3);
          border-radius: var(--radius-md);
          background: var(--accent-bg);
          color: var(--accent);
          font-family: var(--font);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background var(--transition), transform var(--transition);
        }

        .cd-add-btn:active { transform: scale(0.97); background: #dceee9; }

        .cd-add-btn svg {
          width: 14px;
          height: 14px;
          stroke: currentColor;
          fill: none;
          stroke-width: 2.5;
          stroke-linecap: round;
        }

        .cd-pdf-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 16px;
          border: 1.5px solid rgba(74,124,111,0.3);
          border-radius: var(--radius-md);
          background: var(--accent-bg);
          color: var(--accent);
          font-family: var(--font);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: background var(--transition), transform var(--transition);
        }

        .cd-pdf-btn:active:not(:disabled) { transform: scale(0.97); }
        .cd-pdf-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .cd-pdf-btn svg {
          width: 14px;
          height: 14px;
          stroke: currentColor;
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
        }

        /* ─── TABLE ─────────────────────────────── */
        .cd-table-wrap {
          overflow-x: auto;
          overflow-y: auto;
          max-height: 550px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border);
        }

        .cd-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 1300px;
        }

        .cd-table thead th {
          background: var(--surface2);
          color: var(--text2);
          padding: 12px 10px;
          font-size: 0.73rem;
          font-weight: 700;
          text-align: center;
          position: sticky;
          top: 0;
          border-bottom: 1px solid var(--border);
          letter-spacing: 0.03em;
          z-index: 1;
        }

        .cd-table tbody td {
          padding: 10px 8px;
          font-size: 0.77rem;
          color: var(--text2);
          text-align: center;
          border-bottom: 1px solid var(--border);
          transition: background var(--transition);
        }

        .cd-table tbody tr:last-child td { border-bottom: none; }
        .cd-table tbody tr:hover td { background: var(--surface2); }

        .location-cell {
          font-weight: 800;
          color: var(--accent);
        }

        .cameras-count {
          font-weight: 700;
          color: var(--accent);
          background: var(--accent-bg);
          padding: 3px 8px;
          border-radius: 12px;
          display: inline-block;
        }

        .router-badge {
          background: var(--accent-bg);
          color: var(--accent);
          padding: 3px 8px;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 700;
          display: inline-block;
        }

        .action-buttons {
          display: flex;
          gap: 6px;
          justify-content: center;
        }

        .edit-btn, .delete-btn {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          transition: all var(--transition);
          font-size: 0.85rem;
        }

        .edit-btn {
          background: var(--accent-bg);
          color: var(--accent);
        }

        .edit-btn:hover { transform: scale(1.05); background: #dceee9; }

        .delete-btn {
          background: var(--danger-bg);
          color: var(--danger);
        }

        .delete-btn:hover { transform: scale(1.05); background: #fde5e2; }

        /* ─── ALERTS ────────────────────────────── */
        .cd-alert {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 13px 16px;
          border-radius: var(--radius-md);
          font-size: 0.82rem;
          font-weight: 500;
          line-height: 1.6;
          white-space: pre-line;
        }

        .cd-alert.error {
          background: var(--danger-bg);
          color: var(--danger);
          border: 1px solid rgba(192,57,43,0.18);
        }

        .cd-alert.success {
          background: var(--success-bg);
          color: var(--success);
          border: 1px solid rgba(39,103,73,0.18);
        }

        .cd-alert svg {
          width: 16px;
          height: 16px;
          flex-shrink: 0;
          margin-top: 1px;
          fill: none;
          stroke: currentColor;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* ─── EMPTY STATE ───────────────────────── */
        .cd-empty {
          padding: 44px 20px;
          text-align: center;
        }

        .cd-empty-icon {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          background: var(--surface2);
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 14px;
        }

        .cd-empty-icon svg {
          width: 24px;
          height: 24px;
          stroke: var(--text3);
          fill: none;
          stroke-width: 1.5;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .cd-empty h4 {
          font-size: 0.88rem;
          font-weight: 700;
          color: var(--text2);
          margin-bottom: 5px;
        }

        .cd-empty p {
          font-size: 0.75rem;
          color: var(--text3);
          line-height: 1.6;
        }

        /* ─── LOADING SKELETON ──────────────────── */
        .cd-loading {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 16px;
        }

        .cd-skeleton {
          height: 42px;
          border-radius: var(--radius-sm);
          background: linear-gradient(90deg, var(--surface2) 25%, var(--border) 50%, var(--surface2) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.4s infinite;
        }

        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* ─── MODAL ─────────────────────────────── */
        .cd-overlay {
          position: fixed;
          inset: 0;
          background: rgba(26, 29, 35, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          z-index: 500;
          padding: 0;
          animation: fadeIn 0.18s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        .cd-modal {
          background: var(--surface);
          width: 100%;
          max-width: 1100px;
          border-radius: 24px 24px 0 0;
          padding: 10px 22px 32px;
          max-height: 90vh;
          overflow-y: auto;
          animation: slideUp 0.22s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(30px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }

        .cd-modal-handle {
          width: 38px;
          height: 4px;
          border-radius: 4px;
          background: var(--border2);
          margin: 10px auto 20px;
        }

        .cd-modal-title {
          font-size: 1rem;
          font-weight: 800;
          color: var(--text1);
          margin-bottom: 20px;
          text-align: center;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .form-full {
          grid-column: 1 / -1;
        }

        .cd-field {
          margin-bottom: 0;
        }

        .cd-label {
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--text2);
          margin-bottom: 7px;
          display: block;
          letter-spacing: 0.03em;
        }

        .cd-input, .cd-select, .cd-textarea {
          width: 100%;
          padding: 12px 14px;
          border: 1.5px solid var(--border);
          border-radius: var(--radius-md);
          background: var(--surface2);
          font-family: var(--font);
          font-size: 0.85rem;
          color: var(--text1);
          outline: none;
          transition: border-color var(--transition), background var(--transition);
          text-align: right;
        }

        .cd-input:focus, .cd-select:focus, .cd-textarea:focus {
          border-color: var(--accent2);
          background: var(--surface);
        }

        .cd-input:disabled {
          background: var(--surface2);
          color: var(--text3);
        }

        .cd-textarea {
          min-height: 80px;
          resize: vertical;
        }

        .cd-modal-btns {
          display: flex;
          gap: 10px;
          margin-top: 22px;
        }

        .cd-modal-btns button {
          flex: 1;
          padding: 14px;
          border: none;
          border-radius: var(--radius-md);
          font-family: var(--font);
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
          transition: opacity var(--transition), transform var(--transition);
        }

        .cd-modal-btns button:active { transform: scale(0.98); }
        .cd-modal-btns button:disabled { opacity: 0.5; cursor: not-allowed; }

        .cd-btn-cancel {
          background: var(--surface2);
          color: var(--text2);
          border: 1.5px solid var(--border) !important;
        }

        .cd-btn-confirm {
          background: var(--accent);
          color: white;
        }

        /* ─── DELETE MODAL ──────────────────────── */
        .delete-overlay {
          position: fixed;
          inset: 0;
          background: rgba(26, 29, 35, 0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 600;
        }

        .delete-modal {
          background: var(--surface);
          border-radius: var(--radius-lg);
          padding: 28px 24px;
          max-width: 360px;
          text-align: center;
          animation: slideUp 0.22s ease;
        }

        .delete-icon {
          font-size: 2.5rem;
          margin-bottom: 12px;
        }

        .delete-title {
          font-size: 1.1rem;
          font-weight: 800;
          margin-bottom: 10px;
          color: var(--danger);
        }

        .delete-message {
          margin-bottom: 22px;
          line-height: 1.6;
          color: var(--text2);
          font-size: 0.85rem;
        }

        .delete-location {
          color: var(--danger);
          font-weight: 800;
        }

        .delete-actions {
          display: flex;
          gap: 12px;
        }

        .delete-actions button {
          flex: 1;
          padding: 12px;
          border-radius: var(--radius-md);
          font-weight: 700;
          cursor: pointer;
          transition: transform var(--transition);
        }

        .delete-actions button:active { transform: scale(0.98); }

        /* ─── DIVIDER ───────────────────────────── */
        .cd-divider {
          height: 1px;
          background: var(--border);
          margin: 4px 0 14px;
        }

        /* ─── BADGE COUNT ───────────────────────── */
        .cd-badge {
          font-size: 0.72rem;
          font-weight: 700;
          background: var(--surface2);
          color: var(--text3);
          padding: 2px 9px;
          border-radius: 12px;
          border: 1px solid var(--border);
        }

        /* ─── SCROLLBAR ─────────────────────────── */
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: var(--text3); }

        /* ─── RESPONSIVE ────────────────────────── */
        @media (min-width: 600px) {
          .cd-body { padding: 20px; gap: 16px; }
          .cd-topbar { padding: 14px 24px; }
          .cd-modal { border-radius: 20px; margin-bottom: 20px; }
          .cd-overlay { align-items: center; padding: 20px; }
          .stats-grid { gap: 18px; }
          .stat-value { font-size: 1.8rem; }
        }

        @media (min-width: 900px) {
          .cd-body { padding: 24px; }
          .cd-topbar { padding: 14px 32px; }
          .cd-table thead th { font-size: 0.75rem; padding: 12px 12px; }
          .cd-table tbody td { font-size: 0.8rem; padding: 11px 10px; }
        }
      `}</style>

      <div className="camera-root">

        {/* ── TOP BAR ── */}
        <div className="cd-topbar">
          <button className="cd-back-btn" onClick={() => navigate('/dashboard')}>
            <svg className="cd-back-icon" viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="cd-topbar-titles">
            <div className="cd-page-title">📹 بيانات الكاميرات</div>
            <div className="cd-page-sub">إدارة • بحث • تصدير بيانات الكاميرات</div>
          </div>
          {!loading && (
            <div className="cd-count-chip">{cameras.length} موقع</div>
          )}
        </div>

        {/* ── BODY ── */}
        <div className="cd-body">

          {error && (
            <div className="cd-alert error">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="cd-alert success">
              <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
              <span>{success}</span>
            </div>
          )}

          {/* ── STATS CARDS ── */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📍</div>
              <div className="stat-value">{uniqueLocations}</div>
              <div className="stat-label">إجمالي المواقع</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📹</div>
              <div className="stat-value">{totalCameras}</div>
              <div className="stat-label">إجمالي الكاميرات</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🔢</div>
              <div className="stat-value">{cameras.length}</div>
              <div className="stat-label">إجمالي السجلات</div>
            </div>
          </div>

          {/* ── MAIN CARD ── */}
          <div className="cd-card">
            <div className="cd-card-header">
              <div className="cd-card-title-row">
                <div className="cd-card-icon">
                  <svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><line x1="16" y1="21" x2="16" y2="23"/><line x1="8" y1="21" x2="8" y2="23"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
                </div>
                <span className="cd-card-title">قائمة الكاميرات</span>
              </div>
            </div>

            <div className="cd-card-body">
              <div className="cd-action-row">
                <button className="cd-add-btn" onClick={() => openModal()}>
                  <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  إضافة كاميرا
                </button>

                <button className="cd-pdf-btn" onClick={handleExportPDF} disabled={pdfLoading}>
                  <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                  {pdfLoading ? 'جاري التصدير...' : 'تصدير PDF'}
                </button>

                <div className="cd-search-wrap" style={{ flex: 1, minWidth: 140 }}>
                  <input
                    type="text"
                    className="cd-search"
                    placeholder="ابحث بالموقع أو رقم الشريحة أو نوع الروتر..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <div className="cd-search-icon">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  </div>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="cd-loading">
                {[1,2,3,4,5].map(i => <div key={i} className="cd-skeleton" style={{ animationDelay: `${i * 0.07}s` }} />)}
              </div>
            ) : (
              <div style={{ padding: '0 0 4px' }}>
                <div className="cd-table-wrap">
                  <table className="cd-table">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>الموقع</th>
                        <th>إجمالي</th>
                        <th>mm</th>
                        <th>4m</th>
                        <th>5m</th>
                        <th>6m</th>
                        <th>استبريزر</th>
                        <th>USB</th>
                        <th>انفرتر</th>
                        <th>نوع الروتر</th>
                        <th>نوع الشاشة</th>
                        <th>السويتش فولت</th>
                        <th>السويتش مخرج</th>
                        <th>رقم الشريحة</th>
                        <th>سيريال الشريحة</th>
                        <th>تاريخ التجديد</th>
                        <th>الملاحظات</th>
                        <th style={{ width: 70 }}>إجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCameras.length > 0 ? (
                        filteredCameras.map((cam, idx) => (
                          <tr key={cam._id}>
                            <td style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>{idx + 1}</td>
                            <td className="location-cell">{cam.location}</td>
                            <td><span className="cameras-count">{cam.numCameras}</span></td>
                            <td>{cam.cameraType_mm || '0'}</td>
                            <td>{cam.cameraType_4m || '0'}</td>
                            <td>{cam.cameraType_5m || '0'}</td>
                            <td>{cam.cameraType_6m || '0'}</td>
                            <td>{cam.stabilizer || '—'}</td>
                            <td>{cam.usb || '—'}</td>
                            <td>{cam.inverter || '—'}</td>
                            <td>{cam.routerType ? <span className="router-badge">{cam.routerType}</span> : '—'}</td>
                            <td>{cam.screenType || '—'}</td>
                            <td>{cam.switchVoltage || '—'}</td>
                            <td>{cam.switchPorts || '—'}</td>
                            <td>{cam.simNumber || '—'}</td>
                            <td>{cam.simSerial || '—'}</td>
                            <td>{formatDateForPDF(cam.renewalDate)}</td>
                            <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={cam.notes}>{cam.notes || '—'}</td>
                            <td>
                              <div className="action-buttons">
                                <button className="edit-btn" onClick={() => openModal(cam)} title="تعديل">✏️</button>
                                <button className="delete-btn" onClick={() => setDeleteConfirm(cam)} title="حذف">🗑️</button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="19">
                            <div className="cd-empty">
                              <div className="cd-empty-icon">
                                <svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><line x1="16" y1="21" x2="16" y2="23"/><line x1="8" y1="21" x2="8" y2="23"/><line x1="12" y1="21" x2="12" y2="23"/></svg>
                              </div>
                              <h4>{searchTerm ? 'لا توجد نتائج' : 'لا توجد كاميرات'}</h4>
                              <p>{searchTerm ? 'جرّب كلمة بحث مختلفة' : 'أضف كاميرا جديدة بالضغط على زر إضافة كاميرا'}</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── ADD/EDIT MODAL ── */}
      {modalOpen && (
        <div
          className="cd-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) { setModalOpen(false); setError(''); } }}
        >
          <div className="cd-modal">
            <div className="cd-modal-handle" />
            <div className="cd-modal-title">
              {editingCamera ? '✏️ تعديل بيانات الكاميرا' : '📹 إضافة كاميرا جديدة'}
            </div>

            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="cd-field">
                  <label className="cd-label">الموقع *</label>
                  <input className="cd-input" type="text" required placeholder="مثال: مبنى A - الطابق 3"
                    value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">كاميرات نوع mm</label>
                  <input className="cd-input" type="number" min="0" placeholder="عدد كاميرات mm"
                    value={formData.cameraType_mm} onChange={(e) => handleCameraTypeChange('cameraType_mm', e.target.value)} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">كاميرات نوع 4m</label>
                  <input className="cd-input" type="number" min="0" placeholder="عدد كاميرات 4m"
                    value={formData.cameraType_4m} onChange={(e) => handleCameraTypeChange('cameraType_4m', e.target.value)} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">كاميرات نوع 5m</label>
                  <input className="cd-input" type="number" min="0" placeholder="عدد كاميرات 5m"
                    value={formData.cameraType_5m} onChange={(e) => handleCameraTypeChange('cameraType_5m', e.target.value)} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">كاميرات نوع 6m</label>
                  <input className="cd-input" type="number" min="0" placeholder="عدد كاميرات 6m"
                    value={formData.cameraType_6m} onChange={(e) => handleCameraTypeChange('cameraType_6m', e.target.value)} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">إجمالي الكاميرات</label>
                  <input className="cd-input" type="number" disabled value={getCurrentTotal()} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">استبريزر</label>
                  <input className="cd-input" type="text" placeholder="مثال: 1000VA"
                    value={formData.stabilizer} onChange={(e) => setFormData({ ...formData, stabilizer: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">USB</label>
                  <input className="cd-input" type="text" placeholder="مثال: 4 منافذ"
                    value={formData.usb} onChange={(e) => setFormData({ ...formData, usb: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">انفرتر</label>
                  <input className="cd-input" type="text" placeholder="مثال: 2000W"
                    value={formData.inverter} onChange={(e) => setFormData({ ...formData, inverter: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">نوع الروتر</label>
                  <input className="cd-input" type="text" placeholder="مثال: Huawei B315"
                    value={formData.routerType} onChange={(e) => setFormData({ ...formData, routerType: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">نوع الشاشة</label>
                  <input className="cd-input" type="text" placeholder="مثال: 32 بوصة"
                    value={formData.screenType} onChange={(e) => setFormData({ ...formData, screenType: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">السويتش كام فولت</label>
                  <input className="cd-input" type="text" placeholder="مثال: 12V"
                    value={formData.switchVoltage} onChange={(e) => setFormData({ ...formData, switchVoltage: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">السويتش كام مخرج</label>
                  <select className="cd-select" value={formData.switchPorts} onChange={(e) => setFormData({ ...formData, switchPorts: e.target.value })}>
                    <option value="">-- اختر --</option>
                    {switchPortsOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                <div className="cd-field">
                  <label className="cd-label">رقم الشريحة *</label>
                  <input className="cd-input" type="text" required placeholder="مثال: 010XXXXXXXX"
                    value={formData.simNumber} onChange={(e) => setFormData({ ...formData, simNumber: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">سيريال الشريحة</label>
                  <input className="cd-input" type="text" placeholder="مثال: 8920..."
                    value={formData.simSerial} onChange={(e) => setFormData({ ...formData, simSerial: e.target.value })} />
                </div>

                <div className="cd-field">
                  <label className="cd-label">تاريخ تجديد الباقة</label>
                  <input className="cd-input" type="date" value={formData.renewalDate}
                    onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })} />
                </div>

                <div className="form-full">
                  <label className="cd-label">الملاحظات</label>
                  <textarea className="cd-textarea" placeholder="أي ملاحظات إضافية..."
                    value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              </div>

              <div className="cd-modal-btns">
                <button type="button" className="cd-btn-cancel" onClick={() => { setModalOpen(false); setError(''); }}>
                  إلغاء
                </button>
                <button type="submit" className="cd-btn-confirm">
                  {editingCamera ? '💾 حفظ التعديلات' : '➕ إضافة الكاميرا'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRM MODAL ── */}
      {deleteConfirm && (
        <div className="delete-overlay" onClick={(e) => { if (e.target === e.currentTarget) setDeleteConfirm(null); }}>
          <div className="delete-modal">
            <div className="delete-icon">🗑️</div>
            <div className="delete-title">تأكيد الحذف</div>
            <div className="delete-message">
              هل أنت متأكد من حذف بيانات كاميرا
              <span className="delete-location"> {deleteConfirm.location}</span>؟
            </div>
            <div className="delete-actions">
              <button className="cd-btn-cancel" onClick={() => setDeleteConfirm(null)}>إلغاء</button>
              <button className="cd-btn-confirm" style={{ background: 'var(--danger)' }} onClick={() => handleDelete(deleteConfirm._id)}>تأكيد الحذف</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
