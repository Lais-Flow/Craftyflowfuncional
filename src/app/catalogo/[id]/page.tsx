
'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useDocument, useConfig } from '@/lib/hooks';
import type { Produto } from '@/types';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

const formatCurrency = (value?: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

function ProductDetailSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            <div>
                <Skeleton className="aspect-square w-full rounded-xl" />
                <div className="grid grid-cols-4 gap-2 mt-4">
                    <Skeleton className="aspect-square w-full rounded-lg" />
                    <Skeleton className="aspect-square w-full rounded-lg" />
                    <Skeleton className="aspect-square w-full rounded-lg" />
                    <Skeleton className="aspect-square w-full rounded-lg" />
                </div>
            </div>
            <div className="space-y-6">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-12 w-full" />
            </div>
        </div>
    );
}

export default function ProdutoDetalhePage() {
    const params = useParams();
    const productId = params.id as string;

    const { data: produto, loading: produtoLoading } = useDocument<Produto>(`produtos/${productId}`);
    const { config, loading: configLoading } = useConfig();
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const handleWhatsAppRedirect = () => {
        if (!config?.empresaWhatsapp || !produto) return;
        const phone = config.empresaWhatsapp.replace(/\D/g, '');
        const message = `Olá! Tenho interesse no produto "${produto.titulo}". Poderia me dar mais informações?`;
        const url = `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    if (produtoLoading || configLoading) {
        return <ProductDetailSkeleton />;
    }

    if (!produto || !produto.publicado) {
        return (
             <div className="flex flex-col items-center justify-center h-[50vh] text-center">
                <Alert className="max-w-md">
                    <AlertTitle>Produto não encontrado</AlertTitle>
                    <AlertDescription>
                        Este produto não existe ou não está mais disponível.
                    </AlertDescription>
                </Alert>
                <Button asChild variant="link" className="mt-4">
                    <Link href="/catalogo">Voltar ao catálogo</Link>
                </Button>
            </div>
        );
    }
    
    const mainImage = selectedImage || produto.imagens?.[0] || 'https://placehold.co/600x600.png';

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-6">
                <Button asChild variant="outline" className="rounded-full">
                    <Link href="/catalogo">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Voltar ao catálogo
                    </Link>
                </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
                {/* Image Gallery */}
                <div className="space-y-4">
                    <div className="aspect-square relative w-full bg-muted rounded-xl overflow-hidden">
                        <Image
                            src={mainImage}
                            alt={produto.titulo}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 50vw"
                        />
                    </div>
                    {produto.imagens && produto.imagens.length > 1 && (
                        <div className="grid grid-cols-4 gap-2">
                            {produto.imagens.map((img, index) => (
                                <button
                                    key={index}
                                    onClick={() => setSelectedImage(img)}
                                    className={cn(
                                        "aspect-square relative w-full rounded-lg overflow-hidden transition-all duration-200",
                                        "ring-2 ring-offset-2 ring-offset-background",
                                        (selectedImage === img || (!selectedImage && index === 0))
                                            ? 'ring-primary'
                                            : 'ring-transparent hover:ring-primary/50'
                                    )}
                                >
                                    <Image
                                        src={img}
                                        alt={`${produto.titulo} - thumbnail ${index + 1}`}
                                        fill
                                        className="object-cover"
                                        sizes="100px"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Product Info */}
                <div className="flex flex-col">
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">{produto.titulo}</h1>
                    <p className="text-2xl font-bold mt-2" style={{color: 'hsl(var(--catalogo-primary))'}}>{formatCurrency(produto.precoFinal)}</p>

                    <div className="mt-4 prose prose-sm text-muted-foreground dark:prose-invert">
                        <p>{produto.descricao}</p>
                    </div>

                    <div className="mt-auto pt-8">
                        <Button
                            size="lg"
                            className="w-full catalogo-button"
                            onClick={handleWhatsAppRedirect}
                            disabled={!config?.empresaWhatsapp}
                        >
                            <Send className="mr-2 h-5 w-5" />
                            Entrar em Contato via WhatsApp
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

