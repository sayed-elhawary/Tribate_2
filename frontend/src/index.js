// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App';
import './index.css';

// ========================================
// API BASE URL من .env
// ========================================
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

window.API_BASE_URL = API_BASE_URL;

// ========================================
// FETCH INTERCEPTOR
// ========================================
(function setupFetchInterceptor() {
  const originalFetch = window.fetch;

  window.fetch = async function (url, options = {}) {
    const token = localStorage.getItem('token');
    let correctedUrl = url;

    // تصحيح الـ URL إذا كان فيه IP قديم (اختياري - للأمان)
    if (typeof correctedUrl === 'string') {
      correctedUrl = correctedUrl
        .replace(/192\.168\.\d+\.\d+:\d+/g, API_BASE_URL.replace('http://', ''))
        .replace(/http:\/\/\d+\.\d+\.\d+\.\d+:\d+/g, API_BASE_URL);
    }

    // إضافة التوكن
    if (token && typeof correctedUrl === 'string' && correctedUrl.includes('/api')) {
      options.headers = options.headers || {};
      options.headers['Authorization'] = `Bearer ${token}`;
      if (!options.headers['Content-Type']) {
        options.headers['Content-Type'] = 'application/json';
      }
    }

    const response = await originalFetch(correctedUrl, options);

    // التعامل مع 401 بدون ريلود
    if (response.status === 401 && typeof correctedUrl === 'string' && correctedUrl.includes('/api')) {
      console.log('🚫 Unauthorized - Logging out');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }

    return response;
  };
})();

// ========================================
// AXIOS REQUEST INTERCEPTOR
// ========================================
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    // تصحيح الـ URL
    if (config.url) {
      config.url = config.url
        .replace(/192\.168\.\d+\.\d+:\d+/g, API_BASE_URL.replace('http://', ''))
        .replace(/http:\/\/\d+\.\d+\.\d+\.\d+:\d+/g, API_BASE_URL);
    }

    // إضافة التوكن
    if (token && config.url && config.url.includes('/api')) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ========================================
// AXIOS RESPONSE INTERCEPTOR
// ========================================
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.log('🚫 Unauthorized - 401 error received');
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // إطلاق حدث لـ React Router أو ProtectedRoute
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }
    
    return Promise.reject(error);
  }
);

// ========================================
// RENDER APP
// ========================================
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
