// frontend/src/DailyProductionReport.js
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import logo from './logo.png';

// ===============================================================
// PDF Export Utilities
// ===============================================================
let jsPDFClass = null;
let html2canvasLib = null;

const loadPDFLibs = async () => {
  if (!jsPDFClass) { const { jsPDF } = await import('jspdf'); jsPDFClass = jsPDF; }
  if (!html2canvasLib) { html2canvasLib = (await import('html2canvas')).default; }
};

const isCapacitor = () =>
  typeof window !== 'undefined' && !!(window.Capacitor && window.Capacitor.isNativePlatform());

const savePDFCapacitor = async (pdfBase64, fileName) => {
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  const result = await Filesystem.writeFile({ path: fileName, data: pdfBase64, directory: Directory.Cache });
  await Share.share({ title: fileName, files: [result.uri], dialogTitle: 'حفظ أو مشاركة التقرير' });
};

const savePDFWeb = (pdfBase64, fileName) => {
  const link = document.createElement('a');
  link.href = `data:application/pdf;base64,${pdfBase64}`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportElementToPDF = async (elementId, fileName = 'report.pdf') => {
  await loadPDFLibs();
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`Element #${elementId} not found`);

  const noPrintEls = element.querySelectorAll('.no-print');
  noPrintEls.forEach(el => { el.dataset.prevDisplay = el.style.display; el.style.display = 'none'; });
  const prevBodyOverflow = document.body.style.overflow;
  const prevElemWidth    = element.style.width;
  document.body.style.overflow = 'visible';
  element.style.width = '900px';

  try {
    const canvas = await html2canvasLib(element, {
      scale: 2, useCORS: true, allowTaint: true,
      backgroundColor: '#ffffff', logging: false, windowWidth: 900,
    });
    const PDF_W = 210, PDF_H = 297, MARGIN = 10;
    const pdf = new jsPDFClass({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageContentW = PDF_W - MARGIN * 2;
    const pageContentH = PDF_H - MARGIN * 2;
    const canvasWidthMM  = pageContentW;
    const canvasHeightMM = (canvas.height / canvas.width) * canvasWidthMM;
    const totalPages = Math.ceil(canvasHeightMM / pageContentH);

    for (let page = 0; page < totalPages; page++) {
      if (page > 0) pdf.addPage();
      const srcY   = (page * pageContentH / canvasHeightMM) * canvas.height;
      const srcH   = (pageContentH / canvasHeightMM) * canvas.height;
      const sliceH = Math.min(srcH, canvas.height - srcY);
      if (sliceH <= 0) break;
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width  = canvas.width;
      pageCanvas.height = Math.ceil(sliceH);
      pageCanvas.getContext('2d').drawImage(canvas, 0, srcY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      const imgData   = pageCanvas.toDataURL('image/jpeg', 0.92);
      const imgHeight = (sliceH / canvas.height) * canvasHeightMM;
      pdf.addImage(imgData, 'JPEG', MARGIN, MARGIN, pageContentW, imgHeight, undefined, 'FAST');
    }
    const pdfBase64 = pdf.output('datauristring').split(',')[1];
    if (isCapacitor()) await savePDFCapacitor(pdfBase64, fileName);
    else savePDFWeb(pdfBase64, fileName);
  } finally {
    document.body.style.overflow = prevBodyOverflow;
    element.style.width = prevElemWidth;
    noPrintEls.forEach(el => { el.style.display = el.dataset.prevDisplay || ''; delete el.dataset.prevDisplay; });
  }
};

// ===============================================================
const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://192.168.1.172:5000/api';

// ===============================================================
// DESIGN SYSTEM — MATERIAL DESIGN 3 (Matches TribMovement.js)
// ===============================================================
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700;800;900&family=Noto+Sans:wght@400;500;600;700&display=swap');

*, *::before, *::after {
  margin: 0; padding: 0; box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
}

:root {
  /* Material You Color Tokens (matches TribMovement) */
  --md-primary:           #1A6B5A;
  --md-on-primary:        #FFFFFF;
  --md-primary-container: #D0F4EA;
  --md-on-primary-cont:   #00201A;
  --md-secondary:         #4B635B;
  --md-on-secondary:      #FFFFFF;
  --md-sec-container:     #CCE8DD;
  --md-on-sec-cont:       #071F18;
  --md-tertiary:          #3D6374;
  --md-on-tertiary:       #FFFFFF;
  --md-tert-container:    #C1E8FC;
  --md-error:             #B3261E;
  --md-on-error:          #FFFFFF;
  --md-error-container:   #F9DEDC;
  --md-on-error-cont:     #410E0B;
  --md-background:        #F0F7F4;
  --md-on-bg:             #191C1B;
  --md-surface:           #F7FBF9;
  --md-on-surface:        #191C1B;
  --md-surface-variant:   #DBE5DF;
  --md-on-surface-var:    #3F4945;
  --md-outline:           #6F7975;
  --md-outline-var:       #BEC9C3;
  --md-inverse-surface:   #2D3330;
  --md-inverse-on-surf:   #EBF1EE;
  --md-shadow:            #000000;
  --md-scrim:             rgba(0,0,0,0.40);
  --md-warning:           #7D5700;
  --md-warning-container: #FFF8E7;

  /* Elevation Shadows (Material 3) */
  --elev-0: none;
  --elev-1: 0px 1px 2px rgba(0,0,0,0.10), 0px 1px 3px 1px rgba(0,0,0,0.07);
  --elev-2: 0px 1px 2px rgba(0,0,0,0.10), 0px 2px 6px 2px rgba(0,0,0,0.08);
  --elev-3: 0px 4px 8px 3px rgba(0,0,0,0.10), 0px 1px 3px rgba(0,0,0,0.10);
  --elev-4: 0px 6px 10px 4px rgba(0,0,0,0.10), 0px 2px 3px rgba(0,0,0,0.10);
  --elev-5: 0px 8px 12px 6px rgba(0,0,0,0.10), 0px 4px 4px rgba(0,0,0,0.10);

  /* Radii */
  --r-xs:   4px;
  --r-sm:   8px;
  --r-md:   12px;
  --r-lg:   16px;
  --r-xl:   28px;
  --r-full: 50px;

  /* Transitions */
  --tr-fast:   0.12s cubic-bezier(0.2, 0, 0, 1);
  --tr-std:    0.25s cubic-bezier(0.2, 0, 0, 1);
  --tr-slow:   0.40s cubic-bezier(0.2, 0, 0, 1);

  /* Typography */
  --font-ar: 'Noto Sans Arabic', sans-serif;
  --font-en: 'Noto Sans', sans-serif;

  /* Legacy aliases mapped to MD3 tokens (used by existing class names) */
  --ink: var(--md-on-surface); --ink-2: var(--md-on-surface-var); --ink-3: var(--md-outline); --ink-4: var(--md-outline-var);
  --surface: var(--md-surface); --bg: var(--md-background); --border: var(--md-outline-var);
  --accent: var(--md-primary); --accent-lt: var(--md-primary-container);
  --danger: var(--md-error); --danger-lt: var(--md-error-container);
  --warning: var(--md-warning); --warning-lt: var(--md-warning-container);
  --font: var(--font-ar);
  --radius-sm: var(--r-sm); --radius: var(--r-md); --radius-lg: var(--r-lg);
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px;
  --sp-5: 20px; --sp-6: 24px; --sp-8: 32px;
  --shadow-sm: var(--elev-1); --shadow: var(--elev-2);
  --safe-top: env(safe-area-inset-top,0px); --safe-bottom: env(safe-area-inset-bottom,0px);
  --safe-left: env(safe-area-inset-left,0px); --safe-right: env(safe-area-inset-right,0px);
  --tap: 44px;
}
html { -webkit-tap-highlight-color: transparent; height: 100%; }
body {
  font-family: var(--font-ar); direction: rtl; background: var(--md-background); color: var(--md-on-surface);
  -webkit-font-smoothing: antialiased; min-height: 100vh;
  scrollbar-width: thin; scrollbar-color: var(--md-outline-var) transparent;
}
.app { display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; font-family: var(--font-ar); }

/* TOP BAR */
.topbar {
  position: sticky; top: 0; z-index: 200; padding-top: var(--safe-top);
  background: var(--md-surface); border-bottom: 1px solid var(--md-outline-var); box-shadow: var(--elev-1);
}
.topbar-inner {
  display: flex; align-items: center; gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4); max-width: 960px; margin: 0 auto;
  min-height: 64px;
}
.topbar-logo { width: 36px; height: 36px; border-radius: var(--r-md); object-fit: contain; flex-shrink: 0; }
.topbar-info { flex: 1; min-width: 0; }
.topbar-title { font-size: 1rem; font-weight: 700; color: var(--md-on-surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.topbar-sub { font-size: 0.68rem; color: var(--md-on-surface-var); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.topbar-actions { display: flex; gap: 2px; flex-shrink: 0; }
.icon-btn {
  position: relative;
  width: 44px; height: 44px; border: none; border-radius: var(--r-full);
  background: transparent; color: var(--md-on-surface-var); display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background var(--tr-fast); -webkit-user-select: none; user-select: none; flex-shrink: 0;
  overflow: hidden;
}
.icon-btn::before {
  content: ''; position: absolute; inset: 0; background: var(--md-on-surface);
  opacity: 0; border-radius: inherit; transition: opacity var(--tr-fast);
}
.icon-btn:hover::before, .icon-btn:active::before { opacity: 0.10; }
.icon-btn svg { position: relative; z-index: 1; }

/* PAGE */
.page {
  flex: 1; max-width: 960px; width: 100%; margin: 0 auto;
  padding: var(--sp-4) var(--sp-4) calc(var(--sp-8) + var(--safe-bottom));
}

/* TABS */
.tabs {
  display: flex; gap: var(--sp-2); margin-bottom: var(--sp-5);
  background: var(--md-surface); border: 1px solid var(--md-outline-var);
  border-radius: var(--r-full); padding: 4px; box-shadow: var(--elev-1);
}
.tab {
  flex: 1; padding: 10px var(--sp-3); border: none; background: transparent;
  font-family: var(--font-ar); font-size: 0.82rem; font-weight: 600; color: var(--md-on-surface-var);
  border-radius: var(--r-full); cursor: pointer; transition: background var(--tr-std), color var(--tr-std);
  min-height: var(--tap); display: flex; align-items: center; justify-content: center; gap: var(--sp-2);
}
.tab.active { background: var(--md-primary); color: var(--md-on-primary); font-weight: 700; box-shadow: var(--elev-1); }
.tab:not(.active):hover { background: var(--md-primary-container); color: var(--md-on-primary-cont); }

/* CARD (Material 3 Filled) */
.card {
  background: var(--md-surface); border: 1px solid var(--md-outline-var);
  border-radius: var(--r-xl); box-shadow: var(--elev-1); margin-bottom: var(--sp-4); overflow: hidden;
}
.card-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 20px; border-bottom: 1px solid var(--md-outline-var);
  gap: var(--sp-3); flex-wrap: wrap;
}
.card-title { font-size: 0.9rem; font-weight: 700; color: var(--md-on-surface); display: flex; align-items: center; gap: var(--sp-2); }
.card-body { padding: 16px 20px; }

/* FORM GRID */
.form-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: var(--sp-4);
}
@media (max-width: 480px) { .form-grid { grid-template-columns: 1fr; } }
.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 0.72rem; font-weight: 600; color: var(--md-primary); letter-spacing: 0.03em; display: flex; align-items: center; gap: 4px; }
.input, .select, .textarea {
  padding: 13px 14px; border: 2px solid var(--md-outline-var); border-radius: var(--r-md);
  font-family: var(--font-ar); font-size: 0.88rem; color: var(--md-on-surface); background: var(--md-surface);
  transition: border-color var(--tr-fast), background var(--tr-fast), box-shadow var(--tr-fast); min-height: var(--tap);
  -webkit-appearance: none; appearance: none; text-align: right; outline: none; width: 100%;
}
.input:focus, .select:focus, .textarea:focus {
  border-color: var(--md-primary); background: var(--md-surface);
  box-shadow: 0 0 0 1px var(--md-primary);
}
.input:disabled, .select:disabled {
  background: var(--md-surface-variant); color: var(--md-on-surface-var);
  cursor: not-allowed; border-color: var(--md-outline-var);
}
.select {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236F7975' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: left 14px center; padding-left: 38px; cursor: pointer;
}
.textarea { min-height: 60px; resize: vertical; }

/* BUTTONS (Material 3) */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--sp-2);
  min-height: var(--tap); padding: 0 24px; border: none; border-radius: var(--r-full);
  font-family: var(--font-ar); font-size: 0.85rem; font-weight: 700;
  cursor: pointer; transition: box-shadow var(--tr-fast), opacity var(--tr-fast), transform 0.1s;
  -webkit-user-select: none; user-select: none; white-space: nowrap; position: relative; overflow: hidden;
}
.btn::before {
  content: ''; position: absolute; inset: 0; background: currentColor; opacity: 0; transition: opacity var(--tr-fast);
}
.btn:hover::before { opacity: 0.08; }
.btn:active::before { opacity: 0.16; }
.btn:active { transform: scale(0.98); }
.btn:disabled { opacity: 0.38; pointer-events: none; }
.btn span, .btn svg { position: relative; z-index: 1; }
.btn-primary { background: var(--md-primary); color: var(--md-on-primary); box-shadow: var(--elev-1); }
.btn-primary:hover { box-shadow: var(--elev-2); }
.btn-ghost { background: transparent; color: var(--md-primary); border: 1.5px solid var(--md-outline); box-shadow: none; }
.btn-ghost:hover { background: var(--md-primary-container); }
.btn-danger { background: var(--md-error); color: var(--md-on-error); box-shadow: var(--elev-1); }
.btn-danger:hover { box-shadow: var(--elev-2); }
.btn-sm { min-height: 36px; padding: 0 16px; font-size: 0.74rem; }

