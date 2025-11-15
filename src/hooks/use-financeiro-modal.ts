import { create } from 'zustand';
import type { Pedido } from '@/types';

type FinanceiroModalStore = {
    isOpen: boolean;
    pedido: Pedido | null;
    onOpen: (pedido: Pedido) => void;
    onClose: () => void;
}

export const useFinanceiroModal = create<FinanceiroModalStore>((set) => ({
    isOpen: false,
    pedido: null,
    onOpen: (pedido) => set({ isOpen: true, pedido }),
    onClose: () => set({ isOpen: false, pedido: null }),
}));
