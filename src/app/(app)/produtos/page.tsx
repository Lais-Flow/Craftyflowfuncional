
'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useCollection } from '@/lib/hooks';
import type { Produto } from '@/types';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, PlusCircle, Pencil, Trash2, Search, Eye, EyeOff } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useState, useMemo } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';


function formatCurrency(value: number | undefined) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

export default function ProdutosPage() {
  const { data: produtos, loading: produtosLoading } =
    useCollection<Produto>('produtos');
  const { toast } = useToast();
  const [produtoToDelete, setProdutoToDelete] = useState<Produto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;

  const handleDeleteClick = (produto: Produto) => {
    setProdutoToDelete(produto);
  };

  const confirmDelete = async () => {
    if (!produtoToDelete) return;
    try {
      await deleteDoc(doc(db, 'produtos', produtoToDelete.id!));
      toast({
        title: 'Sucesso!',
        description: `O produto "${produtoToDelete.titulo}" foi excluído.`,
        variant: 'success'
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir o produto. Tente novamente.',
      });
    } finally {
      setProdutoToDelete(null);
    }
  }

  const togglePublicado = async (produto: Produto) => {
    try {
      const produtoRef = doc(db, 'produtos', produto.id!);
      await updateDoc(produtoRef, {
        publicado: !produto.publicado
      });
      toast({
        title: 'Status alterado!',
        description: `O produto "${produto.titulo}" foi ${produto.publicado ? 'ocultado do' : 'publicado no'} catálogo.`,
        variant: 'success'
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao alterar status',
        description: 'Não foi possível alterar a visibilidade do produto.',
      });
    }
  }
  
  const filteredProdutos = useMemo(() => {
    if (!searchQuery) {
      return produtos;
    }
    return produtos.filter((produto) =>
      produto.titulo.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [produtos, searchQuery]);

  const paginatedProdutos = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredProdutos.slice(startIndex, endIndex);
  }, [filteredProdutos, currentPage]);

  const totalPages = Math.ceil(filteredProdutos.length / ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const renderSkeleton = () => (
     <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
        {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
                <Skeleton className="aspect-square w-full" />
                <CardContent className="p-4 space-y-2">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </CardContent>
                <CardFooter className="p-4 pt-0">
                    <Skeleton className="h-10 w-full" />
                </CardFooter>
            </Card>
        ))}
    </div>
  )
  
  const renderPagination = () => {
    if (totalPages <= 1) return null;
    
    return (
      <Pagination className="mt-6">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" onClick={(e) => {e.preventDefault(); handlePageChange(currentPage - 1)}} />
          </PaginationItem>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <PaginationItem key={page}>
              <PaginationLink href="#" onClick={(e) => {e.preventDefault(); handlePageChange(page)}} isActive={currentPage === page}>
                {page}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext href="#" onClick={(e) => {e.preventDefault(); handlePageChange(currentPage + 1)}} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    )
  }


  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Produtos</h2>
            <p className="text-muted-foreground">
              Gerencie seus produtos, preços e publicação no catálogo.
            </p>
          </div>
          <Button asChild className="bg-[#CDEBDD] text-[#4a3e46] hover:bg-[#CDEBDD]/90 rounded-xl shadow-soft w-full sm:w-auto font-quicksand">
            <Link href="/produtos/novo">
              <PlusCircle className="mr-2 h-4 w-4" />
              Novo
            </Link>
          </Button>
        </div>
        
         <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Buscar produto..." 
            className="pl-10 rounded-xl border-[#EBD7F3] focus:border-primary" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
     
      {produtosLoading ? renderSkeleton() : (
        <>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
          {paginatedProdutos.map((produto) => (
            <Card key={produto.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-lg shadow-soft">
               <CardHeader className="p-0 relative">
                <div className="aspect-square relative w-full">
                    <Image
                      src={produto.imagens?.[0] || 'https://placehold.co/600x600.png'}
                      alt={produto.titulo}
                      fill
                      className="object-cover"
                      data-ai-hint="product photo"
                    />
                </div>
                 <div className="absolute top-2 right-2 flex gap-2">
                    <Badge variant={produto.publicado ? 'default' : 'outline'} className="bg-white/80 dark:bg-background/80 dark:text-foreground backdrop-blur-sm">
                      {produto.publicado ? 'Publicado' : 'Rascunho'}
                    </Badge>
                     <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          aria-haspopup="true"
                          size="icon"
                          variant="ghost"
                           className="h-8 w-8 bg-white/80 dark:bg-background/80 backdrop-blur-sm rounded-full"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Ações</DropdownMenuLabel>
                         <DropdownMenuItem asChild>
                           <Link href={`/produtos/editar/${produto.id}`} className="flex items-center cursor-pointer">
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </Link>
                        </DropdownMenuItem>
                         <DropdownMenuItem onClick={() => togglePublicado(produto)} className="flex items-center cursor-pointer">
                            {produto.publicado ? (
                                <>
                                    <EyeOff className="mr-2 h-4 w-4" /> Ocultar do Catálogo
                                </>
                            ) : (
                                <>
                                    <Eye className="mr-2 h-4 w-4" /> Publicar no Catálogo
                                </>
                            )}
                         </DropdownMenuItem>
                         <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleDeleteClick(produto)} className="text-destructive focus:text-destructive focus:bg-destructive/10 flex items-center cursor-pointer">
                           <Trash2 className="mr-2 h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
              </CardHeader>
              <CardContent className="flex-1 p-4">
                <CardTitle className="text-base mb-1">{produto.titulo}</CardTitle>
                <p className="text-lg font-semibold text-primary">{formatCurrency(produto.precoFinal)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        {renderPagination()}
        </>
      )}
      
       {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!produtoToDelete} onOpenChange={(open) => !open && setProdutoToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
                Esta ação não pode ser desfeita. Isso excluirá permanentemente o produto
                <strong className="mx-1">"{produtoToDelete?.titulo}"</strong>.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setProdutoToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Sim, excluir
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