/* STATS */
.stats-row {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: var(--sp-2); margin-bottom: var(--sp-4);
}
.stat {
  background: var(--md-surface); border: 1px solid var(--md-outline-var);
  border-radius: var(--r-lg); padding: 12px 10px;
  text-align: center; box-shadow: var(--elev-1);
}
.stat-val { font-family: var(--font-en); font-size: 1.3rem; font-weight: 700; color: var(--md-on-surface); line-height: 1; }
.stat-val.accent { color: var(--md-primary); }
.stat-val.danger { color: var(--md-error); }
.stat-label { font-size: 0.62rem; color: var(--md-on-surface-var); margin-top: 4px; font-weight: 500; line-height: 1.3; }

/* ALERTS (Material 3 Snackbar style) */
.alert {
  display: flex; align-items: center; gap: var(--sp-3);
  padding: 12px 16px; border-radius: var(--r-md);
  margin-bottom: var(--sp-4); font-size: 0.82rem; font-weight: 500; line-height: 1.5;
  box-shadow: var(--elev-1);
}
.alert-error   { background: var(--md-error-container); color: var(--md-on-error-cont); }
.alert-success { background: var(--md-primary-container); color: var(--md-on-primary-cont); }
.alert-info    { background: var(--md-tert-container); color: #093546; }

/* TABLE */
.tbl-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: var(--r-lg); border: 1px solid var(--md-outline-var); }
.tbl { width: 100%; border-collapse: collapse; min-width: 600px; font-size: 0.79rem; }
.tbl thead tr { background: var(--md-surface-variant); }
.tbl th { padding: 11px 12px; text-align: center; font-size: 0.68rem; font-weight: 700; color: var(--md-on-surface-var); white-space: nowrap; letter-spacing: 0.02em; border-bottom: 1px solid var(--md-outline-var); }
.tbl td { padding: 11px 12px; text-align: center; color: var(--md-on-surface); border-bottom: 1px solid var(--md-outline-var); vertical-align: middle; }
.tbl tbody tr:last-child td { border-bottom: none; }
.tbl tbody tr:nth-child(even) td { background: rgba(219,229,223,0.3); }
.tbl tbody tr:hover td { background: rgba(26,107,90,0.04); }
.tbl tr.cancelled td { opacity: 0.5; background: var(--md-error-container) !important; text-decoration: line-through; }
.tbl tr.total-row td { font-weight: 700; color: var(--md-on-surface); background: var(--md-surface-variant) !important; border-top: 2px solid var(--md-outline-var); }

/* BADGE */
.badge { display: inline-block; padding: 3px 10px; border-radius: var(--r-full); font-size: 0.65rem; font-weight: 700; border: 1px solid transparent; }
.badge-ok      { background: var(--md-primary-container); color: var(--md-on-primary-cont); }
.badge-warn    { background: var(--md-warning-container); color: var(--md-warning); }
.badge-danger  { background: var(--md-error-container); color: var(--md-on-error-cont); }
.badge-neutral { background: var(--md-surface-variant); color: var(--md-on-surface-var); border-color: var(--md-outline-var); }

/* ACTION BUTTONS */
.act-btn { padding: 6px 14px; font-size: 0.7rem; font-weight: 600; border-radius: var(--r-full); cursor: pointer; border: 1px solid transparent; font-family: var(--font-ar); transition: opacity var(--tr-fast), transform var(--tr-fast); min-height: 32px; }
.act-btn:active { opacity: 0.75; transform: scale(0.96); }
.act-cancel  { background: var(--md-error-container); color: var(--md-on-error-cont); border-color: transparent; }
.act-restore { background: var(--md-primary-container); color: var(--md-on-primary-cont); border-color: transparent; }
.act-detail  { background: var(--md-surface-variant); color: var(--md-on-surface-var); border-color: var(--md-outline-var); }

/* SECTION DIVIDER */
.section-divider {
  margin: var(--sp-3) 0 var(--sp-2); padding: 10px 14px;
  background: var(--md-primary-container); border: 1px dashed var(--md-primary);
  border-radius: var(--r-md); font-size: 0.72rem; font-weight: 700; color: var(--md-on-primary-cont);
  display: flex; align-items: center; gap: 6px;
}
.section-divider svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 2; }

/* LOADING */
.loading { display: flex; align-items: center; justify-content: center; padding: var(--sp-8); }
.spinner {
  width: 32px; height: 32px; border: 3px solid var(--md-outline-var); border-top-color: var(--md-primary);
  border-radius: 50%; animation: spin 0.65s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.empty { text-align: center; padding: 52px 24px; color: var(--md-outline-var); }
.empty-icon { font-size: 36px; margin-bottom: var(--sp-3); opacity: 0.5; }
.empty p { font-size: 0.82rem; color: var(--md-on-surface-var); font-weight: 600; }

/* PDF OVERLAY */
.pdf-overlay {
  position: fixed; inset: 0; z-index: 9999; background: var(--md-scrim); backdrop-filter: blur(4px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-4);
}
.pdf-overlay p { color: #fff; font-family: var(--font-ar); font-size: 0.88rem; font-weight: 600; }

/* BON */
.bon { font-family: var(--font-ar); direction: rtl; background: #fff; color: var(--md-on-surface); border-radius: var(--r-lg); overflow: hidden; }
.bon-head { display: flex; align-items: stretch; border-bottom: 2px solid var(--md-primary); }
.bon-head-logo { display: flex; align-items: center; gap: var(--sp-3); padding: 14px 18px; border-left: 1px solid var(--md-outline-var); flex-shrink: 0; }
.bon-head-logo img { width: 44px; height: 44px; object-fit: contain; }
.bon-co-name { font-size: 0.95rem; font-weight: 700; color: var(--md-on-surface); }
.bon-co-sub  { font-size: 0.6rem; color: var(--md-on-surface-var); margin-top: 2px; }
.bon-head-center {
  flex: 1; display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 12px; text-align: center;
}
.bon-head-title    { font-size: 1rem; font-weight: 700; color: var(--md-primary); }
.bon-head-subtitle { font-size: 0.6rem; color: var(--md-on-surface-var); margin-top: 2px; }
.bon-head-meta {
  display: flex; flex-direction: column; gap: 6px; align-items: flex-end;
  padding: 12px 16px; border-right: 1px solid var(--md-outline-var); flex-shrink: 0; min-width: 170px;
}
.bon-meta-row { display: flex; align-items: center; gap: 8px; }
.bon-meta-lbl { font-size: 0.6rem; font-weight: 600; color: var(--md-on-surface-var); white-space: nowrap; }
.bon-meta-val { font-size: 0.75rem; font-weight: 700; color: var(--md-on-primary-cont); background: var(--md-primary-container); padding: 2px 8px; border-radius: var(--r-sm); min-width: 90px; text-align: center; }
.bon-strip { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--md-outline-var); }
.bon-strip-cell { padding: 8px 14px; border-left: 1px solid var(--md-outline-var); }
.bon-strip-cell:last-child { border-left: none; }
.bon-strip-lbl { font-size: 0.58rem; font-weight: 600; color: var(--md-outline); text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 3px; }
.bon-strip-val { font-size: 0.78rem; font-weight: 700; color: var(--md-on-surface); }
.bon-stats { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--md-outline-var); border-top: 1px solid var(--md-outline-var); background: var(--md-surface-variant); }
.bon-stat-cell { padding: 10px 12px; text-align: center; border-left: 1px solid var(--md-outline-var); }
.bon-stat-cell:last-child { border-left: none; }
.bon-stat-lbl  { font-size: 0.58rem; font-weight: 600; color: var(--md-outline); text-transform: uppercase; margin-bottom: 4px; }
.bon-stat-val  { font-size: 1.25rem; font-weight: 700; color: var(--md-on-surface); font-family: var(--font-en); }
.bon-stat-unit { font-size: 0.58rem; color: var(--md-outline); }
.bon-stat-cell.accent .bon-stat-val { color: var(--md-primary); }
.bon-tbl { width: 100%; border-collapse: collapse; }
.bon-tbl thead tr { background: var(--md-primary); }
.bon-tbl th { padding: 8px 6px; font-size: 0.62rem; font-weight: 700; color: var(--md-on-primary); text-align: center; white-space: nowrap; }
.bon-tbl td { padding: 7px 6px; font-size: 0.7rem; color: var(--md-on-surface-var); border-bottom: 1px solid var(--md-outline-var); text-align: center; }
.bon-tbl tbody tr:nth-child(even) td { background: var(--md-background); }
.bon-tbl tr.bon-total td { font-weight: 700; background: var(--md-surface-variant) !important; color: var(--md-on-surface); border-top: 2px solid var(--md-primary); }
.bon-tbl tr.bon-cancelled td { opacity: 0.45; text-decoration: line-through; background: var(--md-error-container) !important; }
.bon-sigs { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--md-outline-var); }
.bon-sig { padding: 14px 16px; text-align: center; border-left: 1px solid var(--md-outline-var); }
.bon-sig:last-child { border-left: none; }
.bon-sig-title { font-size: 0.68rem; font-weight: 700; color: var(--md-on-surface); margin-bottom: 24px; }
.bon-sig-line  { border-top: 1px solid var(--md-outline-var); padding-top: 4px; font-size: 0.58rem; color: var(--md-outline); }
.bon-foot { background: var(--md-primary); padding: 6px 16px; display: flex; justify-content: space-between; align-items: center; }
.bon-foot span { font-size: 0.58rem; color: rgba(255,255,255,0.75); }

