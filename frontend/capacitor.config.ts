import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nilemix.app2',
  appName: 'NileMix',
  webDir: 'build',
  server: {
    url: 'http://192.168.1.172:3000',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,       // ✅ الـ splash تظهر 3 ثواني
      launchAutoHide: true,           // ✅ تختفي أوتوماتيك - الأضمن
      backgroundColor: '#1A56DB',    // ✅ لون أزرق فوراً قبل الصورة
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_INSIDE', // ✅ أفضل من CENTER_CROP للوجو
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
