import { Component, type ReactNode } from 'react';
import { exportBackup } from '../app/sync';

/** One around the whole app, and one around each screen so a fault in one leaves the rest working. */
export class Catch extends Component<{ children: ReactNode; at?: string }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidUpdate(was: { at?: string }) { if (this.state.bad && was.at !== this.props.at) this.setState({ bad: false }); }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    return this.state.bad ? <div className="p-6 max-w-lg"><h1 className="h-page mb-2">This screen stopped working</h1><p className="mb-4">Your data is still saved on this device.</p><div className="flex gap-2"><button className="btn btn-go" onClick={() => { location.hash = '/'; location.reload(); }}>Reload</button><button className="btn" onClick={() => void exportBackup()}>Save a backup</button></div></div> : this.props.children;
  }
}
