
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  TooltipProvider,
} from "@/components/ui/tooltip"
import { Home, Box, Tag, Users, Truck, Store, Calendar, PieChart, Settings, Crown } from 'lucide-react';

const menuItems = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/materiais', label: 'Materiais', icon: Box },
  { href: '/produtos', label: 'Produtos', icon: Tag },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/pedidos', label: 'Pedidos', icon: Truck },
  { href: '/catalogo', label: 'Catálogo público', icon: Store },
  { href: '/agenda', label: 'Agenda', icon: Calendar },
  { href: '/relatorios', label: 'Relatórios', icon: PieChart },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
  { href: '/minha-conta', label: 'Minha Conta', icon: Crown },
];

interface SidebarNavProps {
  onLogout: () => void;
  onLinkClick?: () => void;
}

export function SidebarNav({ onLogout, onLinkClick }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <TooltipProvider>
      <nav className="grid items-start gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onLinkClick}
              className={cn(
                'group flex items-center rounded-xl px-3 py-2 text-sm font-medium text-sidebar-foreground shadow-sm transition-all duration-200',
                'bg-white hover:bg-highlight',
                pathname.startsWith(item.href) ? 'bg-white text-primary shadow-md font-semibold border-primary/30 border' : 'hover:-translate-y-0.5'
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
              <span className="ml-3">{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </TooltipProvider>
  );
}
