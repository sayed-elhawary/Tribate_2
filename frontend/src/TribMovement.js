// frontend/src/TribMovement.js
import { useState, useEffect, useCallback, useRef, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import logo from './logo.png';

const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://192.168.1.172:5000/api';

const formatEgyptDateTime = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleString('ar-EG', {
    timeZone: 'Africa/Cairo',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
};

const formatEgyptDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('ar-EG', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
  });
};

/* ══════════════════════════════════════════════
   MATERIAL DESIGN 3 — ANDROID STYLE CSS (OPTIMIZED)
══════════════════════════════════════════════ */
const CSS_TEXT = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600;700;800;900&family=Noto+Sans:wght@400;500;600;700&display=swap');

*, *::before, *::after {
  margin: 0; padding: 0; box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
}

:root {
  --md-primary: #1A6B5A;
  --md-on-primary: #FFFFFF;
  --md-primary-container: #D0F4EA;
  --md-on-primary-cont: #00201A;
  --md-secondary: #4B635B;
  --md-on-secondary: #FFFFFF;
  --md-sec-container: #CCE8DD;
  --md-on-sec-cont: #071F18;
  --md-tertiary: #3D6374;
  --md-on-tertiary: #FFFFFF;
  --md-tert-container: #C1E8FC;
  --md-error: #B3261E;
  --md-on-error: #FFFFFF;
  --md-error-container: #F9DEDC;
  --md-on-error-cont: #410E0B;
  --md-background: #F0F7F4;
  --md-on-bg: #191C1B;
  --md-surface: #F7FBF9;
  --md-on-surface: #191C1B;
  --md-surface-variant: #DBE5DF;
  --md-on-surface-var: #3F4945;
  --md-outline: #6F7975;
  --md-outline-var: #BEC9C3;
  --md-inverse-surface: #2D3330;
  --md-inverse-on-surf: #EBF1EE;
  --md-shadow: #000000;
  --md-scrim: rgba(0,0,0,0.40);
  
  --elev-0: none;
  --elev-1: 0px 1px 2px rgba(0,0,0,0.10), 0px 1px 3px 1px rgba(0,0,0,0.07);
  --elev-2: 0px 1px 2px rgba(0,0,0,0.10), 0px 2px 6px 2px rgba(0,0,0,0.08);
  --elev-3: 0px 4px 8px 3px rgba(0,0,0,0.10), 0px 1px 3px rgba(0,0,0,0.10);
  --elev-4: 0px 6px 10px 4px rgba(0,0,0,0.10), 0px 2px 3px rgba(0,0,0,0.10);
  --elev-5: 0px 8px 12px 6px rgba(0,0,0,0.10), 0px 4px 4px rgba(0,0,0,0.10);
  
  --r-xs: 4px;
  --r-sm: 8px;
  --r-md: 12px;
  --r-lg: 16px;
  --r-xl: 28px;
  --r-full: 50px;
  
  --tr-fast: 0.12s cubic-bezier(0.2, 0, 0, 1);
  --tr-std: 0.25s cubic-bezier(0.2, 0, 0, 1);
  
  --font-ar: 'Noto Sans Arabic', sans-serif;
  --font-en: 'Noto Sans', sans-serif;
  --bottom-nav-h: 80px;
}

html { height: 100%; }
body {
  background: var(--md-background);
  font-family: var(--font-ar);
  direction: rtl;
  height: 100%;
  overflow-x: hidden;
}

.tm-root {
  min-height: 100dvh;
  background: var(--md-background);
  direction: rtl;
  font-family: var(--font-ar);
  padding-bottom: calc(var(--bottom-nav-h) + env(safe-area-inset-bottom, 0px));
}

/* ─── TOP APP BAR ─── */
.tm-top-bar {
  position: sticky;
  top: 0;
  z-index: 200;
  background: var(--md-surface);
  border-bottom: 1px solid var(--md-outline-var);
  box-shadow: var(--elev-1);
  padding: 0 4px;
  height: 64px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding-top: env(safe-area-inset-top, 0px);
}
.tm-top-bar-start {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.tm-top-bar-center {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
}
.tm-top-bar-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--md-on-surface);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm-top-bar-sub {
  font-size: 0.68rem;
  color: var(--md-on-surface-var);
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tm-top-bar-end {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

/* ─── ICON BUTTON ─── */
.tm-icon-btn {
  position: relative;
  width: 48px;
  min-width: 48px;
  height: 48px;
  border-radius: var(--r-full);
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background var(--tr-fast);
  overflow: hidden;
  flex-shrink: 0;
  touch-action: manipulation;
}
.tm-icon-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--md-on-surface);
  opacity: 0;
  border-radius: inherit;
  transition: opacity var(--tr-fast);
}
.tm-icon-btn:active::before { opacity: 0.12; }
.tm-icon-btn svg {
  width: 22px;
  height: 22px;
  stroke: var(--md-on-surface-var);
  fill: none;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  position: relative;
  z-index: 1;
  pointer-events: none;
}
.tm-icon-btn.danger svg { stroke: var(--md-error); }
.tm-icon-btn.primary svg { stroke: var(--md-primary); }

/* ─── NOTIFICATION BADGE ─── */
.tm-notif-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  background: var(--md-error);
  color: var(--md-on-error);
  font-family: var(--font-en);
  font-size: 10px;
  font-weight: 700;
  min-width: 18px;
  height: 18px;
  border-radius: var(--r-full);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  border: 2px solid var(--md-surface);
  line-height: 1;
  z-index: 2;
}

.tm-logo {
  width: 36px;
  height: 36px;
  border-radius: var(--r-md);
  object-fit: contain;
}

.tm-live-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--md-primary-container);
  color: var(--md-on-primary-cont);
  border-radius: var(--r-full);
  padding: 4px 12px;
  font-size: 0.68rem;
  font-weight: 600;
  white-space: nowrap;
}
.tm-live-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  background: var(--md-primary);
  animation: livePulse 2s ease-in-out infinite;
}
@keyframes livePulse {
  0%,100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.5); opacity: 0.7; }
}

.tm-body {
  padding: 12px 12px 20px;
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ─── BOTTOM NAVIGATION ─── */
.tm-bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 200;
  background: var(--md-surface);
  border-top: 1px solid var(--md-outline-var);
  box-shadow: 0px -1px 2px rgba(0,0,0,0.08);
  height: var(--bottom-nav-h);
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  padding: 0 8px;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.tm-nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 12px;
  padding-bottom: 16px;
  gap: 4px;
  cursor: pointer;
  background: none;
  border: none;
  font-family: var(--font-ar);
  min-width: 0;
  position: relative;
  touch-action: manipulation;
}
.tm-nav-indicator {
  position: relative;
  width: 64px;
  height: 32px;
  border-radius: var(--r-full);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background var(--tr-std);
}
.tm-nav-item.active .tm-nav-indicator {
  background: var(--md-primary-container);
}
.tm-nav-indicator svg {
  width: 22px; height: 22px;
  stroke: var(--md-on-surface-var);
  fill: none;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: stroke var(--tr-std);
  pointer-events: none;
}
.tm-nav-item.active .tm-nav-indicator svg { stroke: var(--md-on-primary-cont); }
.tm-nav-label {
  font-size: 0.68rem;
  font-weight: 500;
  color: var(--md-on-surface-var);
  white-space: nowrap;
  transition: color var(--tr-std), font-weight var(--tr-std);
}
.tm-nav-item.active .tm-nav-label { color: var(--md-on-surface); font-weight: 700; }

/* ─── CARDS ─── */
.tm-card {
  background: var(--md-surface);
  border-radius: var(--r-xl);
  box-shadow: var(--elev-1);
  overflow: hidden;
  border: 1px solid var(--md-outline-var);
}
.tm-card-header {
  padding: 16px 20px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--md-outline-var);
}
.tm-card-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tm-card-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--r-md);
  background: var(--md-primary-container);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.tm-card-icon svg {
  width: 18px; height: 18px;
  stroke: var(--md-primary);
  fill: none;
  stroke-width: 2;
}
.tm-card-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--md-on-surface);
}
.tm-card-body {
  padding: 16px 20px;
}

/* ─── SNACKBAR / ALERTS ─── */
.tm-snackbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: var(--r-md);
  font-size: 0.82rem;
  font-weight: 500;
  line-height: 1.5;
  box-shadow: var(--elev-3);
}
.tm-snackbar.error {
  background: var(--md-error-container);
  color: var(--md-on-error-cont);
}
.tm-snackbar.success {
  background: var(--md-primary-container);
  color: var(--md-on-primary-cont);
}
.tm-flash-new {
  background: var(--md-primary-container);
  color: var(--md-on-primary-cont);
  border-radius: var(--r-md);
  padding: 10px 16px;
  font-size: 0.84rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: var(--elev-2);
  animation: slideDown 0.3s cubic-bezier(0.2, 0, 0, 1);
}
@keyframes slideDown {
  from { transform: translateY(-12px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

/* ─── FORM FIELDS ─── */
.tm-grid { display: grid; gap: 12px; grid-template-columns: 1fr; }
.tm-grid-2 { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.tm-field { display: flex; flex-direction: column; gap: 6px; }
.tm-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--md-primary);
  letter-spacing: 0.03em;
}
.tm-input, .tm-select, .tm-textarea {
  position: relative;
  padding: 13px 14px;
  border: 2px solid var(--md-outline-var);
  border-radius: var(--r-md);
  background: var(--md-surface);
  font-family: var(--font-ar);
  font-size: 0.88rem;
  color: var(--md-on-surface);
  outline: none;
  width: 100%;
  text-align: right;
  transition: border-color var(--tr-fast), background var(--tr-fast), box-shadow var(--tr-fast);
  -webkit-appearance: none;
  appearance: none;
}
.tm-input:focus, .tm-select:focus, .tm-textarea:focus {
  border-color: var(--md-primary);
  background: var(--md-surface);
  box-shadow: 0 0 0 1px var(--md-primary);
}
.tm-select {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236F7975' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 14px center;
  padding-left: 38px;
}
.tm-textarea { resize: vertical; min-height: 80px; }

.tm-driver-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--r-sm);
  font-size: 0.72rem;
  font-weight: 600;
}
.tm-driver-hint.found { background: var(--md-primary-container); color: var(--md-on-primary-cont); }
.tm-driver-hint.notfound { background: var(--md-error-container); color: var(--md-on-error-cont); }

/* ─── BUTTONS ─── */
.tm-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 24px;
  min-height: 52px;
  border-radius: var(--r-full);
  border: none;
  font-family: var(--font-ar);
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: box-shadow var(--tr-fast), opacity var(--tr-fast);
  width: 100%;
  letter-spacing: 0.01em;
  touch-action: manipulation;
}
.tm-btn:active::before {
  content: '';
  position: absolute;
  inset: 0;
  background: currentColor;
  opacity: 0.16;
}
.tm-btn:disabled { opacity: 0.38; cursor: not-allowed; }
.tm-btn svg {
  width: 18px; height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2.2;
  pointer-events: none;
}
.tm-btn span { position: relative; z-index: 1; }

.tm-btn-filled { background: var(--md-primary); color: var(--md-on-primary); box-shadow: var(--elev-1); }
.tm-btn-tonal { background: var(--md-sec-container); color: var(--md-on-sec-cont); }
.tm-btn-outlined {
  background: transparent;
  color: var(--md-primary);
  border: 1.5px solid var(--md-outline);
}
.tm-btn-error { background: var(--md-error); color: var(--md-on-error); }
.tm-btn-green { background: #1A7A4A; color: #fff; }
.tm-btn-orange { background: #C84B00; color: #fff; }
.tm-btn-purple { background: #6750A4; color: #fff; }

/* Action Buttons (Small) */
.tm-act-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  min-height: 44px;
  border-radius: var(--r-full);
  font-family: var(--font-ar);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: opacity var(--tr-fast), transform var(--tr-fast);
  white-space: nowrap;
  flex-shrink: 0;
  touch-action: manipulation;
}
.tm-act-btn:active { opacity: 0.7; transform: scale(0.97); }
.tm-act-btn svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 2; }
.tm-act-edit   { background: var(--md-primary-container); color: var(--md-on-primary-cont); border-color: var(--md-outline-var); }
.tm-act-delete { background: var(--md-error-container); color: var(--md-on-error-cont); }
.tm-act-review { background: var(--md-tert-container); color: #093546; }

.tm-upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  min-height: 44px;
  border-radius: var(--r-full);
  font-family: var(--font-ar);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: opacity var(--tr-fast);
  touch-action: manipulation;
}
.tm-upload-btn:active { opacity: 0.8; }
.tm-upload-btn.primary { background: var(--md-primary); color: #fff; }
.tm-upload-btn.success { background: #1A7A4A; color: #fff; }

/* ─── CHIPS ─── */
.tm-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: var(--r-full);
  font-size: 0.72rem;
  font-weight: 600;
  border: 1px solid var(--md-outline-var);
  white-space: nowrap;
}
.tm-chip-primary { background: var(--md-primary-container); color: var(--md-on-primary-cont); border-color: transparent; }
.tm-chip-secondary { background: var(--md-sec-container); color: var(--md-on-sec-cont); border-color: transparent; }
.tm-chip-error { background: var(--md-error-container); color: var(--md-on-error-cont); }

/* ─── STATS ROW ─── */
.tm-stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.tm-stat-card {
  background: var(--md-surface);
  border-radius: var(--r-lg);
  padding: 12px 10px;
  text-align: center;
  border: 1px solid var(--md-outline-var);
  box-shadow: var(--elev-1);
}
.tm-stat-num {
  font-family: var(--font-en);
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--md-primary);
  line-height: 1;
}
.tm-stat-label {
  font-size: 0.62rem;
  font-weight: 500;
  color: var(--md-on-surface-var);
  margin-top: 4px;
}

/* ─── TABLE ─── */
.tm-table-wrap {
  overflow-x: auto;
  overflow-y: auto;
  max-height: 60vh;
  border-radius: var(--r-lg);
  border: 1px solid var(--md-outline-var);
  -webkit-overflow-scrolling: touch;
}
.tm-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 800px;
}
.tm-table thead th {
  background: var(--md-surface-variant);
  color: var(--md-on-surface-var);
  padding: 12px 8px;
  font-size: 0.7rem;
  font-weight: 700;
  text-align: right;
  position: sticky;
  top: 0;
  z-index: 2;
  border-bottom: 1px solid var(--md-outline-var);
  white-space: nowrap;
}
.tm-table tbody td {
  padding: 12px 8px;
  font-size: 0.75rem;
  color: var(--md-on-surface);
  border-bottom: 1px solid var(--md-outline-var);
  vertical-align: middle;
}
.tm-table tbody tr:active td { background: rgba(26,107,90,0.08); }
.tm-table .tm-code {
  font-weight: 700;
  color: var(--md-primary);
  font-size: 0.75rem;
  background: var(--md-primary-container);
  padding: 2px 8px;
  border-radius: var(--r-sm);
  display: inline-block;
}
.tm-table .tm-meters {
  font-weight: 800;
  color: var(--md-primary);
  font-size: 0.85rem;
  font-family: var(--font-en);
}
.tm-table .tm-actions {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
}
.tm-row-highlighted {
  animation: rowHighlight 1.6s ease 3 !important;
}
@keyframes rowHighlight {
  0%,100% { background: rgba(26,107,90,0.18) !important; }
  50% { background: rgba(26,107,90,0.04) !important; }
}

