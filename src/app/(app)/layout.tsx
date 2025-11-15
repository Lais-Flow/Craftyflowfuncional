'use client';

import { AppSidebar } from '@/components/core/AppSidebar';
import { FabButtons } from '@/components/core/FabButtons';
import { Header } from '@/components/core/Header';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/hooks';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AddItemModalProvider } from '@/components/providers/AddItemModalProvider';
import { FinanceiroModalProvider } from '@/components/providers/FinanceiroModalProvider';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null; 
  }
  
  return (
    <div className="overflow-x-hidden">
      <div className="grid min-h-screen w-full md:grid-cols-[280px_1fr]">
        <AppSidebar />
        <div className="flex flex-col min-w-0">
          <Header />
          <main className={cn(
            "flex-1 overflow-y-auto p-4 lg:p-6",
            "bg-muted/40"
          )}>
            <AddItemModalProvider />
            <FinanceiroModalProvider />
            <div className="mx-auto w-full max-w-7xl">
              {children}
            </div>
          </main>
          <footer className="py-2 px-6 text-center text-xs text-muted-foreground border-t bg-background">
            <p>Criado e desenvolvido por Miba Creative</p>
          </footer>
        </div>
        <FabButtons />
      </div>
    </div>
  );
}
