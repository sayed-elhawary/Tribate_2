// src/Dashboard.js
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import logoImage from './logo.png';

// القائمة الكاملة لجميع الخدمات مع تحديد الصلاحيات
const allMenuItems = [
  // ═══════════════════════════════════════════════════
  // صفحات Admin + GPS فقط (إدارة كاملة)
  // ═══════════════════════════════════════════════════
  { icon: '👥', title: 'بيانات الموظفين', sub: 'رفع أكسيل • بحث • حذف', route: '/client-data', accent: '#4A7C6F', light: 'rgba(74, 124, 111, 0.08)', roles: ['admin', 'gps'] },
  { icon: '🎥', title: 'بيانات الكاميرات', sub: 'المواقع • الشرايح • الروترات', route: '/camera-data', accent: '#0ea5e9', light: 'rgba(14, 165, 233, 0.08)', roles: ['admin', 'gps'] },
  { icon: '📱', title: 'شرايح المعدات', sub: 'الأجهزة • التجديد • الملاحظات', route: '/equipment-sims', accent: '#10b981', light: 'rgba(16, 185, 129, 0.08)', roles: ['admin', 'gps'] },
  { icon: '⚠️', title: 'المخالفات', sub: 'تسجيل • صور • خصومات • بيانات', route: '/violations', accent: '#ef4444', light: 'rgba(239, 68, 68, 0.08)', roles: ['admin', 'gps'] },
  { icon: '📄', title: 'محرر المستندات', sub: 'تقارير • جداول • طباعة رسمية', route: '/document-editor', accent: '#f59e0b', light: 'rgba(245, 158, 11, 0.08)', roles: ['admin', 'gps'] },
  { icon: '🛡️', title: 'بيانات موظفي الأمن', sub: 'كود • اسم • تاريخ التعيين • موقع • تليفون', route: '/security-staff', accent: '#7c3aed', light: 'rgba(124, 58, 237, 0.08)', roles: ['admin', 'gps'] },
  { icon: '📍', title: 'أجهزة GPS', sub: 'إضافة أجهزة • رصيد • استخدام • محاسبة تلقائية', route: '/gps-devices', accent: '#f97316', light: 'rgba(249, 115, 22, 0.08)', roles: ['admin', 'gps'] },
  { icon: '💰', title: 'حسابات العلاقات العامة والأمن', sub: 'إضافة فواتير • تسجيل صرف • متبقي تلقائي • تقارير', route: '/pr-accounts', accent: '#ec4899', light: 'rgba(236, 72, 153, 0.08)', roles: ['admin', 'gps'] },
  { icon: '🚛', title: 'معدات الشركة', sub: 'إدارة الأسطول • رفع Excel • تواريخ الصلاحية • تقارير', route: '/company-equipment', accent: '#8b5cf6', light: 'rgba(139, 92, 246, 0.08)', roles: ['admin', 'gps'] },
  { icon: '🔧', title: 'تقرير الصيانة', sub: 'متابعة معدات الصيانة • تقارير PDF • إدارة', route: '/maintenance-report', accent: '#f97316', light: 'rgba(249, 115, 22, 0.08)', roles: ['admin', 'gps'] },

  // ═══════════════════════════════════════════════════
  // صفحة تقرير الإنتاج اليومي (Admin + GPS + Station Manager فقط)
  // ═══════════════════════════════════════════════════
  { icon: '📊', title: 'تقرير الإنتاج اليومي', sub: 'تقرير تفصيلي بحركة التربات • إحصائيات • طباعة • تصدير', route: '/daily-production-report', accent: '#06b6d4', light: 'rgba(6, 182, 212, 0.08)', roles: ['admin', 'gps', 'station_manager'] },

  // ═══════════════════════════════════════════════════
  // صفحات متاحة للجميع (Admin, GPS, Station Manager, Employee)
  // ═══════════════════════════════════════════════════
  { icon: '🏗️', title: 'بيانات تنفيذ المحطة', sub: 'كود الموظف • الاسم • التليفون • الموقع', route: '/station-execution', accent: '#ea580c', light: 'rgba(234, 88, 12, 0.08)', roles: ['admin', 'gps', 'station_manager', 'employee'] },
  { icon: '🚚', title: 'حركة التربات', sub: 'متابعة حركة التربات • تسجيل • تقارير', route: '/trib-movement', accent: '#06b6d4', light: 'rgba(6, 182, 212, 0.08)', roles: ['admin', 'gps', 'station_manager', 'employee'] },
  { icon: '🚗', title: 'متابعة سائقين الإدارة', sub: 'أسماء وأرقام المستلمين • تقارير PDF', route: '/driver-followup', accent: '#10b981', light: 'rgba(16, 185, 129, 0.08)', roles: ['admin', 'gps', 'station_manager', 'employee'] },
  { icon: '🏘️', title: 'سكن الموظفين', sub: 'صاحب العقار • عقود • صور • تاريخ الانتهاء', route: '/employee-housing', accent: '#14b8a6', light: 'rgba(20, 184, 166, 0.08)', roles: ['admin', 'gps', 'station_manager', 'employee'] },
];

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [time, setTime] = useState(new Date());
  const [activeNav, setActiveNav] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const navigate = useNavigate();
  const { logout: contextLogout, user: authUser } = useAuth();

  useEffect(() => {
    if (authUser) {
      setUser(authUser);
    } else {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch (err) {
          console.error('Error parsing saved user:', err);
          setUser({ email: 'test@test.com', role: 'user', fullName: 'مستخدم تجريبي' });
        }
      } else {
        setUser({ email: 'test@test.com', role: 'user', fullName: 'مستخدم تجريبي' });
      }
    }

    const tick = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(tick);
  }, [authUser]);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      if (window.innerWidth > 1024) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavigation = (route) => {
    setActiveNav(route);
    navigate(route);
    if (windowWidth <= 1024) {
      setIsSidebarOpen(false);
    }
  };

  const handleLogout = () => {
    contextLogout();
    navigate('/', { replace: true });
  };

  const greeting = () => {
    const h = time.getHours();
    if (h < 12) return 'صباح الخير';
    if (h < 17) return 'مساء الخير';
    return 'مساء النور';
  };

  const dateStr = time.toLocaleDateString('ar-EG', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const timeStr = time.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

  // ✅ فلترة العناصر حسب دور المستخدم
  const filteredMenuItems = allMenuItems.filter(item => {
    const userRole = user?.role || 'user';
    return item.roles.includes(userRole);
  });

  // ✅ الحصول على اسم الدور بالعربي
  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin': return 'مدير النظام 👑';
      case 'gps': return 'مشرف GPS 📡';
      case 'station_manager': return 'مدير محطة 🏢';
      case 'employee': return 'موظف 👤';
      default: return 'مستخدم';
    }
  };

  // ✅ الحصول على ترحيب خاص لمدير المحطة
  const getSpecialGreeting = (role) => {
    if (role === 'station_manager') {
      return '👋 مرحباً مدير المحطة، يمكنك متابعة جميع التربات الخاصة بمحطتك وعرض تقارير الإنتاج';
    }
    if (role === 'employee') {
      return '👋 مرحباً، يمكنك تسجيل التربات الجديدة';
    }
    return 'مرحبا بك في نظام إدارة العلاقات العامة والأمن';
  };

  const userRole = user?.role || 'user';
  const isStationManager = userRole === 'station_manager';

  // Calm, clean light theme - no dark mode
  const themeStyles = {
    bg: '#F5F7FA',
    headerBg: '#FFFFFF',
    sidebarBg: '#FFFFFF',
    border: '#E9EDF2',
    border2: '#E2E8F0',
    text: '#1E2A3A',
    text2: '#4A5B6E',
    text3: '#8A99AA',
    cardBg: '#FFFFFF',
    cardBorder: '#EDF2F7',
    cardBorderHover: '#CBD5E0',
    shadow: 'rgba(0, 0, 0, 0.04)',
    accent: '#4A7C6F',
    accentLight: 'rgba(74, 124, 111, 0.08)',
    danger: '#E53E3E',
    stationManagerBg: '#FEF3C7',
    stationManagerText: '#92400E',
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800;900&display=swap');

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        body {
          background: ${themeStyles.bg};
          font-family: 'Tajawal', sans-serif;
          overflow-x: hidden;
        }

        /* Capacitor native feel - smooth scrolling */
        .dashboard-root {
          min-height: 100vh;
          background: ${themeStyles.bg};
          direction: rtl;
          display: flex;
          position: relative;
          overflow-x: hidden;
        }

        /* Modern header */
        .dashboard-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 64px;
          background: ${themeStyles.headerBg};
          border-bottom: 1px solid ${themeStyles.border};
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 20px;
          z-index: 200;
          box-shadow: 0 1px 3px ${themeStyles.shadow};
          backdrop-filter: blur(0px);
        }

        @media (min-width: 768px) {
          .dashboard-header {
            padding: 0 32px;
            height: 68px;
          }
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .hamburger {
          font-size: 1.5rem;
          cursor: pointer;
          padding: 6px 10px;
          border-radius: 12px;
          transition: all 0.2s ease;
          background: transparent;
          color: ${themeStyles.text2};
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hamburger:active {
          background: ${themeStyles.border};
        }

        @media (min-width: 1025px) {
          .hamburger {
            display: none;
          }
        }

        .header-logo {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .header-logo-img {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          object-fit: contain;
        }

        @media (min-width: 768px) {
          .header-logo-img {
            width: 38px;
            height: 38px;
          }
        }

        .header-title {
          font-size: 0.95rem;
          font-weight: 600;
          color: ${themeStyles.text};
          white-space: nowrap;
          letter-spacing: -0.2px;
        }

        @media (min-width: 480px) {
          .header-title {
            font-size: 1rem;
          }
        }

        @media (min-width: 768px) {
          .header-title {
            font-size: 1.1rem;
          }
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .datetime-info {
          display: none;
          gap: 12px;
          color: ${themeStyles.text3};
          font-size: 0.7rem;
          font-weight: 500;
        }

        @media (min-width: 640px) {
          .datetime-info {
            display: flex;
          }
        }

        .logout-btn {
          padding: 6px 14px;
          background: transparent;
          color: ${themeStyles.danger};
          border: 1px solid ${themeStyles.border2};
          border-radius: 40px;
          font-weight: 500;
          cursor: pointer;
          font-size: 0.75rem;
          transition: all 0.2s ease;
        }

        .logout-btn:active {
          background: ${themeStyles.border};
          transform: scale(0.96);
        }

        @media (min-width: 768px) {
          .logout-btn {
            padding: 8px 20px;
            font-size: 0.8rem;
          }
        }

        /* Sidebar overlay */
        .sidebar-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(2px);
          z-index: 145;
          opacity: 0;
          visibility: hidden;
          transition: all 0.25s ease;
        }

        .sidebar-overlay.open {
          opacity: 1;
          visibility: visible;
        }

        /* Sidebar - smooth native feel */
        .dashboard-sidebar {
          width: 280px;
          background: ${themeStyles.sidebarBg};
          border-left: 1px solid ${themeStyles.border};
          position: fixed;
          right: 0;
          top: 64px;
          bottom: 0;
          z-index: 150;
          overflow-y: auto;
          transition: transform 0.25s cubic-bezier(0.2, 0.9, 0.4, 1.1);
          box-shadow: -2px 0 12px ${themeStyles.shadow};
          transform: translateX(100%);
        }

        @media (min-width: 768px) {
          .dashboard-sidebar {
            top: 68px;
          }
        }

        @media (min-width: 1025px) {
          .dashboard-sidebar {
            transform: translateX(0);
            box-shadow: none;
            border-left: 1px solid ${themeStyles.border};
          }
        }

        .dashboard-sidebar.open {
          transform: translateX(0);
        }

        /* User profile section */
        .user-info {
          padding: 24px 20px;
          border-bottom: 1px solid ${themeStyles.border};
          text-align: center;
          background: ${themeStyles.headerBg};
        }

        .user-avatar {
          width: 64px;
          height: 64px;
          margin: 0 auto 12px;
          background: ${themeStyles.accent};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          color: white;
          box-shadow: 0 4px 12px rgba(74, 124, 111, 0.2);
        }

        .user-name {
          font-size: 1rem;
          font-weight: 700;
          color: ${themeStyles.text};
        }

        .user-email {
          font-size: 0.7rem;
          color: ${themeStyles.text3};
          margin-top: 4px;
          word-break: break-all;
        }

        .role-badge {
          display: inline-block;
          margin-top: 10px;
          padding: 4px 16px;
          border-radius: 40px;
          font-size: 0.7rem;
          font-weight: 600;
          background: ${themeStyles.accentLight};
          color: ${themeStyles.accent};
        }

        /* ✅ تخصيص شارة مدير المحطة */
        .role-badge.station-manager {
          background: ${themeStyles.stationManagerBg};
          color: ${themeStyles.stationManagerText};
        }

        /* Navigation */
        .nav-menu {
          padding: 16px 12px;
        }

        .nav-section-title {
          padding: 0 16px 12px;
          font-size: 0.65rem;
          font-weight: 600;
          color: ${themeStyles.text3};
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          border-radius: 12px;
          margin-bottom: 2px;
          cursor: pointer;
          font-weight: 500;
          color: ${themeStyles.text2};
          transition: all 0.15s ease;
        }

        .nav-item:hover {
          background: ${themeStyles.accentLight};
          color: ${themeStyles.text};
        }

        .nav-item.active {
          background: ${themeStyles.accentLight};
          color: ${themeStyles.accent};
          font-weight: 600;
        }

        .nav-icon {
          font-size: 1.2rem;
          width: 28px;
          text-align: center;
        }

        .nav-title {
          font-size: 0.85rem;
        }

        /* Main content area */
        .dashboard-main {
          flex: 1;
          margin-top: 64px;
          overflow-y: auto;
          background: ${themeStyles.bg};
          padding: 20px 16px 40px;
          min-height: calc(100vh - 64px);
          width: 100%;
        }

        @media (min-width: 768px) {
          .dashboard-main {
            margin-top: 68px;
            padding: 28px 24px 48px;
          }
        }

        @media (min-width: 1025px) {
          .dashboard-main {
            margin-right: 280px;
            padding: 32px 32px 48px;
          }
        }

        /* Welcome section */
        .welcome-section {
          margin-bottom: 28px;
        }

        .greeting {
          font-size: clamp(1.3rem, 5vw, 1.8rem);
          font-weight: 700;
          color: ${themeStyles.text};
          line-height: 1.3;
        }

        .welcome-sub {
          color: ${themeStyles.text3};
          font-size: 0.85rem;
          margin-top: 6px;
        }

        /* ✅ رسالة خاصة لمدير المحطة */
        .station-manager-note {
          background: ${themeStyles.stationManagerBg};
          color: ${themeStyles.stationManagerText};
          padding: 10px 16px;
          border-radius: 16px;
          margin-top: 16px;
          font-size: 0.8rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        /* Services header */
        .services-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin: 24px 0 20px;
          flex-wrap: wrap;
          gap: 12px;
        }

        .services-title {
          font-size: 1.2rem;
          font-weight: 700;
          color: ${themeStyles.text};
        }

        @media (min-width: 768px) {
          .services-title {
            font-size: 1.35rem;
          }
        }

        .services-count {
          font-size: 0.75rem;
          color: ${themeStyles.text3};
          font-weight: 500;
          background: ${themeStyles.accentLight};
          padding: 3px 10px;
          border-radius: 30px;
        }

        /* Card grid - modern, clean */
        .service-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        @media (min-width: 480px) {
          .service-grid {
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 16px;
          }
        }

        @media (min-width: 1024px) {
          .service-grid {
            gap: 20px;
          }
        }

        /* Cards with subtle depth */
        .service-card {
          background: ${themeStyles.cardBg};
          border: 1px solid ${themeStyles.cardBorder};
          border-radius: 20px;
          padding: 18px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 1px 2px ${themeStyles.shadow};
          position: relative;
        }

        @media (min-width: 768px) {
          .service-card {
            padding: 20px;
          }
        }

        .service-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
          border-color: ${themeStyles.cardBorderHover};
        }

        .service-card:active {
          transform: scale(0.98);
        }

        /* Icon styling - modern and clean */
        .card-icon {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          margin-bottom: 14px;
          background: var(--light);
          color: var(--accent);
        }

        @media (min-width: 768px) {
          .card-icon {
            width: 52px;
            height: 52px;
            font-size: 28px;
            margin-bottom: 16px;
          }
        }

        .card-title {
          font-size: 1rem;
          font-weight: 700;
          color: ${themeStyles.text};
          margin-bottom: 6px;
        }

        @media (min-width: 768px) {
          .card-title {
            font-size: 1.05rem;
          }
        }

        .card-sub {
          font-size: 0.7rem;
          color: ${themeStyles.text3};
          line-height: 1.4;
          margin-bottom: 16px;
        }

        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 4px;
        }

        .quick-btn {
          font-size: 0.7rem;
          font-weight: 500;
          color: var(--accent);
          background: var(--light);
          padding: 5px 12px;
          border-radius: 30px;
          transition: all 0.2s ease;
        }

        .service-card:hover .quick-btn {
          background: var(--accent);
          color: white;
        }

        .card-arrow {
          font-size: 1.2rem;
          opacity: 0.4;
          transition: all 0.2s ease;
          color: ${themeStyles.text2};
        }

        .service-card:hover .card-arrow {
          opacity: 0.7;
          transform: translateX(-3px);
        }

        /* Smooth scrollbar */
        ::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }

        ::-webkit-scrollbar-track {
          background: ${themeStyles.border};
          border-radius: 4px;
        }

        ::-webkit-scrollbar-thumb {
          background: ${themeStyles.accent};
          border-radius: 4px;
        }

        /* Animation */
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .service-card {
          animation: fadeInUp 0.3s ease both;
        }
      `}</style>

      <div className="dashboard-root">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-left">
            <div className="hamburger" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              ☰
            </div>
            <div className="header-logo">
              <img src={logoImage} alt="الشعار" className="header-logo-img" />
              <div className="header-title">نظام العلاقات العامة والأمن</div>
            </div>
          </div>

          <div className="header-right">
            <div className="datetime-info">
              <span>📅 {dateStr}</span>
              <span>🕐 {timeStr}</span>
            </div>

            <button className="logout-btn" onClick={handleLogout}>
              خروج
            </button>
          </div>
        </header>

        {/* Sidebar Overlay */}
        <div
          className={`sidebar-overlay ${isSidebarOpen ? 'open' : ''}`}
          onClick={() => setIsSidebarOpen(false)}
        />

        {/* Sidebar */}
        <aside className={`dashboard-sidebar ${isSidebarOpen ? 'open' : ''}`}>
          <div className="user-info">
            <div className="user-avatar">
              {user?.fullName?.charAt(0) || user?.email?.charAt(0) || '👤'}
            </div>
            <div className="user-name">
              {user?.fullName || user?.email?.split('@')[0] || 'مستخدم'}
            </div>
            <div className="user-email">
              {user?.email}
            </div>
            <div className={`role-badge ${isStationManager ? 'station-manager' : ''}`}>
              {getRoleLabel(userRole)}
            </div>
          </div>

          <div className="nav-menu">
            <div className="nav-section-title">القائمة الرئيسية</div>
            {filteredMenuItems.map((item) => (
              <div
                key={item.route}
                className={`nav-item ${activeNav === item.route ? 'active' : ''}`}
                onClick={() => handleNavigation(item.route)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-title">{item.title}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="dashboard-main">
          <div className="welcome-section">
            <div className="greeting">
              {greeting()} {user?.fullName?.split(' ')[0] || ''} 👋
            </div>
            <div className="welcome-sub">
              {getSpecialGreeting(userRole)}
            </div>
            {/* ✅ رسالة خاصة لمدير المحطة توضح الصلاحيات */}
            {isStationManager && (
              <div className="station-manager-note">
                🏢 ملاحظة: صلاحية مدير المحطة تشمل متابعة التربات الخاصة بمحطتك وعرض تقارير الإنتاج اليومي (عرض + طباعة + فلترة + تصدير).
              </div>
            )}
          </div>

          <div className="services-header">
            <h2 className="services-title">
              {isStationManager ? 'الخدمات المتاحة (متابعة + تقارير)' : 'الخدمات المتاحة'}
            </h2>
            <span className="services-count">{filteredMenuItems.length} خدمة</span>
          </div>

          <div className="service-grid">
            {filteredMenuItems.map((item, idx) => (
              <div
                key={item.route}
                className="service-card"
                style={{
                  '--accent': item.accent,
                  '--light': item.light,
                  animationDelay: `${idx * 0.02}s`
                }}
                onClick={() => handleNavigation(item.route)}
              >
                <div className="card-icon">{item.icon}</div>
                <div className="card-title">
                  {item.title}
                  {isStationManager && item.route === '/trib-movement' && ' 🏢'}
                  {item.route === '/daily-production-report' && ' 📊'}
                </div>
                <div className="card-sub">
                  {item.sub}
                </div>
                <div className="card-footer">
                  <div className="quick-btn">
                    {item.route === '/daily-production-report' ? 'عرض التقرير' : 
                     (isStationManager && item.route === '/trib-movement' ? 'متابعة' : 'دخول سريع')}
                  </div>
                  <div className="card-arrow">←</div>
                </div>
              </div>
            ))}
          </div>

          {/* ✅ عرض رسالة إضافية إذا كان مدير المحطة ولا توجد خدمات */}
          {filteredMenuItems.length === 0 && (
            <div className="station-manager-note" style={{ textAlign: 'center', justifyContent: 'center' }}>
              ⚠️ لا توجد خدمات متاحة لحسابك حالياً. يرجى التواصل مع المسؤول.
            </div>
          )}
        </main>
      </div>
    </>
  );
}