.tm-reviewed {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  background: var(--md-primary-container);
  color: var(--md-on-primary-cont);
  padding: 3px 10px;
  border-radius: var(--r-full);
}
.tm-pending {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  font-weight: 600;
  color: #7D5700;
  background: #FFF8E7;
  padding: 3px 10px;
  border-radius: var(--r-full);
}

/* ─── IMAGE THUMBNAIL ─── */
.tm-thumb-wrap {
  width: 44px;
  min-width: 44px;
  height: 44px;
  border-radius: var(--r-sm);
  background: var(--md-surface-variant);
  border: 1px solid var(--md-outline-var);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  transition: opacity var(--tr-fast);
  touch-action: manipulation;
}
.tm-thumb-wrap:active { opacity: 0.7; }
.tm-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
.tm-img-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.tm-img-preview {
  position: relative;
  display: inline-block;
}
.tm-img-preview img {
  max-width: 70px;
  max-height: 60px;
  border-radius: var(--r-sm);
  border: 1px solid var(--md-outline-var);
}
.tm-img-remove {
  position: absolute; top: -8px; right: -8px;
  background: var(--md-error); color: #fff; border: none;
  border-radius: 50%; width: 22px; height: 22px;
  cursor: pointer; font-size: 10px;
  display: flex; align-items: center; justify-content: center;
  touch-action: manipulation;
}

/* ─── FILTER BAR ─── */
.tm-filter-bar {
  background: var(--md-surface);
  border-radius: var(--r-xl);
  box-shadow: var(--elev-1);
  overflow: hidden;
  border: 1px solid var(--md-outline-var);
}
.tm-filter-top {
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.tm-filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.tm-filter-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  min-height: 44px;
  border-radius: var(--r-full);
  border: 1.5px solid var(--md-outline-var);
  background: var(--md-surface);
  font-family: var(--font-ar);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--md-on-surface-var);
  cursor: pointer;
  touch-action: manipulation;
}
.tm-filter-toggle.active {
  background: var(--md-primary-container);
  border-color: var(--md-primary);
  color: var(--md-on-primary-cont);
}
.tm-filter-count {
  background: var(--md-primary);
  color: var(--md-on-primary);
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.tm-filter-body {
  padding: 14px 16px;
  border-top: 1px solid var(--md-outline-var);
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}
.tm-clear-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 14px;
  min-height: 44px;
  border-radius: var(--r-full);
  border: none;
  background: var(--md-error-container);
  color: var(--md-on-error-cont);
  font-family: var(--font-ar);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
}
.tm-print-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 18px;
  min-height: 44px;
  border-radius: var(--r-full);
  border: none;
  background: var(--md-primary);
  color: var(--md-on-primary);
  font-family: var(--font-ar);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
}

/* ─── NOTIFICATION SHEET ─── */
.tm-sheet-overlay {
  position: fixed; inset: 0;
  background: var(--md-scrim);
  backdrop-filter: blur(2px);
  z-index: 500;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  animation: fadeIn 0.18s ease;
}
.tm-sheet {
  background: var(--md-surface);
  width: 100%;
  max-width: 520px;
  border-radius: 28px 28px 0 0;
  max-height: 78dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--elev-5);
  animation: slideUp 0.22s cubic-bezier(0.2, 0, 0, 1);
}
@media (min-width: 600px) {
  .tm-sheet-overlay { align-items: center; padding: 20px; }
  .tm-sheet { border-radius: 24px; max-height: 580px; }
}
.tm-sheet-handle {
  width: 32px; height: 4px;
  border-radius: 2px;
  background: var(--md-outline-var);
  margin: 12px auto 0;
  flex-shrink: 0;
}
.tm-sheet-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--md-outline-var);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.tm-sheet-title { font-size: 0.92rem; font-weight: 800; color: var(--md-on-surface); }
.tm-sheet-scroll {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}
.tm-notif-item {
  padding: 13px 16px;
  border-bottom: 1px solid var(--md-outline-var);
  cursor: pointer;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  position: relative;
  transition: background var(--tr-fast);
  touch-action: manipulation;
}
.tm-notif-item:active { background: rgba(26,107,90,0.08); }
.tm-notif-item.unread { background: rgba(26,107,90,0.06); }
.tm-notif-icon {
  width: 36px; height: 36px;
  border-radius: var(--r-md);
  background: var(--md-surface-variant);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}
.tm-notif-content { flex: 1; min-width: 0; }
.tm-notif-item-title { font-size: 0.78rem; font-weight: 700; color: var(--md-on-surface); }
.tm-notif-item-msg { font-size: 0.71rem; color: var(--md-on-surface-var); line-height: 1.5; margin-top: 2px; }
.tm-notif-time { font-size: 0.65rem; color: var(--md-outline); margin-top: 4px; }
.tm-notif-unread-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--md-primary);
  flex-shrink: 0;
  margin-top: 4px;
}
.tm-notif-empty { padding: 52px 24px; text-align: center; }
.tm-mark-all-btn {
  display: flex; align-items: center; gap: 5px;
  padding: 7px 14px;
  min-height: 40px;
  border-radius: var(--r-full);
  border: 1px solid var(--md-outline-var);
  background: var(--md-primary-container);
  color: var(--md-on-primary-cont);
  font-family: var(--font-ar);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  touch-action: manipulation;
}

/* ─── DIALOG / MODAL ─── */
.tm-dialog-overlay {
  position: fixed; inset: 0;
  background: var(--md-scrim);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 600;
  animation: fadeIn 0.18s ease;
}
@media (min-width: 600px) {
  .tm-dialog-overlay { align-items: center; padding: 24px; }
  .tm-dialog { border-radius: 28px !important; margin-bottom: 0 !important; max-width: 520px; }
}
.tm-dialog {
  background: var(--md-surface);
  width: 100%;
  max-width: 500px;
  border-radius: 28px 28px 0 0;
  padding: 12px 24px 28px;
  max-height: 92dvh;
  overflow-y: auto;
  box-shadow: var(--elev-5);
  animation: slideUp 0.22s cubic-bezier(0.2, 0, 0, 1);
}
.tm-dialog-handle {
  width: 32px; height: 4px;
  border-radius: 2px;
  background: var(--md-outline-var);
  margin: 8px auto 18px;
}
.tm-dialog-title {
  font-size: 0.96rem;
  font-weight: 800;
  color: var(--md-on-surface);
  text-align: center;
  margin-bottom: 20px;
}
.tm-dialog-btns {
  display: flex;
  gap: 10px;
  margin-top: 22px;
}
.tm-dialog-btns button {
  flex: 1;
  padding: 14px;
  min-height: 52px;
  border: none;
  border-radius: var(--r-full);
  font-family: var(--font-ar);
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  touch-action: manipulation;
}
.tm-btn-cancel-dlg { background: var(--md-surface-variant); color: var(--md-on-surface-var); }
.tm-btn-confirm-dlg { background: var(--md-primary); color: var(--md-on-primary); }
.tm-btn-error-dlg  { background: var(--md-error); color: var(--md-on-error); }

/* ─── CONFIRM DIALOG ─── */
.tm-confirm-icon { font-size: 2rem; text-align: center; margin-bottom: 12px; }
.tm-confirm-msg { font-size: 0.88rem; text-align: center; color: var(--md-on-surface); line-height: 1.6; margin-bottom: 4px; }

/* ─── SKELETON ─── */
.tm-skeleton {
  height: 44px;
  border-radius: var(--r-md);
  background: linear-gradient(90deg, var(--md-surface-variant) 25%, rgba(219,229,223,0.5) 50%, var(--md-surface-variant) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer { 0%{background-position:200% 0;} 100%{background-position:-200% 0;} }

.tm-empty { padding: 52px 24px; text-align: center; }
.tm-empty-icon {
  width: 56px; height: 56px;
  border-radius: var(--r-xl);
  background: var(--md-surface-variant);
  border: 1px solid var(--md-outline-var);
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 14px;
}

/* ─── LIGHTBOX ─── */
.tm-lightbox {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.94);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000;
  cursor: pointer;
  touch-action: manipulation;
}
.tm-lightbox img {
  max-width: 94%; max-height: 94dvh;
  border-radius: var(--r-lg);
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
}
.tm-lightbox-close {
  position: absolute; top: 18px; left: 18px;
  background: rgba(255,255,255,0.12);
  border: none; border-radius: 50%;
  width: 44px; height: 44px;
  cursor: pointer; color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px;
  transition: background var(--tr-fast);
  touch-action: manipulation;
}

/* ─── BADGE ─── */
.tm-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: var(--r-full);
  font-size: 0.7rem;
  font-weight: 700;
  border: 1px solid var(--md-outline-var);
}
.tm-badge-primary { background: var(--md-primary-container); color: var(--md-on-primary-cont); border-color: transparent; }

/* ─── TABLE HELPERS ─── */
.tm-num { font-family: var(--font-en); font-weight: 600; color: var(--md-outline); }
.tm-bold { font-weight: 700; color: var(--md-on-surface); }
.tm-sub { font-size: 0.68rem; color: var(--md-on-surface-var); margin-top: 2px; }
.tm-review-time { font-size: 0.65rem; color: var(--md-outline); margin-top: 2px; }
.tm-voucher-hint { display: flex; align-items: center; gap: 4px; font-size: 0.68rem; color: var(--md-outline); margin-top: 2px; }
.tm-voucher-hint svg { width: 12px; height: 12px; stroke: var(--md-outline); }
td.center { text-align: center; }
tr.stripe td { background: rgba(26,107,90,0.03); }

@keyframes fadeIn { from{opacity:0} to{opacity:1} }
@keyframes slideUp { from{transform:translateY(32px);opacity:0} to{transform:translateY(0);opacity:1} }

::-webkit-scrollbar { width: 3px; height: 3px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--md-outline-var); border-radius: 3px; }

@media (min-width: 600px) {
  .tm-body { padding: 16px 20px 24px; gap: 14px; }
  .tm-card-body { padding: 18px 24px; }
}
@media (min-width: 900px) {
  .tm-body { padding: 20px 28px 28px; max-width: 1000px; }
  .tm-bottom-nav { max-width: 600px; left: 50%; transform: translateX(-50%); border-radius: 24px 24px 0 0; }
}
`;

let cssInjected = false;
const injectCSS = () => {
  if (cssInjected) return;
  const style = document.createElement('style');
  style.id = 'tm-md3-styles';
  style.textContent = CSS_TEXT;
  document.head.appendChild(style);
  cssInjected = true;
};

/* ══════════════════════════════════════════════
   PRINT FUNCTION
══════════════════════════════════════════════ */
const printTripReport = ({ filteredTrips, stations, mixers, employees, filters, getStationName, getMixerName, getEmployeeName }) => {
  const now = new Date();
  const printDate = now.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const rows = filteredTrips.map((t, i) => {
    const rev = t.status === 'reviewed';
    const revName = t.reviewedByName || (typeof t.reviewedBy === 'object' ? t.reviewedBy?.name : t.reviewedBy) || '';
    return `<tr>
      <td>${i + 1}</td>
      <td>${getStationName(t.stationId)}</td>
      <td><b>${getMixerName(t)}</b></td>
      <td>${t.driverCode || '—'}${t.driverName ? `<br/><small>${t.driverName}</small>` : ''}</td>
      <td><b>${t.loadMeters} م³</b></td>
      <td>${t.pourLocation || '—'}</td>
      <td>${t.voucherNumber || '—'}</td>
      <td>${t.createdAt ? formatEgyptDate(t.createdAt) : '—'}</td>
      <td>${rev ? `<span class="rev">✓ ${revName || 'تمت'}</span>` : '<span class="pend">⏳ قيد المراجعة</span>'}</td>
    </tr>`;
  }).join('');
  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"/>
  <title>تقرير التربات</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&display=swap');
    *{margin:0;padding:0;box-sizing:border-box;}
    @page{size:A4 portrait;margin:16mm 14mm 20mm 14mm;}
    body{font-family:'Noto Sans Arabic',sans-serif;direction:rtl;font-size:11px;color:#191C1B;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
    .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.5px solid #1A6B5A;padding-bottom:14px;margin-bottom:20px;}
    .hdr-right h1{font-size:20px;font-weight:700;color:#191C1B;margin:0 0 5px;}
    .hdr-right .dept{font-size:12px;color:#1A6B5A;font-weight:600;}
    .hdr-left{text-align:left;display:flex;flex-direction:column;align-items:flex-end;gap:5px;}
    .brand{font-size:17px;font-weight:700;color:#1A6B5A;}
    .date-val{font-size:11px;color:#6F7975;}
    table{width:100%;border-collapse:collapse;font-size:10.5px;}
    thead th{background:#1A6B5A;color:#fff;padding:9px 11px;text-align:right;font-weight:700;font-size:10px;}
    tbody td{padding:8px 11px;border-bottom:1px solid #F0F7F4;color:#374151;vertical-align:middle;}
    tbody tr:nth-child(even) td{background:#F4FAF7;}
    b{color:#191C1B;}
    .rev{color:#1A6B5A;font-weight:700;} .pend{color:#7D5700;}
    .sig-section{margin-top:40px;page-break-inside:avoid;}
    .sig-block{display:inline-block;width:200px;}
    .sig-line{border-bottom:1px solid #9CA3AF;margin-bottom:8px;height:40px;}
    .sig-name{font-size:12px;font-weight:700;color:#191C1B;text-align:center;}
    .sig-role{font-size:10px;color:#9AA5B4;margin-top:3px;text-align:center;}
  </style></head><body>
  <div class="hdr">
    <div class="hdr-right"><h1>تقرير التربات اليومي</h1><p class="dept">إدارة العلاقات العامة والأمن</p></div>
    <div class="hdr-left"><span class="brand">NileMix</span><span class="date-val">${printDate}</span></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>المحطة</th><th>العربية</th><th>السائق</th><th>الكمية</th><th>موقع الصبة</th><th>رقم البون</th><th>التاريخ</th><th>الحالة</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="9" style="text-align:center;padding:30px;color:#9AA5B4;">لا توجد بيانات</td></tr>'}</tbody>
  </table>
  <div class="sig-section">
    <div class="sig-block"><div class="sig-line"></div><div class="sig-name">مدير العلاقات العامة والأمن</div><div class="sig-role">التوقيع والختم</div></div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script>
  </body></html>`;
  const w = window.open('', '_blank', 'width=860,height=700');
  if (w) { w.document.write(html); w.document.close(); }
};

