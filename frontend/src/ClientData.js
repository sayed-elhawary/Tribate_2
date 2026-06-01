// src/ClientData.js
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as XLSX from 'xlsx';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://192.168.127.141:5000';

export default function ClientData() {
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmployeeCode, setNewEmployeeCode] = useState('');
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [adding, setAdding] = useState(false);

  const navigate = useNavigate();

  const fetchAllEmployees = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/api/client-data/employees`);
      setAllEmployees(res.data);
      setFilteredEmployees(res.data);
    } catch (err) {
      console.error(err);
      setError('فشل في جلب بيانات الموظفين');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEmployees();
  }, []);

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    setError('');
    setSuccess('');
    setPreviewData([]);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, {
          type: 'binary',
          codepage: 65001
        });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          blankrows: false,
          defval: "",
          raw: false
        });
        const processed = [];
        let headers = [];
        if (jsonData.length > 0) {
          headers = jsonData[0].map(cell => String(cell || '').trim());
        }
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length === 0) continue;
          const cleaned = row.map(cell => {
            if (cell === null || cell === undefined) return '';
            return String(cell).trim();
          });
          if (cleaned.every(cell => cell === '')) continue;
          let employeeCode = cleaned[1] || '';
          let employeeName = cleaned[2] || '';
          if (!employeeCode && !employeeName) {
            for (let cell of cleaned) {
              if (/^\d+$/.test(cell) && cell.length >= 1 && cell.length <= 15) {
                if (!employeeCode) employeeCode = cell;
              } else if (cell.length > 2 && /[\u0600-\u06FF]/.test(cell)) {
                if (!employeeName) employeeName = cell;
              }
            }
          }
          if (employeeCode && employeeName) {
            let finalCode = employeeCode;
            if (/^\d+$/.test(employeeCode)) {
              finalCode = String(parseInt(employeeCode, 10));
            }
            processed.push({ employeeCode: finalCode, employeeName: employeeName });
          }
        }
        if (processed.length === 0) {
          setError(`لم يتم العثور على بيانات صالحة.\n\nالملف يحتوي على ${jsonData.length} صف.\nتأكد من أن الملف يحتوي على الأعمدة:\n• العمود الأول: المسلسل\n• العمود الثاني: كود الموظف\n• العمود الثالث: اسم الموظف\n• العمود الرابع: الرقم التأميني (اختياري)`);
        } else {
          setPreviewData(processed);
          setSuccess(`تم قراءة ${processed.length} موظف بنجاح`);
        }
      } catch (err) {
        console.error(err);
        setError('فشل في قراءة الملف. تأكد أنه .xlsx حقيقي');
      }
    };
    reader.readAsBinaryString(selectedFile);
  };

  const handleSubmit = async () => {
    if (previewData.length === 0) {
      setError('لا توجد بيانات للحفظ');
      return;
    }
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const res = await axios.post(`${API_BASE_URL}/api/client-data/bulk`, {
        employees: previewData
      });
      setSuccess(res.data.message || `تم حفظ ${previewData.length} موظف بنجاح`);
      setPreviewData([]);
      setFile(null);
      await fetchAllEmployees();
    } catch (err) {
      setError(err.response?.data?.message || 'فشل في حفظ البيانات');
    } finally {
      setUploading(false);
    }
  };

  const handleAddEmployee = async () => {
    if (!newEmployeeCode.trim() || !newEmployeeName.trim()) {
      setError('يجب إدخال كود الموظف واسم الموظف');
      return;
    }
    setAdding(true);
    setError('');
    setSuccess('');
    try {
      await axios.post(`${API_BASE_URL}/api/client-data/employees`, {
        employeeCode: newEmployeeCode.trim(),
        employeeName: newEmployeeName.trim()
      });
      setSuccess('تم إضافة الموظف بنجاح');
      setShowAddModal(false);
      setNewEmployeeCode('');
      setNewEmployeeName('');
      await fetchAllEmployees();
    } catch (err) {
      setError(err.response?.data?.message || 'فشل في إضافة الموظف');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('هل أنت متأكد من حذف جميع البيانات؟')) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await axios.delete(`${API_BASE_URL}/api/client-data/employees`);
      setSuccess('تم حذف جميع البيانات بنجاح');
      setAllEmployees([]);
      setFilteredEmployees([]);
    } catch (err) {
      setError('فشل في حذف البيانات');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredEmployees(allEmployees);
      return;
    }
    const term = searchTerm.toLowerCase().trim();
    const filtered = allEmployees.filter(emp =>
      (emp.employeeCode || '').toLowerCase().includes(term) ||
      (emp.employeeName || '').toLowerCase().includes(term)
    );
    setFilteredEmployees(filtered);
  }, [searchTerm, allEmployees]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800&display=swap');

        *, *::before, *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        :root {
          --bg:        #F7F8FA;
          --surface:   #FFFFFF;
          --surface2:  #F0F2F5;
          --border:    #E8ECF0;
          --border2:   #D4DAE4;
          --text1:     #1A1D23;
          --text2:     #4A5568;
          --text3:     #9AA5B4;
          --accent:    #4A7C6F;
          --accent2:   #6B9E90;
          --accent-bg: #EDF4F2;
          --danger:    #C0392B;
          --danger-bg: #FDF3F2;
          --success:   #276749;
          --success-bg:#EDF7F2;
          --warn-bg:   #FFFBEB;
          --warn:      #92400E;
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

        /* ─── ROOT ─────────────────────────────── */
        .cd-root {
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
          max-width: 700px;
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

        /* ─── FILE UPLOAD ZONE ──────────────────── */
        .cd-upload-zone {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1.5px dashed var(--border2);
          border-radius: var(--radius-md);
          padding: 28px 20px;
          cursor: pointer;
          background: var(--surface2);
          transition: border-color var(--transition), background var(--transition);
          position: relative;
          overflow: hidden;
        }

        .cd-upload-zone:active {
          background: var(--accent-bg);
          border-color: var(--accent2);
        }

        .cd-upload-zone input[type="file"] {
          position: absolute;
          inset: 0;
          opacity: 0;
          cursor: pointer;
          width: 100%;
          height: 100%;
        }

        .cd-upload-icon-wrap {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: var(--surface);
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: var(--shadow-sm);
        }

        .cd-upload-icon-wrap svg {
          width: 22px;
          height: 22px;
          stroke: var(--accent);
          fill: none;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .cd-upload-label {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text1);
          text-align: center;
        }

        .cd-upload-hint {
          font-size: 0.73rem;
          color: var(--text3);
          text-align: center;
        }

        .cd-file-selected {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          background: var(--accent-bg);
          border: 1px solid rgba(74,124,111,0.2);
          margin-top: 2px;
        }

        .cd-file-selected svg {
          width: 15px;
          height: 15px;
          stroke: var(--accent);
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          flex-shrink: 0;
        }

        .cd-file-selected span {
          font-size: 0.78rem;
          color: var(--accent);
          font-weight: 600;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* ─── HELP BOX ──────────────────────────── */
        .cd-help {
          background: var(--surface2);
          border-radius: var(--radius-md);
          padding: 14px 16px;
          border: 1px solid var(--border);
        }

        .cd-help-title {
          font-size: 0.78rem;
          font-weight: 700;
          color: var(--text2);
          margin-bottom: 8px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .cd-help-title svg {
          width: 14px;
          height: 14px;
          stroke: var(--text3);
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          flex-shrink: 0;
        }

        .cd-help-row {
          display: flex;
          align-items: flex-start;
          gap: 7px;
          font-size: 0.75rem;
          color: var(--text3);
          margin-bottom: 5px;
          line-height: 1.5;
        }

        .cd-help-row:last-child { margin-bottom: 0; }

        .cd-help-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--border2);
          margin-top: 6px;
          flex-shrink: 0;
        }

        .cd-help-row strong {
          color: var(--text2);
          font-weight: 600;
        }

        /* ─── SAVE BUTTON ───────────────────────── */
        .cd-save-btn {
          width: 100%;
          padding: 14px;
          border: none;
          border-radius: var(--radius-md);
          background: var(--accent);
          color: white;
          font-family: var(--font);
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          transition: opacity var(--transition), transform var(--transition);
          letter-spacing: 0.02em;
        }

        .cd-save-btn:active:not(:disabled) {
          opacity: 0.88;
          transform: scale(0.99);
        }

        .cd-save-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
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

        .cd-del-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 14px;
          border: 1.5px solid rgba(192,57,43,0.2);
          border-radius: var(--radius-md);
          background: var(--danger-bg);
          color: var(--danger);
          font-family: var(--font);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background var(--transition), transform var(--transition);
        }

        .cd-del-btn:active:not(:disabled) { transform: scale(0.97); }
        .cd-del-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        .cd-del-btn svg {
          width: 14px;
          height: 14px;
          stroke: currentColor;
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* ─── TABLE ─────────────────────────────── */
        .cd-table-wrap {
          overflow-x: auto;
          overflow-y: auto;
          max-height: 420px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border);
        }

        .cd-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 280px;
        }

        .cd-table thead th {
          background: var(--surface2);
          color: var(--text2);
          padding: 11px 14px;
          font-size: 0.76rem;
          font-weight: 700;
          text-align: center;
          position: sticky;
          top: 0;
          border-bottom: 1px solid var(--border);
          letter-spacing: 0.03em;
          z-index: 1;
        }

        .cd-table tbody td {
          padding: 12px 14px;
          font-size: 0.82rem;
          color: var(--text2);
          text-align: center;
          border-bottom: 1px solid var(--border);
          transition: background var(--transition);
        }

        .cd-table tbody tr:last-child td { border-bottom: none; }

        .cd-table tbody tr:active td {
          background: var(--surface2);
        }

        .cd-table .cd-code {
          font-family: 'SF Mono', 'Fira Mono', monospace;
          font-weight: 700;
          color: var(--accent);
          font-size: 0.83rem;
          background: var(--accent-bg);
          padding: 3px 8px;
          border-radius: 6px;
          display: inline-block;
        }

        .cd-table .cd-name-cell {
          text-align: right;
          color: var(--text1);
          font-weight: 500;
        }

        .cd-num-cell {
          color: var(--text3);
          font-size: 0.75rem;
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
          max-width: 480px;
          border-radius: 24px 24px 0 0;
          padding: 10px 22px 32px;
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

        .cd-field {
          margin-bottom: 14px;
        }

        .cd-label {
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--text2);
          margin-bottom: 7px;
          display: block;
          letter-spacing: 0.03em;
        }

        .cd-input {
          width: 100%;
          padding: 13px 14px;
          border: 1.5px solid var(--border);
          border-radius: var(--radius-md);
          background: var(--surface2);
          font-family: var(--font);
          font-size: 0.9rem;
          color: var(--text1);
          outline: none;
          transition: border-color var(--transition), background var(--transition);
          text-align: right;
        }

        .cd-input:focus {
          border-color: var(--accent2);
          background: var(--surface);
        }

        .cd-input::placeholder { color: var(--text3); }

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
          .cd-table tbody tr:hover td { background: var(--surface2); }
        }

        @media (min-width: 900px) {
          .cd-body { padding: 24px; max-width: 780px; }
          .cd-topbar { padding: 14px 32px; }
        }
      `}</style>

      <div className="cd-root">

        {/* ── TOP BAR ── */}
        <div className="cd-topbar">
          <button className="cd-back-btn" onClick={() => navigate('/dashboard')}>
            <svg className="cd-back-icon" viewBox="0 0 24 24">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="cd-topbar-titles">
            <div className="cd-page-title">بيانات الموظفين</div>
            <div className="cd-page-sub">رفع • بحث • إضافة • إدارة</div>
          </div>
          {!loading && (
            <div className="cd-count-chip">{allEmployees.length} موظف</div>
          )}
        </div>

        {/* ── BODY ── */}
        <div className="cd-body">

          {/* Alerts */}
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

          {/* ── UPLOAD CARD ── */}
          <div className="cd-card">
            <div className="cd-card-header">
              <div className="cd-card-title-row">
                <div className="cd-card-icon">
                  <svg viewBox="0 0 24 24"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>
                </div>
                <span className="cd-card-title">رفع ملف Excel</span>
              </div>
            </div>
            <div className="cd-card-body">
              <div className="cd-upload-zone">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                />
                <div className="cd-upload-icon-wrap">
                  <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 12 15 15"/></svg>
                </div>
                <div className="cd-upload-label">
                  {file ? file.name : 'اضغط لاختيار ملف'}
                </div>
                <div className="cd-upload-hint">
                  {file ? `${(file.size / 1024).toFixed(1)} KB` : '.xlsx أو .xls'}
                </div>
              </div>

              {file && (
                <div className="cd-file-selected" style={{ marginTop: 10 }}>
                  <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  <span>{file.name}</span>
                </div>
              )}

              <div style={{ marginTop: 14 }} className="cd-help">
                <div className="cd-help-title">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  هيكل الملف المطلوب
                </div>
                <div className="cd-help-row"><div className="cd-help-dot"/><span>العمود الأول: المسلسل (يُتجاهل تلقائياً)</span></div>
                <div className="cd-help-row"><div className="cd-help-dot"/><span>العمود الثاني: <strong>كود الموظف</strong> (مثال: 1، 2، 17)</span></div>
                <div className="cd-help-row"><div className="cd-help-dot"/><span>العمود الثالث: <strong>اسم الموظف</strong> الكامل</span></div>
                <div className="cd-help-row"><div className="cd-help-dot"/><span>العمود الرابع: الرقم التأميني (اختياري)</span></div>
              </div>
            </div>
          </div>

          {/* ── PREVIEW CARD ── */}
          {previewData.length > 0 && (
            <div className="cd-card">
              <div className="cd-card-header">
                <div className="cd-card-title-row">
                  <div className="cd-card-icon">
                    <svg viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </div>
                  <span className="cd-card-title">معاينة البيانات</span>
                </div>
                <span className="cd-badge">{previewData.length} سجل</span>
              </div>
              <div style={{ padding: '0 0 16px' }}>
                <div className="cd-table-wrap">
                  <table className="cd-table">
                    <thead>
                      <tr>
                        <th style={{ width: 44 }}>#</th>
                        <th>الكود</th>
                        <th style={{ textAlign: 'right' }}>الاسم</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((item, i) => (
                        <tr key={i}>
                          <td className="cd-num-cell">{i + 1}</td>
                          <td><span className="cd-code">{item.employeeCode}</span></td>
                          <td className="cd-name-cell">{item.employeeName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ padding: '14px 18px 0' }}>
                  <button
                    className="cd-save-btn"
                    onClick={handleSubmit}
                    disabled={uploading}
                  >
                    {uploading ? 'جاري الحفظ...' : `حفظ ${previewData.length} موظف في قاعدة البيانات`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── EMPLOYEES LIST CARD ── */}
          <div className="cd-card">
            <div className="cd-card-header">
              <div className="cd-card-title-row">
                <div className="cd-card-icon">
                  <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <span className="cd-card-title">قائمة الموظفين</span>
              </div>
            </div>

            <div className="cd-card-body">
              <div className="cd-action-row">
                <button className="cd-add-btn" onClick={() => setShowAddModal(true)}>
                  <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  إضافة موظف
                </button>

                <div className="cd-search-wrap" style={{ flex: 1, minWidth: 140 }}>
                  <input
                    type="text"
                    className="cd-search"
                    placeholder="ابحث بالكود أو الاسم..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <div className="cd-search-icon">
                    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  </div>
                </div>

                <button
                  className="cd-del-btn"
                  onClick={handleDeleteAll}
                  disabled={deleting || allEmployees.length === 0}
                >
                  <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                  {deleting ? 'جاري الحذف...' : 'حذف الكل'}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="cd-loading">
                {[1,2,3,4].map(i => <div key={i} className="cd-skeleton" style={{ animationDelay: `${i * 0.07}s` }} />)}
              </div>
            ) : (
              <div style={{ padding: '0 0 4px' }}>
                <div className="cd-table-wrap">
                  <table className="cd-table">
                    <thead>
                      <tr>
                        <th style={{ width: 44 }}>#</th>
                        <th>الكود</th>
                        <th style={{ textAlign: 'right' }}>الاسم</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEmployees.length > 0 ? (
                        filteredEmployees.map((emp, idx) => (
                          <tr key={emp._id || idx}>
                            <td className="cd-num-cell">{idx + 1}</td>
                            <td><span className="cd-code">{emp.employeeCode}</span></td>
                            <td className="cd-name-cell">{emp.employeeName}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="3">
                            <div className="cd-empty">
                              <div className="cd-empty-icon">
                                <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                              </div>
                              <h4>{searchTerm ? 'لا توجد نتائج' : 'لا يوجد موظفون'}</h4>
                              <p>{searchTerm ? 'جرّب كلمة بحث مختلفة' : 'ارفع ملف Excel أو أضف موظفاً يدوياً'}</p>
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

      {/* ── ADD EMPLOYEE MODAL ── */}
      {showAddModal && (
        <div
          className="cd-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) { setShowAddModal(false); setNewEmployeeCode(''); setNewEmployeeName(''); setError(''); } }}
        >
          <div className="cd-modal">
            <div className="cd-modal-handle" />
            <div className="cd-modal-title">إضافة موظف جديد</div>

            <div className="cd-field">
              <label className="cd-label">كود الموظف</label>
              <input
                className="cd-input"
                type="text"
                placeholder="مثال: 25"
                value={newEmployeeCode}
                onChange={(e) => setNewEmployeeCode(e.target.value)}
                autoFocus
              />
            </div>

            <div className="cd-field">
              <label className="cd-label">اسم الموظف الكامل</label>
              <input
                className="cd-input"
                type="text"
                placeholder="أدخل الاسم الكامل"
                value={newEmployeeName}
                onChange={(e) => setNewEmployeeName(e.target.value)}
              />
            </div>

            <div className="cd-modal-btns">
              <button
                className="cd-btn-cancel"
                onClick={() => { setShowAddModal(false); setNewEmployeeCode(''); setNewEmployeeName(''); setError(''); }}
              >
                إلغاء
              </button>
              <button
                className="cd-btn-confirm"
                onClick={handleAddEmployee}
                disabled={adding}
              >
                {adding ? 'جاري الحفظ...' : 'حفظ الموظف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