/* PRINT */
@media print {
  @page { size: A4 portrait; margin: 8mm; }
  body { background: #fff; }
  .topbar, .no-print, .pdf-overlay { display: none !important; }
  .app { background: #fff; }
  .page { padding: 0 !important; max-width: 100% !important; }
  .card { border: none !important; box-shadow: none !important; margin-bottom: 4px !important; break-inside: avoid; }
  .bon { break-inside: avoid; }
  .bon-head, .bon-tbl thead tr, .bon-foot { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}

/* RESPONSIVE */
@media (max-width: 600px) {
  .topbar-inner { padding: var(--sp-2) var(--sp-3); }
  .topbar-title { font-size: 0.85rem; }
  .page { padding: var(--sp-3) var(--sp-3) calc(var(--sp-6) + var(--safe-bottom)); }
  .card-body { padding: var(--sp-3); }
  .stats-row { grid-template-columns: repeat(2, 1fr); }
  .bon-strip, .bon-stats { grid-template-columns: repeat(2, 1fr); }
  .bon-head-meta { min-width: 130px; }
}
@media (min-width: 900px) {
  .page { max-width: 1000px; }
}
@media (hover: hover) {
  ::-webkit-scrollbar { width: 3px; height: 3px; }
  ::-webkit-scrollbar-thumb { background: var(--md-outline-var); border-radius: 3px; }
  ::-webkit-scrollbar-track { background: transparent; }
}
`;

// ===============================================================
// Icons
// ===============================================================
const Ic = {
  Back:    () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
  Refresh: () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  Print:   () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>,
  PDF:     () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  Save:    () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
  Filter:  () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  Person:  () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Pin:     () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
};

// ===============================================================
// Main Component
// ===============================================================
const DailyProductionReport = () => {
  const { user, userRole, getToken, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab]           = useState('single');
  const [stations, setStations]             = useState([]);
  const [pourLocations, setPourLocations]   = useState([]);
  const [rangePourLocations, setRangePourLocations] = useState([]);
  const [trips, setTrips]                   = useState([]);
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState(null);
  const [success, setSuccess]               = useState(null);
  const [pdfExporting, setPdfExporting]     = useState(false);
  const [fetchedCount, setFetchedCount]     = useState(0); // عداد البيانات المجلوبة

  // بيانات البون اليومي
  const [invoiceNumber, setInvoiceNumber]     = useState('');
  const [voltage, setVoltage]                 = useState('');
  const [pump, setPump]                       = useState('');
  const [accountingNotes, setAccountingNotes] = useState('');

  // ── Single Tab ──
  const [selectedStationId, setSelectedStationId]       = useState('');
  const [selectedPourLocationId, setSelectedPourLocationId] = useState('');
  const [singleStartDateTime, setSingleStartDateTime]   = useState('');
  const [singleEndDateTime, setSingleEndDateTime]       = useState('');
  const [selectedTruckCode, setSelectedTruckCode]       = useState('');
  // ✅ الإصلاح: نستخدم driverCode بدل driverId لأن الـ API لا يُرجع driverId
  const [selectedDriverCode, setSelectedDriverCode]     = useState('');
  const [selectedDriverSearch, setSelectedDriverSearch] = useState('');
  const [notes, setNotes]                               = useState({});
  const [singleAllDrivers, setSingleAllDrivers]         = useState([]);
  const [singleAllTrucks, setSingleAllTrucks]           = useState([]);
  const [singleRawTrips, setSingleRawTrips]             = useState([]);

  // ── Range Tab ──
  const [rangeStationId, setRangeStationId]               = useState('');
  const [rangePourLocationId, setRangePourLocationId]     = useState('');
  const [rangeStartDateTime, setRangeStartDateTime]       = useState('');
  const [rangeEndDateTime, setRangeEndDateTime]           = useState('');
  // ✅ الإصلاح: nستخدم driverCode بدل driverId
  const [rangeDriverCode, setRangeDriverCode]             = useState('');
  const [rangeDriverSearch, setRangeDriverSearch]         = useState('');
  const [rangeTruckCode, setRangeTruckCode]               = useState('');
  const [rangeSummary, setRangeSummary]                   = useState([]);
  const [rangeDriverSummary, setRangeDriverSummary]       = useState([]);
  const [rangeRawTrips, setRangeRawTrips]                 = useState([]);
  const [rangeLoading, setRangeLoading]                   = useState(false);
  const [rangeAllDrivers, setRangeAllDrivers]             = useState([]);
  const [rangeAllTrucks, setRangeAllTrucks]               = useState([]);
  const [rangeFetchedCount, setRangeFetchedCount]         = useState(0);

  const isAdmin          = userRole === 'admin';
  const isGPS            = userRole === 'gps';
  const isStationManager = userRole === 'station_manager';
  const canEditNotes     = isAdmin || isGPS || isStationManager;
  const canCancel        = isAdmin || isStationManager;

  const getToken_ = useCallback(() => getToken() || localStorage.getItem('token'), [getToken]);

  // ================================================================
  // ✅ الإصلاح الجوهري: recomputeSingle يستخدم driverCode بدل driverId
  // ================================================================
  const recomputeSingle = useCallback((rawTrips, opts) => {
    const { pourLocId, driverCode, driverSearch, truckCode } = opts;
    let filtered = [...rawTrips];

    // فلتر موقع الصبة: مقارنة بالـ _id أو بالاسم
    if (pourLocId) {
      filtered = filtered.filter(t => {
        const locId = t.pourLocationId?._id || t.pourLocationId;
        return String(locId) === String(pourLocId) || t.pourLocation === pourLocId;
      });
    }

    // فلتر العربية
    if (truckCode) {
      filtered = filtered.filter(t =>
        (t.truckCode || '').toUpperCase() === truckCode.toUpperCase() ||
        (t.mixerName || '').toUpperCase() === truckCode.toUpperCase()
      );
    }

    // ✅ فلتر السائق باستخدام driverCode (المتوفر فعلاً في الـ response)
    if (driverCode && driverCode.trim()) {
      filtered = filtered.filter(t =>
        (t.driverCode || '').toLowerCase() === driverCode.toLowerCase() ||
        (t.driverName || '').toLowerCase() === driverCode.toLowerCase()
      );
    } else if (driverSearch && driverSearch.trim()) {
      const searchTerm = driverSearch.trim().toLowerCase();
      filtered = filtered.filter(t =>
        (t.driverName || '').toLowerCase().includes(searchTerm) ||
        (t.driverCode || '').toLowerCase().includes(searchTerm)
      );
    }

    return filtered;
  }, []);

  // ================================================================
  // ✅ الإصلاح الجوهري: recomputeRange يستخدم driverCode بدل driverId
  // ================================================================
  const recomputeRange = useCallback((rawTrips, opts) => {
    const { pourLocId, driverCode, driverSearch, truckCode } = opts;
    let filtered = [...rawTrips];

    if (pourLocId) {
      filtered = filtered.filter(t => {
        const locId = t.pourLocationId?._id || t.pourLocationId;
        return String(locId) === String(pourLocId) || t.pourLocation === pourLocId;
      });
    }

    if (truckCode) {
      filtered = filtered.filter(t =>
        (t.truckCode || '').toUpperCase() === truckCode.toUpperCase() ||
        (t.mixerName || '').toUpperCase() === truckCode.toUpperCase()
      );
    }

    // ✅ فلتر السائق باستخدام driverCode
    if (driverCode && driverCode.trim()) {
      filtered = filtered.filter(t =>
        (t.driverCode || '').toLowerCase() === driverCode.toLowerCase() ||
        (t.driverName || '').toLowerCase() === driverCode.toLowerCase()
      );
    } else if (driverSearch && driverSearch.trim()) {
      const searchTerm = driverSearch.trim().toLowerCase();
      filtered = filtered.filter(t =>
        (t.driverName || '').toLowerCase().includes(searchTerm) ||
        (t.driverCode || '').toLowerCase().includes(searchTerm)
      );
    }

    // تجميع حسب اليوم
    const dayMap = {};
    filtered.forEach(t => {
      const day = new Date(t.createdAt).toISOString().split('T')[0];
      if (!dayMap[day]) dayMap[day] = { totalTrips: 0, totalM3: 0, cancelledTrips: 0 };
      dayMap[day].totalTrips++;
      if (t.isCancelled) dayMap[day].cancelledTrips++;
      else dayMap[day].totalM3 += parseFloat(t.loadMeters) || 0;
    });
    const summary = Object.entries(dayMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, ...v, totalM3: v.totalM3.toFixed(2) }));

    // تجميع حسب السائق - ✅ نستخدم driverCode كـ key
    const driverMap = {};
    filtered.forEach(t => {
      const key = t.driverCode || t.driverName || 'غير معروف';
      if (!driverMap[key]) {
        driverMap[key] = {
          driverCode: t.driverCode || '—',
          driverName: t.driverName || '—',
          totalTrips: 0, activeTrips: 0, cancelledTrips: 0, totalM3: 0
        };
      }
      driverMap[key].totalTrips++;
      if (t.isCancelled) driverMap[key].cancelledTrips++;
      else { driverMap[key].activeTrips++; driverMap[key].totalM3 += parseFloat(t.loadMeters) || 0; }
    });
    const driverSummary = Object.values(driverMap)
      .sort((a, b) => b.activeTrips - a.activeTrips)
      .map(d => ({ ...d, totalM3: d.totalM3.toFixed(2) }));

    return { summary, driverSummary, filteredCount: filtered.length };
  }, []);

  // ================================================================
  // ✅ بناء قائمة السائقين: نستخدم driverCode كـ key وقيمة
  // ================================================================
  const buildDriversList = useCallback((trips) => {
    const driversMap = new Map();
    trips.forEach(t => {
      // ✅ المفتاح هو driverCode لأنه الحقل الوحيد المتاح
      const key = t.driverCode || t.driverName;
      if (key && !driversMap.has(key)) {
        driversMap.set(key, {
          code: t.driverCode || '—',
          name: t.driverName || '—',
          // نحفظ القيمة التي سنستخدمها في الفلتر (driverCode)
          filterValue: t.driverCode || t.driverName || ''
        });
      }
    });
    return Array.from(driversMap.values())
      .filter(d => d.filterValue)
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, []);

  // ================================================================
  // ✅ الإصلاح الجوهري: إرسال startDate و endDate للباكند
  //    هذا يتجاوز مشكلة الـ limit(100) لأن الباكند سيُصفِّي البيانات
  //    بدلاً من إرجاع أحدث 100 فقط ثم نصفيها على الـ client
  // ================================================================
  const fetchTrips = useCallback(async () => {
    if (!selectedStationId || !singleStartDateTime || !singleEndDateTime) {
      setTrips([]);
      return;
    }
    setLoading(true);
    setError(null);
    setFetchedCount(0);

    try {
      const params = new URLSearchParams();
      params.append('stationId', selectedStationId);
      params.append('showCancelled', 'true');

      // ✅ إضافة فلتر التاريخ في الـ API query
      // نحول datetime-local إلى ISO string
      const startISO = new Date(singleStartDateTime).toISOString();
      const endISO   = new Date(singleEndDateTime).toISOString();
      params.append('startDate', startISO);
      params.append('endDate', endISO);

      // ✅ إضافة فلتر موقع الصبة في الـ API مباشرة
      if (selectedPourLocationId) params.append('pourLocationId', selectedPourLocationId);

      // ✅ إضافة فلتر السائق في الـ API مباشرة إذا كان محدداً
      if (selectedDriverCode && selectedDriverCode.trim()) {
        params.append('driverCode', selectedDriverCode.trim());
      } else if (selectedDriverSearch && selectedDriverSearch.trim()) {
        params.append('driverCode', selectedDriverSearch.trim());
      }

      // ✅ إضافة فلتر العربية في الـ API مباشرة
      if (selectedTruckCode && selectedTruckCode.trim()) {
        params.append('mixerCode', selectedTruckCode.trim());
      }

      const res = await fetch(
        `${API_BASE}/trib-movement/trips?${params.toString()}`,
        { headers: { Authorization: `Bearer ${getToken_()}` } }
      );

      if (res.status === 401) { logout(); navigate('/'); return; }
      const data = await res.json();

      if (!data.success) {
        setError(data.message || 'حدث خطأ في جلب البيانات');
        return;
      }

      const allTrips = data.data || [];
      setFetchedCount(allTrips.length);

      // ✅ نبني قوائم السائقين والعربيات من كل التربات المجلوبة
      //    (قبل تطبيق الفلاتر الإضافية على الـ client)
      setSingleAllDrivers(buildDriversList(allTrips));
      const trucks = [...new Set(allTrips.map(t => t.truckCode || t.mixerName).filter(Boolean))].sort();
      setSingleAllTrucks(trucks);
      setSingleRawTrips(allTrips);

      // ✅ تطبيق الفلاتر الإضافية على الـ client (إن وُجدت)
      // ملاحظة: الباكند يُعيد البيانات مصفاة بالتاريخ والموقع والسائق والعربية
      // لكن نطبق فلترة إضافية على الـ client للتأكد من الدقة
      const filtered = recomputeSingle(allTrips, {
        pourLocId: selectedPourLocationId,
        driverCode: selectedDriverCode,
        driverSearch: selectedDriverSearch,
        truckCode: selectedTruckCode,
      });

      setTrips(filtered);
      const savedNotes = {};
      filtered.forEach(t => { if (t.notes) savedNotes[t._id] = t.notes; });
      setNotes(savedNotes);

    } catch (err) {
      console.error('fetchTrips error:', err);
      setError('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  }, [
    selectedStationId, selectedPourLocationId,
    singleStartDateTime, singleEndDateTime,
    selectedDriverCode, selectedDriverSearch, selectedTruckCode,
    getToken_, logout, navigate, recomputeSingle, buildDriversList
  ]);

  // تطبيق الفلاتر على البيانات الموجودة فقط (بدون طلب API جديد)
  const applySingleFilters = useCallback(() => {
    if (!singleRawTrips.length) return;
    const filtered = recomputeSingle(singleRawTrips, {
      pourLocId: selectedPourLocationId,
      driverCode: selectedDriverCode,
      driverSearch: selectedDriverSearch,
      truckCode: selectedTruckCode,
    });
    setTrips(filtered);
    const savedNotes = {};
    filtered.forEach(t => { if (t.notes) savedNotes[t._id] = t.notes; });
    setNotes(savedNotes);
  }, [singleRawTrips, selectedPourLocationId, selectedDriverCode, selectedDriverSearch, selectedTruckCode, recomputeSingle]);

  // ── حسابات التبويب اليومي ──
  const filteredTrips  = trips;
  const activeTrips    = filteredTrips.filter(t => !t.isCancelled);
  const cancelledTrips = filteredTrips.filter(t => t.isCancelled);
  const stats = {
    totalTrips:         filteredTrips.length,
    totalActiveTrips:   activeTrips.length,
    totalCancelledTrips: cancelledTrips.length,
    totalM3: activeTrips.reduce((s, t) => s + (parseFloat(t.loadMeters) || 0), 0).toFixed(2),
  };

  const getCumulativeByLocation = () => {
    const locMap = new Map();
    return [...filteredTrips]
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(trip => {
        const loc = trip.pourLocation || 'بدون موقع';
        const cur = locMap.get(loc) || 0;
        const nxt = trip.isCancelled ? cur : cur + (parseFloat(trip.loadMeters) || 0);
        if (!trip.isCancelled) locMap.set(loc, nxt);
        return { ...trip, cumulativeByLocation: nxt };
      });
  };
  const tripsWithCumulative = getCumulativeByLocation();

  // ================================================================
  // ✅ الإصلاح الجوهري في fetchRangeSummary: إرسال startDate و endDate
  // ================================================================
  const fetchRangeSummary = useCallback(async () => {
    if (!rangeStationId || !rangeStartDateTime || !rangeEndDateTime) {
      setError('يرجى اختيار المحطة وتاريخ/وقت البدء والانتهاء');
      setTimeout(() => setError(null), 3000);
      return;
    }
    setRangeLoading(true);
    setError(null);
    setRangeFetchedCount(0);

    try {
      const params = new URLSearchParams();
      params.append('stationId', rangeStationId);
      params.append('showCancelled', 'true');

      // ✅ إضافة فلتر التاريخ في الـ API
      const startISO = new Date(rangeStartDateTime).toISOString();
      const endISO   = new Date(rangeEndDateTime).toISOString();
      params.append('startDate', startISO);
      params.append('endDate', endISO);

      const res = await fetch(
        `${API_BASE}/trib-movement/trips?${params.toString()}`,
        { headers: { Authorization: `Bearer ${getToken_()}` } }
      );

      if (res.status === 401) { logout(); navigate('/'); return; }
      const data = await res.json();

      if (!data.success) {
        setError(data.message || 'حدث خطأ في جلب البيانات');
        return;
      }

      const allTrips = data.data || [];
      setRangeFetchedCount(allTrips.length);
      setRangeRawTrips(allTrips);

      // ✅ بناء قوائم السائقين والعربيات باستخدام driverCode
      setRangeAllDrivers(buildDriversList(allTrips));
      const trucks = [...new Set(allTrips.map(t => t.truckCode || t.mixerName).filter(Boolean))].sort();
      setRangeAllTrucks(trucks);

      // تطبيق الفلاتر
      const { summary, driverSummary } = recomputeRange(allTrips, {
        pourLocId: rangePourLocationId,
        driverCode: rangeDriverCode,
        driverSearch: rangeDriverSearch,
        truckCode: rangeTruckCode,
      });
      setRangeSummary(summary);
      setRangeDriverSummary(driverSummary);

    } catch (err) {
      console.error('fetchRangeSummary error:', err);
      setError('حدث خطأ في جلب البيانات');
    } finally {
      setRangeLoading(false);
    }
  }, [
    rangeStationId, rangeStartDateTime, rangeEndDateTime,
    rangePourLocationId, rangeDriverCode, rangeDriverSearch, rangeTruckCode,
    getToken_, logout, navigate, recomputeRange, buildDriversList
  ]);

  const applyRangeFilters = useCallback(() => {
    if (!rangeRawTrips.length) return;
    const { summary, driverSummary } = recomputeRange(rangeRawTrips, {
      pourLocId: rangePourLocationId,
      driverCode: rangeDriverCode,
      driverSearch: rangeDriverSearch,
      truckCode: rangeTruckCode,
    });
    setRangeSummary(summary);
    setRangeDriverSummary(driverSummary);
  }, [rangeRawTrips, rangePourLocationId, rangeDriverCode, rangeDriverSearch, rangeTruckCode, recomputeRange]);

  // ── PDF Export ──
  const handleExportPDF = useCallback(async () => {
    const elementId   = activeTab === 'single' ? 'bon-content' : 'range-content';
    const stationName = stations.find(s => String(s._id || s.id) === String(activeTab === 'single' ? selectedStationId : rangeStationId))?.name || 'تقرير';
    const dateLabel   = activeTab === 'single'
      ? `${singleStartDateTime}_to_${singleEndDateTime}`
      : `${rangeStartDateTime}_to_${rangeEndDateTime}`;
    const fileName = `NileMix_BON_${stationName}_${dateLabel}.pdf`.replace(/\s+/g, '_').replace(/:/g, '-');
    setPdfExporting(true);
    try {
      await exportElementToPDF(elementId, fileName);
      setSuccess('تم تصدير PDF بنجاح');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('فشل تصدير PDF: ' + (err.message || 'حدث خطأ'));
      setTimeout(() => setError(null), 4000);
    } finally {
      setPdfExporting(false);
    }
  }, [activeTab, selectedStationId, rangeStationId, singleStartDateTime, singleEndDateTime, rangeStartDateTime, rangeEndDateTime, stations]);

  // ── Save Settings ──
  const saveReportSettings = useCallback(async () => {
    if (!selectedStationId || !singleStartDateTime) {
      setError('يرجى اختيار المحطة والتاريخ');
      setTimeout(() => setError(null), 2000);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/production-report/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({
          stationId: selectedStationId,
          date: singleStartDateTime.split('T')[0],
          invoiceNumber, voltage, pump, accountingNotes
        }),
      });
      if (res.ok) { setSuccess('تم حفظ البيانات'); setTimeout(() => setSuccess(null), 3000); }
      else { setError('فشل في الحفظ'); setTimeout(() => setError(null), 2000); }
    } catch {
      setError('حدث خطأ'); setTimeout(() => setError(null), 2000);
    } finally {
      setLoading(false);
    }
  }, [selectedStationId, singleStartDateTime, invoiceNumber, voltage, pump, accountingNotes, getToken_]);

  const fetchReportSettings = useCallback(async () => {
    if (!selectedStationId || !singleStartDateTime) return;
    try {
      const res = await fetch(
        `${API_BASE}/production-report/settings?stationId=${selectedStationId}&date=${singleStartDateTime.split('T')[0]}`,
        { headers: { Authorization: `Bearer ${getToken_()}` } }
      );
      const data = await res.json();
      if (data.success && data.data) {
        setInvoiceNumber(data.data.invoiceNumber || '');
        setVoltage(data.data.voltage || '');
        setPump(data.data.pump || '');
        setAccountingNotes(data.data.accountingNotes || '');
      }
    } catch { /* silent */ }
  }, [selectedStationId, singleStartDateTime, getToken_]);

  // ── Fetch Stations ──
  const fetchStations = useCallback(async () => {
    try {
      const res  = await fetch(`${API_BASE}/trib-movement/stations`, { headers: { Authorization: `Bearer ${getToken_()}` } });
      const data = await res.json();
      if (Array.isArray(data)) setStations(data);
      else if (data.data) setStations(data.data);
    } catch { /* silent */ }
  }, [getToken_]);

  // ── Fetch Pour Locations ──
  const fetchPourLocations = useCallback(async (stationId, setter) => {
    if (!stationId) { setter([]); return; }
    try {
      const res  = await fetch(
        `${API_BASE}/trib-movement/pour-locations/station/${stationId}`,
        { headers: { Authorization: `Bearer ${getToken_()}` } }
      );
      const data = await res.json();
      setter(data.success ? (data.data || []) : []);
    } catch { setter([]); }
  }, [getToken_]);

  // ── Toggle Cancel ──
  const toggleCancelTrip = async (tripId, currentCancelled) => {
    if (!canCancel) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips/${tripId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ cancelled: !currentCancelled }),
      });
      if (res.ok) {
        setTrips(prev => prev.map(t => t._id === tripId ? { ...t, isCancelled: !currentCancelled } : t));
        setSingleRawTrips(prev => prev.map(t => t._id === tripId ? { ...t, isCancelled: !currentCancelled } : t));
        setSuccess(!currentCancelled ? 'تم إلغاء التربة' : 'تم استعادة التربة');
        setTimeout(() => setSuccess(null), 2000);
      } else {
        const e = await res.json();
        setError(e.message || 'فشل التحديث');
        setTimeout(() => setError(null), 2000);
      }
    } catch {
      setError('فشل التحديث');
      setTimeout(() => setError(null), 2000);
    } finally {
      setLoading(false);
    }
  };

  // ── Save Note ──
  const saveNote = async (tripId, noteText) => {
    if (!canEditNotes) return;
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips/${tripId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ notes: noteText }),
      });
      if (res.ok) {
        setNotes(prev => ({ ...prev, [tripId]: noteText }));
        setSuccess('تم حفظ الملاحظة');
        setTimeout(() => setSuccess(null), 1500);
      }
    } catch { /* silent */ }
  };

  // ── Open Day Detail (من Range إلى Single) ──
  const openDayDetail = (date) => {
    setSelectedStationId(rangeStationId);
    setSingleStartDateTime(`${date}T00:00`);
    setSingleEndDateTime(`${date}T23:59`);
    setActiveTab('single');
  };

  // ── Effects ──
  useEffect(() => { fetchStations(); }, [fetchStations]);

  useEffect(() => {
    if (isStationManager && user?.stationId) {
      const id = user.stationId?._id || user.stationId;
      setSelectedStationId(id);
      setRangeStationId(id);
    }
  }, [isStationManager, user]);

  useEffect(() => {
    if (selectedStationId) fetchPourLocations(selectedStationId, setPourLocations);
    else setPourLocations([]);
  }, [selectedStationId, fetchPourLocations]);

  useEffect(() => {
    if (rangeStationId) fetchPourLocations(rangeStationId, setRangePourLocations);
    else setRangePourLocations([]);
  }, [rangeStationId, fetchPourLocations]);

  // ✅ جلب التقرير تلقائياً عند تغيير المحطة أو الفترة الزمنية
  useEffect(() => {
    if (selectedStationId && singleStartDateTime && singleEndDateTime) {
      fetchTrips();
      fetchReportSettings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStationId, singleStartDateTime, singleEndDateTime]);

  // ── Helpers ──
  const getStationName = id => stations.find(s => String(s._id || s.id) === String(id))?.name || 'غير محدد';
  const fmtDate     = d => d ? new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }) : '—';
  const fmtDateTime = d => d ? new Date(d).toLocaleString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }) : '—';
  const fmtTime     = d => d ? new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—';

  const rangeTotals = {
    totalTrips:     rangeSummary.reduce((s, r) => s + r.totalTrips, 0),
    totalM3:        rangeSummary.reduce((s, r) => s + parseFloat(r.totalM3), 0).toFixed(2),
    cancelledTrips: rangeSummary.reduce((s, r) => s + r.cancelledTrips, 0),
  };

  const canExportPDF =
    (activeTab === 'single' && trips.length > 0 && selectedStationId) ||
    (activeTab === 'range'  && rangeSummary.length > 0);

  const singleActiveFilters = [selectedPourLocationId, selectedDriverCode, selectedDriverSearch, selectedTruckCode].some(Boolean);
  const rangeActiveFilters  = [rangePourLocationId, rangeDriverCode, rangeDriverSearch, rangeTruckCode].some(Boolean);

  const getPourLocationName = (id, list) => list.find(l => l._id === id)?.name || id;

  // ✅ الحصول على عرض السائق في الـ select
  const getDriverLabel = (d) => {
    if (d.code !== '—' && d.name !== '—') return `${d.code} — ${d.name}`;
    if (d.code !== '—') return d.code;
    return d.name;
  };

  // ✅ الحصول على اسم السائق المحدد للعرض في الـ badges
  const getSelectedDriverLabel = (filterVal, driversList) => {
    const found = driversList.find(d => d.filterValue === filterVal);
    return found ? getDriverLabel(found) : filterVal;
  };

  // ================================================================
  // BON Component
  // ================================================================
  const Bon = () => (
    <div className="bon" id="bon-content">
      <div className="bon-head">
        <div className="bon-head-logo">
          <img src={logo} alt="NileMix" />
          <div>
            <div className="bon-co-name">NileMix</div>
            <div className="bon-co-sub">شركة نايل مكس للخرسانة الجاهزة</div>
          </div>
        </div>
        <div className="bon-head-center">
          <div className="bon-head-title">بون إنتاج يومي</div>
          <div className="bon-head-subtitle">Daily Production Voucher</div>
          {selectedTruckCode && (
            <div style={{ marginTop: 6, fontSize: '0.7rem', fontWeight: 700, color: 'var(--md-on-primary-cont)', background: 'var(--md-primary-container)', padding: '2px 10px', borderRadius: 'var(--r-full)' }}>
              العربية: {selectedTruckCode}
            </div>
          )}
          {(selectedDriverCode || selectedDriverSearch) && (
            <div style={{ marginTop: 4, fontSize: '0.65rem', color: 'var(--md-on-surface-var)', background: 'var(--md-surface-variant)', padding: '2px 8px', borderRadius: 'var(--r-sm)' }}>
              👤 {selectedDriverCode
                ? getSelectedDriverLabel(selectedDriverCode, singleAllDrivers)
                : selectedDriverSearch}
            </div>
          )}
        </div>
        <div className="bon-head-meta">
          <div className="bon-meta-row">
            <span className="bon-meta-lbl">رقم البون</span>
            <span className="bon-meta-val">{invoiceNumber || '—'}</span>
          </div>
          <div className="bon-meta-row">
            <span className="bon-meta-lbl">الفترة</span>
            <span className="bon-meta-val" style={{ fontSize: '0.62rem' }}>
              {singleStartDateTime ? fmtDateTime(singleStartDateTime) : '—'} ← {singleEndDateTime ? fmtDateTime(singleEndDateTime) : '—'}
            </span>
          </div>
          <div className="bon-meta-row">
            <span className="bon-meta-lbl">طباعة</span>
            <span className="bon-meta-val">{fmtTime(new Date())}</span>
          </div>
        </div>
      </div>

      <div className="bon-strip">
        {[
          ['المحطة', getStationName(selectedStationId)],
          ['الجهد', voltage || '—'],
          ['المضخة', pump || '—'],
          ['ملاحظات', accountingNotes || '—']
        ].map(([lbl, val]) => (
          <div className="bon-strip-cell" key={lbl}>
            <div className="bon-strip-lbl">{lbl}</div>
            <div className="bon-strip-val">{val}</div>
          </div>
        ))}
      </div>

      <div className="bon-stats">
        <div className="bon-stat-cell">
          <div className="bon-stat-lbl">إجمالي</div>
          <div className="bon-stat-val">{stats.totalTrips}</div>
          <div className="bon-stat-unit">تربة</div>
        </div>
        <div className="bon-stat-cell">
          <div className="bon-stat-lbl">نشطة</div>
          <div className="bon-stat-val">{stats.totalActiveTrips}</div>
          <div className="bon-stat-unit">تربة</div>
        </div>
        <div className="bon-stat-cell accent">
          <div className="bon-stat-lbl">الكمية</div>
          <div className="bon-stat-val">{stats.totalM3}</div>
          <div className="bon-stat-unit">م³</div>
        </div>
        <div className="bon-stat-cell">
          <div className="bon-stat-lbl">ملغية</div>
          <div className="bon-stat-val" style={{ color: stats.totalCancelledTrips > 0 ? 'var(--md-error)' : 'inherit' }}>
            {stats.totalCancelledTrips || '—'}
          </div>
          <div className="bon-stat-unit">تربة</div>
        </div>
      </div>

      <table className="bon-tbl">
        <thead>
          <tr>
            <th>#</th>
            <th>كود السائق</th>
            <th>اسم السائق</th>
            <th>العربية</th>
            <th>الكمية م³</th>
            <th>التراكمي</th>
            <th>موقع الصبة</th>
            <th>الوقت</th>
            <th>رقم البون</th>
            <th>الحالة</th>
            <th>ملاحظات</th>
          </tr>
        </thead>
        <tbody>
          {tripsWithCumulative.map((trip, i) => (
            <tr key={trip._id} className={trip.isCancelled ? 'bon-cancelled' : ''}>
              <td>{i + 1}</td>
              <td><strong>{trip.driverCode || '—'}</strong></td>
              <td>{trip.driverName || '—'}</td>
              <td><strong>{trip.truckCode || trip.mixerName || '—'}</strong></td>
              <td><strong>{trip.loadMeters}</strong></td>
              <td style={{ fontWeight: 700, color: trip.isCancelled ? 'var(--md-outline-var)' : 'var(--md-primary)' }}>
                {!trip.isCancelled && trip.cumulativeByLocation
                  ? trip.cumulativeByLocation.toFixed(2)
                  : '—'}
              </td>
              <td>{trip.pourLocation || '—'}</td>
              <td>{fmtTime(trip.createdAt)}</td>
              <td>{trip.voucherNumber || '—'}</td>
              <td>
                {trip.isCancelled
                  ? <span style={{ color: 'var(--md-error)', fontSize: '0.65rem', fontWeight: 700 }}>ملغية</span>
                  : trip.status === 'reviewed'
                    ? <span style={{ color: 'var(--md-primary)', fontSize: '0.65rem', fontWeight: 700 }}>✓ مراجعة</span>
                    : <span style={{ color: 'var(--md-warning)', fontSize: '0.65rem', fontWeight: 700 }}>○ قيد المراجعة</span>}
              </td>
              <td style={{ fontSize: '0.66rem', color: 'var(--md-on-surface-var)' }}>
                {notes[trip._id] || trip.notes || '—'}
              </td>
            </tr>
          ))}
          <tr className="bon-total">
            <td colSpan="4" style={{ textAlign: 'right', paddingRight: 14 }}>الإجمالي</td>
            <td>{activeTrips.reduce((s, t) => s + (parseFloat(t.loadMeters) || 0), 0).toFixed(2)} م³</td>
            <td>{stats.totalM3} م³</td>
            <td colSpan="5"></td>
          </tr>
        </tbody>
      </table>

      <div className="bon-sigs">
        {['مدير الإنتاج', 'مسؤول المحطة', 'المدير المالي'].map(title => (
          <div className="bon-sig" key={title}>
            <div className="bon-sig-title">{title}</div>
            <div className="bon-sig-line">التوقيع / الختم</div>
          </div>
        ))}
      </div>
      <div className="bon-foot">
        <span>NileMix — وثيقة رسمية</span>
        <span>طُبع: {fmtDate(new Date())} — {fmtTime(new Date())}</span>
      </div>
    </div>
  );

  // ================================================================
  // RENDER
  // ================================================================
  return (
    <>
      <style>{CSS}</style>
      <div className="app">

        {pdfExporting && (
          <div className="pdf-overlay">
            <div className="spinner" style={{ width: 40, height: 40 }} />
            <p>جاري تجهيز PDF...</p>
          </div>
        )}

        {/* Top Bar */}
        <div className="topbar">
          <div className="topbar-inner">
            <img src={logo} alt="NileMix" className="topbar-logo" />
            <div className="topbar-info">
              <div className="topbar-title">تقرير الإنتاج اليومي</div>
              <div className="topbar-sub">نايل مكس للخرسانة الجاهزة</div>
            </div>
            <div className="topbar-actions">
              <button className="icon-btn no-print" title="رجوع"  onClick={() => navigate(-1)}><Ic.Back /></button>
              <button className="icon-btn no-print" title="تحديث" onClick={() => activeTab === 'single' ? fetchTrips() : fetchRangeSummary()}><Ic.Refresh /></button>
              <button className="icon-btn no-print" title="طباعة" onClick={() => window.print()}><Ic.Print /></button>
              {canExportPDF && (
                <button className="btn btn-primary btn-sm no-print" onClick={handleExportPDF} disabled={pdfExporting}>
                  <Ic.PDF /> PDF
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="page">

          {/* Tabs */}
          <div className="tabs no-print">
            <button className={`tab ${activeTab === 'single' ? 'active' : ''}`} onClick={() => setActiveTab('single')}>📅 يومي</button>
            <button className={`tab ${activeTab === 'range'  ? 'active' : ''}`} onClick={() => setActiveTab('range')}>📆 فترة زمنية</button>
          </div>

          {/* ══════════════════ TAB: SINGLE ══════════════════ */}
          {activeTab === 'single' && (
            <>
              <div className="card no-print">
                <div className="card-head"><div className="card-title">🔍 البحث</div></div>
                <div className="card-body">
                  <div className="form-grid">
                    <div className="field">
                      <label className="label">المحطة *</label>
                      <select className="select" value={selectedStationId}
                        onChange={e => { setSelectedStationId(e.target.value); setTrips([]); setSingleRawTrips([]); }}
                        disabled={isStationManager}>
                        <option value="">اختر المحطة</option>
                        {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label">من تاريخ ووقت *</label>
                      <input type="datetime-local" className="input"
                        value={singleStartDateTime}
                        onChange={e => setSingleStartDateTime(e.target.value)} />
                    </div>
                    <div className="field">
                      <label className="label">إلى تاريخ ووقت *</label>
                      <input type="datetime-local" className="input"
                        value={singleEndDateTime}
                        onChange={e => setSingleEndDateTime(e.target.value)} />
                    </div>
                  </div>

                  {/* فلاتر إضافية - تعمل على البيانات المجلوبة */}
                  {singleRawTrips.length > 0 && (
                    <>
                      <div className="section-divider" style={{ marginTop: 'var(--sp-4)' }}>
                        <Ic.Filter /> فلاتر إضافية (على {singleRawTrips.length} تربة مجلوبة)
                      </div>
                      <div className="form-grid">
                        <div className="field">
                          <label className="label"><Ic.Pin /> موقع الصبة</label>
                          <select className="select" value={selectedPourLocationId}
                            onChange={e => setSelectedPourLocationId(e.target.value)}
                            disabled={pourLocations.length === 0}>
                            <option value="">كل المواقع</option>
                            {pourLocations.map(l => (
                              <option key={l._id} value={l._id}>{l.name}{l.address ? ` — ${l.address}` : ''}</option>
                            ))}
                          </select>
                        </div>

                        <div className="field">
                          <label className="label"><Ic.Filter /> العربية (الميكسر)</label>
                          <select className="select" value={selectedTruckCode}
                            onChange={e => setSelectedTruckCode(e.target.value)}
                            disabled={singleAllTrucks.length === 0}>
                            <option value="">كل العربيات</option>
                            {singleAllTrucks.map(tc => <option key={tc} value={tc}>{tc}</option>)}
                          </select>
                        </div>

                        {/* ✅ فلتر السائق يستخدم filterValue = driverCode */}
                        <div className="field">
                          <label className="label"><Ic.Person /> اختيار سائق / موظف</label>
                          <select className="select" value={selectedDriverCode}
                            onChange={e => { setSelectedDriverCode(e.target.value); if (e.target.value) setSelectedDriverSearch(''); }}
                            disabled={singleAllDrivers.length === 0}>
                            <option value="">كل السائقين</option>
                            {singleAllDrivers.map(d => (
                              <option key={d.filterValue} value={d.filterValue}>
                                {getDriverLabel(d)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="field">
                          <label className="label"><Ic.Person /> أو ابحث بالاسم / الكود</label>
                          <input type="text" className="input"
                            value={selectedDriverSearch}
                            placeholder="اكتب جزء من الاسم أو الكود..."
                            onChange={e => { setSelectedDriverSearch(e.target.value); if (e.target.value) setSelectedDriverCode(''); }} />
                        </div>
                      </div>
                    </>
                  )}

                  <div style={{ marginTop: 'var(--sp-4)', display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary"
                      onClick={fetchTrips}
                      disabled={!selectedStationId || !singleStartDateTime || !singleEndDateTime || loading}>
                      {loading ? 'جاري التحميل...' : '🔍 عرض'}
                    </button>

                    {singleRawTrips.length > 0 && singleActiveFilters && (
                      <button className="btn btn-ghost btn-sm" onClick={applySingleFilters}>
                        ↺ تطبيق الفلاتر
                      </button>
                    )}

                    {singleActiveFilters && (
                      <button className="btn btn-ghost btn-sm" onClick={() => {
                        setSelectedPourLocationId('');
                        setSelectedDriverCode('');
                        setSelectedDriverSearch('');
                        setSelectedTruckCode('');
                        // إعادة عرض كل البيانات
                        setTrips(singleRawTrips);
                      }}>
                        ✕ إلغاء الفلاتر
                      </button>
                    )}
                  </div>

                  {/* شارات الفلاتر الفعالة */}
                  {singleActiveFilters && singleRawTrips.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'var(--sp-3)' }}>
                      {selectedPourLocationId && (
                        <span className="badge badge-ok">📍 {getPourLocationName(selectedPourLocationId, pourLocations)}</span>
                      )}
                      {(selectedDriverCode || selectedDriverSearch) && (
                        <span className="badge badge-ok">
                          👤 {selectedDriverCode
                            ? getSelectedDriverLabel(selectedDriverCode, singleAllDrivers)
                            : selectedDriverSearch}
                        </span>
                      )}
                      {selectedTruckCode && (
                        <span className="badge badge-ok">🚛 {selectedTruckCode}</span>
                      )}
                      <span className="badge badge-neutral">
                        {trips.length} من {singleRawTrips.length}
                      </span>
                    </div>
                  )}

                  {/* معلومة عدد البيانات المجلوبة */}
                  {fetchedCount > 0 && !loading && (
                    <div className="alert alert-info" style={{ marginTop: 'var(--sp-3)', marginBottom: 0 }}>
                      ℹ️ تم جلب {fetchedCount} تربة من الخادم في الفترة المحددة
                      {singleActiveFilters && ` — تعرض ${trips.length} بعد الفلاتر`}
                    </div>
                  )}
                </div>
              </div>

              {error   && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              {/* بيانات البون */}
              {selectedStationId && trips.length > 0 && (
                <div className="card no-print">
                  <div className="card-head">
                    <div className="card-title">📋 بيانات البون</div>
                    <button className="btn btn-primary btn-sm" onClick={saveReportSettings} disabled={loading}>
                      <Ic.Save /> حفظ
                    </button>
                  </div>
                  <div className="card-body">
                    <div className="form-grid">
                      <div className="field">
                        <label className="label">رقم بون الإنتاج</label>
                        <input type="text" className="input" value={invoiceNumber}
                          onChange={e => setInvoiceNumber(e.target.value)} placeholder="مثال: NM-2024-001" />
                      </div>
                      <div className="field">
                        <label className="label">الجهد (Voltage)</label>
                        <input type="text" className="input" value={voltage}
                          onChange={e => setVoltage(e.target.value)} placeholder="250 / 350" />
                      </div>
                      <div className="field">
                        <label className="label">المضخة (Pump)</label>
                        <input type="text" className="input" value={pump}
                          onChange={e => setPump(e.target.value)} placeholder="CP 100" />
                      </div>
                      <div className="field">
                        <label className="label">ملاحظات الحسابات</label>
                        <textarea className="textarea" value={accountingNotes}
                          onChange={e => setAccountingNotes(e.target.value)} rows="2" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* إحصائيات */}
              {selectedStationId && filteredTrips.length > 0 && (
                <div className="stats-row no-print">
                  <div className="stat">
                    <div className="stat-val">{stats.totalTrips}</div>
                    <div className="stat-label">إجمالي التربات</div>
                  </div>
                  <div className="stat">
                    <div className="stat-val accent">{stats.totalActiveTrips}</div>
                    <div className="stat-label">نشطة</div>
                  </div>
                  <div className="stat">
                    <div className="stat-val accent">{stats.totalM3}</div>
                    <div className="stat-label">إجمالي م³</div>
                  </div>
                  {stats.totalCancelledTrips > 0 && (
                    <div className="stat">
                      <div className="stat-val danger">{stats.totalCancelledTrips}</div>
                      <div className="stat-label">ملغية</div>
                    </div>
                  )}
                </div>
              )}

              {/* المحتوى الرئيسي */}
              {loading ? (
                <div className="loading"><div className="spinner" /></div>
              ) : !selectedStationId ? (
                <div className="card">
                  <div className="empty"><div className="empty-icon">📌</div><p>اختر المحطة لعرض البون</p></div>
                </div>
              ) : !singleStartDateTime || !singleEndDateTime ? (
                <div className="card">
                  <div className="empty"><div className="empty-icon">⏱</div><p>حدد تاريخ ووقت البداية والانتهاء</p></div>
                </div>
              ) : trips.length === 0 && fetchedCount === 0 ? (
                <div className="card">
                  <div className="empty"><div className="empty-icon">📭</div><p>لا توجد تربات في الفترة المحددة</p></div>
                </div>
              ) : trips.length === 0 && fetchedCount > 0 ? (
                <div className="card">
                  <div className="empty">
                    <div className="empty-icon">🔍</div>
                    <p>لا توجد تربات تطابق الفلاتر المحددة</p>
                    <p style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--md-outline-var)' }}>
                      يوجد {fetchedCount} تربة في الفترة المحددة — جرب تغيير الفلاتر
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* البون الرسمي */}
                  <div className="card">
                    <div className="card-head">
                      <div className="card-title">📄 البون الرسمي</div>
                      <div className="no-print" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge badge-neutral">
                          📅 {singleStartDateTime ? fmtDateTime(singleStartDateTime) : '—'} ← {singleEndDateTime ? fmtDateTime(singleEndDateTime) : '—'}
                        </span>
                        <span className="badge badge-ok">{stats.totalActiveTrips} نشطة</span>
                        {stats.totalCancelledTrips > 0 && (
                          <span className="badge badge-danger">{stats.totalCancelledTrips} ملغية</span>
                        )}
                      </div>
                    </div>
                    <Bon />
                  </div>

                  {/* جدول الإجراءات */}
                  {canCancel && (
                    <div className="card no-print">
                      <div className="card-head"><div className="card-title">⚙️ إجراءات التربات</div></div>
                      <div className="card-body" style={{ padding: 0 }}>
                        <div className="tbl-wrap">
                          <table className="tbl">
                            <thead>
                              <tr>
                                <th>#</th><th>السائق</th><th>العربية</th><th>الكمية</th>
                                <th>الموقع</th><th>الوقت</th><th>الحالة</th><th>ملاحظات</th><th>إجراء</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tripsWithCumulative.map((trip, idx) => (
                                <tr key={trip._id} className={trip.isCancelled ? 'cancelled' : ''}>
                                  <td>{idx + 1}</td>
                                  <td>
                                    <strong>{trip.driverCode || '—'}</strong>
                                    {trip.driverName && <span style={{ marginRight: 4, color: 'var(--md-on-surface-var)' }}>{trip.driverName}</span>}
                                  </td>
                                  <td><strong>{trip.truckCode || trip.mixerName || '—'}</strong></td>
                                  <td><strong>{trip.loadMeters}</strong> م³</td>
                                  <td>{trip.pourLocation || '—'}</td>
                                  <td>{fmtTime(trip.createdAt)}</td>
                                  <td>
                                    {trip.isCancelled
                                      ? <span className="badge badge-danger">ملغية</span>
                                      : trip.status === 'reviewed'
                                        ? <span className="badge badge-ok">مراجعة</span>
                                        : <span className="badge badge-warn">قيد المراجعة</span>}
                                  </td>
                                  <td>
                                    {canEditNotes ? (
                                      <textarea rows="1"
                                        style={{
                                          width: 100, fontSize: '0.7rem', fontFamily: 'var(--font-ar)',
                                          border: '1px solid var(--md-outline-var)', borderRadius: 6,
                                          padding: '4px 6px', resize: 'vertical', background: 'var(--md-background)'
                                        }}
                                        value={notes[trip._id] || trip.notes || ''}
                                        onChange={e => setNotes(prev => ({ ...prev, [trip._id]: e.target.value }))}
                                        onBlur={e => saveNote(trip._id, e.target.value)}
                                        disabled={trip.isCancelled} />
                                    ) : (
                                      <span style={{ fontSize: '0.7rem' }}>{trip.notes || '—'}</span>
                                    )}
                                  </td>
                                  <td>
                                    {trip.isCancelled
                                      ? <button className="act-btn act-restore" onClick={() => toggleCancelTrip(trip._id, true)}>استعادة</button>
                                      : <button className="act-btn act-cancel"  onClick={() => toggleCancelTrip(trip._id, false)}>إلغاء</button>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* ══════════════════ TAB: RANGE ══════════════════ */}
          {activeTab === 'range' && (
            <>
              <div className="card no-print">
                <div className="card-head"><div className="card-title">📆 نطاق زمني مفصل</div></div>
                <div className="card-body">
                  <div className="form-grid">
                    <div className="field">
                      <label className="label">المحطة *</label>
                      <select className="select" value={rangeStationId}
                        onChange={e => { setRangeStationId(e.target.value); setRangeRawTrips([]); setRangeSummary([]); }}
                        disabled={isStationManager}>
                        <option value="">اختر المحطة</option>
                        {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label">من تاريخ ووقت *</label>
                      <input type="datetime-local" className="input"
                        value={rangeStartDateTime}
                        onChange={e => setRangeStartDateTime(e.target.value)} />
                    </div>
                    <div className="field">
                      <label className="label">إلى تاريخ ووقت *</label>
                      <input type="datetime-local" className="input"
                        value={rangeEndDateTime}
                        onChange={e => setRangeEndDateTime(e.target.value)} />
                    </div>
                  </div>

                  {/* فلاتر الـ Range */}
                  {rangeRawTrips.length > 0 && (
                    <>
                      <div className="section-divider" style={{ marginTop: 'var(--sp-4)' }}>
                        <Ic.Filter /> فلاتر إضافية (على {rangeRawTrips.length} تربة مجلوبة)
                      </div>
                      <div className="form-grid">
                        <div className="field">
                          <label className="label"><Ic.Pin /> موقع الصبة</label>
                          <select className="select" value={rangePourLocationId}
                            onChange={e => setRangePourLocationId(e.target.value)}
                            disabled={rangePourLocations.length === 0}>
                            <option value="">كل المواقع</option>
                            {rangePourLocations.map(l => (
                              <option key={l._id} value={l._id}>{l.name}{l.address ? ` — ${l.address}` : ''}</option>
                            ))}
                          </select>
                        </div>

                        <div className="field">
                          <label className="label"><Ic.Filter /> العربية (الميكسر)</label>
                          <select className="select" value={rangeTruckCode}
                            onChange={e => setRangeTruckCode(e.target.value)}
                            disabled={rangeAllTrucks.length === 0}>
                            <option value="">كل العربيات</option>
                            {rangeAllTrucks.map(tc => <option key={tc} value={tc}>{tc}</option>)}
                          </select>
                        </div>

                        {/* ✅ فلتر السائق بـ driverCode */}
                        <div className="field">
                          <label className="label"><Ic.Person /> اختيار سائق / موظف</label>
                          <select className="select" value={rangeDriverCode}
                            onChange={e => { setRangeDriverCode(e.target.value); if (e.target.value) setRangeDriverSearch(''); }}
                            disabled={rangeAllDrivers.length === 0}>
                            <option value="">كل السائقين</option>
                            {rangeAllDrivers.map(d => (
                              <option key={d.filterValue} value={d.filterValue}>
                                {getDriverLabel(d)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="field">
                          <label className="label"><Ic.Person /> أو ابحث بالاسم / الكود</label>
                          <input type="text" className="input"
                            value={rangeDriverSearch}
                            placeholder="اكتب جزء من الاسم أو الكود..."
                            onChange={e => { setRangeDriverSearch(e.target.value); if (e.target.value) setRangeDriverCode(''); }} />
                        </div>
                      </div>
                    </>
                  )}

                  <div style={{ marginTop: 'var(--sp-4)', display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary"
                      onClick={fetchRangeSummary}
                      disabled={!rangeStationId || !rangeStartDateTime || !rangeEndDateTime || rangeLoading}>
                      {rangeLoading ? 'جاري التحميل...' : '🔍 عرض النتائج'}
                    </button>

                    {rangeRawTrips.length > 0 && rangeActiveFilters && (
                      <button className="btn btn-ghost btn-sm" onClick={applyRangeFilters}>
                        ↺ تطبيق الفلاتر
                      </button>
                    )}

                    {rangeActiveFilters && (
                      <button className="btn btn-ghost btn-sm" onClick={() => {
                        setRangePourLocationId('');
                        setRangeDriverCode('');
                        setRangeDriverSearch('');
                        setRangeTruckCode('');
                        // إعادة حساب بدون فلاتر
                        const { summary, driverSummary } = recomputeRange(rangeRawTrips, {
                          pourLocId: '', driverCode: '', driverSearch: '', truckCode: ''
                        });
                        setRangeSummary(summary);
                        setRangeDriverSummary(driverSummary);
                      }}>
                        ✕ إلغاء الفلاتر
                      </button>
                    )}
                  </div>

                  {/* شارات الفلاتر الفعالة */}
                  {rangeActiveFilters && rangeRawTrips.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'var(--sp-3)' }}>
                      {rangePourLocationId && (
                        <span className="badge badge-ok">📍 {getPourLocationName(rangePourLocationId, rangePourLocations)}</span>
                      )}
                      {(rangeDriverCode || rangeDriverSearch) && (
                        <span className="badge badge-ok">
                          👤 {rangeDriverCode
                            ? getSelectedDriverLabel(rangeDriverCode, rangeAllDrivers)
                            : rangeDriverSearch}
                        </span>
                      )}
                      {rangeTruckCode && (
                        <span className="badge badge-ok">🚛 {rangeTruckCode}</span>
                      )}
                    </div>
                  )}

                  {/* معلومة عدد البيانات المجلوبة */}
                  {rangeFetchedCount > 0 && !rangeLoading && (
                    <div className="alert alert-info" style={{ marginTop: 'var(--sp-3)', marginBottom: 0 }}>
                      ℹ️ تم جلب {rangeFetchedCount} تربة من الخادم في الفترة المحددة
                    </div>
                  )}
                </div>
              </div>

              {error   && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              {rangeLoading ? (
                <div className="loading"><div className="spinner" /></div>
              ) : rangeSummary.length > 0 ? (
                <div id="range-content">
                  <div className="card">
                    <div className="card-head">
                      <div className="card-title">📊 ملخص — {getStationName(rangeStationId)}</div>
                      <div className="no-print" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="badge badge-neutral">{rangeSummary.length} يوم</span>
                        {rangePourLocationId && <span className="badge badge-ok">📍 {getPourLocationName(rangePourLocationId, rangePourLocations)}</span>}
                        {(rangeDriverCode || rangeDriverSearch) && (
                          <span className="badge badge-ok">
                            👤 {rangeDriverCode ? getSelectedDriverLabel(rangeDriverCode, rangeAllDrivers) : rangeDriverSearch}
                          </span>
                        )}
                        {rangeTruckCode && <span className="badge badge-ok">🚛 {rangeTruckCode}</span>}
                        <button className="btn btn-primary btn-sm" onClick={handleExportPDF} disabled={pdfExporting}>
                          <Ic.PDF /> {pdfExporting ? '...' : 'PDF'}
                        </button>
                      </div>
                    </div>
                    <div className="card-body">

                      {/* رأس التقرير */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--sp-4)', paddingBottom: 'var(--sp-4)', borderBottom: '1px solid var(--md-outline-var)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                          <img src={logo} alt="NileMix" style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 8, background: 'var(--md-background)', padding: 4 }} />
                          <div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--md-on-surface)' }}>NileMix — ملخص فترة</div>
                            <div style={{ fontSize: '0.62rem', color: 'var(--md-on-surface-var)', marginTop: 2 }}>
                              {fmtDateTime(rangeStartDateTime)} — {fmtDateTime(rangeEndDateTime)} | {getStationName(rangeStationId)}
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'left', fontSize: '0.62rem', color: 'var(--md-outline-var)' }}>
                          <div>{fmtDate(new Date())}</div>
                          <div>{fmtTime(new Date())}</div>
                        </div>
                      </div>

                      {/* إحصائيات */}
                      <div className="stats-row" style={{ marginBottom: 'var(--sp-5)' }}>
                        <div className="stat">
                          <div className="stat-val">{rangeTotals.totalTrips}</div>
                          <div className="stat-label">إجمالي التربات</div>
                        </div>
                        <div className="stat">
                          <div className="stat-val accent">{rangeTotals.totalTrips - rangeTotals.cancelledTrips}</div>
                          <div className="stat-label">نشطة</div>
                        </div>
                        <div className="stat">
                          <div className="stat-val accent">{rangeTotals.totalM3}</div>
                          <div className="stat-label">إجمالي م³</div>
                        </div>
                        {rangeTotals.cancelledTrips > 0 && (
                          <div className="stat">
                            <div className="stat-val danger">{rangeTotals.cancelledTrips}</div>
                            <div className="stat-label">ملغية</div>
                          </div>
                        )}
                        {rangeDriverSummary.length > 0 && (
                          <div className="stat">
                            <div className="stat-val" style={{ fontSize: '1.3rem' }}>{rangeDriverSummary.length}</div>
                            <div className="stat-label">سائق / موظف</div>
                          </div>
                        )}
                      </div>

                      {/* جدول الأيام */}
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--md-on-surface-var)', marginBottom: 'var(--sp-2)' }}>📅 ملخص الأيام</div>
                      <div className="tbl-wrap">
                        <table className="tbl">
                          <thead>
                            <tr>
                              <th>#</th><th>التاريخ</th><th>نشطة</th><th>الكمية م³</th><th>ملغية</th>
                              <th className="no-print">تفاصيل</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rangeSummary.map((row, i) => (
                              <tr key={row.date}>
                                <td>{i + 1}</td>
                                <td>
                                  <strong>{fmtDate(row.date)}</strong>
                                  <span style={{ fontSize: '0.65rem', color: 'var(--md-outline-var)', marginRight: 6 }}>
                                    {new Date(row.date).toLocaleDateString('ar-EG', { weekday: 'short' })}
                                  </span>
                                </td>
                                <td><strong>{row.totalTrips - row.cancelledTrips}</strong></td>
                                <td><strong>{row.totalM3}</strong></td>
                                <td>
                                  {row.cancelledTrips > 0
                                    ? <span className="badge badge-danger">{row.cancelledTrips}</span>
                                    : <span style={{ color: 'var(--md-outline-var)' }}>—</span>}
                                </td>
                                <td className="no-print">
                                  <button className="act-btn act-detail" onClick={() => openDayDetail(row.date)}>
                                    تفاصيل
                                  </button>
                                </td>
                              </tr>
                            ))}
                            <tr className="total-row">
                              <td colSpan="2"><strong>الإجمالي</strong></td>
                              <td><strong>{rangeTotals.totalTrips - rangeTotals.cancelledTrips}</strong></td>
                              <td><strong>{rangeTotals.totalM3} م³</strong></td>
                              <td><strong>{rangeTotals.cancelledTrips || '—'}</strong></td>
                              <td className="no-print"></td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* جدول السائقين */}
                      {rangeDriverSummary.length > 0 && (
                        <>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--md-on-surface-var)', margin: 'var(--sp-5) 0 var(--sp-2)' }}>
                            👤 ملخص السائقين / الموظفين
                          </div>
                          <div className="tbl-wrap">
                            <table className="tbl">
                              <thead>
                                <tr>
                                  <th>#</th><th>الكود</th><th>الاسم</th>
                                  <th>إجمالي</th><th>نشطة</th><th>الكمية م³</th><th>ملغية</th>
                                </tr>
                              </thead>
                              <tbody>
                                {rangeDriverSummary.map((d, i) => (
                                  <tr key={`${d.driverCode}-${d.driverName}`}>
                                    <td>{i + 1}</td>
                                    <td><strong>{d.driverCode}</strong></td>
                                    <td>{d.driverName}</td>
                                    <td>{d.totalTrips}</td>
                                    <td><strong style={{ color: 'var(--md-primary)' }}>{d.activeTrips}</strong></td>
                                    <td><strong>{d.totalM3}</strong></td>
                                    <td>
                                      {d.cancelledTrips > 0
                                        ? <span className="badge badge-danger">{d.cancelledTrips}</span>
                                        : <span style={{ color: 'var(--md-outline-var)' }}>—</span>}
                                    </td>
                                  </tr>
                                ))}
                                <tr className="total-row">
                                  <td colSpan="3"><strong>الإجمالي</strong></td>
                                  <td><strong>{rangeDriverSummary.reduce((s, d) => s + d.totalTrips, 0)}</strong></td>
                                  <td><strong>{rangeDriverSummary.reduce((s, d) => s + d.activeTrips, 0)}</strong></td>
                                  <td><strong>{rangeDriverSummary.reduce((s, d) => s + parseFloat(d.totalM3), 0).toFixed(2)} م³</strong></td>
                                  <td><strong>{rangeDriverSummary.reduce((s, d) => s + d.cancelledTrips, 0) || '—'}</strong></td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}

                      {/* توقيعات */}
                      <div className="bon-sigs" style={{ marginTop: 'var(--sp-5)' }}>
                        {['مدير الإنتاج', 'مسؤول المحطة', 'المدير المالي'].map(title => (
                          <div className="bon-sig" key={title}>
                            <div className="bon-sig-title">{title}</div>
                            <div className="bon-sig-line">التوقيع / الختم</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bon-foot">
                      <span>NileMix — وثيقة رسمية</span>
                      <span>طُبع: {fmtDate(new Date())} — {fmtTime(new Date())}</span>
                    </div>
                  </div>
                </div>
              ) : rangeStationId && rangeStartDateTime && rangeEndDateTime && !rangeLoading ? (
                <div className="card">
                  <div className="empty"><div className="empty-icon">📭</div><p>لا توجد بيانات في هذه الفترة</p></div>
                </div>
              ) : (
                <div className="card">
                  <div className="empty"><div className="empty-icon">📌</div><p>اختر المحطة والفترة الزمنية لعرض الملخص</p></div>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </>
  );
};

export default DailyProductionReport;
