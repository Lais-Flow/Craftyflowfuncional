'use client';

import { useEffect } from 'react';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { isConfigured } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AppProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const body = document.body;
      const effect = document.createElement("span");
      const diameter = 14; // Same as width/height in CSS
      
      effect.style.width = effect.style.height = `${diameter}px`;
      // Use pageX and pageY to get coordinates relative to the whole document
      // and subtract half the diameter to center the effect on the cursor
      effect.style.left = `${event.pageX - (diameter / 2)}px`;
      effect.style.top = `${event.pageY - (diameter / 2)}px`;
      effect.classList.add("flower-bloom");

      // Ensure ripple is appended to the body to be positioned correctly
      document.body.appendChild(effect);
      
      // Remove the ripple element after the animation ends
      effect.addEventListener('animationend', () => {
        effect.remove();
      });
    };

    document.body.addEventListener('click', handleClick);

    return () => {
      document.body.removeEventListener('click', handleClick);
    };
  }, []);

  if (!isConfigured) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-muted">
        <Card className="w-96 text-center">
          <CardHeader>
            <CardTitle className="text-destructive">Erro de Configuração</CardTitle>
          </CardHeader>
          <CardContent>
            <p>A configuração do Firebase está ausente.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Por favor, verifique se o arquivo `.env.local` existe e contém
              as variáveis de ambiente corretas do seu projeto Firebase.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AuthProvider>{children}</AuthProvider>;
}
