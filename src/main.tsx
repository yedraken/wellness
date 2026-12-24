import '@fontsource-variable/archivo/wdth.css';
import './index.css';
import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { isAndroid, isDesktop } from './app/platform';
import { startRewards } from './app/rewards';
import { openStore } from './app/store';
import { startStudyClock } from './app/study';
import { exportBackup, startSync } from './app/sync';
import { App, go } from './ui/App';
import { applyTheme } from './ui/Settings';

class Catch extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    return this.state.bad ? <div className="p-6 max-w-lg"><h1 className="h-page mb-2">This screen stopped working</h1><p className="mb-4">Your data is still saved on this device.</p><div className="flex gap-2"><button className="btn btn-go" onClick={() => { location.hash = '/'; location.reload(); }}>Reload</button><button className="btn" onClick={() => void exportBackup()}>Save a backup</button></div></div> : this.props.children;
  }
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
void openStore().then(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><Catch><App /></Catch></StrictMode>);
  startRewards();
  startStudyClock(go);
  startSync();
});
if (!isAndroid && !isDesktop && import.meta.env.MODE !== 'single' && import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {});
