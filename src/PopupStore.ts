import { create } from "zustand";

interface PopupState {
  count: number,
  incCount: () => void
}

export const usePopupStore = create<PopupState>((set) => ({
  count: 0,
  incCount: () => set((state) => ({ count: state.count + 1}))
}))