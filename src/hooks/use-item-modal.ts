// This file will be created
import { create } from 'zustand';

type ItemModalStore = {
    isOpen: boolean;
    onOpen: () => void;
    onClose: () => void;
}

export const useItemModal = create<ItemModalStore>((set) => ({
    isOpen: false,
    onOpen: () => set({ isOpen: true }),
    onClose: () => set({ isOpen: false }),
}));
