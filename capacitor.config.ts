import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.glicoos.app',
  appName: 'GLICO OS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B0F17',
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#F59E0B',
    },
  },
};

export default config;
