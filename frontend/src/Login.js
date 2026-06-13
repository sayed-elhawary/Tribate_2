// src/Login.js - نسخة محدثة مع Capacitor SplashScreen ودعم مدير المحطة وحفظ الأيميلات المتعددة
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './context/AuthContext';
import logoImage from './logo.png';

// استيراد SplashScreen من Capacitor
import { SplashScreen } from '@capacitor/splash-screen';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [appReady, setAppReady] = useState(false);
  const [savedEmails, setSavedEmails] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const navigate = useNavigate();
  const { login: contextLogin, isAuthenticated, userRole } = useAuth();

  const getApiUrl = () => {
    const envUrl = process.env.REACT_APP_API_URL;
    if (envUrl && envUrl !== 'undefined' && envUrl !== '') {
      return envUrl;
    }
    return 'http://81.10.88.159:5000';
  };

  const API_URL = getApiUrl();

  // ✅ تحديد صفحة الـ Dashboard حسب الدور
  const getDashboardPath = (role) => {
    switch (role) {
      case 'admin':
        return '/dashboard';
      case 'gps':
        return '/dashboard';
      case 'station_manager':
        return '/trib-movement';  // مدير المحطة يذهب مباشرة لصفحة التربات
      case 'employee':
        return '/trib-movement';  // الموظف العادي يذهب لصفحة التربات
      default:
        return '/dashboard';
    }
  };

  // ✅ تحميل قائمة الأيميلات المحفوظة من localStorage
  const loadSavedEmails = () => {
    try {
      const emails = localStorage.getItem('savedEmails');
      if (emails) {
        const parsed = JSON.parse(emails);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedEmails(parsed);
          // تعيين أول إيميل كقيمة افتراضية
          setEmail(parsed[0]);
        }
      }
    } catch (err) {
      console.error('Error loading saved emails:', err);
    }
  };

  // ✅ حفظ إيميل جديد إلى القائمة
  const saveEmailToList = (newEmail) => {
    if (!newEmail || !newEmail.trim()) return;
    
    const emailTrimmed = newEmail.trim().toLowerCase();
    // تجنب التكرار
    if (savedEmails.includes(emailTrimmed)) return;
    
    const updatedEmails = [emailTrimmed, ...savedEmails];
    // الحد الأقصى 10 أيميلات
    const limitedEmails = updatedEmails.slice(0, 10);
    setSavedEmails(limitedEmails);
    localStorage.setItem('savedEmails', JSON.stringify(limitedEmails));
  };

  // ✅ حذف إيميل من القائمة
  const removeEmail = (emailToRemove, e) => {
    e.stopPropagation();
    const updatedEmails = savedEmails.filter(em => em !== emailToRemove);
    setSavedEmails(updatedEmails);
    localStorage.setItem('savedEmails', JSON.stringify(updatedEmails));
    
    // إذا كان الإيميل المحذوف هو المحدد حالياً، اختر أول إيميل أو اتركه فارغاً
    if (email === emailToRemove) {
      setEmail(updatedEmails.length > 0 ? updatedEmails[0] : '');
    }
  };

  // ✅ اختيار إيميل من القائمة
  const selectEmail = (selectedEmail) => {
    setEmail(selectedEmail);
    setShowDropdown(false);
    setPassword(''); // مسح كلمة المرور عند اختيار إيميل
    if (error) setError('');
  };

  // التحقق من التوكن وإعادة التوجيه حسب الدور
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedRole = localStorage.getItem('userRole');

    if (token && isAuthenticated) {
      const destination = getDashboardPath(userRole || savedRole);
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, navigate, userRole]);

  // ✅ إخفاء الـ Splash Screen بعد تحميل React
  useEffect(() => {
    const hideSplash = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 300));
        await SplashScreen.hide({
          fadeOutDuration: 500,
        });
        setAppReady(true);
      } catch (e) {
        console.log('SplashScreen not available (browser mode)');
        setAppReady(true);
      }
    };

    hideSplash();
  }, []);

  // ✅ تحميل الأيميلات المحفوظة عند بدء التشغيل
  useEffect(() => {
    loadSavedEmails();
  }, []);

  // ✅ الحصول على رسالة ترحيبية مناسبة حسب الدور المتوقع من البريد
  const getRoleHint = (emailValue) => {
    if (!emailValue) return '';
    const emailLower = emailValue.toLowerCase();
    if (emailLower.includes('admin') || emailLower.includes('مدير')) {
      return '👑 مدير النظام - صلاحية كاملة';
    }
    if (emailLower.includes('gps')) {
      return '📡 مشرف GPS - مراجعة التربات';
    }
    if (emailLower.includes('manager') || emailLower.includes('مديرمحطة')) {
      return '🏢 مدير محطة - متابعة فقط';
    }
    return '👤 موظف - تسجيل تربات';
  };

  const handleFormSubmit = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    setError('');

    if (!email || !email.trim()) {
      setError('البريد الإلكتروني مطلوب');
      return;
    }

    if (!email.includes('@')) {
      setError('البريد الإلكتروني غير صحيح');
      return;
    }

    if (!password || password.length < 3) {
      setError('كلمة المرور مطلوبة');
      return;
    }

    setLoading(true);

    try {
      const loginUrl = `${API_URL}/api/auth/login`;

      const response = await axios.post(loginUrl, {
        email: email.trim(),
        password: password
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 10000
      });

      const receivedToken = response.data?.token;
      const receivedUser = response.data?.user;

      if (!receivedToken || !receivedUser) {
        throw new Error('بيانات الدخول غير مكتملة');
      }

      // ✅ حفظ الإيميل في قائمة الأيميلات المحفوظة (بغض النظر عن rememberMe)
      saveEmailToList(email);
      
      // ✅ حفظ آخر إيميل مستخدم للتذكير (اختياري)
      if (rememberMe) {
        localStorage.setItem('lastUsedEmail', email);
      } else {
        localStorage.removeItem('lastUsedEmail');
      }

      // ✅ حفظ دور المستخدم في localStorage للمساعدة في التوجيه
      if (receivedUser.role) {
        localStorage.setItem('userRole', receivedUser.role);
      }

      await contextLogin(receivedToken, receivedUser);

      // ✅ التوجيه حسب الدور
      const destination = getDashboardPath(receivedUser.role);
      navigate(destination, { replace: true });

    } catch (err) {
      console.error('خطأ في تسجيل الدخول:', err);

      if (err.code === 'ERR_NETWORK') {
        setError('لا يمكن الاتصال بالسيرفر');
      } else if (err.code === 'ECONNABORTED') {
        setError('انتهت مهلة الاتصال');
      } else if (err.response) {
        const status = err.response.status;
        const serverMessage = err.response.data?.message ||
                             err.response.data?.error ||
                             err.response.data?.msg;

        if (status === 401) {
          setError(serverMessage || 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
        } else if (status === 403) {
          setError('ليس لديك صلاحية للدخول');
        } else if (status === 500) {
          setError('خطأ في السيرفر الداخلي');
        } else {
          setError(serverMessage || `حدث خطأ (${status})`);
        }
      } else if (err.request) {
        setError('السيرفر لا يستجيب');
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('حدث خطأ غير متوقع');
      }
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    bg: '#F5F7FA',
    cardBg: '#FFFFFF',
    cardBorder: '#E9EDF2',
    titleColor: '#1E2A3A',
    subtitleColor: '#6B7A8A',
    labelColor: '#4A5B6E',
    inputBg: '#FFFFFF',
    inputBorder: '#E2E8F0',
    inputText: '#1E2A3A',
    checkboxColor: '#6B7A8A',
    forgotColor: '#8A99AA',
    btnBg: '#4A7C6F',
    btnHover: '#3d6b5f',
    errorBg: '#FEF3F2',
    errorText: '#E53E3E',
    adminLinkColor: '#8A99AA',
    adminLinkColor2: '#4A7C6F',
    shadow: 'rgba(0, 0, 0, 0.04)',
    inputFocusBorder: '#4A7C6F',
    inputFocusShadow: 'rgba(74, 124, 111, 0.1)',
    linkHover: '#4A7C6F',
    placeholderColor: '#CBD5E0',
    logoBg: '#FFFFFF',
    logoShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
    roleHintBg: '#F0FDF4',
    roleHintText: '#166534',
    stationManagerBg: '#FEF3C7',
    stationManagerText: '#92400E',
    adminBg: '#EDF4F2',
    adminText: '#4A7C6F',
    gpsBg: '#E0F2FE',
    gpsText: '#0369A1',
    dropdownBg: '#FFFFFF',
    dropdownBorder: '#E2E8F0',
    dropdownHover: '#F1F5F9',
    deleteBtnColor: '#EF4444',
    deleteBtnHover: '#DC2626',
  };

  const roleHint = getRoleHint(email);
  const isStationManagerHint = roleHint.includes('مدير محطة');

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;600;700;800;900&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
          font-family: 'Tajawal', sans-serif;
          background: ${styles.bg};
          -webkit-tap-highlight-color: transparent;
        }

        .login-root {
          min-height: 100vh;
          background: ${styles.bg};
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Tajawal', sans-serif;
          direction: rtl;
          padding: 16px;
        }

        /* بطاقة تسجيل الدخول مع animation بعد اختفاء الـ splash */
        .login-card {
          background: ${styles.cardBg};
          border: 1px solid ${styles.cardBorder};
          width: 100%;
          max-width: 420px;
          border-radius: 28px;
          box-shadow: 0 8px 24px ${styles.shadow};
          padding: 32px 28px 28px;
          position: relative;
          display: flex;
          flex-direction: column;
          opacity: 0;
          transform: translateY(24px);
          animation: cardReveal 0.5s ease forwards;
        }

        @keyframes cardReveal {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .logo-container {
          display: flex;
          justify-content: center;
          margin-bottom: 24px;
        }

        .logo {
          width: 72px;
          height: 72px;
          border-radius: 20px;
          overflow: hidden;
          background: ${styles.logoBg};
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          border: 1px solid ${styles.cardBorder};
        }

        .logo-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          padding: 8px;
        }

        .title {
          text-align: center;
          font-size: 22px;
          font-weight: 800;
          color: ${styles.titleColor};
          margin-bottom: 6px;
        }

        .subtitle {
          text-align: center;
          color: ${styles.subtitleColor};
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 20px;
        }

        /* ✅ تلميح الدور (Role Hint) */
        .role-hint {
          text-align: center;
          font-size: 11px;
          padding: 6px 12px;
          border-radius: 20px;
          margin-bottom: 20px;
          font-weight: 600;
          display: inline-block;
          width: auto;
          margin-left: auto;
          margin-right: auto;
        }

        .role-hint.default {
          background: ${styles.roleHintBg};
          color: ${styles.roleHintText};
        }

        .role-hint.station-manager {
          background: ${styles.stationManagerBg};
          color: ${styles.stationManagerText};
        }

        .role-hint.admin {
          background: ${styles.adminBg};
          color: ${styles.adminText};
        }

        .role-hint.gps {
          background: ${styles.gpsBg};
          color: ${styles.gpsText};
        }

        /* ✅ القائمة المنسدلة للأيميلات المحفوظة */
        .email-input-wrapper {
          position: relative;
          width: 100%;
        }

        .email-input {
          width: 100%;
          padding: 12px 16px;
          border: 1.5px solid ${styles.inputBorder};
          border-radius: 16px;
          font-size: 14px;
          outline: none;
          transition: all 0.2s ease;
          background: ${styles.inputBg};
          color: ${styles.inputText};
          font-family: 'Tajawal', sans-serif;
          text-align: right;
          cursor: pointer;
        }

        .email-input:focus {
          border-color: ${styles.inputFocusBorder};
          box-shadow: 0 0 0 3px ${styles.inputFocusShadow};
        }

        .email-dropdown {
          position: absolute;
          top: 100%;
          right: 0;
          left: 0;
          background: ${styles.dropdownBg};
          border: 1px solid ${styles.dropdownBorder};
          border-radius: 16px;
          margin-top: 8px;
          max-height: 240px;
          overflow-y: auto;
          z-index: 100;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .email-dropdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 16px;
          cursor: pointer;
          transition: background 0.2s ease;
          border-bottom: 1px solid ${styles.dropdownBorder};
        }

        .email-dropdown-item:last-child {
          border-bottom: none;
        }

        .email-dropdown-item:hover {
          background: ${styles.dropdownHover};
        }

        .email-dropdown-email {
          flex: 1;
          font-size: 13px;
          color: ${styles.inputText};
          text-align: right;
          direction: ltr;
        }

        .email-dropdown-delete {
          background: none;
          border: none;
          color: ${styles.deleteBtnColor};
          cursor: pointer;
          font-size: 16px;
          padding: 4px 8px;
          border-radius: 8px;
          transition: all 0.2s ease;
          margin-right: 8px;
        }

        .email-dropdown-delete:hover {
          background: ${styles.deleteBtnHover};
          color: white;
        }

        .email-dropdown-empty {
          padding: 12px 16px;
          text-align: center;
          color: ${styles.forgotColor};
          font-size: 12px;
        }

        .input-group { margin-bottom: 18px; }

        .input-group label {
          display: block;
          margin-bottom: 6px;
          font-size: 12px;
          font-weight: 700;
          color: ${styles.labelColor};
        }

        .input {
          width: 100%;
          padding: 12px 16px;
          border: 1.5px solid ${styles.inputBorder};
          border-radius: 16px;
          font-size: 14px;
          outline: none;
          transition: all 0.2s ease;
          background: ${styles.inputBg};
          color: ${styles.inputText};
          font-family: 'Tajawal', sans-serif;
          text-align: right;
        }

        .input::placeholder { color: ${styles.placeholderColor}; }
        .input:focus {
          border-color: ${styles.inputFocusBorder};
          box-shadow: 0 0 0 3px ${styles.inputFocusShadow};
        }

        .options {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 12px 0 24px;
          font-size: 12px;
        }

        .checkbox {
          display: flex;
          align-items: center;
          gap: 6px;
          color: ${styles.checkboxColor};
          cursor: pointer;
          font-weight: 500;
        }

        .checkbox input {
          width: 16px;
          height: 16px;
          cursor: pointer;
          accent-color: #4A7C6F;
        }

        .forgot {
          color: ${styles.forgotColor};
          text-decoration: none;
          font-weight: 600;
        }

        .login-btn {
          width: 100%;
          background: ${styles.btnBg};
          color: white;
          border: none;
          padding: 12px;
          border-radius: 16px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Tajawal', sans-serif;
        }

        .login-btn:active {
          background: ${styles.btnHover};
          transform: scale(0.98);
        }

        .login-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .error {
          background: ${styles.errorBg};
          color: ${styles.errorText};
          padding: 10px 14px;
          border-radius: 14px;
          text-align: center;
          margin-bottom: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .admin-link {
          text-align: center;
          font-size: 12px;
          color: ${styles.adminLinkColor};
          margin-top: 28px;
          padding-top: 20px;
          border-top: 1px solid ${styles.cardBorder};
        }

        .admin-link a {
          color: ${styles.adminLinkColor2};
          font-weight: 700;
          text-decoration: none;
        }

        /* ✅ رسالة توضيحية لمدير المحطة */
        .station-manager-note {
          background: ${styles.stationManagerBg};
          color: ${styles.stationManagerText};
          font-size: 10px;
          text-align: center;
          padding: 8px 12px;
          border-radius: 12px;
          margin-top: 16px;
          font-weight: 600;
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 24px 20px 20px;
            max-width: 360px;
          }
          .logo { width: 60px; height: 60px; }
          .title { font-size: 20px; }
          .subtitle { font-size: 12px; margin-bottom: 20px; }
          .email-input { padding: 10px 14px; }
          .input { padding: 10px 14px; }
        }

        @media (max-width: 360px) {
          .login-card { padding: 20px 16px 16px; }
          .options { flex-direction: column; gap: 10px; align-items: flex-start; }
        }

        @media (hover: none) {
          .login-btn:hover { transform: none; }
        }
      `}</style>

      <div className="login-root">
        {/* الكارد بيظهر بس بعد ما الـ splash تختفي */}
        {appReady && (
          <div className="login-card">
            <div className="logo-container">
              <div className="logo">
                <img
                  src={logoImage}
                  alt="شعار النظام"
                  className="logo-img"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if (e.target.parentElement) {
                      e.target.parentElement.innerHTML = `
                        <div style="width:100%;height:100%;background:#FFFFFF;display:flex;align-items:center;justify-content:center;border-radius:20px;">
                          <span style="color:#4A7C6F;font-size:28px;font-weight:900;">إدارة</span>
                        </div>
                      `;
                    }
                  }}
                />
              </div>
            </div>

            <h1 className="title">تسجيل الدخول</h1>
            <p className="subtitle">
              {isStationManagerHint
                ? '🏢 مدير محطة - متابعة التربات'
                : 'أدخل بياناتك للوصول إلى لوحة التحكم'}
            </p>

            {/* ✅ عرض تلميح الدور بناءً على البريد المدخل */}
            {roleHint && (
              <div className={`role-hint ${isStationManagerHint ? 'station-manager' :
                roleHint.includes('مدير النظام') ? 'admin' :
                roleHint.includes('مشرف GPS') ? 'gps' : 'default'}`}>
                {roleHint}
              </div>
            )}

            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleFormSubmit} noValidate>
              <div className="input-group">
                <label>البريد الإلكتروني</label>
                <div className="email-input-wrapper">
                  <input
                    type="email"
                    className="email-input"
                    placeholder="admin@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                      setShowDropdown(false);
                    }}
                    onFocus={() => {
                      if (savedEmails.length > 0) {
                        setShowDropdown(true);
                      }
                    }}
                    onBlur={() => {
                      // تأخير لإتاحة وقت للنقر على عناصر القائمة
                      setTimeout(() => setShowDropdown(false), 200);
                    }}
                    required
                    autoFocus
                    disabled={loading}
                  />
                  
                  {/* ✅ القائمة المنسدلة للأيميلات المحفوظة */}
                  {showDropdown && savedEmails.length > 0 && (
                    <div className="email-dropdown">
                      {savedEmails.map((savedEmail, index) => (
                        <div 
                          key={index} 
                          className="email-dropdown-item"
                          onClick={() => selectEmail(savedEmail)}
                        >
                          <span className="email-dropdown-email" style={{ direction: 'ltr', textAlign: 'left' }}>
                            {savedEmail}
                          </span>
                          <button
                            type="button"
                            className="email-dropdown-delete"
                            onClick={(e) => removeEmail(savedEmail, e)}
                            title="حذف من القائمة"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="input-group">
                <label>كلمة المرور</label>
                <input
                  type="password"
                  className="input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  required
                  disabled={loading}
                />
              </div>

              <div className="options">
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                  />
                  تذكرني
                </label>
                <a href="#!" className="forgot" onClick={(e) => e.preventDefault()}>
                  نسيت كلمة المرور؟
                </a>
              </div>

              <button
                type="submit"
                className="login-btn"
                disabled={loading}
              >
                {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
              </button>
            </form>

            {/* ✅ رسالة توضيحية لمدير المحطة */}
            {isStationManagerHint && (
              <div className="station-manager-note">
                🏢 ملاحظة: صلاحية مدير المحطة تقتصر على متابعة التربات فقط (عرض + طباعة + فلترة)
              </div>
            )}

            <div className="admin-link">
              ليس لديك حساب؟ <a href="#!" onClick={(e) => e.preventDefault()}>تواصل مع المسؤول</a>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
