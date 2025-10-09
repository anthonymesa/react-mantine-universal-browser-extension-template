import { create } from "zustand";

export const enum ApplyMethod {
  URL = 'url',
  TAB = 'tab'
}

interface AuthDetails {
  username: string,
  password: string
}

export const defaultSettingsForm: SettingsForm = {
  targetUrl: '',
  applyMethod: ApplyMethod.TAB,
  auth: {
    username: '',
    password: ''
  },
  cookieKeys: [],
  refresh: 3000,
  domain: ''
}

export function isSettings(obj: Object): obj is SettingsForm {
  return Object.keys(defaultSettingsForm).every((each) => each in obj)
}

export interface SettingsForm extends Record<string, unknown> {
  targetUrl: string;
  applyMethod: ApplyMethod;
  auth: AuthDetails;
  cookieKeys: string[];
  refresh: number;
  domain: string;
}

interface SettingsStore {
  opened: boolean;
  settings: SettingsForm, 

  toggleModal: () => void;
  setSettingsForm: (f: SettingsForm) => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  opened: false,
  settings: defaultSettingsForm,

  toggleModal: () => set((store) => ({ opened: !store.opened })),
  setSettingsForm: (f) => set((store) => ({ 
    settings: f
  }))
}))