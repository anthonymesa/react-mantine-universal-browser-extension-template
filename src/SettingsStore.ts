import { create } from "zustand";
import browser from 'webextension-polyfill';
import { runInitLog } from "./background";

export const enum ApplyMethod {
  URL = 'url',
  TAB = 'tab'
}

export const enum AuthMethod {
  FETCH = 'fetch',
  FORM = 'form'
}
export interface AuthDetails {
  username: string;
  password: string;
  uSelector: string;
  sSelector: string;
  pSelector: string;
}

export const defaultSettingsForm: SettingsForm = {
  targetUrl: '',
  applyMethod: ApplyMethod.TAB,
  authMethod: AuthMethod.FORM,
  auth: {
    uSelector: 'input[name="username"]',
    pSelector: 'input[name="password"]',
    sSelector: 'button[type="submit"]',
    username: '',
    password: '',
  },
  cookieKeys: [],
  refresh: 0,
  domain: '',
  postLoginUrl: '',
}

export function isSettings(obj: Object): obj is SettingsForm {
  return Object.keys(defaultSettingsForm).every((each) => each in obj)
}

export interface SettingsForm extends Record<string, unknown> {
  targetUrl: string;
  applyMethod: ApplyMethod;
  authMethod: AuthMethod;
  auth: AuthDetails;
  cookieKeys: string[];
  refresh: number;
  domain: string;
  postLoginUrl: string;
}

interface SettingsStore {
  opened: boolean;
  settings: SettingsForm;

  saveSettings: (s: SettingsForm) => void;
  openSettings: () => void;
  loadSettings: (s: SettingsForm) => void;
  cancelSettings: () => void;
}

export const saveToLocalStorage = (v: SettingsForm) => browser.storage.local.set(v);

export const useSettingsStore = create<SettingsStore>((set) => ({
  opened: false,
  settings: defaultSettingsForm,

  saveSettings: (settings) => {
    saveToLocalStorage(settings);
    set((store) => ({ settings, opened: false }));
    runInitLog();
  },
  openSettings: () => set((store) => ({ opened: true })),
  loadSettings: (settings) => {
    set((store) => ({ settings }))
    runInitLog();
  },
  cancelSettings: () => set((store) => ({ opened: false }))
}))
