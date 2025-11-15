
'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useDocument, useConfig } from '@/lib/hooks';
import type { Pedido } from '@/types';
import { PedidoPdfLayout } from '@/components/core/PedidoPdfLayout';
import { Skeleton } from '@/components/ui/skeleton';
import { Suspense } from 'react';

function ImprimirPedidoContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const pedidoId = params.id as string;
  const tipoDocumento = searchParams.get('tipo') || 'Pedido';

  const { data: pedido, loading: pedidoLoading } = useDocument<Pedido>(`pedidos/${pedidoId}`);
  const { config, loading: configLoading } = useConfig();

  const isLoading = pedidoLoading || configLoading;

  if (isLoading || !pedido || !config) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="w-full max-w-4xl p-10 space-y-6">
            <p className="text-center text-muted-foreground">Carregando documento...</p>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="printable-content bg-gray-100 p-4 sm:p-8">
        <PedidoPdfLayout pedido={pedido} config={config} tipoDocumento={tipoDocumento} />
      </div>
      <style jsx global>{`
        @media print {
            body {
                background-color: #fff;
            }
            .printable-content {
                padding: 0;
                margin: 0;
            }
        }
    `}</style>
    </>
  );
}


export default function ImprimirPedidoPage() {
  return (
    <Suspense fallback={<div>Carregando...</div>}>
      <ImprimirPedidoContent />
    </Suspense>
  )
}
