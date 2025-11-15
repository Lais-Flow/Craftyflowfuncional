
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useCollection } from '@/lib/hooks';
import type { Cliente, ClienteStatus } from '@/types';
import { BookText, FileText, Mail, MapPin, Pencil, PlusCircle, Search, Smartphone, Trash2, User, Star, TrendingUp, TrendingDown, Handshake } from 'lucide-react';
import { useMemo, useState, Fragment } from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const statusConfig: Record<ClienteStatus, { icon: React.ElementType, color: string, label: string }> = {
    'Prospect': { icon: Handshake, color: 'text-blue-500', label: 'Prospect' },
    'Cliente ativo': { icon: TrendingUp, color: 'text-green-500', label: 'Cliente Ativo' },
    'Cliente inativo': { icon: TrendingDown, color: 'text-orange-500', label: 'Cliente Inativo' },
    'VIP': { icon: Star, color: 'text-yellow-500', label: 'VIP' },
};

const statusBadgeConfig: Record<ClienteStatus, string> = {
    'Prospect': 'bg-blue-100 border-blue-300 text-blue-800',
    'Cliente ativo': 'bg-green-100 border-green-300 text-green-800',
    'Cliente inativo': 'bg-orange-100 border-orange-300 text-orange-800',
    'VIP': 'bg-yellow-100 border-yellow-300 text-yellow-800',
}


