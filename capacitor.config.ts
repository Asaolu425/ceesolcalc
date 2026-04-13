import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ceesolcal.app',
  appName: 'CeesolCal',
  webDir: 'dist',
  server: {
    url: 'https://9321a172-7ec0-4bee-944e-d6b2a68d5f75.lovableproject.com?forceHideBadge=true',
    cleartext: true
  }
};

export default config;
