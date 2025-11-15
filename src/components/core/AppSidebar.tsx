
'use client';

import { useAuth } from '@/lib/hooks';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { SidebarNav } from './SidebarNav';
import { Logo } from './Logo';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { LogOut } from 'lucide-react';

export function AppSidebar() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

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

  return (
    <div className="hidden bg-card md:block h-full shadow-md" style={{ background: 'var(--sidebar-grad)'}}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-center p-6 my-4">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2">
          <SidebarNav onLogout={handleLogout} />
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
    </div>
  );
}
