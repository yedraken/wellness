import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.yedraken.wellness',
  appName: 'Wellness',
  webDir: 'dist',
  backgroundColor: '#23282C',
  android: { allowMixedContent: false },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_wellness', iconColor: '#1F55C4' },
    SystemBars: { insetsHandling: 'css', style: 'DARK' }, // light icons, because the header is always dark
  },
};
export default config;
