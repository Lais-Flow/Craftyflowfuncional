
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useCollection, useConfig } from '@/lib/hooks';
import type { Pedido, Cliente, PedidoStatus, Config } from '@/types';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, PlusCircle, Search, Pencil, Trash2, Calendar, FileText, User, DollarSign, Download, Share2, ArrowLeft, Loader2, Eye, X, Printer, ChevronDown } from 'lucide-react';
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
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Timestamp, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { PedidoPdfLayout } from '@/components/core/PedidoPdfLayout';
import { useFinanceiroModal } from '@/hooks/use-financeiro-modal';


function formatCurrency(value: number | undefined) {
  if (value === undefined || value === null) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function formatDate(date: any) {
  if (!date) return 'N/A';
  const jsDate = date instanceof Timestamp ? date.toDate() : new Date(date);
  return jsDate.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}


const pedidoStatusOptions: PedidoStatus[] = [
  'Orçamento aguardando aprovação',
  'Aguardando Sinal',
  'Aprovado',
  'Em produção',
  'Aguardando retirada',
  'Enviado',
  'Concluído',
  'Cancelado'
];

function StatusSelector({ pedidoId, currentStatus, className }: { pedidoId: string, currentStatus: PedidoStatus, className?: string }) {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusChange = async (newStatus: PedidoStatus) => {
    setIsUpdating(true);
    try {
      const pedidoRef = doc(db, 'pedidos', pedidoId);
      await updateDoc(pedidoRef, { status: newStatus });
      toast({
        title: "Status Atualizado!",
        description: `O status do pedido foi alterado para "${newStatus}".`,
        variant: "success",
      });
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status do pedido.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Select
      value={currentStatus}
      onValueChange={handleStatusChange}
      disabled={isUpdating}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder="Selecione um status" />
      </SelectTrigger>
      <SelectContent>
        {pedidoStatusOptions.map(status => (
          <SelectItem key={status} value={status}>
            {status}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function PedidosPage() {
  const { data: pedidos, loading: pedidosLoading } = useCollection<Pedido>('pedidos');
  const { data: clientes, loading: clientesLoading } = useCollection<Cliente>('clientes');
  const { config, loading: configLoading } = useConfig();
  const financeiroModal = useFinanceiroModal();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pedidoToDelete, setPedidoToDelete] = useState<Pedido | null>(null);
  
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const ITEMS_PER_PAGE = 10;
  const { toast } = useToast();

  const getClienteNome = useCallback((clienteId?: string) => {
      if (!clienteId) return 'N/A';
      const cliente = clientes.find(c => c.id === clienteId);
      return cliente?.nome || 'Cliente não encontrado';
  }, [clientes]);

  const handleRowClick = (pedido: Pedido) => {
    const clienteDoPedido = clientes.find(c => c.id === pedido.clienteId);
    setSelectedPedido({ ...pedido, cliente: clienteDoPedido });
    setIsDetailsModalOpen(true);
  };
  
  const handleModalOpenChange = (open: boolean) => {
    setIsDetailsModalOpen(open);
    if (!open) {
        setSelectedPedido(null);
    }
  }

  const handleDeleteClick = (e: React.MouseEvent, pedido: Pedido) => {
    e.stopPropagation();
    if(isDetailsModalOpen) setIsDetailsModalOpen(false);
    setPedidoToDelete(pedido);
  };
  
  const confirmDelete = async () => {
    if (!pedidoToDelete) return;
    try {
      await deleteDoc(doc(db, 'pedidos', pedidoToDelete.id!));
      toast({
        title: 'Sucesso!',
        description: `O pedido "${pedidoToDelete.numeroPedido}" foi excluído.`,
        variant: 'success'
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir o pedido. Tente novamente.',
      });
    } finally {
      setPedidoToDelete(null);
    }
  }

  const handleGenerateDocument = async (tipo: string) => {
    if (!selectedPedido || !config) return;
    
    setIsGeneratingPdf(true);
    toast({ title: 'Aguarde...', description: `Gerando ${tipo}, o download começará em breve.` });

    try {
        const functionUrl = 'https://southamerica-east1-craftyflow.cloudfunctions.net/gerardocumentopdf';
        
        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                pedido: selectedPedido,
                config: config,
                tipoDocumento: tipo
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro do servidor (${response.status}): ${errorText}`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const fileName = `${tipo} ${selectedPedido.numeroPedido}.pdf`.replace(/[/\\?%*:|"<>]/g, '-');
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

    } catch (error) {
        console.error("Erro ao gerar PDF:", error);
        toast({
            variant: 'destructive',
            title: 'Falha na Geração do PDF',
            description: 'Não foi possível se conectar ao serviço de geração de documentos. Verifique o console para mais detalhes.'
        });
    } finally {
        setIsGeneratingPdf(false);
    }
  };

  const pedidosComCliente = useMemo(() => {
    if (clientesLoading) return [];
    return pedidos.map(pedido => ({
      ...pedido,
      clienteNome: getClienteNome(pedido.clienteId)
    }));
  }, [pedidos, clientes, clientesLoading, getClienteNome]);

  const filteredPedidos = useMemo(() => {
    return pedidosComCliente.filter(pedido => {
      const searchMatch = searchQuery ? 
        (pedido.clienteNome?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        pedido.numeroPedido?.toLowerCase().includes(searchQuery.toLowerCase()))
        : true;

      if (!searchMatch) return false;

      const pedidoDate = (pedido.createdAt as Timestamp)?.toDate();
      if (!pedidoDate) return true; 

      const yearMatch = selectedYear !== 'all' ? pedidoDate.getFullYear() === parseInt(selectedYear, 10) : true;
      const monthMatch = selectedMonth !== 'all' ? pedidoDate.getMonth() === parseInt(selectedMonth, 10) : true;

      return yearMatch && monthMatch;

    }).sort((a, b) => {
        const dateA = (a.createdAt as Timestamp)?.toDate() ?? new Date(0);
        const dateB = (b.createdAt as Timestamp)?.toDate() ?? new Date(0);
        return dateB.getTime() - dateA.getTime();
    });
  }, [pedidosComCliente, searchQuery, selectedYear, selectedMonth]);
  
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedYear, selectedMonth]);

  const paginatedPedidos = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredPedidos.slice(startIndex, endIndex);
  }, [filteredPedidos, currentPage]);

  const totalPages = Math.ceil(filteredPedidos.length / ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const availableYears = useMemo(() => {
    const years = new Set(
      pedidos.map(p => (p.createdAt as Timestamp)?.toDate().getFullYear()).filter(Boolean)
    );
    return Array.from(years).sort((a, b) => b - a);
  }, [pedidos]);
  
  const months = [
    { value: '0', label: 'Janeiro' },
    { value: '1', label: 'Fevereiro' },
    { value: '2', label: 'Março' },
    { value: '3', label: 'Abril' },
    { value: '4', label: 'Maio' },
    { value: '5', label: 'Junho' },
    { value: '6', label: 'Julho' },
    { value: '7', label: 'Agosto' },
    { value: '8', label: 'Setembro' },
    { value: '9', label: 'Outubro' },
    { value: '10', label: 'Novembro' },
    { value: '11', label: 'Dezembro' },
  ];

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

  const isLoading = pedidosLoading || clientesLoading || configLoading;
  
  const renderSkeleton = () => (
    <div className="space-y-4 mt-6">
      <div className="hidden md:block">
        <Skeleton className="h-12 w-full rounded-lg" />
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

  return (
    <>
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Pedidos</h2>
          <p className="text-muted-foreground">
            Gerencie seus orçamentos e pedidos.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Button asChild className="bg-[#CDEBDD] text-[#4a3e46] hover:bg-[#CDEBDD]/90 rounded-xl shadow-soft w-full sm:w-auto font-quicksand">
            <Link href="/pedidos/novo">
                <PlusCircle className="mr-2 h-4 w-4" />
                Novo Pedido
            </Link>
            </Button>
        </div>
      </div>
      
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input 
                placeholder="Buscar por Nº do pedido ou cliente..." 
                className="pl-10 rounded-xl border-[#EBD7F3] focus:border-primary" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-4">
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-full sm:w-[120px] rounded-xl">
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {availableYears.map(year => (
                    <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
               <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-full sm:w-[150px] rounded-xl">
                  <SelectValue placeholder="Mês" />
                </SelectTrigger>
                <SelectContent>
                   <SelectItem value="all">Todos</SelectItem>
                  {months.map(month => (
                    <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            renderSkeleton()
          ) : paginatedPedidos.length > 0 ? (
            <>
              {/* Tabela para Desktop */}
              <div className="hidden md:block">
                 <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nº Pedido</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedPedidos.map((pedido) => (
                      <TableRow key={pedido.id} onClick={() => handleRowClick(pedido)} className="cursor-pointer">
                        <TableCell className="font-bold">{pedido.numeroPedido || 'N/A'}</TableCell>
                        <TableCell>{pedido.clienteNome}</TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                           <StatusSelector pedidoId={pedido.id!} currentStatus={pedido.status} className="w-full sm:w-[180px] text-xs rounded-xl focus:ring-primary/50 focus:ring-2 h-9" />
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(pedido.total)}</TableCell>
                        <TableCell className="text-right">
                           <div className="flex items-center justify-end gap-2">
                            <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-background/70 dark:bg-muted/70 hover:bg-muted dark:hover:bg-muted/50" onClick={(e) => e.stopPropagation()}>
                                <Link href={`/pedidos/editar/${pedido.id}`}>
                                    <Pencil className="h-4 w-4" />
                                    <span className="sr-only">Editar</span>
                                </Link>
                            </Button>
                            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-destructive/20 text-destructive hover:bg-destructive/30" onClick={(e) => handleDeleteClick(e, pedido)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Excluir</span>
                            </Button>
                            </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Cards para Mobile */}
              <div className="md:hidden space-y-3">
                {paginatedPedidos.map((pedido) => (
                    <Card key={`card-${pedido.id}`} className="rounded-lg shadow-soft border-primary/50" onClick={() => handleRowClick(pedido)}>
                        <CardContent className="p-4 space-y-3">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="font-bold text-foreground">{pedido.clienteNome}</p>
                                    <p className="text-foreground">{pedido.numeroPedido || 'N/A'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold text-primary">{formatCurrency(pedido.total)}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                                <StatusSelector pedidoId={pedido.id!} currentStatus={pedido.status} className="w-full text-xs rounded-xl focus:ring-primary/50 focus:ring-2 h-9" />
                              </div>
                              <div className="flex items-center gap-1">
                                <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-background/70 dark:bg-muted/70 hover:bg-muted dark:hover_bg-muted/50" onClick={(e) => e.stopPropagation()}>
                                    <Link href={`/pedidos/editar/${pedido.id}`}>
                                        <Pencil className="h-4 w-4" />
                                        <span className="sr-only">Editar</span>
                                    </Link>
                                </Button>
                                <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-destructive/20 text-destructive hover:bg-destructive/30" onClick={(e) => handleDeleteClick(e, pedido)}>
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">Excluir</span>
                                </Button>
                              </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center h-24 flex items-center justify-center">
              <p>Nenhum pedido encontrado.</p>
            </div>
          )}
          {renderPagination()}
        </CardContent>
      </Card>
    </div>

    {/* Modal de Detalhes do Pedido */}
    {selectedPedido && (
        <Dialog open={isDetailsModalOpen} onOpenChange={handleModalOpenChange}>
            <DialogContent 
                className="bg-background border-primary/30 p-0 flex flex-col max-h-[90vh] w-full max-w-2xl"
            >
              <>
                <DialogHeader className="bg-highlight p-6 rounded-t-lg shadow-md shadow-[#FFB3C5] flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12 border-2 border-white dark:border-background shadow-md">
                            <AvatarFallback className="text-lg font-bold bg-primary/30 text-primary-foreground">
                                {selectedPedido.cliente?.nome?.[0]?.toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col gap-1">
                            <DialogTitle className="text-2xl text-foreground">{selectedPedido.numeroPedido}</DialogTitle>
                            <DialogDescription className="text-left">
                                {selectedPedido.cliente?.nome}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                <div className="p-6 overflow-y-auto space-y-6">
                    
                    <Card>
                        <CardHeader><CardTitle className="text-base">Detalhes do Pedido</CardTitle></CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div onClick={(e) => e.stopPropagation()}>
                                <p className="font-medium text-sm mb-2">Status do Pedido</p>
                                <StatusSelector pedidoId={selectedPedido.id!} currentStatus={selectedPedido.status} className="w-full text-xs rounded-xl focus:ring-primary/50 focus:ring-2 h-9" />
                            </div>
                            <Separator />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span><strong>Pedido:</strong> {formatDate(selectedPedido.dataPedido)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span><strong>Entrega:</strong> {formatDate(selectedPedido.dataEntrega)}</span>
                                </div>
                            </div>
                            {selectedPedido.validadeOrcamento && <div className="flex justify-between"><span>Validade:</span><span className="font-semibold">{formatDate(selectedPedido.validadeOrcamento)}</span></div>}
                            {selectedPedido.tema && <div className="flex justify-between"><span>Tema:</span><span className="font-semibold text-right">{selectedPedido.tema}</span></div>}
                            <div className="flex justify-between"><span>Tipo:</span><span className="font-semibold">{selectedPedido.isEntrega ? 'Entrega' : 'Retirada'}</span></div>
                            {selectedPedido.isEntrega && selectedPedido.localEntrega && <div className="flex justify-between items-start gap-4"><span>Endereço:</span><span className="font-semibold text-right">{selectedPedido.localEntrega}</span></div>}
                            {selectedPedido.hasQuantidadeMinima && <div className="flex justify-between"><span>Qtd. Mínima:</span><span className="font-semibold">{selectedPedido.quantidadeMinima}</span></div>}
                            {selectedPedido.dadosPersonalizar && (
                                <>
                                <Separator />
                                <div className="space-y-1 pt-2">
                                    <span>Dados para Personalização:</span>
                                    <p className="font-semibold text-muted-foreground bg-muted/50 p-2 rounded-md whitespace-pre-wrap">{selectedPedido.dadosPersonalizar}</p>
                                </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle className="text-base">Itens do Pedido</CardTitle></CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead className="text-center">Qtd.</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {selectedPedido.itens?.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{item.nome}</TableCell>
                                            <TableCell className="text-center">{item.quantidade}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.precoUnitario * item.quantidade)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="text-base">Resumo Financeiro</CardTitle></CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Subtotal:</span><span>{formatCurrency(selectedPedido.subtotal)}</span></div>
                            <div className="flex justify-between"><span>Desconto Geral:</span><span>- {formatCurrency((selectedPedido.subtotal ?? 0) * ((selectedPedido.descontoGeral ?? 0) / 100))}</span></div>
                            <div className="flex justify-between"><span>Frete:</span><span>+ {formatCurrency(selectedPedido.frete)}</span></div>
                            <Separator className="my-2"/>
                            <div className="flex justify-between font-bold text-base"><span>Total:</span><span className="text-primary">{formatCurrency(selectedPedido.total)}</span></div>
                        </CardContent>
                    </Card>
                </div>
                <DialogFooter className="flex-col sm:flex-row items-center justify-between gap-2 p-6 pt-0 bg-muted/50 rounded-b-lg">
                    <div className="flex gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" disabled={isGeneratingPdf}>
                                    {isGeneratingPdf && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Printer className="mr-2 h-4 w-4" />
                                    Gerar Documento
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                <DropdownMenuItem onClick={() => handleGenerateDocument('Orçamento')}>
                                    Orçamento
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleGenerateDocument('Ordem de Serviço')}>
                                    Ordem de Serviço
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleGenerateDocument('Proposta Comercial')}>
                                    Proposta Comercial
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button variant="outline" size="sm" onClick={() => financeiroModal.onOpen(selectedPedido)}>
                            <DollarSign className="mr-2 h-4 w-4" />
                            Financeiro
                        </Button>
                    </div>
                     <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9">
                            <Link href={`/pedidos/editar/${selectedPedido.id}`}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Editar</span>
                            </Link>
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 text-destructive hover:bg-destructive/10" onClick={(e) => handleDeleteClick(e, selectedPedido)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Excluir</span>
                        </Button>
                    </div>
                </DialogFooter>
                </>
            </DialogContent>
        </Dialog>
    )}

    <AlertDialog open={!!pedidoToDelete} onOpenChange={(open) => !open && setPedidoToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
                Esta ação não pode ser desfeita. Isso excluirá permanentemente o pedido
                <strong className="mx-1">"{pedidoToDelete?.numeroPedido}"</strong>.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPedidoToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Sim, excluir
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