export default function ClientesPage() {
  const { data: clientes, loading: clientesLoading } = useCollection<Cliente>('clientes');
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [clienteToDelete, setClienteToDelete] = useState<Cliente | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const handleRowClick = (cliente: Cliente) => {
    setSelectedCliente(cliente);
    setIsDetailsModalOpen(true);
  };

  const handleDeleteClick = (e: React.MouseEvent, cliente: Cliente) => {
    e.stopPropagation();
    setClienteToDelete(cliente);
    setIsDeleteAlertOpen(true);
    if (isDetailsModalOpen) {
      setIsDetailsModalOpen(false);
    }
  };

  const confirmDelete = async () => {
    if (!clienteToDelete) return;
    try {
      await deleteDoc(doc(db, 'clientes', clienteToDelete.id!));
      toast({
        title: 'Sucesso!',
        description: `O cliente "${clienteToDelete.nome}" foi excluído.`,
        variant: 'success'
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir o cliente. Tente novamente.',
      });
    } finally {
      setIsDeleteAlertOpen(false);
      setClienteToDelete(null);
    }
  }

  const sortedClientes = useMemo(() => {
    return [...clientes].sort((a, b) => a.nome.localeCompare(b.nome));
  }, [clientes]);

  const filteredClientes = useMemo(() => {
    setCurrentPage(1); // Reset to first page on search
    if (!searchQuery) {
      return sortedClientes;
    }
    return sortedClientes.filter((cliente) =>
      cliente.nome.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [sortedClientes, searchQuery]);
  
  const paginatedClientes = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredClientes.slice(startIndex, endIndex);
  }, [filteredClientes, currentPage]);

  const totalPages = Math.ceil(filteredClientes.length / ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };
  
  const renderGroupedList = (list: Cliente[], isMobile: boolean) => {
    let lastLetter = '';
    return list.map((cliente) => {
      const currentLetter = cliente.nome[0]?.toUpperCase() || '';
      let header = null;
      if (currentLetter !== lastLetter) {
        lastLetter = currentLetter;
        if (isMobile) {
          header = (
            <div key={`header-card-${currentLetter}`} className="text-sm font-bold text-muted-foreground px-4 pt-4">
              {currentLetter}
            </div>
          );
        } else {
          header = (
            <TableRow key={`header-row-${currentLetter}`} className="hover:bg-transparent">
              <TableCell 
                colSpan={4} 
                className="font-bold text-sidebar-foreground py-2 shadow-sm shadow-[#FFD6E0] rounded-md"
                style={{ background: 'var(--sidebar-grad)'}}
              >
                {currentLetter}
              </TableCell>
            </TableRow>
          );
        }
      }

      if (isMobile) {
        return (
          <Fragment key={`frag-card-${cliente.id}`}>
            {header}
            <Card className="mx-4 my-2 rounded-lg shadow-soft border-primary/50" onClick={() => handleRowClick(cliente)}>
                <CardContent className="p-4 flex justify-between items-start">
                    <div className="flex-1 cursor-pointer space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold">{cliente.nome}</p>
                        {cliente.status && (
                            <Badge variant="outline" className={cn("text-xs py-0.5 px-1.5", statusBadgeConfig[cliente.status])}>
                                {statusConfig[cliente.status].label}
                            </Badge>
                        )}
                        </div>
                        {cliente.email && <p className="text-sm text-muted-foreground flex items-center gap-2"><Mail className="h-3 w-3" /> {cliente.email}</p>}
                        {cliente.whatsapp && <p className="text-sm text-muted-foreground flex items-center gap-2"><User className="h-3 w-3" /> {cliente.whatsapp}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-background/70 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/clientes/editar/${cliente.id}`}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Editar</span>
                        </Link>
                        </Button>
                        <Button onClick={(e) => handleDeleteClick(e, cliente)} variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-destructive/20 text-destructive hover:bg-destructive/30">
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Excluir</span>
                        </Button>
                    </div>
                </CardContent>
            </Card>
          </Fragment>
        );
      } else {
        return (
          <Fragment key={`frag-row-${cliente.id}`}>
            {header}
            <TableRow onClick={() => handleRowClick(cliente)} className="cursor-pointer">
              <TableCell className="font-medium">{cliente.nome}</TableCell>
              <TableCell className="hidden lg:table-cell">{cliente.email || 'N/A'}</TableCell>
              <TableCell className="hidden lg:table-cell">{cliente.whatsapp || 'N/A'}</TableCell>
              <TableCell>
                {cliente.status && (
                    <Badge variant="outline" className={cn("text-xs py-0.5 px-1.5", statusBadgeConfig[cliente.status])}>
                        {statusConfig[cliente.status].label}
                    </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Button asChild variant="ghost" size="icon" className="rounded-full bg-background/70 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
                    <Link href={`/clientes/editar/${cliente.id}`}>
                    <Pencil className="h-4 w-4" />
                    <span className="sr-only">Editar</span>
                    </Link>
                  </Button>
                  <Button onClick={(e) => handleDeleteClick(e, cliente)} variant="ghost" size="icon" className="rounded-full bg-destructive/20 text-destructive hover:bg-destructive/30">
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Excluir</span>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          </Fragment>
        );
      }
    });
  };

  const renderSkeleton = () => (
    <div className="space-y-4">
      <div className="hidden md:block">
        <Skeleton className="h-12 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full mt-2 rounded-lg" />
        <Skeleton className="h-12 w-full mt-2 rounded-lg" />
        <Skeleton className="h-12 w-full mt-2 rounded-lg" />
      </div>
      <div className="space-y-3 md:hidden">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    </div>
  );
  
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
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Clientes</h1>
            <p className="text-muted-foreground">
              Gerencie seus contatos e clientes.
            </p>
          </div>
          <Button asChild className="bg-[#CDEBDD] text-[#4a3e46] hover:bg-[#CDEBDD]/90 rounded-xl shadow-soft w-full sm:w-auto font-quicksand">
            <Link href="/clientes/novo">
              <PlusCircle className="mr-2 h-4 w-4" /> Novo
            </Link>
          </Button>
        </div>

        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Buscar cliente..." 
            className="pl-10 rounded-xl border-[#EBD7F3] focus:border-primary" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {clientesLoading ? renderSkeleton() : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block w-full">
              <Card className="shadow-soft rounded-2xl">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead className="hidden lg:table-cell">Email</TableHead>
                      <TableHead className="hidden lg:table-cell">WhatsApp</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                     {renderGroupedList(paginatedClientes, false)}
                  </TableBody>
                </Table>
              </Card>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden">
              {renderGroupedList(paginatedClientes, true)}
            </div>
            {renderPagination()}
          </>
        )}

      </div>
      
      {/* Details Modal */}
      {selectedCliente && (
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
            <DialogContent className="sm:max-w-md bg-background border border-primary/30 p-0">
                <DialogHeader className="bg-highlight p-6 rounded-t-lg shadow-md shadow-[#FFB3C5] flex-row items-center gap-4">
                    <Avatar className="h-12 w-12 border-2 border-white dark:border-background shadow-md">
                        <AvatarFallback className="text-lg font-bold bg-primary/30 text-primary-foreground">
                            {selectedCliente.nome?.[0]?.toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col gap-1 items-start">
                        <div className="flex items-center gap-2">
                            <DialogTitle className="text-2xl text-foreground">{selectedCliente.nome}</DialogTitle>
                             {selectedCliente.status && (
                                <Badge variant="outline" className={cn("text-xs py-0.5 px-1.5", statusBadgeConfig[selectedCliente.status])}>
                                    {statusConfig[selectedCliente.status].label}
                                </Badge>
                            )}
                        </div>
                        <DialogDescription className="text-left">
                            Detalhes do cliente.
                        </DialogDescription>
                    </div>
                </DialogHeader>
                <div className="grid gap-4 p-6">
                    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 items-center">
                       <Mail className="h-4 w-4 text-muted-foreground" />
                       {selectedCliente.email ? (
                           <a href={`mailto:${selectedCliente.email}`} className="text-foreground hover:text-primary hover:underline break-all">{selectedCliente.email}</a>
                       ) : (
                           <p className="text-foreground">Não informado</p>
                       )}

                       <Smartphone className="h-4 w-4 text-muted-foreground" />
                       {selectedCliente.whatsapp ? (
                           <a href={`https://wa.me/${selectedCliente.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-foreground hover:text-primary hover:underline">{selectedCliente.whatsapp}</a>
                       ) : (
                           <p className="text-foreground">Não informado</p>
                       )}

                       <FileText className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{selectedCliente.cpfCnpj || 'Não informado'}</p>
                       
                       <MapPin className="h-4 w-4 text-muted-foreground" />
                       {selectedCliente.endereco ? (
                           <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedCliente.endereco)}`} target="_blank" rel="noopener noreferrer" className="text-foreground hover:text-primary hover:underline">{selectedCliente.endereco}</a>
                       ) : (
                           <p className="text-foreground">Não informado</p>
                       )}

                       <BookText className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{selectedCliente.observacoes || 'Nenhuma'}</p>
                    </div>
                </div>
                <DialogFooter className="flex-row items-center justify-end gap-2 p-6 pt-0">
                    <Button 
                        variant="outline" 
                        size="icon" 
                        className="rounded-full shadow-soft bg-destructive/20 text-destructive hover:bg-destructive/30"
                        onClick={(e) => handleDeleteClick(e, selectedCliente)}
                    >
                        <Trash2 />
                        <span className="sr-only">Excluir Cliente</span>
                    </Button>
                    <Button asChild variant="default" size="icon" className="rounded-full shadow-soft bg-primary text-primary-foreground hover:bg-primary/90">
                        <Link href={`/clientes/editar/${selectedCliente.id}`}>
                            <Pencil />
                            <span className="sr-only">Editar Cliente</span>
                        </Link>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
                Esta ação não pode ser desfeita. Isso excluirá permanentemente o cliente
                <strong className="mx-1">"{clienteToDelete?.nome}"</strong>.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Sim, excluir
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

    