/* ══════════════════════════════════════════════
   IMAGE COMPRESS
══════════════════════════════════════════════ */
const compressImage = (dataUrl, maxWidth = 1200, quality = 0.82) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > maxWidth) { height = Math.round((height * maxWidth) / width); width = maxWidth; }
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });

/* ══════════════════════════════════════════════
   ICONS (Memoized)
══════════════════════════════════════════════ */
const Ic = {
  Back:    memo(() => <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>),
  Refresh: memo(() => <svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>),
  Logout:  memo(() => <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>),
  Bell:    memo(() => <svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>),
  Filter:  memo(() => <svg viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>),
  Print:   memo(() => <svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>),
  Trash:   memo(() => <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>),
  Edit:    memo(() => <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>),
  Check:   memo(() => <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>),
  Camera:  memo(() => <svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>),
  Upload:  memo(() => <svg viewBox="0 0 24 24"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>),
  Trips:   memo(() => <svg viewBox="0 0 24 24"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>),
  Users:   memo(() => <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>),
  Station: memo(() => <svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>),
  Mixer:   memo(() => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M4.22 4.22l2.83 2.83m9.9 9.9 2.83 2.83M2 12h4m12 0h4M4.22 19.78l2.83-2.83m9.9-9.9 2.83-2.83"/></svg>),
  Close:   memo(() => <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>),
  Save:    memo(() => <svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>),
  Alert:   memo(() => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>),
  Location:memo(() => <svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>),
  Add:     memo(() => <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>),
  Voucher: memo(() => <svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/></svg>),
  AdvEdit: memo(() => <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/><path d="M20 8l-4-4"/></svg>),
};

/* ══════════════════════════════════════════════
   LAZY THUMBNAIL
══════════════════════════════════════════════ */
const LazyThumbnail = memo(({ src, onClick }) => {
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!src) return;
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { rootMargin: '120px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [src]);
  if (!src) return <span style={{ color: 'var(--md-outline)', fontSize: 13 }}>—</span>;
  return (
    <div ref={ref} className="tm-thumb-wrap" onClick={onClick}>
      {inView ? (
        <>
          {!loaded && <span style={{ fontSize: 12 }}>⏳</span>}
          <img src={src} alt="بون" className="tm-thumb" style={{ display: loaded ? 'block' : 'none' }} onLoad={() => setLoaded(true)} />
        </>
      ) : <span style={{ fontSize: 12 }}>🖼</span>}
    </div>
  );
});

/* ══════════════════════════════════════════════
   TRIP ROW (Optimized)
══════════════════════════════════════════════ */
const TripRow = memo(({ trip, idx, isHighlighted, canManage, canReview, isEmployee, reviewLoading, getStationName, getMixerName, getEmployeeName, getReviewerName, getPourLocationName, onReview, onDelete, onAdvancedEdit, onLightbox }) => {
  const reviewerName = getReviewerName(trip);
  const pourName = trip.pourLocation || getPourLocationName(trip.pourLocationId) || '—';
  const imgSrc = trip.imageUrl || trip.imageData || null;
  return (
    <tr
      id={`tr-${trip._id}`}
      data-voucher={trip.voucherNumber || ''}
      className={`${idx % 2 === 1 ? 'stripe' : ''}${isHighlighted ? ' tm-row-highlighted' : ''}`}
    >
      <td className="tm-num">{idx + 1}</td>
      <td>{getStationName(trip.stationId)}</td>
      <td><span className="tm-code">{getMixerName(trip)}</span></td>
      <td>{getEmployeeName(trip.employeeCode)}</td>
      <td><div className="tm-bold">{trip.driverCode}</div>{trip.driverName && <div className="tm-sub">{trip.driverName}</div>}</td>
      <td className="tm-meters">{trip.loadMeters} <span style={{ fontSize: '0.66rem', fontWeight: 400 }}>م³</span></td>
      <td>{pourName}</td>
      <td><span className="tm-code">{trip.voucherNumber || '—'}</span></td>
      <td><LazyThumbnail src={imgSrc} onClick={imgSrc ? () => onLightbox(imgSrc) : undefined} /></td>
      <td style={{ fontSize: '0.7rem', whiteSpace: 'nowrap' }}>{formatEgyptDateTime(trip.createdAt)}</td>
      <td>
        {trip.status !== 'reviewed'
          ? canReview
            ? <button className="tm-act-btn tm-act-review" onClick={() => onReview(trip._id)} disabled={reviewLoading}><Ic.Check /> مراجعة</button>
            : <span className="tm-pending">⏳ قيد المراجعة</span>
          : (
            <div>
              <div className="tm-reviewed"><Ic.Check /> {reviewerName || 'تمت'}</div>
              {trip.reviewedAt && <div className="tm-review-time">{new Date(trip.reviewedAt).toLocaleString('ar-EG')}</div>}
            </div>
          )
        }
      </td>
      {(canManage || isEmployee) && (
        <td className="center">
          <div className="tm-actions">
            {canManage && (
              <>
                <button className="tm-act-btn" onClick={() => onAdvancedEdit(trip)} style={{ background: '#EDE9FE', color: '#4C1D95', borderColor: '#C4B5FD' }}>
                  <Ic.AdvEdit /> تعديل
                </button>
                <button className="tm-act-btn tm-act-delete" onClick={() => onDelete(trip._id)}><Ic.Trash /> حذف</button>
              </>
            )}
          </div>
        </td>
      )}
    </tr>
  );
}, (prev, next) =>
  prev.trip._id === next.trip._id &&
  prev.trip.status === next.trip.status &&
  prev.trip.reviewedAt === next.trip.reviewedAt &&
  prev.trip.loadMeters === next.trip.loadMeters &&
  prev.trip.voucherNumber === next.trip.voucherNumber &&
  prev.isHighlighted === next.isHighlighted &&
  prev.reviewLoading === next.reviewLoading
);

/* ══════════════════════════════════════════════
   NOTIFICATION HELPERS
══════════════════════════════════════════════ */
const getNotifIcon = (type) => ({ new_trip: '📦', trip_reviewed: '✅', trip_deleted: '🗑️', system: '⚙️', alert: '⚠️', trip_edited: '✏️' }[type] || '🔔');
const timeAgo = (date) => {
  const s = Math.floor((new Date() - new Date(date)) / 1000);
  if (s < 60) return `منذ ${s} ث`;
  const m = Math.floor(s / 60);
  if (m < 60) return `منذ ${m} د`;
  const h = Math.floor(m / 60);
  if (h < 24) return `منذ ${h} س`;
  return `منذ ${Math.floor(h / 24)} يوم`;
};

/* ══════════════════════════════════════════════
   NOTIFICATION PANEL (with scroll)
══════════════════════════════════════════════ */
const NotifPanel = memo(({ notifications, unreadCount, onClose, onMarkRead, onMarkAllRead, onNotifClick }) => (
  <div className="tm-sheet-overlay" onClick={onClose}>
    <div className="tm-sheet" onClick={e => e.stopPropagation()}>
      <div className="tm-sheet-handle" />
      <div className="tm-sheet-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="tm-sheet-title">الإشعارات</span>
          {unreadCount > 0 && (
            <span className="tm-badge" style={{ background: 'var(--md-error-container)', color: 'var(--md-on-error-cont)', borderColor: 'transparent' }}>
              {unreadCount}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {unreadCount > 0 && <button className="tm-mark-all-btn" onClick={onMarkAllRead}>✓ تحديد الكل</button>}
          <button className="tm-icon-btn" onClick={onClose}><Ic.Close /></button>
        </div>
      </div>
      <div className="tm-sheet-scroll">
        {notifications.length === 0
          ? (
            <div className="tm-notif-empty">
              <div style={{ fontSize: '2rem', marginBottom: 12 }}>📭</div>
              <p style={{ color: 'var(--md-on-surface-var)', fontSize: '0.85rem' }}>لا توجد إشعارات</p>
            </div>
          )
          : notifications.map(n => (
            <div
              key={n._id}
              className={`tm-notif-item${!n.isRead ? ' unread' : ''}`}
              onClick={() => { onMarkRead(n._id, n.isRead); onNotifClick(n); onClose(); }}
            >
              <div className="tm-notif-icon">{getNotifIcon(n.type)}</div>
              <div className="tm-notif-content">
                <div className="tm-notif-item-title">{n.title}</div>
                <div className="tm-notif-item-msg">{n.message}</div>
                <div className="tm-notif-time">🕐 {timeAgo(n.createdAt)}</div>
              </div>
              {!n.isRead && <div className="tm-notif-unread-dot" />}
            </div>
          ))
        }
      </div>
    </div>
  </div>
));

/* ══════════════════════════════════════════════
   CONFIRM DIALOG
══════════════════════════════════════════════ */
const ConfirmDialog = memo(({ msg, loading, onConfirm, onClose }) => (
  <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="tm-dialog" style={{ maxWidth: 380 }}>
      <div className="tm-dialog-handle" />
      <div className="tm-confirm-icon">⚠️</div>
      <p className="tm-confirm-msg">{msg}</p>
      <div className="tm-dialog-btns">
        <button className="tm-btn-cancel-dlg" onClick={onClose}>إلغاء</button>
        <button className="tm-btn-error-dlg" onClick={onConfirm} disabled={loading}>
          {loading ? '⏳ جاري...' : '🗑️ تأكيد الحذف'}
        </button>
      </div>
    </div>
  </div>
));

/* ══════════════════════════════════════════════
   REVIEW DIALOG
══════════════════════════════════════════════ */
const ReviewDialog = memo(({ loading, onConfirm, onClose }) => {
  const [notes, setNotes] = useState('');
  return (
    <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="tm-dialog">
        <div className="tm-dialog-handle" />
        <div className="tm-dialog-title">✅ تأكيد المراجعة</div>
        <div className="tm-field">
          <label className="tm-label">ملاحظات المراجعة (اختياري)</label>
          <textarea className="tm-textarea" placeholder="ملاحظات..." value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
        <div className="tm-dialog-btns">
          <button className="tm-btn-cancel-dlg" onClick={onClose}>إلغاء</button>
          <button className="tm-btn-confirm-dlg" onClick={() => onConfirm(notes)} disabled={loading}>
            {loading ? '⏳ جاري...' : '✅ تأكيد المراجعة'}
          </button>
        </div>
      </div>
    </div>
  );
});

/* ══════════════════════════════════════════════
   EDIT DIALOG GENERIC
══════════════════════════════════════════════ */
const EditDialog = memo(({ title, loading, onSave, onClose, children }) => (
  <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="tm-dialog" style={{ maxWidth: 540 }}>
      <div className="tm-dialog-handle" />
      <div className="tm-dialog-title">{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
      <div className="tm-dialog-btns">
        <button className="tm-btn-cancel-dlg" onClick={onClose}>إلغاء</button>
        <button className="tm-btn-confirm-dlg" onClick={onSave} disabled={loading}>
          {loading ? '⏳ جاري الحفظ...' : '💾 حفظ'}
        </button>
      </div>
    </div>
  </div>
));

/* ══════════════════════════════════════════════
   ADVANCED EDIT TRIP DIALOG
══════════════════════════════════════════════ */
const AdvancedEditDialog = memo(({ trip, loading, onSave, onClose, pourLocations }) => {
  const [formData, setFormData] = useState({
    voucherNumber: '', employeeCode: '', driverCode: '', driverName: '',
    loadMeters: '', pourLocationId: '', pourLocation: '', notes: ''
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [loadingDriver, setLoadingDriver] = useState(false);
  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    if (formRef.current) {
      formRef.current.style.maxHeight = '60vh';
      formRef.current.style.overflowY = 'auto';
      formRef.current.style.paddingRight = '4px';
    }
  }, []);

  useEffect(() => {
    if (trip) {
      setFormData({
        voucherNumber: trip.voucherNumber || '',
        employeeCode: trip.employeeCode || '',
        driverCode: trip.driverCode || '',
        driverName: trip.driverName || '',
        loadMeters: trip.loadMeters || '',
        pourLocationId: trip.pourLocationId || '',
        pourLocation: trip.pourLocation || '',
        notes: trip.notes || ''
      });
      setImagePreview(trip.imageUrl || trip.imageData || null);
    }
  }, [trip]);

  const fetchDriverName = useCallback(async (code) => {
    if (!code?.trim()) { setFormData(p => ({ ...p, driverName: '' })); return; }
    setLoadingDriver(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/client-data/employees?employeeCode=${encodeURIComponent(code.trim())}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok && Array.isArray(data) && data.length > 0) {
        setFormData(p => ({ ...p, driverName: data[0].employeeName || data[0].name || '' }));
      } else {
        setFormData(p => ({ ...p, driverName: '⚠️ كود غير موجود' }));
      }
    } catch {
      setFormData(p => ({ ...p, driverName: '⚠️ خطأ في الاتصال' }));
    } finally {
      setLoadingDriver(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      if (formData.driverCode?.trim()) fetchDriverName(formData.driverCode);
      else setFormData(p => ({ ...p, driverName: '' }));
    }, 500);
    return () => clearTimeout(t);
  }, [formData.driverCode, fetchDriverName]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 20 * 1024 * 1024) { alert('حجم الصورة يجب أن لا يتجاوز 20 ميجابايت'); return; }
    setUploadingImg(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result, 1200, 0.82);
          setImagePreview(compressed);
        } catch {
          setImagePreview(reader.result);
        }
        setUploadingImg(false);
      };
      reader.onerror = () => { alert('فشل في قراءة الصورة'); setUploadingImg(false); };
      reader.readAsDataURL(file);
    } catch {
      alert('فشل في معالجة الصورة');
      setUploadingImg(false);
    }
  };

  const stationPourLocations = useMemo(() => pourLocations.filter(l => {
    if (!trip?.stationId) return true;
    const locSt = typeof l.stationId === 'object' ? l.stationId?._id || l.stationId : l.stationId;
    const tripSt = typeof trip.stationId === 'object' ? trip.stationId?._id || trip.stationId : trip.stationId;
    return String(locSt) === String(tripSt);
  }), [pourLocations, trip?.stationId]);

  return (
    <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="tm-dialog" style={{ maxWidth: 600 }}>
        <div className="tm-dialog-handle" />
        <div className="tm-dialog-title">✏️ تعديل متقدم للتربة</div>
        <div ref={formRef} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="tm-field">
            <label className="tm-label">رقم البون *</label>
            <input type="text" className="tm-input" value={formData.voucherNumber}
              onChange={e => setFormData(p => ({ ...p, voucherNumber: e.target.value }))} placeholder="رقم البون" />
          </div>
          <div className="tm-field">
            <label className="tm-label">كود الموظف</label>
            <input type="text" className="tm-input" value={formData.employeeCode}
              onChange={e => setFormData(p => ({ ...p, employeeCode: e.target.value }))} placeholder="كود الموظف" />
          </div>
          <div className="tm-grid tm-grid-2">
            <div className="tm-field">
              <label className="tm-label">كود السائق</label>
              <input type="text" className="tm-input" value={formData.driverCode}
                onChange={e => setFormData(p => ({ ...p, driverCode: e.target.value }))} placeholder="كود السائق" />
            </div>
            <div className="tm-field">
              <label className="tm-label">اسم السائق</label>
              <input type="text" className="tm-input" value={formData.driverName}
                onChange={e => setFormData(p => ({ ...p, driverName: e.target.value }))} disabled={loadingDriver} />
              {loadingDriver && <div className="tm-driver-hint">⏳ بحث...</div>}
            </div>
          </div>
          <div className="tm-field">
            <label className="tm-label">الكمية (م³)</label>
            <input type="number" step="0.01" className="tm-input" value={formData.loadMeters}
              onChange={e => setFormData(p => ({ ...p, loadMeters: e.target.value }))} />
          </div>
          <div className="tm-field">
            <label className="tm-label">موقع الصبة</label>
            <select className="tm-select" value={formData.pourLocationId}
              onChange={e => {
                const sel = stationPourLocations.find(l => l._id === e.target.value);
                setFormData(p => ({ ...p, pourLocationId: e.target.value, pourLocation: sel?.name || '' }));
              }}>
              <option value="">-- اختر موقع الصبة --</option>
              {stationPourLocations.map(loc => (
                <option key={loc._id} value={loc._id}>{loc.name}{loc.address ? ` - ${loc.address}` : ''}</option>
              ))}
            </select>
            {(!stationPourLocations.length || !formData.pourLocationId) && (
              <input type="text" className="tm-input" style={{ marginTop: 8 }}
                placeholder="أو أدخل موقع الصبة يدوياً"
                value={formData.pourLocation}
                onChange={e => setFormData(p => ({ ...p, pourLocation: e.target.value, pourLocationId: '' }))} />
            )}
          </div>
          <div className="tm-field">
            <label className="tm-label">ملاحظات</label>
            <textarea className="tm-textarea" rows="3" value={formData.notes}
              onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))} />
          </div>
          <div className="tm-field">
            <label className="tm-label">صورة البون</label>
            <div className="tm-img-row">
              <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
              <button className="tm-upload-btn primary" onClick={() => fileInputRef.current?.click()} disabled={uploadingImg}>
                <Ic.Upload /> {uploadingImg ? 'جاري...' : 'رفع صورة'}
              </button>
              {imagePreview && (
                <div className="tm-img-preview">
                  <img src={imagePreview} alt="معاينة" style={{ maxWidth: 80, maxHeight: 60 }} />
                  <button className="tm-img-remove" onClick={() => {
                    setImagePreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}>✕</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="tm-dialog-btns" style={{ marginTop: 22 }}>
          <button className="tm-btn-cancel-dlg" onClick={onClose}>إلغاء</button>
          <button className="tm-btn-confirm-dlg"
            onClick={() => onSave({ ...formData, imageData: imagePreview, loadMeters: parseFloat(formData.loadMeters) || 0 })}
            disabled={loading || uploadingImg}>
            {loading ? '⏳ جاري الحفظ...' : '💾 حفظ التعديلات'}
          </button>
        </div>
      </div>
    </div>
  );
});

