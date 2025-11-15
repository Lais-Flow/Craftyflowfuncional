
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Palette } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ConfiguracoesCatalogoPage() {

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
              <h2 className="text-3xl font-bold tracking-tight">Configurações do Catálogo</h2>
              <p className="text-muted-foreground">
                  Personalize a aparência e o comportamento do seu catálogo público.
              </p>
          </div>
          <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="icon" className="rounded-full">
                  <Link href="/minha-conta">
                      <ArrowLeft />
                      <span className="sr-only">Voltar</span>
                  </Link>
              </Button>
          </div>
        </div>
    </div>
  );
}
