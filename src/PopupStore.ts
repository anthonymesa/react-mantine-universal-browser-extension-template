import { create } from "zustand";
import browser from 'webextension-polyfill';
import { BackendMsg } from "./background";
import { useSettingsStore } from "./SettingsStore";

export enum ConnectionStatus {
  ONLINE = 'Online', // 201
  OFFLINE = 'Offline', // 404
  UNAVAILABLE = 'Err', // 504
  LOADING = 'Loading',
  NULL = '',
}

interface PopupState {
  logHeight: number;
  connectionStatus: ConnectionStatus;
  applyingCookies: boolean;
  statusMsg: string,
  log: string[];
  setConnectionStatus: (s: ConnectionStatus, m: string) => void;
  setApplyingCookies: (v: boolean) => void;
  appendLog: (v: string) => void;
  beginApplyCookies: () => void;
  clearLog: () => void;
}

const logPrefix = () => {
  // get the time without the am/pm
  return `${(new Date()).toLocaleTimeString('en-US').split(' ')[0]}: `;
}

export const usePopupStore = create<PopupState>((set, get) => ({
  logHeight: 0,
  connectionStatus: ConnectionStatus.UNAVAILABLE,
  applyingCookies: false,
  log: [],
  statusMsg: '',
  beginApplyCookies: () => {
    set(() => ({ applyingCookies: true, log: []}))
  
    const { settings: { auth, targetUrl } } = useSettingsStore.getState();
    const signalApplyCookies = async () => {
      await browser.runtime.sendMessage({ type: BackendMsg.APPLY_COOKIES, auth, targetUrl })
      set(() => ({ applyingCookies: false  }))
    }

    signalApplyCookies();
  },
  setConnectionStatus: (s, m) => set((state) => ({ connectionStatus: s, statusMsg: m })),
  setApplyingCookies: (v) => set((state) => ({ applyingCookies: v })),
  appendLog: (v) => set((state) => {
    const update = state.log;
    update.push(`${logPrefix()}${v}`);
    return {
      log: update
    }
  }),
  clearLog: () => set((state) => ({ log: [] })),
}))

