'use client';

import { Menu, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { SidebarNav } from './SidebarNav';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Logo } from './Logo';
import { useAuth } from '@/lib/hooks';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

export function Header() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/login');
      toast({
        title: 'Até logo!',
        description: 'Você saiu da sua conta com sucesso.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro ao sair',
        description: 'Não foi possível fazer logout. Tente novamente.',
      });
    }
  };

  const handleLinkClick = () => {
    setOpen(false);
  };

  return (
    <header className="flex h-14 items-center gap-4 bg-background px-4 lg:h-[60px] lg:px-6 shadow-md">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="shrink-0 md:hidden rounded-full">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex flex-col p-0 sm:max-w-sm" style={{ background: 'var(--sidebar-grad)' }}>
          <SheetHeader className="p-4 border-b">
            <SheetTitle>
              <Logo />
            </SheetTitle>
            <SheetDescription className="sr-only">
              Menu de navegação principal.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 flex flex-col overflow-y-auto">
            <div className="p-4 flex-1">
              <SidebarNav onLogout={handleLogout} onLinkClick={handleLinkClick} />
            </div>
            <div className="mt-auto p-4 flex flex-col items-center text-center gap-3 border-t">
                 <Avatar className="h-14 w-14 border-2 border-white shadow-md">
                    <AvatarImage src={user?.photoURL ?? undefined} />
                    <AvatarFallback className='text-xl font-bold bg-primary/30'>
                        {user?.displayName?.[0] ?? 'U'}
                    </AvatarFallback>
                </Avatar>
                <div className='flex flex-col'>
                    <p className='font-bold text-sm'>{user?.displayName ?? 'Usuário'}</p>
                    <p className='text-xs text-muted-foreground'>{user?.email}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout} className='rounded-full text-muted-foreground hover:bg-white/50'>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <div className="w-full flex-1">
        {/* Can be used for a search bar later */}
      </div>
    </header>
  );
}
