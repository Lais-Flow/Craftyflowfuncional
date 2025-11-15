
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Crown, Monitor, Moon, Sun, Store, Loader2, Settings } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useConfig } from '@/lib/hooks';
import { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

export default function MinhaContaPage() {
  const { setTheme, theme } = useTheme();
  const { config, loading: configLoading } = useConfig();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  
  const handleToggleCatalogo = async (ativado: boolean) => {
    setSaving(true);
    try {
        const configRef = doc(db, 'config', 'main');
        await updateDoc(configRef, { catalogoAtivo: ativado });
        toast({
            variant: 'success',
            title: 'Sucesso!',
            description: `O catálogo público foi ${ativado ? 'ativado' : 'desativado'}.`,
        });
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Erro',
            description: 'Não foi possível alterar o status do catálogo.',
        });
    } finally {
        setSaving(false);
    }
  };


  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Minha Conta</h2>
        <p className="text-muted-foreground">
          Gerencie seu plano, dados de faturamento e informações da sua conta.
        </p>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>Aparência</CardTitle>
          <CardDescription>
            Personalize a aparência do sistema. Mude para o modo escuro para uma experiência com menos brilho.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center space-x-2 rounded-lg border p-2">
            <Button
              variant={theme === 'light' ? 'default' : 'ghost'}
              onClick={() => setTheme('light')}
              className={cn("w-full justify-start", theme === 'light' && 'bg-highlight text-foreground border-primary/30')}
            >
              <Sun className="mr-2 h-4 w-4" />
              Claro
            </Button>
            <Button
              variant={theme === 'dark' ? 'default' : 'ghost'}
              onClick={() => setTheme('dark')}
               className={cn("w-full justify-start", theme === 'dark' && 'bg-highlight text-foreground border-primary/30')}
            >
              <Moon className="mr-2 h-4 w-4" />
              Escuro
            </Button>
            <Button
              variant={theme === 'system' ? 'default' : 'ghost'}
              onClick={() => setTheme('system')}
               className={cn("w-full justify-start", theme === 'system' && 'bg-highlight text-foreground border-primary/30')}
            >
              <Monitor className="mr-2 h-4 w-4" />
              Sistema
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Store/> Catálogo Público</CardTitle>
          <CardDescription>
            Ative ou desative a sua página de catálogo de produtos visível para clientes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {configLoading ? (
            <Skeleton className="h-14 w-full" />
          ) : (
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="catalog-switch" className="text-base font-medium">Ativar Catálogo</Label>
                 <CardDescription className="text-xs">
                  Sua loja ficará visível publicamente em <a href="/catalogo" target="_blank" className="text-primary hover:underline">/catalogo</a>.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {saving && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
                <Switch
                  id="catalog-switch"
                  checked={config?.catalogoAtivo ?? false}
                  onCheckedChange={handleToggleCatalogo}
                  disabled={saving}
                />
              </div>
            </div>
          )}
          {config?.catalogoAtivo && (
            <Button asChild className="w-full">
              <Link href="/configuracoes/catalogo">
                <Settings className="mr-2 h-4 w-4" />
                Configurar Catálogo
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="border-dashed border-2 border-primary/30 text-center flex flex-col items-center justify-center p-8 min-h-[300px] bg-card/50">
        <div className="bg-primary/10 p-4 rounded-full mb-4">
            <Crown className="h-10 w-10 text-primary" strokeWidth={2} />
        </div>
        <CardTitle className="text-2xl mb-2">Gerenciamento de Plano</CardTitle>
        <CardDescription className="max-w-md">
            Esta seção está em desenvolvimento. Em breve, você poderá gerenciar sua assinatura e ter acesso a funcionalidades exclusivas.
        </CardDescription>
      </Card>
    </div>
  );
}
