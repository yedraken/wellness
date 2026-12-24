// The only door between the pages and the PC. Each call does one narrow thing; the page never sees Node or a file path.
const { contextBridge, ipcRenderer } = require('electron');
const on = (name) => (f) => { ipcRenderer.on(name, (_e, d) => f(d)); };
const call = (name) => (...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld('wellnessDesk', {
  look: call('look'), onLook: on('look'), onWake: on('wake'),
  settings: call('settings'), setSettings: call('settings:set'),
  notify: call('notify'), onNotify: on('notify'),
  pickFolder: call('folder:pick'), readFolder: call('folder:read'), writeFolder: call('folder:write'), forgetFolder: call('folder:forget'),
  getSecret: call('secret:get'), setSecret: call('secret:set'),
  focusReady: call('focus:ready'), focusApps: call('focus:apps'), focusStart: call('focus:start'), focusStop: call('focus:stop'), focusAllow: call('focus:allow'), onStray: on('focus:stray'),
});
