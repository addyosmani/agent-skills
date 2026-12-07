import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.fieldops',
  appName: 'FieldOps',
  webDir: 'build',
  server: {
    url: 'http://192.168.1.42:5173',
    cleartext: true
  }
};

export default config;
