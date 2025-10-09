import { create } from "zustand";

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
  clearLog: () => void;
}

const logPrefix = () => {
  // get the time without the am/pm
  return `${(new Date()).toLocaleTimeString('en-US').split(' ')[0]}: `;
}

export const usePopupStore = create<PopupState>((set) => ({
  logHeight: 0,
  connectionStatus: ConnectionStatus.UNAVAILABLE,
  applyingCookies: false,
  log: [],
  statusMsg: '',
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

