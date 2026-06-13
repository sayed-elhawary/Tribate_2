import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nilemix.app2',
  appName: 'NileMix',
  webDir: 'build',
  server: {
    url: 'http://153.92.223.129:3001',
    cleartext: true,
    androidScheme: 'http',  // ⬅️ السطر اللي محتاج يتضاف ده
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,
      launchAutoHide: true,
      backgroundColor: '#1A56DB',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_INSIDE',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