/* ══════════════════════════════════════════════
   LIGHTBOX
══════════════════════════════════════════════ */
const Lightbox = memo(({ src, onClose }) => (
  <div className="tm-lightbox" onClick={onClose}>
    <img src={src} alt="صورة" onClick={e => e.stopPropagation()} />
    <button className="tm-lightbox-close" onClick={onClose}>✕</button>
  </div>
));

/* ══════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════ */
const TribMovement = () => {
  const { user, userRole, logout, getToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { injectCSS(); }, []);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const audioRef = useRef(null);
  const tripsTableRef = useRef(null);
  const pendingScrollId = useRef(null);
  const tripsPollingRef = useRef(null);
  const lastTripIdsRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);
  const lastNotifCountRef = useRef(0);

  const [activeTab, setActiveTab] = useState('trips');
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [highlightRowId, setHighlightRowId] = useState(null);
  const [newTripFlash, setNewTripFlash] = useState(false);

  const [stations, setStations] = useState([]);
  const [mixers, setMixers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [trips, setTrips] = useState([]);
  const [pourLocations, setPourLocations] = useState([]);
  const [allPourLocations, setAllPourLocations] = useState([]);

  const [filters, setFilters] = useState({
    dateFrom: '', dateTo: '', stationId: '', mixerId: '',
    mixerCode: '', driverCode: '', voucherNumber: '', pourLocationId: ''
  });
  const [showFilters, setShowFilters] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const [reviewDlg, setReviewDlg] = useState({ open: false, tripId: null });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [confirmDlg, setConfirmDlg] = useState({ open: false, msg: '', onConfirm: null, loading: false });
  const [advancedEditModal, setAdvancedEditModal] = useState({ open: false, trip: null });
  const [advancedEditLoading, setAdvancedEditLoading] = useState(false);

  const [editStationModal, setEditStationModal] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [editStationName, setEditStationName] = useState('');

  const [editMixerModal, setEditMixerModal] = useState(false);
  const [editingMixer, setEditingMixer] = useState(null);
  const [editMixerData, setEditMixerData] = useState({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' });

  const [editEmpModal, setEditEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [editEmpData, setEditEmpData] = useState({ name: '', email: '', stationId: '', newPassword: '' });

  const [showLocationModal, setShowLocationModal] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationAddress, setNewLocationAddress] = useState('');
  const [editingLocation, setEditingLocation] = useState(null);
  const [editLocationName, setEditLocationName] = useState('');
  const [editLocationAddress, setEditLocationAddress] = useState('');

  const [newStation, setNewStation] = useState('');
  const [newMixer, setNewMixer] = useState({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' });
  const [newEmployee, setNewEmployee] = useState({ email: '', name: '', password: '', stationId: '', role: 'employee' });

  const LAST_POUR_LOCATION_KEY = `last_pour_location_${user?.stationId || 'global'}`;
  const DEFAULT_LOAD_METERS = 9;

  const [newTrip, setNewTrip] = useState({
    stationId: '', mixerId: '', employeeCode: '', driverCode: '', driverName: '',
    loadMeters: DEFAULT_LOAD_METERS.toString(), pourLocationId: '', pourLocation: '', voucherNumber: '', imageData: null
  });
  const [loadingDriver, setLoadingDriver] = useState(false);

  const isAdmin = userRole === 'admin';
  const isGPS = userRole === 'gps';
  const isStationManager = userRole === 'station_manager';
  const isEmployee = userRole === 'employee';
  const canManage = isAdmin || isGPS;
  const canReview = isAdmin || isGPS;
  const canAddPourLocation = canManage || isStationManager || isEmployee;

  const userStationId = user?.stationId?._id || user?.stationId;
  const userStationName = user?.stationId?.name || user?.stationName;

  const getToken_ = useCallback(() => getToken() || localStorage.getItem('token'), [getToken]);

  useEffect(() => {
    const savedId = localStorage.getItem(LAST_POUR_LOCATION_KEY);
    if (savedId && pourLocations.some(l => l._id === savedId)) {
      const loc = pourLocations.find(l => l._id === savedId);
      setNewTrip(prev => ({ ...prev, pourLocationId: savedId, pourLocation: loc?.name || '' }));
    }
  }, [pourLocations, LAST_POUR_LOCATION_KEY]);

  const handlePourLocationChange = useCallback((locationId, locationName) => {
    if (locationId) localStorage.setItem(LAST_POUR_LOCATION_KEY, locationId);
    setNewTrip(prev => ({ ...prev, pourLocationId: locationId, pourLocation: locationName }));
  }, [LAST_POUR_LOCATION_KEY]);

  useEffect(() => {
    audioRef.current = new Audio('/new_massege_tone.mp3');
    audioRef.current.load();
  }, []);

  const playSound = useCallback(() => {
    if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.play().catch(() => {}); }
  }, []);

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  useEffect(() => {
    document.body.style.overflow = showNotifications ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [showNotifications]);

  useEffect(() => {
    if (user?.email || user?.code) setNewTrip(p => ({ ...p, employeeCode: user?.email || user?.code || '' }));
  }, [user]);

  const scrollToTrip = useCallback((tripId) => {
    if (!tripId) return;
    const attemptScroll = (attempts = 0) => {
      const el = document.getElementById(`tr-${tripId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightRowId(tripId);
        setTimeout(() => setHighlightRowId(null), 4000);
        pendingScrollId.current = null;
      } else if (attempts < 20) {
        setTimeout(() => attemptScroll(attempts + 1), 150);
      }
    };
    attemptScroll();
  }, []);

  const fetchDriverName = useCallback(async (code) => {
    if (!code?.trim()) { setNewTrip(p => ({ ...p, driverName: '' })); return; }
    setLoadingDriver(true);
    try {
      const res = await fetch(`${API_BASE}/client-data/employees?employeeCode=${encodeURIComponent(code.trim())}`, {
        headers: { Authorization: `Bearer ${getToken_()}` }
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data) && data.length > 0) {
        setNewTrip(p => ({ ...p, driverName: data[0].employeeName || data[0].name || '' }));
      } else {
        setNewTrip(p => ({ ...p, driverName: '⚠️ كود غير موجود' }));
      }
    } catch {
      setNewTrip(p => ({ ...p, driverName: '⚠️ خطأ في الاتصال' }));
    } finally {
      setLoadingDriver(false);
    }
  }, [getToken_]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (newTrip.driverCode?.trim()) fetchDriverName(newTrip.driverCode);
      else setNewTrip(p => ({ ...p, driverName: '' }));
    }, 500);
    return () => clearTimeout(t);
  }, [newTrip.driverCode, fetchDriverName]);

  const fetchPourLocations = useCallback(async (stationId) => {
    if (!stationId) { setPourLocations([]); return; }
    setLoadingLocations(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/pour-locations/station/${stationId}`, {
        headers: { Authorization: `Bearer ${getToken_()}` }
      });
      const data = await res.json();
      if (data.success) setPourLocations(data.data || []); else setPourLocations([]);
    } catch {
      setPourLocations([]);
    } finally {
      setLoadingLocations(false);
    }
  }, [getToken_]);

  const fetchAllPourLocations = useCallback(async () => {
    if (!canManage) return;
    try {
      const res = await fetch(`${API_BASE}/trib-movement/pour-locations`, {
        headers: { Authorization: `Bearer ${getToken_()}` }
      });
      const data = await res.json();
      if (data.success) setAllPourLocations(data.data || []); else setAllPourLocations([]);
    } catch {
      setAllPourLocations([]);
    }
  }, [canManage, getToken_]);

  useEffect(() => {
    const sid = canManage ? newTrip.stationId : userStationId;
    if (sid) fetchPourLocations(sid); else setPourLocations([]);
  }, [newTrip.stationId, userStationId, canManage, fetchPourLocations]);

  const addPourLocation = useCallback(async () => {
    if (!canAddPourLocation) { setError('غير مصرح لك بإضافة مواقع صبة'); return; }
    if (!newLocationName.trim()) { setError('يرجى إدخال اسم موقع الصبة'); return; }
    const stationId = canManage ? newTrip.stationId : userStationId;
    if (!stationId) { setError('يرجى اختيار المحطة أولاً'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/pour-locations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ name: newLocationName.trim(), stationId, address: newLocationAddress.trim() || '', notes: '' })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) {
        setSuccess('تم إضافة موقع الصبة بنجاح');
        setShowLocationModal(false); setNewLocationName(''); setNewLocationAddress('');
        await fetchPourLocations(stationId); await fetchAllPourLocations();
      } else {
        setError(data.message || 'فشل في إضافة الموقع');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canAddPourLocation, newLocationName, newLocationAddress, newTrip.stationId, userStationId, getToken_, fetchPourLocations, fetchAllPourLocations]);

  const editPourLocation = useCallback(async (location) => {
    if (!canManage && !isStationManager) { setError('غير مصرح لك'); return; }
    if (!editLocationName.trim()) { setError('يرجى إدخال اسم موقع الصبة'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/pour-locations/${location._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ name: editLocationName.trim(), address: editLocationAddress.trim() || '', notes: '' })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('تم تعديل موقع الصبة');
        setEditingLocation(null); setEditLocationName(''); setEditLocationAddress('');
        const stationId = canManage ? newTrip.stationId : userStationId;
        await fetchPourLocations(stationId); await fetchAllPourLocations();
      } else {
        setError(data.message || 'فشل في تعديل الموقع');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, isStationManager, editLocationName, editLocationAddress, newTrip.stationId, userStationId, getToken_, fetchPourLocations, fetchAllPourLocations]);

  const deletePourLocation = useCallback(async (location) => {
    if (!canManage && !isStationManager) { setError('غير مصرح لك بحذف مواقع الصبة'); return; }
    if (!location._id) { setError('معرف الموقع غير صالح'); return; }
    setConfirmDlg({
      open: true, loading: false, msg: `هل أنت متأكد من حذف موقع "${location.name}"؟`,
      onConfirm: async () => {
        setConfirmDlg(p => ({ ...p, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/pour-locations/${location._id}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${getToken_()}` }
          });
          const data = await res.json();
          if (res.ok) {
            setSuccess('تم حذف موقع الصبة');
            setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false });
            const stationId = canManage ? newTrip.stationId : userStationId;
            await fetchPourLocations(stationId); await fetchAllPourLocations();
          } else {
            setError(data.message || 'فشل في الحذف');
            setConfirmDlg(p => ({ ...p, loading: false }));
          }
        } catch {
          setError('خطأ في الاتصال');
          setConfirmDlg(p => ({ ...p, loading: false }));
        }
      }
    });
  }, [canManage, isStationManager, newTrip.stationId, userStationId, getToken_, fetchPourLocations, fetchAllPourLocations]);

  useEffect(() => {
    if (activeTab !== 'trips') return;
    const t = setTimeout(() => { if (pendingScrollId.current) scrollToTrip(pendingScrollId.current); }, 200);
    return () => clearTimeout(t);
  }, [activeTab, scrollToTrip]);

  useEffect(() => { if (success) { const t = setTimeout(() => setSuccess(null), 3000); return () => clearTimeout(t); } }, [success]);
  useEffect(() => { if (error) { const t = setTimeout(() => setError(null), 5000); return () => clearTimeout(t); } }, [error]);

  const fetchData = useCallback(async (ep, setter) => {
    const token = getToken_(); if (!token) return false;
    try {
      const res = await fetch(`${API_BASE}${ep}`, {
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) { logout(); navigate('/'); return false; }
      const data = await res.json();
      if (res.ok) { setter(data.data || (Array.isArray(data) ? data : [])); return true; }
      return false;
    } catch {
      return false;
    }
  }, [getToken_, logout, navigate]);

  const fetchNotifs = useCallback(async () => {
    if (!canManage) return;
    const token = getToken_(); if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data || []);
        const nc = data.unreadCount || 0;
        if (nc > lastNotifCountRef.current) playSound();
        setUnreadCount(nc);
        lastNotifCountRef.current = nc;
      }
    } catch {}
  }, [canManage, getToken_, playSound]);

  const fetchTripsOnly = useCallback(async (silent = true) => {
    const token = getToken_(); if (!token) return;
    try {
      const params = new URLSearchParams();
      if (isStationManager && userStationId) params.append('stationId', userStationId);
      if (filters.stationId && !isStationManager) params.append('stationId', filters.stationId);
      if (filters.pourLocationId?.trim()) params.append('pourLocationId', filters.pourLocationId.trim());
      if (filters.voucherNumber?.trim()) params.append('voucherNumber', filters.voucherNumber.trim());
      if (filters.driverCode?.trim()) params.append('driverCode', filters.driverCode.trim());
      if (filters.mixerCode?.trim()) params.append('mixerCode', filters.mixerCode.trim());
      if (filters.mixerId?.trim()) params.append('mixerId', filters.mixerId.trim());

      const res = await fetch(`${API_BASE}/trib-movement/trips?${params.toString()}`, {
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) { logout(); navigate('/'); return; }
      const data = await res.json();
      const arr = data.data || (Array.isArray(data) ? data : []);

      if (!isFirstLoadRef.current) {
        const prev = lastTripIdsRef.current;
        const added = arr.filter(t => !prev.has(String(t._id)));
        if (added.length > 0 && silent) {
          playSound();
          setNewTripFlash(true);
          setTimeout(() => setNewTripFlash(false), 3000);
          const nd = added[0];
          if (nd?._id) scrollToTrip(String(nd._id));
        }
        lastTripIdsRef.current = new Set(arr.map(t => String(t._id)));
      } else {
        lastTripIdsRef.current = new Set(arr.map(t => String(t._id)));
        isFirstLoadRef.current = false;
        if (pendingScrollId.current) scrollToTrip(pendingScrollId.current);
      }

      setTrips(prev => {
        if (prev.length !== arr.length) return arr;
        const changed = arr.some((t, i) => {
          const p = prev[i];
          return !p || p._id !== t._id || p.status !== t.status || p.reviewedAt !== t.reviewedAt || p.loadMeters !== t.loadMeters;
        });
        return changed ? arr : prev;
      });
    } catch {}
  }, [getToken_, logout, navigate, isStationManager, userStationId, filters, scrollToTrip, playSound]);

  const refreshAll = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      await fetchData('/trib-movement/stations', setStations);
      await fetchData('/trib-movement/mixers', setMixers);
      if (canManage) {
        await fetchData('/trib-movement/employees', setEmployees);
        await fetchNotifs();
        await fetchAllPourLocations();
      }
      await fetchTripsOnly(false);
    } catch {}
    finally { setLoading(false); }
  }, [fetchData, canManage, fetchNotifs, fetchTripsOnly, fetchAllPourLocations]);

  useEffect(() => { if (getToken_()) refreshAll(); }, [refreshAll, getToken_]);

  useEffect(() => {
    if (!canManage) return;
    const iv = setInterval(fetchNotifs, 10000);
    return () => clearInterval(iv);
  }, [fetchNotifs, canManage]);

  useEffect(() => {
    if (!getToken_()) return;
    const t = setTimeout(() => {
      tripsPollingRef.current = setInterval(() => fetchTripsOnly(true), 5000);
    }, 2000);
    return () => {
      clearTimeout(t);
      if (tripsPollingRef.current) clearInterval(tripsPollingRef.current);
    };
  }, [fetchTripsOnly, getToken_]);

  useEffect(() => {
    if (getToken_() && !isFirstLoadRef.current) fetchTripsOnly(true);
  }, [filters, fetchTripsOnly, getToken_]);

  const saveAdvancedEdit = useCallback(async (editData) => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    const trip = advancedEditModal.trip; if (!trip) return;
    setAdvancedEditLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips/${trip._id}/admin-edit`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify(editData)
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('✅ تم تعديل التربة بنجاح');
        setAdvancedEditModal({ open: false, trip: null });
        await fetchTripsOnly(false);
      } else {
        setError(data.message || 'فشل في تعديل التربة');
      }
    } catch {
      setError('حدث خطأ في الاتصال');
    } finally {
      setAdvancedEditLoading(false);
    }
  }, [canManage, advancedEditModal.trip, getToken_, fetchTripsOnly]);

  const availableMixers = useMemo(() =>
    canManage
      ? (newTrip.stationId ? mixers.filter(m => String(m.stationId) === String(newTrip.stationId)) : mixers)
      : (userStationId ? mixers.filter(m => String(m.stationId) === String(userStationId)) : []),
    [canManage, newTrip.stationId, mixers, userStationId]
  );

  const filteredTrips = useMemo(() => {
    let r = trips;
    if (filters.dateFrom) { const fd = new Date(filters.dateFrom); fd.setHours(0,0,0,0); r = r.filter(t => t.createdAt && new Date(t.createdAt) >= fd); }
    if (filters.dateTo) { const fd = new Date(filters.dateTo); fd.setHours(23,59,59,999); r = r.filter(t => t.createdAt && new Date(t.createdAt) <= fd); }
    if (filters.mixerId) r = r.filter(t => String(t.mixerId) === String(filters.mixerId));
    if (filters.mixerCode) r = r.filter(t => t.truckCode?.toLowerCase().includes(filters.mixerCode.toLowerCase()));
    if (filters.driverCode) r = r.filter(t =>
      t.driverCode?.toLowerCase().includes(filters.driverCode.toLowerCase()) ||
      t.driverName?.toLowerCase().includes(filters.driverCode.toLowerCase())
    );
    if (filters.voucherNumber) r = r.filter(t => t.voucherNumber?.toLowerCase().includes(filters.voucherNumber.toLowerCase()));
    if (filters.pourLocationId) r = r.filter(t =>
      t.pourLocationId === filters.pourLocationId ||
      t.pourLocation?.toLowerCase().includes(filters.pourLocationId.toLowerCase())
    );
    return r;
  }, [trips, filters]);

  const { totalMeters, reviewedCount } = useMemo(() => ({
    totalMeters: filteredTrips.reduce((s, t) => s + (parseFloat(t.loadMeters) || 0), 0).toFixed(2),
    reviewedCount: filteredTrips.filter(t => t.status === 'reviewed').length
  }), [filteredTrips]);

  const filterMixerOpts = useMemo(() =>
    (!isStationManager && filters.stationId)
      ? mixers.filter(m => String(m.stationId) === String(filters.stationId))
      : mixers,
    [isStationManager, filters.stationId, mixers]
  );

  const activeFilterCount = useMemo(() =>
    [filters.dateFrom, filters.dateTo,
     (!isStationManager ? filters.stationId : null),
     filters.mixerId, filters.mixerCode, filters.driverCode,
     filters.voucherNumber, filters.pourLocationId
    ].filter(Boolean).length,
    [filters, isStationManager]
  );

  const filterPourLocOpts = useMemo(() =>
    canManage
      ? (filters.stationId
          ? allPourLocations.filter(l => {
              const locSt = typeof l.stationId === 'object'
                ? String(l.stationId?._id || l.stationId)
                : String(l.stationId);
              return locSt === String(filters.stationId);
            })
          : allPourLocations)
      : pourLocations,
    [canManage, filters.stationId, allPourLocations, pourLocations]
  );

  const clearFilters = useCallback(() => setFilters({
    dateFrom: '', dateTo: '', stationId: '', mixerId: '',
    mixerCode: '', driverCode: '', voucherNumber: '', pourLocationId: ''
  }), []);

  const getStationName = useCallback((id) => {
    if (!id) return 'غير محدد';
    if (typeof id === 'object' && id !== null) { if (id.name) return id.name; id = id._id; }
    const s = stations.find(s => String(s._id || s.id) === String(id));
    return s ? s.name : 'غير محدد';
  }, [stations]);

  const getEmployeeName = useCallback(code => {
    if (!code) return 'غير محدد';
    const e = employees.find(e => e.email === code || e.code === code);
    return e ? e.name : code;
  }, [employees]);

  const getMixerName = useCallback(trip => {
    if (!trip.truckCode && !trip.mixerId) return 'غير محدد';
    const mx = mixers.find(m => m.code === trip.truckCode || String(m._id) === String(trip.mixerId));
    return mx?.name ? `${mx.code} - ${mx.name}` : (trip.truckCode || trip.mixerId || 'غير محدد');
  }, [mixers]);

  const getReviewerName = useCallback(trip => {
    if (trip.reviewedByName?.trim()) return trip.reviewedByName.trim();
    if (trip.reviewedBy && typeof trip.reviewedBy === 'object' && trip.reviewedBy.name) return trip.reviewedBy.name;
    if (typeof trip.reviewedBy === 'string') return trip.reviewedBy;
    return '';
  }, []);

  const getPourLocationName = useCallback(id => {
    if (!id) return null;
    const locId = typeof id === 'object' ? String(id._id || id) : String(id);
    const loc = allPourLocations.find(l => String(l._id) === locId);
    return loc ? loc.name : null;
  }, [allPourLocations]);

  const markRead = useCallback(async (id, already) => {
    if (already) return;
    setNotifications(p => p.map(n => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount(p => { const n = Math.max(0, p - 1); lastNotifCountRef.current = n; return n; });
    try {
      await fetch(`${API_BASE}/notifications/mark-read/${id}`, {
        method: 'POST', headers: { Authorization: `Bearer ${getToken_()}` }
      });
    } catch {}
  }, [getToken_]);

  const markAllRead = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, {
        method: 'POST', headers: { Authorization: `Bearer ${getToken_()}` }
      });
    } catch {}
    setNotifications(p => p.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0); lastNotifCountRef.current = 0;
  }, [getToken_]);

  const handleNotifClick = useCallback(notif => {
    const tripId = notif.tripId;
    if (tripId) pendingScrollId.current = String(tripId);
    if (activeTab === 'trips') scrollToTrip(tripId ? String(tripId) : null);
    else setActiveTab('trips');
  }, [activeTab, scrollToTrip]);

  const addStation = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!newStation.trim()) { setError('يرجى إدخال اسم المحطة'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/stations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ name: newStation.trim() })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) {
        setNewStation(''); setSuccess('تم إضافة المحطة بنجاح'); await refreshAll();
      } else {
        setError(data.message || 'فشل في إضافة المحطة');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, newStation, getToken_, refreshAll]);

  const saveEditStation = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!editStationName.trim()) { setError('اسم المحطة مطلوب'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/stations/${editingStation._id || editingStation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({ name: editStationName.trim() })
      });
      const data = await res.json();
      if (res.ok) { setSuccess('تم تعديل المحطة'); setEditStationModal(false); await refreshAll(); }
      else setError(data.message || 'فشل');
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, editStationName, editingStation, getToken_, refreshAll]);

  const deleteStation = useCallback(station => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    setConfirmDlg({
      open: true, loading: false, msg: `هل أنت متأكد من حذف المحطة "${station.name}"؟`,
      onConfirm: async () => {
        setConfirmDlg(p => ({ ...p, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/stations/${station._id || station.id}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${getToken_()}` }
          });
          if (res.ok) {
            setSuccess('تم حذف المحطة');
            setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل');
            setConfirmDlg(p => ({ ...p, loading: false }));
          }
        } catch {
          setError('خطأ في الاتصال');
          setConfirmDlg(p => ({ ...p, loading: false }));
        }
      }
    });
  }, [canManage, getToken_, refreshAll]);

  const addMixer = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!newMixer.code || !newMixer.stationId) { setError('كود الخلاطة والمحطة مطلوبان'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/mixers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({
          code: newMixer.code.trim(), name: newMixer.name?.trim(),
          stationId: newMixer.stationId, type: newMixer.type || 'mobile',
          capacity: newMixer.capacity ? parseFloat(newMixer.capacity) : 0
        })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) {
        setNewMixer({ code: '', name: '', stationId: '', type: 'mobile', capacity: '' });
        setSuccess('تم تكويد الخلاطة');
        await refreshAll();
      } else {
        setError(data.message || 'فشل');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, newMixer, getToken_, refreshAll]);

  const saveEditMixer = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!editMixerData.code.trim()) { setError('كود الخلاطة مطلوب'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/mixers/${editingMixer._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({
          code: editMixerData.code.trim(), name: editMixerData.name?.trim(),
          stationId: editMixerData.stationId, type: editMixerData.type,
          capacity: editMixerData.capacity ? parseFloat(editMixerData.capacity) : 0
        })
      });
      const data = await res.json();
      if (res.ok) { setSuccess('تم تعديل الخلاطة'); setEditMixerModal(false); await refreshAll(); }
      else setError(data.message || 'فشل');
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, editMixerData, editingMixer, getToken_, refreshAll]);

  const deleteMixer = useCallback(mx => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    setConfirmDlg({
      open: true, loading: false, msg: `هل أنت متأكد من حذف الخلاطة "${mx.code}"؟`,
      onConfirm: async () => {
        setConfirmDlg(p => ({ ...p, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/mixers/${mx._id}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${getToken_()}` }
          });
          if (res.ok) {
            setSuccess('تم حذف الخلاطة');
            setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل');
            setConfirmDlg(p => ({ ...p, loading: false }));
          }
        } catch {
          setError('خطأ في الاتصال');
          setConfirmDlg(p => ({ ...p, loading: false }));
        }
      }
    });
  }, [canManage, getToken_, refreshAll]);

  const addEmployee = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!newEmployee.email || !newEmployee.name || !newEmployee.password || !newEmployee.stationId) {
      setError('يرجى ملء جميع الحقول'); return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/employees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({
          email: newEmployee.email.trim(), name: newEmployee.name.trim(),
          password: newEmployee.password, role: newEmployee.role, stationId: newEmployee.stationId
        })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) {
        setNewEmployee({ email: '', name: '', password: '', stationId: '', role: 'employee' });
        setSuccess(newEmployee.role === 'station_manager' ? 'تم تكويد مدير المحطة' : 'تم تكويد الموظف');
        await refreshAll();
      } else {
        setError(data.message || 'فشل');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, newEmployee, getToken_, refreshAll]);

  const saveEditEmployee = useCallback(async () => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    if (!editEmpData.name.trim()) { setError('اسم الموظف مطلوب'); return; }
    setLoading(true);
    try {
      const payload = { name: editEmpData.name.trim(), stationId: editEmpData.stationId };
      if (editEmpData.newPassword.trim()) payload.password = editEmpData.newPassword.trim();
      const res = await fetch(`${API_BASE}/trib-movement/employees/${editingEmp._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) { setSuccess('تم تعديل بيانات الموظف'); setEditEmpModal(false); await refreshAll(); }
      else setError(data.message || 'فشل');
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [canManage, editEmpData, editingEmp, getToken_, refreshAll]);

  const deleteEmployee = useCallback(emp => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    setConfirmDlg({
      open: true, loading: false, msg: `هل أنت متأكد من حذف الموظف "${emp.name}"؟`,
      onConfirm: async () => {
        setConfirmDlg(p => ({ ...p, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/employees/${emp._id}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${getToken_()}` }
          });
          if (res.ok) {
            setSuccess('تم حذف الموظف');
            setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false });
            await refreshAll();
          } else {
            const d = await res.json();
            setError(d.message || 'فشل');
            setConfirmDlg(p => ({ ...p, loading: false }));
          }
        } catch {
          setError('خطأ في الاتصال');
          setConfirmDlg(p => ({ ...p, loading: false }));
        }
      }
    });
  }, [canManage, getToken_, refreshAll]);

  const handleImageUpload = useCallback(async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setError('حجم الصورة يجب أن لا يتجاوز 20 ميجابايت'); return; }
    setUploadingImg(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const compressed = await compressImage(reader.result, 1200, 0.82);
          setImagePreview(compressed);
          setNewTrip(p => ({ ...p, imageData: compressed }));
        } catch {
          setImagePreview(reader.result);
          setNewTrip(p => ({ ...p, imageData: reader.result }));
        }
        setUploadingImg(false);
      };
      reader.onerror = () => { setError('فشل في قراءة الصورة'); setUploadingImg(false); };
      reader.readAsDataURL(file);
    } catch {
      setError('فشل في معالجة الصورة');
      setUploadingImg(false);
    }
  }, []);

  const removeImage = useCallback(() => {
    setImagePreview(null);
    setNewTrip(p => ({ ...p, imageData: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }, []);

  const registerTrip = useCallback(async () => {
    if (isStationManager) { setError('مدير المحطة ليس لديه صلاحية تسجيل تربات'); return; }
    const sid = canManage ? newTrip.stationId : userStationId;
    if (!sid) { setError('يرجى اختيار المحطة'); return; }
    if (!newTrip.mixerId) { setError('يرجى اختيار العربية'); return; }
    if (!newTrip.driverCode?.trim()) { setError('يرجى إدخال كود السائق'); return; }
    const loadValue = parseFloat(newTrip.loadMeters) || DEFAULT_LOAD_METERS;
    if (loadValue <= 0 || loadValue > 9) { setError('الكمية يجب أن تكون بين 1 و 9'); return; }
    if (!newTrip.pourLocationId && !newTrip.pourLocation) { setError('يرجى اختيار موقع الصبة'); return; }
    if (!newTrip.voucherNumber?.trim()) { setError('يرجى إدخال رقم البون'); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken_()}` },
        body: JSON.stringify({
          stationId: sid, mixerId: newTrip.mixerId,
          employeeCode: canManage ? newTrip.employeeCode.trim() : user?.email,
          driverCode: newTrip.driverCode.trim(), driverName: newTrip.driverName,
          loadMeters: loadValue, pourLocationId: newTrip.pourLocationId,
          pourLocation: newTrip.pourLocation, voucherNumber: newTrip.voucherNumber.trim(),
          imageData: newTrip.imageData
        })
      });
      const data = await res.json();
      if (res.ok || res.status === 201) {
        setNewTrip(prev => ({
          ...prev, mixerId: '', driverCode: '', driverName: '',
          voucherNumber: '', imageData: null, loadMeters: DEFAULT_LOAD_METERS.toString()
        }));
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (cameraInputRef.current) cameraInputRef.current.value = '';
        setSuccess('تم تسجيل التربة بنجاح');
        await fetchTripsOnly(false);
        await fetchData('/trib-movement/stations', setStations);
        await fetchData('/trib-movement/mixers', setMixers);
        playSound();
      } else {
        setError(data.message || 'فشل في تسجيل التربة');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  }, [isStationManager, canManage, newTrip, userStationId, DEFAULT_LOAD_METERS, getToken_, user, fetchTripsOnly, fetchData, playSound]);

  const confirmReview = useCallback(async notes => {
    if (!canReview) { setError('غير مصرح لك'); return; }
    const token = getToken_(); if (!token) return;
    setReviewLoading(true);
    const me = user?.name || user?.email || 'المراجع';
    try {
      const res = await fetch(`${API_BASE}/trib-movement/trips/${reviewDlg.tripId}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ notes: notes || '' })
      });
      const data = await res.json();
      if (res.ok) {
        const ud = data.data;
        const rn = ud?.reviewedByName ||
          (ud?.reviewedBy && typeof ud.reviewedBy === 'object' ? ud.reviewedBy.name : null) || me;
        setTrips(prev => prev.map(t =>
          String(t._id) === String(reviewDlg.tripId)
            ? { ...t, ...(ud || {}), status: 'reviewed', reviewedByName: rn, reviewedAt: ud?.reviewedAt || new Date().toISOString(), reviewNotes: notes || '' }
            : t
        ));
        setReviewDlg({ open: false, tripId: null });
        setSuccess(`✅ تمت المراجعة بواسطة: ${rn}`);
        playSound();
        if (canManage) await fetchNotifs();
        setTimeout(() => fetchTripsOnly(false), 2000);
      } else {
        setError(data.message || 'فشل في تسجيل المراجعة');
      }
    } catch {
      setError('خطأ في الاتصال');
    } finally {
      setReviewLoading(false);
    }
  }, [canReview, canManage, getToken_, user, reviewDlg.tripId, playSound, fetchNotifs, fetchTripsOnly]);

  const deleteTrip = useCallback(id => {
    if (!canManage) { setError('غير مصرح لك'); return; }
    setConfirmDlg({
      open: true, loading: false, msg: 'هل أنت متأكد من حذف هذه التربة؟',
      onConfirm: async () => {
        setConfirmDlg(p => ({ ...p, loading: true }));
        try {
          const res = await fetch(`${API_BASE}/trib-movement/trips/${id}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${getToken_()}` }
          });
          if (res.ok) {
            setSuccess('تم حذف التربة');
            setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false });
            setTrips(p => p.filter(t => String(t._id) !== String(id)));
            lastTripIdsRef.current.delete(String(id));
          } else {
            const d = await res.json();
            setError(d.message || 'فشل');
            setConfirmDlg(p => ({ ...p, loading: false }));
          }
        } catch {
          setError('خطأ في الاتصال');
          setConfirmDlg(p => ({ ...p, loading: false }));
        }
      }
    });
  }, [canManage, getToken_]);

  const handleReview = useCallback(tripId => setReviewDlg({ open: true, tripId }), []);
  const handleAdvancedEdit = useCallback(trip => setAdvancedEditModal({ open: true, trip }), []);
  const handleLightbox = useCallback(src => setLightboxSrc(src), []);

  const tabs = useMemo(() => canManage
    ? [
        { id: 'trips', label: 'التربات', icon: <Ic.Trips /> },
        { id: 'stations', label: 'المحطات', icon: <Ic.Station /> },
        { id: 'mixers', label: 'الخلاطات', icon: <Ic.Mixer /> },
        { id: 'employees', label: 'الموظفين', icon: <Ic.Users /> },
        { id: 'pourLocations', label: 'مواقع', icon: <Ic.Location /> },
      ]
    : isStationManager
    ? [
        { id: 'trips', label: 'التربات', icon: <Ic.Trips /> },
        { id: 'pourLocations', label: 'المواقع', icon: <Ic.Location /> },
      ]
    : [
        { id: 'trips', label: 'تسجيل', icon: <Ic.Trips /> },
      ],
    [canManage, isStationManager]
  );

  const loadMetersOptions = useMemo(() => {
    const options = [];
    for (let i = 1; i <= 9; i++) options.push(<option key={i} value={i}>{i} م³</option>);
    return options;
  }, []);

  const currentUserName = user?.name || 'الموظف';

  return (
    <div className="tm-root">

      {/* ── DIALOGS ── */}
      {confirmDlg.open && (
        <ConfirmDialog
          msg={confirmDlg.msg} loading={confirmDlg.loading}
          onConfirm={confirmDlg.onConfirm}
          onClose={() => setConfirmDlg({ open: false, msg: '', onConfirm: null, loading: false })}
        />
      )}
      {reviewDlg.open && (
        <ReviewDialog
          loading={reviewLoading} onConfirm={confirmReview}
          onClose={() => setReviewDlg({ open: false, tripId: null })}
        />
      )}

      {editStationModal && (
        <EditDialog title="✏️ تعديل المحطة" loading={loading} onSave={saveEditStation} onClose={() => setEditStationModal(false)}>
          <div className="tm-field">
            <label className="tm-label">اسم المحطة *</label>
            <input className="tm-input" value={editStationName} onChange={e => setEditStationName(e.target.value)} />
          </div>
        </EditDialog>
      )}

      {editMixerModal && (
        <EditDialog title="✏️ تعديل الخلاطة" loading={loading} onSave={saveEditMixer} onClose={() => setEditMixerModal(false)}>
          <div className="tm-grid tm-grid-2">
            <div className="tm-field">
              <label className="tm-label">كود الخلاطة *</label>
              <input className="tm-input" value={editMixerData.code} onChange={e => setEditMixerData(p => ({ ...p, code: e.target.value }))} />
            </div>
            <div className="tm-field">
              <label className="tm-label">اسم الخلاطة</label>
              <input className="tm-input" value={editMixerData.name} onChange={e => setEditMixerData(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="tm-field">
              <label className="tm-label">المحطة</label>
              <select className="tm-select" value={editMixerData.stationId} onChange={e => setEditMixerData(p => ({ ...p, stationId: e.target.value }))}>
                <option value="">اختر</option>
                {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="tm-field">
              <label className="tm-label">النوع</label>
              <select className="tm-select" value={editMixerData.type} onChange={e => setEditMixerData(p => ({ ...p, type: e.target.value }))}>
                <option value="mobile">متنقلة</option>
                <option value="stationary">ثابتة</option>
              </select>
            </div>
            <div className="tm-field">
              <label className="tm-label">السعة (م³)</label>
              <input type="number" className="tm-input" value={editMixerData.capacity} onChange={e => setEditMixerData(p => ({ ...p, capacity: e.target.value }))} />
            </div>
          </div>
        </EditDialog>
      )}

      {editEmpModal && (
        <EditDialog title="✏️ تعديل بيانات الموظف" loading={loading} onSave={saveEditEmployee} onClose={() => setEditEmpModal(false)}>
          <div className="tm-grid tm-grid-2">
            <div className="tm-field">
              <label className="tm-label">اسم الموظف *</label>
              <input className="tm-input" value={editEmpData.name} onChange={e => setEditEmpData(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="tm-field">
              <label className="tm-label">البريد</label>
              <input className="tm-input" value={editEmpData.email} disabled />
            </div>
            <div className="tm-field">
              <label className="tm-label">المحطة</label>
              <select className="tm-select" value={editEmpData.stationId} onChange={e => setEditEmpData(p => ({ ...p, stationId: e.target.value }))}>
                <option value="">اختر</option>
                {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="tm-field">
              <label className="tm-label">كلمة مرور جديدة</label>
              <input type="password" className="tm-input" placeholder="اتركه فارغاً للإبقاء" value={editEmpData.newPassword} onChange={e => setEditEmpData(p => ({ ...p, newPassword: e.target.value }))} />
            </div>
          </div>
        </EditDialog>
      )}

      {showLocationModal && (
        <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) setShowLocationModal(false); }}>
          <div className="tm-dialog" style={{ maxWidth: 500 }}>
            <div className="tm-dialog-handle" />
            <div className="tm-dialog-title">📍 إضافة موقع صبة</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="tm-field">
                <label className="tm-label">اسم موقع الصبة *</label>
                <input className="tm-input" placeholder="مثال: مشروع الإسكان" value={newLocationName} onChange={e => setNewLocationName(e.target.value)} autoFocus />
              </div>
              <div className="tm-field">
                <label className="tm-label">العنوان التفصيلي (اختياري)</label>
                <input className="tm-input" placeholder="العنوان..." value={newLocationAddress} onChange={e => setNewLocationAddress(e.target.value)} />
              </div>
            </div>
            <div className="tm-dialog-btns">
              <button className="tm-btn-cancel-dlg" onClick={() => { setShowLocationModal(false); setNewLocationName(''); setNewLocationAddress(''); }}>إلغاء</button>
              <button className="tm-btn-confirm-dlg" onClick={addPourLocation} disabled={loading || !newLocationName.trim()}>
                {loading ? '⏳ جاري...' : '✓ إضافة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingLocation && (
        <div className="tm-dialog-overlay" onClick={e => { if (e.target === e.currentTarget) setEditingLocation(null); }}>
          <div className="tm-dialog" style={{ maxWidth: 500 }}>
            <div className="tm-dialog-handle" />
            <div className="tm-dialog-title">✏️ تعديل موقع الصبة</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="tm-field">
                <label className="tm-label">اسم الموقع *</label>
                <input className="tm-input" value={editLocationName} onChange={e => setEditLocationName(e.target.value)} />
              </div>
              <div className="tm-field">
                <label className="tm-label">العنوان التفصيلي</label>
                <input className="tm-input" value={editLocationAddress} onChange={e => setEditLocationAddress(e.target.value)} />
              </div>
            </div>
            <div className="tm-dialog-btns">
              <button className="tm-btn-cancel-dlg" onClick={() => setEditingLocation(null)}>إلغاء</button>
              <button className="tm-btn-confirm-dlg" onClick={() => editPourLocation(editingLocation)} disabled={loading}>
                {loading ? '⏳ جاري...' : '💾 حفظ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showNotifications && (
        <NotifPanel
          notifications={notifications} unreadCount={unreadCount}
          onClose={() => setShowNotifications(false)}
          onMarkRead={markRead} onMarkAllRead={markAllRead}
          onNotifClick={handleNotifClick}
        />
      )}

      {lightboxSrc && <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}

      {advancedEditModal.open && (
        <AdvancedEditDialog
          trip={advancedEditModal.trip} loading={advancedEditLoading}
          onSave={saveAdvancedEdit}
          onClose={() => setAdvancedEditModal({ open: false, trip: null })}
          pourLocations={allPourLocations}
        />
      )}

      {/* ── TOP APP BAR ── */}
      <div className="tm-top-bar">
        <div className="tm-top-bar-start">
          <button className="tm-icon-btn" onClick={() => navigate(-1)}><Ic.Back /></button>
          <img src={logo} alt="Logo" className="tm-logo" />
        </div>
        <div className="tm-top-bar-center">
          <div className="tm-top-bar-title">حركة التربات</div>
          <div className="tm-top-bar-sub">
            {isAdmin && '👑 مدير النظام'}
            {isGPS && '📡 مشرف GPS'}
            {isStationManager && `🏢 ${userStationName || 'محطة'}`}
            {isEmployee && `${currentUserName} — ${userStationName || 'محطتي'}`}
          </div>
        </div>
        <div className="tm-top-bar-end">
          <div className="tm-live-chip"><div className="tm-live-dot" />{!isMobile && 'مباشر'}</div>
          {canManage && (
            <button className="tm-icon-btn primary" onClick={() => setShowNotifications(true)}>
              <Ic.Bell />
              {unreadCount > 0 && (
                <span className="tm-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
              )}
            </button>
          )}
          <button className="tm-icon-btn" onClick={refreshAll} disabled={loading} style={{ opacity: loading ? 0.5 : 1 }}>
            <Ic.Refresh />
          </button>
          <button className="tm-icon-btn danger" onClick={() => { logout(); navigate('/'); }}>
            <Ic.Logout />
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="tm-body">

        {/* Alerts */}
        {error && (
          <div className="tm-snackbar error">
            <Ic.Alert /><span>{error}</span>
          </div>
        )}
        {success && (
          <div className="tm-snackbar success">
            <Ic.Check /><span>{success}</span>
          </div>
        )}
        {newTripFlash && activeTab === 'trips' && (
          <div className="tm-flash-new">🆕 تربة جديدة وصلت!</div>
        )}

        {/* ─── TRIPS TAB ─── */}
        {activeTab === 'trips' && (
          <>
            {!isStationManager && (
              <div className="tm-card">
                <div className="tm-card-header">
                  <div className="tm-card-title-row">
                    <div className="tm-card-icon"><Ic.Trips /></div>
                    <span className="tm-card-title">تسجيل تربة جديدة</span>
                  </div>
                </div>
                <div className="tm-card-body">
                  <div className="tm-grid tm-grid-2">
                    <div className="tm-field">
                      <label className="tm-label">المحطة *</label>
                      {canManage ? (
                        <select className="tm-select" value={newTrip.stationId}
                          onChange={e => setNewTrip(p => ({ ...p, stationId: e.target.value, mixerId: '' }))}>
                          <option value="">اختر المحطة</option>
                          {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                        </select>
                      ) : (
                        <input className="tm-input" disabled value={userStationName || 'غير محددة'} />
                      )}
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">العربية (الخلاطة) *</label>
                      <select className="tm-select" value={newTrip.mixerId}
                        onChange={e => setNewTrip(p => ({ ...p, mixerId: e.target.value }))}
                        disabled={!newTrip.stationId && !userStationId}>
                        <option value="">اختر العربية</option>
                        {availableMixers.map(mx => (
                          <option key={mx._id} value={mx._id}>
                            {mx.code}{mx.name ? ` - ${mx.name}` : ''}{mx.capacity ? ` (${mx.capacity}م³)` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">كود الموظف</label>
                      <input className="tm-input" disabled value={newTrip.employeeCode} />
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">كود السائق *</label>
                      <input className="tm-input" placeholder="أدخل كود السائق" value={newTrip.driverCode}
                        onChange={e => setNewTrip(p => ({ ...p, driverCode: e.target.value }))} />
                      {newTrip.driverName && (
                        <div className={`tm-driver-hint${loadingDriver ? '' : newTrip.driverName.includes('⚠️') ? ' notfound' : ' found'}`}>
                          {loadingDriver ? '⏳ جاري البحث...' : `👤 ${newTrip.driverName}`}
                        </div>
                      )}
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">الكمية (م³) *</label>
                      <select className="tm-select" value={newTrip.loadMeters}
                        onChange={e => setNewTrip(p => ({ ...p, loadMeters: e.target.value }))}>
                        {loadMetersOptions}
                      </select>
                      <div style={{ fontSize: '0.7rem', color: 'var(--md-outline)', marginTop: 4 }}>الافتراضي: 9 م³</div>
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">موقع الصبة *</label>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <select className="tm-select" value={newTrip.pourLocationId}
                          onChange={e => {
                            const sel = pourLocations.find(l => l._id === e.target.value);
                            handlePourLocationChange(e.target.value, sel?.name || '');
                          }}
                          style={{ flex: 1 }} disabled={loadingLocations}>
                          <option value="">-- اختر موقع الصبة --</option>
                          {pourLocations.map(loc => (
                            <option key={loc._id} value={loc._id}>
                              {loc.name}{loc.address ? ` - ${loc.address}` : ''}
                            </option>
                          ))}
                        </select>
                        <button type="button" className="tm-act-btn tm-act-edit" style={{ padding: '10px 12px' }}
                          onClick={() => setShowLocationModal(true)} title="إضافة موقع">
                          <Ic.Add />
                        </button>
                      </div>
                      {pourLocations.length === 0 && !loadingLocations && (
                        <div className="tm-driver-hint notfound" style={{ marginTop: 6 }}>
                          ⚠️ لا توجد مواقع — أضف موقعاً جديداً
                        </div>
                      )}
                    </div>
                    <div className="tm-field">
                      <label className="tm-label">رقم البون *</label>
                      <input type="text" className="tm-input" placeholder="أدخل رقم البون..." value={newTrip.voucherNumber}
                        onChange={e => setNewTrip(p => ({ ...p, voucherNumber: e.target.value }))} />
                      <div className="tm-voucher-hint"><Ic.Voucher /> رقم البون إلزامي</div>
                    </div>
                    <div className="tm-field" style={{ gridColumn: '1 / -1' }}>
                      <label className="tm-label">صورة البون</label>
                      <div className="tm-img-row">
                        <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                        <input type="file" ref={cameraInputRef} accept="image/*" capture="environment" onChange={handleImageUpload} style={{ display: 'none' }} />
                        <button className="tm-upload-btn primary" onClick={() => fileInputRef.current?.click()} disabled={uploadingImg}>
                          <Ic.Upload /> {uploadingImg ? '...' : 'رفع صورة'}
                        </button>
                        <button className="tm-upload-btn success" onClick={() => cameraInputRef.current?.click()} disabled={uploadingImg}>
                          <Ic.Camera /> {uploadingImg ? '...' : 'تصوير'}
                        </button>
                        {imagePreview && (
                          <div className="tm-img-preview">
                            <img src={imagePreview} alt="معاينة" />
                            <button className="tm-img-remove" onClick={removeImage}>✕</button>
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--md-outline)', marginTop: 4 }}>
                        الحد الأقصى: 20 ميجابايت — يُضغط تلقائياً
                      </div>
                    </div>
                  </div>
                  <button
                    className="tm-btn tm-btn-orange"
                    style={{ marginTop: 18 }}
                    onClick={registerTrip}
                    disabled={
                      loading || uploadingImg ||
                      (!newTrip.stationId && !userStationId) ||
                      !newTrip.mixerId || !newTrip.driverCode ||
                      !newTrip.pourLocationId || !newTrip.voucherNumber
                    }
                  >
                    <Ic.Trips />
                    <span>{uploadingImg ? 'جاري معالجة الصورة...' : loading ? 'جاري التسجيل...' : 'تسجيل ترب جديد'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Stats Row */}
            {filteredTrips.length > 0 && (
              <div className="tm-stats-row">
                <div className="tm-stat-card">
                  <div className="tm-stat-num">{filteredTrips.length}</div>
                  <div className="tm-stat-label">إجمالي التربات</div>
                </div>
                <div className="tm-stat-card">
                  <div className="tm-stat-num" style={{ color: '#1A7A4A' }}>{totalMeters}</div>
                  <div className="tm-stat-label">م³ محمّلة</div>
                </div>
                <div className="tm-stat-card">
                  <div className="tm-stat-num" style={{ color: 'var(--md-primary)' }}>{reviewedCount}</div>
                  <div className="tm-stat-label">تم مراجعتها</div>
                </div>
                <div className="tm-stat-card">
                  <div className="tm-stat-num" style={{ color: '#7D5700' }}>{filteredTrips.length - reviewedCount}</div>
                  <div className="tm-stat-label">قيد المراجعة</div>
                </div>
              </div>
            )}

            {/* Filter Bar */}
            <div className="tm-filter-bar">
              <div className="tm-filter-top">
                <div className="tm-filter-actions">
                  <button className={`tm-filter-toggle${showFilters ? ' active' : ''}`} onClick={() => setShowFilters(p => !p)}>
                    <Ic.Filter /> الفلاتر
                    {activeFilterCount > 0 && <span className="tm-filter-count">{activeFilterCount}</span>}
                  </button>
                  {activeFilterCount > 0 && (
                    <button className="tm-clear-btn" onClick={clearFilters}>✕ مسح</button>
                  )}
                  <button className="tm-print-btn" onClick={() => printTripReport({ filteredTrips, stations, mixers, employees, filters, getStationName, getMixerName, getEmployeeName })}>
                    <Ic.Print /> طباعة
                  </button>
                </div>
              </div>
              {showFilters && (
                <div className="tm-filter-body">
                  <div className="tm-field">
                    <label className="tm-label">من تاريخ</label>
                    <input type="date" className="tm-input" value={filters.dateFrom}
                      onChange={e => setFilters(p => ({ ...p, dateFrom: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">إلى تاريخ</label>
                    <input type="date" className="tm-input" value={filters.dateTo}
                      onChange={e => setFilters(p => ({ ...p, dateTo: e.target.value }))} />
                  </div>
                  {!isStationManager && (
                    <div className="tm-field">
                      <label className="tm-label">المحطة</label>
                      <select className="tm-select" value={filters.stationId}
                        onChange={e => setFilters(p => ({ ...p, stationId: e.target.value, mixerId: '', pourLocationId: '' }))}>
                        <option value="">كل المحطات</option>
                        {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="tm-field">
                    <label className="tm-label">العربية</label>
                    <select className="tm-select" value={filters.mixerId}
                      onChange={e => setFilters(p => ({ ...p, mixerId: e.target.value, mixerCode: '' }))}>
                      <option value="">كل العربيات</option>
                      {filterMixerOpts.map(m => (
                        <option key={m._id} value={m._id}>{m.code}{m.name ? ` - ${m.name}` : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">كود العربية</label>
                    <input className="tm-input" placeholder="ابحث بكود..." value={filters.mixerCode}
                      onChange={e => setFilters(p => ({ ...p, mixerCode: e.target.value, mixerId: '' }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">كود / اسم السائق</label>
                    <input className="tm-input" placeholder="ابحث..." value={filters.driverCode}
                      onChange={e => setFilters(p => ({ ...p, driverCode: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">رقم البون</label>
                    <input className="tm-input" placeholder="ابحث برقم البون..." value={filters.voucherNumber}
                      onChange={e => setFilters(p => ({ ...p, voucherNumber: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">موقع الصبة</label>
                    {canManage && filterPourLocOpts.length > 0
                      ? (
                        <select className="tm-select" value={filters.pourLocationId}
                          onChange={e => setFilters(p => ({ ...p, pourLocationId: e.target.value }))}>
                          <option value="">كل المواقع</option>
                          {filterPourLocOpts.map(loc => (
                            <option key={loc._id} value={loc._id}>{loc.name}</option>
                          ))}
                        </select>
                      )
                      : (
                        <input className="tm-input" placeholder="ابحث باسم الموقع..." value={filters.pourLocationId}
                          onChange={e => setFilters(p => ({ ...p, pourLocationId: e.target.value }))} />
                      )
                    }
                  </div>
                </div>
              )}
            </div>

            {/* Trips Table */}
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Trips /></div>
                  <span className="tm-card-title">
                    {isStationManager ? `تربات — ${userStationName || ''}` : 'التربات المسجلة'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="tm-badge tm-badge-primary">{filteredTrips.length}</span>
                  <div className="tm-live-chip" style={{ fontSize: '0.65rem', padding: '3px 10px' }}>
                    <div className="tm-live-dot" style={{ width: 5, height: 5 }} /> يتجدد
                  </div>
                </div>
              </div>
              <div className="tm-table-wrap" ref={tripsTableRef}>
                <table className="tm-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>المحطة</th>
                      <th>العربية</th>
                      <th>الموظف</th>
                      <th>السائق</th>
                      <th>الكمية</th>
                      <th>موقع الصبة</th>
                      <th>البون</th>
                      <th>الصورة</th>
                      <th>التاريخ</th>
                      <th>المراجعة</th>
                      {(canManage || isEmployee) && <th className="center">إجراءات</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {loading && trips.length === 0 ? (
                      <tr>
                        <td colSpan={(canManage || isEmployee) ? 12 : 11}>
                          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {[1, 2, 3].map(i => (
                              <div key={i} className="tm-skeleton" style={{ animationDelay: `${i * 0.07}s` }} />
                            ))}
                          </div>
                        </td>
                      </tr>
                    ) : filteredTrips.length === 0 ? (
                      <tr>
                        <td colSpan={(canManage || isEmployee) ? 12 : 11}>
                          <div className="tm-empty">
                            <div className="tm-empty-icon"><Ic.Trips /></div>
                            <h4>{activeFilterCount > 0 ? 'لا توجد نتائج' : 'لا توجد تربات'}</h4>
                            <p>
                              {activeFilterCount > 0
                                ? 'جرّب تعديل الفلاتر'
                                : isStationManager
                                  ? `لا توجد تربات في ${userStationName || 'محطتك'}`
                                  : 'سجل أول تربة من الأعلى'
                              }
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredTrips.map((trip, idx) => (
                        <TripRow
                          key={trip._id || idx}
                          trip={trip}
                          idx={idx}
                          isHighlighted={highlightRowId === (trip._id || `row-${idx}`)}
                          canManage={canManage}
                          canReview={canReview}
                          isEmployee={isEmployee}
                          reviewLoading={reviewLoading}
                          getStationName={getStationName}
                          getMixerName={getMixerName}
                          getEmployeeName={getEmployeeName}
                          getReviewerName={getReviewerName}
                          getPourLocationName={getPourLocationName}
                          onReview={handleReview}
                          onDelete={deleteTrip}
                          onAdvancedEdit={handleAdvancedEdit}
                          onLightbox={handleLightbox}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ─── STATIONS TAB ─── */}
        {canManage && activeTab === 'stations' && (
          <>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Station /></div>
                  <span className="tm-card-title">إضافة محطة جديدة</span>
                </div>
              </div>
              <div className="tm-card-body">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input className="tm-input" style={{ flex: 1, minWidth: 160 }} placeholder="اسم المحطة"
                    value={newStation} onChange={e => setNewStation(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && addStation()} />
                  <button className="tm-btn tm-btn-filled" style={{ width: 'auto', padding: '13px 20px' }}
                    onClick={addStation} disabled={loading}>
                    <Ic.Save /> <span>إنشاء محطة</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Station /></div>
                  <span className="tm-card-title">قائمة المحطات</span>
                </div>
                <span className="tm-badge tm-badge-primary">{stations.length}</span>
              </div>
              <div className="tm-table-wrap">
                <table className="tm-table">
                  <thead>
                    <tr><th>#</th><th>اسم المحطة</th><th>تاريخ الإنشاء</th><th className="center">الإجراءات</th></tr>
                  </thead>
                  <tbody>
                    {stations.length === 0 ? (
                      <tr>
                        <td colSpan="4">
                          <div className="tm-empty">
                            <div className="tm-empty-icon"><Ic.Station /></div>
                            <h4>لا توجد محطات</h4>
                            <p>أضف محطة من الأعلى</p>
                          </div>
                        </td>
                      </tr>
                    ) : stations.map((s, i) => (
                      <tr key={s._id || i} className={i % 2 === 1 ? 'stripe' : ''}>
                        <td className="tm-num">{i + 1}</td>
                        <td className="tm-bold">{s.name}</td>
                        <td style={{ fontSize: '0.72rem' }}>
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString('ar-EG') : '—'}
                        </td>
                        <td className="center">
                          <div className="tm-actions">
                            <button className="tm-act-btn tm-act-edit" onClick={() => {
                              setEditingStation(s); setEditStationName(s.name); setEditStationModal(true);
                            }}>
                              <Ic.Edit /> تعديل
                            </button>
                            <button className="tm-act-btn tm-act-delete" onClick={() => deleteStation(s)}>
                              <Ic.Trash /> حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ─── MIXERS TAB ─── */}
        {canManage && activeTab === 'mixers' && (
          <>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Mixer /></div>
                  <span className="tm-card-title">تكويد خلاطة جديدة</span>
                </div>
              </div>
              <div className="tm-card-body">
                <div className="tm-grid tm-grid-2">
                  <div className="tm-field">
                    <label className="tm-label">كود الخلاطة *</label>
                    <input className="tm-input" placeholder="مثال: M01" value={newMixer.code}
                      onChange={e => setNewMixer(p => ({ ...p, code: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">اسم الخلاطة</label>
                    <input className="tm-input" placeholder="اسم اختياري" value={newMixer.name}
                      onChange={e => setNewMixer(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">المحطة *</label>
                    <select className="tm-select" value={newMixer.stationId}
                      onChange={e => setNewMixer(p => ({ ...p, stationId: e.target.value }))}>
                      <option value="">اختر</option>
                      {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">النوع</label>
                    <select className="tm-select" value={newMixer.type}
                      onChange={e => setNewMixer(p => ({ ...p, type: e.target.value }))}>
                      <option value="mobile">متنقلة</option>
                      <option value="stationary">ثابتة</option>
                    </select>
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">السعة (م³)</label>
                    <input type="number" className="tm-input" placeholder="0" value={newMixer.capacity}
                      onChange={e => setNewMixer(p => ({ ...p, capacity: e.target.value }))} />
                  </div>
                </div>
                <button className="tm-btn tm-btn-tonal" style={{ marginTop: 16 }}
                  onClick={addMixer} disabled={loading || stations.length === 0}>
                  <Ic.Save /> <span>حفظ الخلاطة</span>
                </button>
              </div>
            </div>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Mixer /></div>
                  <span className="tm-card-title">قائمة الخلاطات</span>
                </div>
                <span className="tm-badge tm-badge-primary">{mixers.length}</span>
              </div>
              <div className="tm-table-wrap">
                <table className="tm-table">
                  <thead>
                    <tr>
                      <th>الكود</th><th>الاسم</th><th>المحطة</th>
                      <th>النوع</th><th>السعة</th><th className="center">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mixers.length === 0 ? (
                      <tr>
                        <td colSpan="6">
                          <div className="tm-empty">
                            <div className="tm-empty-icon"><Ic.Mixer /></div>
                            <h4>لا توجد خلاطات</h4>
                          </div>
                        </td>
                      </tr>
                    ) : mixers.map((mx, i) => (
                      <tr key={mx._id || i} className={i % 2 === 1 ? 'stripe' : ''}>
                        <td><span className="tm-code">{mx.code}</span></td>
                        <td>{mx.name || <span style={{ color: 'var(--md-outline)' }}>—</span>}</td>
                        <td>{getStationName(mx.stationId)}</td>
                        <td>
                          <span className="tm-chip tm-chip-primary" style={{ fontSize: '0.68rem' }}>
                            {mx.type === 'mobile' ? 'متنقلة' : 'ثابتة'}
                          </span>
                        </td>
                        <td>{mx.capacity ? `${mx.capacity} م³` : <span style={{ color: 'var(--md-outline)' }}>—</span>}</td>
                        <td className="center">
                          <div className="tm-actions">
                            <button className="tm-act-btn tm-act-edit" onClick={() => {
                              setEditingMixer(mx);
                              setEditMixerData({
                                code: mx.code || '', name: mx.name || '',
                                stationId: String(mx.stationId || ''),
                                type: mx.type || 'mobile', capacity: String(mx.capacity || '')
                              });
                              setEditMixerModal(true);
                            }}>
                              <Ic.Edit /> تعديل
                            </button>
                            <button className="tm-act-btn tm-act-delete" onClick={() => deleteMixer(mx)}>
                              <Ic.Trash /> حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ─── EMPLOYEES TAB ─── */}
        {canManage && activeTab === 'employees' && (
          <>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Users /></div>
                  <span className="tm-card-title">تكويد موظف / مدير محطة</span>
                </div>
              </div>
              <div className="tm-card-body">
                <div className="tm-grid tm-grid-2">
                  <div className="tm-field">
                    <label className="tm-label">البريد الإلكتروني *</label>
                    <input type="email" className="tm-input" placeholder="example@mail.com"
                      value={newEmployee.email} onChange={e => setNewEmployee(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">اسم الموظف *</label>
                    <input className="tm-input" placeholder="الاسم الكامل"
                      value={newEmployee.name} onChange={e => setNewEmployee(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">كلمة المرور *</label>
                    <input type="password" className="tm-input" placeholder="••••••••"
                      value={newEmployee.password} onChange={e => setNewEmployee(p => ({ ...p, password: e.target.value }))} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">الدور الوظيفي *</label>
                    <select className="tm-select" value={newEmployee.role}
                      onChange={e => setNewEmployee(p => ({ ...p, role: e.target.value }))}>
                      <option value="employee">👤 موظف عادي</option>
                      <option value="station_manager">🏢 مدير محطة</option>
                    </select>
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">المحطة *</label>
                    <select className="tm-select" value={newEmployee.stationId}
                      onChange={e => setNewEmployee(p => ({ ...p, stationId: e.target.value }))}>
                      <option value="">اختر</option>
                      {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
                <button className="tm-btn tm-btn-purple" style={{ marginTop: 16 }}
                  onClick={addEmployee} disabled={loading || stations.length === 0}>
                  <Ic.Save />
                  <span>{newEmployee.role === 'station_manager' ? 'تكويد مدير المحطة' : 'تكويد الموظف'}</span>
                </button>
              </div>
            </div>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Users /></div>
                  <span className="tm-card-title">قائمة الموظفين</span>
                </div>
                <span className="tm-badge tm-badge-primary">{employees.length}</span>
              </div>
              <div className="tm-table-wrap">
                <table className="tm-table">
                  <thead>
                    <tr>
                      <th>الاسم</th><th>البريد</th><th>المحطة</th>
                      <th>الصلاحية</th><th className="center">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.length === 0 ? (
                      <tr>
                        <td colSpan="5">
                          <div className="tm-empty">
                            <div className="tm-empty-icon"><Ic.Users /></div>
                            <h4>لا يوجد موظفون</h4>
                          </div>
                        </td>
                      </tr>
                    ) : employees.map((emp, i) => (
                      <tr key={emp._id || i} className={i % 2 === 1 ? 'stripe' : ''}>
                        <td className="tm-bold">{emp.name}</td>
                        <td style={{ direction: 'ltr', textAlign: 'right', fontSize: '0.74rem' }}>{emp.email}</td>
                        <td>{getStationName(emp.stationId)}</td>
                        <td>
                          <span className="tm-chip tm-chip-secondary" style={{ fontSize: '0.68rem' }}>
                            {emp.role === 'station_manager' ? '🏢 مدير محطة'
                              : emp.role === 'admin' ? '👑 مدير'
                              : emp.role === 'gps' ? '📡 GPS'
                              : '👤 موظف'}
                          </span>
                        </td>
                        <td className="center">
                          <div className="tm-actions">
                            <button className="tm-act-btn tm-act-edit" onClick={() => {
                              setEditingEmp(emp);
                              setEditEmpData({ name: emp.name || '', email: emp.email || '', stationId: String(emp.stationId || ''), newPassword: '' });
                              setEditEmpModal(true);
                            }}>
                              <Ic.Edit /> تعديل
                            </button>
                            {emp.role !== 'admin' && (
                              <button className="tm-act-btn tm-act-delete" onClick={() => deleteEmployee(emp)}>
                                <Ic.Trash /> حذف
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ─── POUR LOCATIONS TAB ─── */}
        {activeTab === 'pourLocations' && (canManage || isStationManager || isEmployee) && (
          <>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Location /></div>
                  <span className="tm-card-title">إضافة موقع صبة</span>
                </div>
              </div>
              <div className="tm-card-body">
                <div className="tm-grid tm-grid-2">
                  <div className="tm-field">
                    <label className="tm-label">اسم موقع الصبة *</label>
                    <input className="tm-input" placeholder="مثال: مشروع الإسكان الجديد"
                      value={newLocationName} onChange={e => setNewLocationName(e.target.value)} />
                  </div>
                  <div className="tm-field">
                    <label className="tm-label">العنوان التفصيلي (اختياري)</label>
                    <input className="tm-input" placeholder="العنوان..." value={newLocationAddress}
                      onChange={e => setNewLocationAddress(e.target.value)} />
                  </div>
                  {canManage && (
                    <div className="tm-field">
                      <label className="tm-label">المحطة *</label>
                      <select className="tm-select" value={newTrip.stationId}
                        onChange={e => setNewTrip(p => ({ ...p, stationId: e.target.value }))}>
                        <option value="">اختر</option>
                        {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  )}
                  {(isStationManager || isEmployee) && userStationName && (
                    <div className="tm-field">
                      <label className="tm-label">المحطة</label>
                      <input className="tm-input" disabled value={userStationName} />
                    </div>
                  )}
                </div>
                <button className="tm-btn tm-btn-filled" style={{ marginTop: 16 }}
                  onClick={addPourLocation}
                  disabled={loading || !newLocationName.trim() || (canManage && !newTrip.stationId)}>
                  <Ic.Add /> <span>إضافة موقع صبة</span>
                </button>
              </div>
            </div>
            <div className="tm-card">
              <div className="tm-card-header">
                <div className="tm-card-title-row">
                  <div className="tm-card-icon"><Ic.Location /></div>
                  <span className="tm-card-title">
                    {isStationManager ? `مواقع الصبة — ${userStationName || 'محطتي'}` : 'جميع مواقع الصبة'}
                  </span>
                </div>
                {canManage && (
                  <select className="tm-select" style={{ maxWidth: 180, padding: '8px 12px', fontSize: '0.78rem' }}
                    value={newTrip.stationId}
                    onChange={e => {
                      setNewTrip(p => ({ ...p, stationId: e.target.value }));
                      if (e.target.value) fetchPourLocations(e.target.value);
                    }}>
                    <option value="">كل المحطات</option>
                    {stations.map(s => <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>)}
                  </select>
                )}
              </div>
              <div className="tm-table-wrap">
                <table className="tm-table">
                  <thead>
                    <tr>
                      <th>#</th><th>اسم الموقع</th><th>العنوان</th>
                      <th>المحطة</th><th>تاريخ الإضافة</th><th className="center">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const displayList = canManage
                        ? (newTrip.stationId
                            ? allPourLocations.filter(l => {
                                const locSt = typeof l.stationId === 'object'
                                  ? String(l.stationId?._id || l.stationId)
                                  : String(l.stationId);
                                return locSt === String(newTrip.stationId);
                              })
                            : allPourLocations)
                        : pourLocations;

                      if (loadingLocations && displayList.length === 0) {
                        return (
                          <tr>
                            <td colSpan="6">
                              <div className="tm-skeleton" style={{ height: 40, margin: 8 }} />
                            </td>
                          </tr>
                        );
                      }
                      if (displayList.length === 0) {
                        return (
                          <tr>
                            <td colSpan="6">
                              <div className="tm-empty">
                                <div className="tm-empty-icon"><Ic.Location /></div>
                                <h4>لا توجد مواقع صبة</h4>
                              </div>
                            </td>
                          </tr>
                        );
                      }
                      return displayList.map((loc, idx) => (
                        <tr key={loc._id} className={idx % 2 === 1 ? 'stripe' : ''}>
                          <td className="tm-num">{idx + 1}</td>
                          <td className="tm-bold">{loc.name}</td>
                          <td>{loc.address || <span style={{ color: 'var(--md-outline)' }}>—</span>}</td>
                          <td>{getStationName(loc.stationId)}</td>
                          <td style={{ fontSize: '0.72rem' }}>
                            {loc.createdAt ? new Date(loc.createdAt).toLocaleDateString('ar-EG') : '—'}
                          </td>
                          <td className="center">
                            <div className="tm-actions">
                              <button className="tm-act-btn tm-act-edit" onClick={() => {
                                setEditingLocation(loc);
                                setEditLocationName(loc.name);
                                setEditLocationAddress(loc.address || '');
                              }}>
                                <Ic.Edit /> تعديل
                              </button>
                              {(canManage || isStationManager) && (
                                <button className="tm-act-btn tm-act-delete" onClick={() => deletePourLocation(loc)}>
                                  <Ic.Trash /> حذف
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── BOTTOM NAVIGATION ── */}
      {tabs.length > 1 && (
        <nav className="tm-bottom-nav">
          {tabs.map(tab => (
            <button key={tab.id} className={`tm-nav-item${activeTab === tab.id ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.id)}>
              <div className="tm-nav-indicator">{tab.icon}</div>
              <span className="tm-nav-label">{tab.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
};

export default TribMovement;
