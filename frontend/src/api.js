// src/api.js
// ملف مركزي لإدارة جميع طلبات API مع دعم .env

// ========================================
// API BASE URL من .env (الأولوية الأولى)
// ========================================
const API_BASE_URL = process.env.REACT_APP_API_URL 
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://153.92.223.129:5001/api';

// دالة للحصول على التوكن
const getToken = () => {
  return localStorage.getItem('token');
};

// دالة الطلب الأساسية
const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...options.headers,
  };

  // إضافة التوكن تلقائياً
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  console.log(`📤 API Request: ${options.method || 'GET'} ${endpoint}`, {
    fullUrl: `${API_BASE_URL}${endpoint}`,
    hasToken: !!token,
  });

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

    // التعامل مع حالة 401 (انتهاء الجلسة)
    if (response.status === 401) {
      console.log('🔐 401 Unauthorized - Clearing session');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
      throw new Error('Session expired');
    }

    return response;
  } catch (error) {
    console.error(`❌ API Error: ${endpoint}`, error);
    throw error;
  }
};

// ========================================
// API Object (سهل الاستخدام)
// ========================================
export const api = {
  get: (endpoint, options = {}) => 
    apiRequest(endpoint, { ...options, method: 'GET' }),

  post: (endpoint, body, options = {}) => 
    apiRequest(endpoint, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: (endpoint, body, options = {}) => 
    apiRequest(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (endpoint, options = {}) => 
    apiRequest(endpoint, { ...options, method: 'DELETE' }),

  patch: (endpoint, body, options = {}) => 
    apiRequest(endpoint, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
};

export default api;
