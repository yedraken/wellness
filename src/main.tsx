import '@fontsource-variable/archivo/wdth.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isAndroid, isDesktop } from './app/platform';
import { startRewards } from './app/rewards';
import { openStore } from './app/store';
import { startStudyClock } from './app/study';
import { startSync } from './app/sync';
import { App, go } from './ui/App';
import { Catch } from './ui/Catch';
import { applyTheme } from './ui/Settings';

applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
void openStore().then(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><Catch><App /></Catch></StrictMode>);
  startRewards();
  startStudyClock(go);
  startSync();
});
if (!isAndroid && !isDesktop && import.meta.env.MODE !== 'single' && import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {});
