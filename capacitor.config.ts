import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smcjournal.app',
  appName: 'SMC Journal',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
