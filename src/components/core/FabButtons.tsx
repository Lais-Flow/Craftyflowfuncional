'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useItemModal } from '@/hooks/use-item-modal';
import { cn } from '@/lib/utils';

function isInteractive(node: Node | null): boolean {
  let el = node as HTMLElement | null;
  while (el && el !== document.body) {
    const tag = el.tagName?.toLowerCase();
    if (
      tag === 'button' ||
      tag === 'a' ||
      tag === 'input' ||
      tag === 'select' ||
      tag === 'textarea' ||
      tag === 'label' ||
      tag === 'summary' ||
      tag === 'details'
    ) return true;
    if (el.getAttribute?.('role') === 'button') return true;
    if ((el as any).onclick) return true;
    if (el.dataset && el.dataset.interactive === 'true') return true;
    el = el.parentElement;
  }
  return false;
}

export function FabButtons() {
  const itemModal = useItemModal();
  const [isOpen, setIsOpen] = useState(false);

  const HOT_W = 140;
  const HOT_H = 140;
  const CLOSE_DELAY = 300;

  const panelRef = useRef<HTMLDivElement | null>(null);
  const overPanelRef = useRef(false);
  const closeTimer = useRef<number | null>(null);

  // Toggle do atributo inert via JS (sem warnings do React)
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    if (!isOpen) {
      el.setAttribute('inert', ''); // torna o painel e filhos "inertes"
    } else {
      el.removeAttribute('inert');
    }
  }, [isOpen]);

  // Desktop: abre ao aproximar do canto; fecha ao sair
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nearRight = window.innerWidth - e.clientX <= HOT_W;
      const nearBottom = window.innerHeight - e.clientY <= HOT_H;

      if (nearRight && nearBottom) {
        if (closeTimer.current) {
          window.clearTimeout(closeTimer.current);
          closeTimer.current = null;
        }
        setIsOpen(true);
      } else if (!overPanelRef.current) {
        if (closeTimer.current) window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => setIsOpen(false), CLOSE_DELAY);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Mobile: tocar no canto vazio abre/fecha; toque fora fecha
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const target = e.target as Node | null;

      if (panelRef.current?.contains(target)) return;
      if (isInteractive(target)) return;

      const x = e.clientX;
      const y = e.clientY;
      const inCorner =
        window.innerWidth - x <= HOT_W &&
        window.innerHeight - y <= HOT_H;

      if (inCorner) {
        setIsOpen(v => !v);
      } else if (isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  const onPanelEnter = () => {
    overPanelRef.current = true;
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const onPanelLeave = () => {
    overPanelRef.current = false;
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setIsOpen(false), CLOSE_DELAY);
  };

  const handleNotificationClick = () => {
    alert('Funcionalidade de Notificações em breve!');
  };

  return (
    <>
      {/* Painel de FABs — posicionado no canto */}
      <div
        ref={panelRef}
        className={cn(
          'fixed bottom-6 right-6 z-[45] transition-[visibility,opacity,transform] duration-300',
          isOpen
            ? 'visible opacity-100 translate-y-0 pointer-events-auto'
            : 'invisible opacity-0 translate-y-2 pointer-events-none'
        )}
        aria-hidden={isOpen ? 'false' : 'true'}
        onMouseEnter={onPanelEnter}
        onMouseLeave={onPanelLeave}
      >
        <TooltipProvider delayDuration={150}>
          <div className="flex flex-col items-center gap-3">
            {/* Notificações */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  className="rounded-full h-12 w-12 shadow-md bg-[#F0E2F0] text-sidebar-foreground hover:bg-[#F0E2F0]/90"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNotificationClick();
                  }}
                >
                  <Bell className="h-5 w-5" />
                  <span className="sr-only">Notificações</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Notificações</p>
              </TooltipContent>
            </Tooltip>

            {/* Agendamento Rápido */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  className="rounded-full h-12 w-12 shadow-md bg-[#FFE8F3] text-sidebar-foreground hover:bg-[#FFE8F3]/90"
                  onClick={(e) => {
                    e.stopPropagation();
                    itemModal.onOpen();
                    setIsOpen(false);
                  }}
                >
                  <Plus className="h-6 w-6" />
                  <span className="sr-only">Agendamento Rápido</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Agendamento Rápido</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* Hotzone invisível – não captura cliques */}
      <div
        className="fixed bottom-0 right-0 h-[140px] w-[140px] z-40 pointer-events-none"
        aria-hidden
      />
    </>
  );
}
