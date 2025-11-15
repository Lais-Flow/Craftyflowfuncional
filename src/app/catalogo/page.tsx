
'use client';

import { useCollection, useConfig } from '@/lib/hooks';
import type { Produto } from '@/types';
import Image from 'next/image';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShoppingCart, Store, Menu } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';


function ProductCard({ produto }: { produto: Produto; }) {
  const formattedPrice = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(produto.precoFinal);

  return (
    <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
      <CardHeader className="p-0">
        <div className="aspect-square relative w-full">
            <Image
            src={produto.imagens?.[0] || 'https://placehold.co/600x600.png'}
            alt={produto.titulo}
            fill
            className="object-cover"
            data-ai-hint="product photo"
            />
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-4 text-center">
        <CardTitle className="text-lg mb-1">{produto.titulo}</CardTitle>
      </CardContent>
      <CardFooter className="flex flex-col items-center p-4 pt-0">
        <p className="text-lg font-bold" style={{ color: 'hsl(var(--catalogo-primary))'}}>{formattedPrice}</p>
      </CardFooter>
    </Card>
  );
}

function ProductCardSkeleton() {
    return (
        <Card>
            <Skeleton className="aspect-square w-full" />
            <CardContent className="p-4 space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
            </CardContent>
            <CardFooter className="p-4 pt-0">
                 <Skeleton className="h-10 w-full" />
            </CardFooter>
        </Card>
    )
}

export default function CatalogoPage() {
  const { config, loading: configLoading } = useConfig();
  const { data: produtos, loading: produtosLoading } = useCollection<Produto>('produtos', 'createdAt');
  const isMobile = useIsMobile();
  
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = isMobile ? 6 : 12;

  const publishedProducts = useMemo(() => produtos.filter(p => p.publicado), [produtos]);

  const categories = useMemo(() => {
    const uniqueCategories = new Set(publishedProducts.map(p => p.categoria).filter(Boolean));
    return ['Todos', ...Array.from(uniqueCategories)];
  }, [publishedProducts]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Todos') {
      return publishedProducts;
    }
    return publishedProducts.filter(p => p.categoria === selectedCategory);
  }, [publishedProducts, selectedCategory]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage, ITEMS_PER_PAGE]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1); // Reseta a paginação ao trocar de categoria
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <Pagination className="mt-8">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage - 1); }} />
          </PaginationItem>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <PaginationItem key={page}>
              <PaginationLink href="#" onClick={(e) => { e.preventDefault(); handlePageChange(page); }} isActive={currentPage === page}>
                {page}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext href="#" onClick={(e) => { e.preventDefault(); handlePageChange(currentPage + 1); }} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  };
  
  const renderCategoryFilter = () => {
    if (isMobile) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="catalogo-button w-full">
              <Menu className="mr-2 h-4 w-4" />
              {selectedCategory}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center" className="w-[--radix-dropdown-menu-trigger-width]">
            {categories.map(category => (
              <DropdownMenuItem key={category} onSelect={() => handleCategoryChange(category)}>
                {category}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    return (
      <Tabs value={selectedCategory} onValueChange={handleCategoryChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap md:w-auto md:mx-auto h-auto bg-transparent p-0 gap-2">
          {categories.map(category => (
            <TabsTrigger 
              key={category} 
              value={category}
              className="rounded-full data-[state=active]:shadow-md text-foreground data-[state=active]:text-white"
              style={{
                backgroundColor: selectedCategory === category ? 'hsl(var(--catalogo-primary))' : 'rgba(255,255,255,0.6)',
                borderColor: 'hsl(var(--catalogo-primary))',
                borderWidth: '1px'
              }}
            >
              {category}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    );
  }
  
  const isLoading = configLoading || produtosLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-full max-w-lg mx-auto" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!config?.catalogoAtivo) {
    return (
        <div className="flex justify-center items-center h-[50vh]">
            <Alert className="max-w-md text-center">
                <Store className="mx-auto h-6 w-6 mb-2" />
                <AlertTitle className="mt-2">Catálogo Indisponível</AlertTitle>
                <AlertDescription>
                    Nosso catálogo online não está disponível no momento. Volte em breve!
                </AlertDescription>
            </Alert>
        </div>
    );
  }

  return (
    <div className="space-y-8">
      {renderCategoryFilter()}
      {paginatedProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {paginatedProducts.map((produto) => (
              <Link key={produto.id} href={`/catalogo/${produto.id}`}>
                <ProductCard produto={produto} />
              </Link>
            ))}
          </div>
          {renderPagination()}
        </>
      ) : (
        <div className="flex justify-center items-center h-[40vh]">
            <Alert className="max-w-md text-center">
                 <ShoppingCart className="mx-auto h-6 w-6 mb-2" />
                <AlertTitle className="mt-2">Nenhum Produto por Aqui</AlertTitle>
                <AlertDescription>
                   Ainda não há produtos nesta categoria.
                </AlertDescription>
            </Alert>
        </div>
      )}
    </div>
  );
}
