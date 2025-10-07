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
  setConnectionStatus: (v: ConnectionStatus) => void;
  setApplyingCookies: (v: boolean) => void;
  appendLog: (v: string) => void;
  clearLog: () => void;
  setStatusMsg: (v: string) => void
}

const logPrefix = () => {
  return `${(new Date()).toLocaleTimeString('en-US')}: `;
}

export const usePopupStore = create<PopupState>((set) => ({
  logHeight: 0,
  connectionStatus: ConnectionStatus.LOADING,
  applyingCookies: false,
  log: [],
  statusMsg: '',
  setConnectionStatus: (v) => set((state) => ({ connectionStatus: v })),
  setApplyingCookies: (v) => set((state) => ({ applyingCookies: v })),
  appendLog: (v) => set((state) => {
    const update = state.log;
    update.push(`${logPrefix()}${v}`);
    return {
      log: update
    }
  }),
  clearLog: () => set((state) => ({ log: [] })),
  setStatusMsg: (v: string) => set((state) => ({ statusMsg: v }))
}))

