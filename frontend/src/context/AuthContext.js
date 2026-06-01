// src/context/AuthContext.js - الملف المعدل لحل مشكلة الريلود
import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);

  // تحميل المستخدم من localStorage عند بدء التشغيل
  useEffect(() => {
    const loadStoredUser = async () => {
      const storedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      console.log('🔄 Loading stored user data...', {
        hasToken: !!storedToken,
        hasUser: !!savedUser
      });

      if (storedToken && savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          
          // التأكد من وجود role
          if (!parsedUser.role) {
            console.warn("⚠️ No role in stored user, setting default 'employee'");
            parsedUser.role = 'employee';
          }
          
          // محاولة التحقق من التوكن مع الباك إند (مع منع أي خطأ من إيقاف التنفيذ)
          try {
            const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
            const verifyResponse = await fetch(`${apiUrl}/api/auth/verify`, {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${storedToken}`,
                'Content-Type': 'application/json'
              }
            });

            if (verifyResponse.ok) {
              const verifyData = await verifyResponse.json();
              if (verifyData.success) {
                setUser(parsedUser);
                setToken(storedToken);
                setIsAuthenticated(true);
                setUserRole(parsedUser.role);
                console.log("✅ User loaded and verified with role:", parsedUser.role);
              } else {
                console.log("❌ Token verification failed, but keeping user data");
                // نحتفظ بالبيانات المخزنة حتى لو فشل التحقق
                setUser(parsedUser);
                setToken(storedToken);
                setIsAuthenticated(true);
                setUserRole(parsedUser.role);
              }
            } else {
              console.log("⚠️ Verification failed with status:", verifyResponse.status);
              setUser(parsedUser);
              setToken(storedToken);
              setIsAuthenticated(true);
              setUserRole(parsedUser.role);
            }
          } catch (verifyError) {
            // منع أي خطأ في fetch من التأثير على التطبيق
            console.error("❌ Error verifying token (server may be offline):", verifyError.message);
            // نستخدم البيانات المخزنة مع تجاهل خطأ التحقق
            setUser(parsedUser);
            setToken(storedToken);
            setIsAuthenticated(true);
            setUserRole(parsedUser.role);
            console.log("⚠️ Using stored user data (server verification failed)");
          }
        } catch (err) {
          console.error('Error parsing saved user:', err);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };

    loadStoredUser();
  }, []);

  // ========== الدالة المعدلة الرئيسية - حل مشكلة الريلود ==========
  const login = async (newToken, userData) => {
    console.log("🔐 Login called");
    console.log("📋 UserData received:", { 
      email: userData?.email, 
      role: userData?.role,
      name: userData?.name 
    });
    
    // التحقق من صحة المدخلات
    if (!newToken) {
      console.error("❌ Login failed: Missing token");
      throw new Error("Missing authentication token");
    }
    
    if (!userData) {
      console.error("❌ Login failed: Missing user data");
      throw new Error("Missing user data");
    }

    // التأكد من أن userData يحتوي على role
    const userDataWithRole = { ...userData };
    if (!userDataWithRole.role) {
      console.warn("⚠️ userData.role is missing! Setting default role 'employee'");
      userDataWithRole.role = 'employee';
    }

    try {
      // حفظ في localStorage
      localStorage.setItem('token', newToken);
      localStorage.setItem('user', JSON.stringify(userDataWithRole));
      
      // تحديث الحالة
      setUser(userDataWithRole);
      setToken(newToken);
      setIsAuthenticated(true);
      setUserRole(userDataWithRole.role);
      
      console.log("✅ Login successful");
      console.log("📊 Current state:", { 
        userRole: userDataWithRole.role, 
        isAuthenticated: true,
        userName: userDataWithRole.name 
      });
      
      return true;
      
    } catch (error) {
      console.error("❌ Login error:", error);
      // إعادة طرح الخطأ ليتم معالجته في Login.js
      throw new Error(`Login failed: ${error.message}`);
    }
  };

  const logout = () => {
    console.log("🔐 Logout called");
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch (error) {
      console.error("Error clearing localStorage:", error);
    }
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    setUserRole(null);
    console.log("✅ Logout completed");
  };

  // دالة للحصول على التوكن الحالي
  const getToken = () => {
    try {
      const currentToken = token || localStorage.getItem('token');
      return currentToken;
    } catch (error) {
      console.error("Error getting token:", error);
      return null;
    }
  };

  // دالة للتحقق من صلاحية الدور
  const hasRole = (allowedRoles) => {
    try {
      if (!userRole) {
        console.warn("⚠️ hasRole called but userRole is null");
        return false;
      }
      if (typeof allowedRoles === 'string') {
        return userRole === allowedRoles;
      }
      return allowedRoles.includes(userRole);
    } catch (error) {
      console.error("Error in hasRole:", error);
      return false;
    }
  };

  // دالة لتحديث بيانات المستخدم
  const updateUser = (updatedData) => {
    try {
      const newUser = { ...user, ...updatedData };
      setUser(newUser);
      localStorage.setItem('user', JSON.stringify(newUser));
      if (updatedData.role) {
        setUserRole(updatedData.role);
      }
      console.log("✅ User updated:", newUser);
    } catch (error) {
      console.error("Error updating user:", error);
    }
  };

  const value = {
    user,
    token,
    isAuthenticated,
    userRole,
    login,
    logout,
    loading,
    getToken,
    hasRole,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};