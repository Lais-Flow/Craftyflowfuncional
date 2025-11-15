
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
import { useCollection } from '@/lib/hooks';
import type { Material } from '@/types';
import { Pencil, PlusCircle, Search, Trash2, ShoppingBag, DollarSign, Boxes, AlertTriangle } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';


function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export default function MateriaisPage() {
  const { data: materiais, loading: materiaisLoading } = useCollection<Material>('materiais', 'createdAt');
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [materialToDelete, setMaterialToDelete] = useState<Material | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);


  const handleRowClick = (material: Material) => {
    setSelectedMaterial(material);
    setIsDetailsModalOpen(true);
  };

  const handleDeleteClick = (e: React.MouseEvent, material: Material) => {
    e.stopPropagation();
    setMaterialToDelete(material);
    setIsDeleteAlertOpen(true);
    if (isDetailsModalOpen) {
      setIsDetailsModalOpen(false);
    }
  };

  const confirmDelete = async () => {
    if (!materialToDelete) return;
    try {
      await deleteDoc(doc(db, 'materiais', materialToDelete.id!));
      toast({
        title: 'Sucesso!',
        description: `O material "${materialToDelete.nome}" foi excluído.`,
        variant: 'success'
      });
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir o material. Tente novamente.',
      });
    } finally {
      setIsDeleteAlertOpen(false);
      setMaterialToDelete(null);
    }
  }

  const filteredMateriais = useMemo(() => {
    if (!searchQuery) {
      return materiais;
    }
    return materiais.filter((material) =>
      material.nome.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [materiais, searchQuery]);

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

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Materiais</h1>
            <p className="text-muted-foreground">
              Gerencie seus materiais e suprimentos.
            </p>
          </div>
          <Button asChild className="bg-[#CDEBDD] text-[#4a3e46] hover:bg-[#CDEBDD]/90 rounded-xl shadow-soft w-full sm:w-auto font-quicksand">
            <Link href="/materiais/novo">
              <PlusCircle className="mr-2 h-4 w-4" /> Novo
            </Link>
          </Button>
        </div>

        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Buscar material..." 
            className="pl-10 rounded-xl border-[#EBD7F3] focus:border-primary" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {materiaisLoading ? renderSkeleton() : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block w-full">
            <Card className="shadow-soft rounded-2xl">
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead className="hidden lg:table-cell">Fornecedor</TableHead>
                        <TableHead>Estoque</TableHead>
                        <TableHead>Valor Unit.</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {filteredMateriais.map((material) => (
                        <TableRow key={material.id} onClick={() => handleRowClick(material)} className="cursor-pointer">
                        <TableCell className="font-medium">{material.nome}</TableCell>
                        <TableCell className="hidden lg:table-cell">{material.fornecedor || 'N/A'}</TableCell>
                        <TableCell>{material.estoqueAtual} {material.unidade}</TableCell>
                        <TableCell>{formatCurrency(material.valorUnitario)}</TableCell>
                        <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                            <Button asChild variant="ghost" size="icon" className="rounded-full bg-background/70 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
                                <Link href={`/materiais/editar/${material.id}`}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Editar</span>
                                </Link>
                            </Button>
                            <Button onClick={(e) => handleDeleteClick(e, material)} variant="ghost" size="icon" className="rounded-full bg-destructive/20 text-destructive hover:bg-destructive/30">
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Excluir</span>
                            </Button>
                            </div>
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            </Card>
            </div>

            {/* Mobile Card View */}
            <div className="space-y-3 md:hidden">
            {filteredMateriais.map((material) => (
                <Card key={`card-${material.id}`} className="rounded-lg shadow-soft border-primary/50" onClick={() => handleRowClick(material)}>
                <CardContent className="p-4 flex justify-between items-start">
                    <div className="flex-1 cursor-pointer space-y-1">
                      <p className="font-bold">{material.nome}</p>
                      <p className="text-sm text-muted-foreground">{formatCurrency(material.valorUnitario)} / {material.unidade}</p>
                      <p className="text-sm text-muted-foreground">Estoque: {material.estoqueAtual}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-background/70 hover:bg-muted" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/materiais/editar/${material.id}`}>
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Editar</span>
                        </Link>
                      </Button>
                      <Button onClick={(e) => handleDeleteClick(e, material)} variant="ghost" size="icon" className="rounded-full h-9 w-9 bg-destructive/20 text-destructive hover:bg-destructive/30">
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Excluir</span>
                      </Button>
                    </div>
                </CardContent>
                </Card>
            ))}
            </div>
          </>
        )}

      </div>
      
      {/* Details Modal */}
      {selectedMaterial && (
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
            <DialogContent className="sm:max-w-md bg-background border border-primary/30 p-0">
                <DialogHeader className="bg-highlight p-6 rounded-t-lg shadow-md shadow-[#FFB3C5] flex-row items-center gap-4">
                     <Avatar className="h-12 w-12 border-2 border-white dark:border-background shadow-md">
                        <AvatarFallback className="text-lg font-bold bg-primary/30 text-primary-foreground">
                            {selectedMaterial.nome?.[0]?.toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                     <div className="flex flex-col gap-1 items-start">
                        <div className="flex items-center gap-2">
                            <DialogTitle className="text-2xl text-foreground">{selectedMaterial.nome}</DialogTitle>
                            <Badge variant="outline" className={cn("text-xs py-0.5 px-1.5 border-accent text-accent-foreground")}>
                                {selectedMaterial.categoria}
                            </Badge>
                        </div>
                        <DialogDescription className="text-left">
                            Detalhes do material.
                        </DialogDescription>
                    </div>
                </DialogHeader>
                 <div className="grid gap-4 p-6">
                    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 items-center">
                       <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{selectedMaterial.fornecedor || 'Não informado'}</p>

                       <DollarSign className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{formatCurrency(selectedMaterial.valorPacote)} ({selectedMaterial.qtdNoPacote} {selectedMaterial.unidade})</p>
                       
                       <DollarSign className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{formatCurrency(selectedMaterial.valorUnitario)}</p>

                       <Boxes className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{selectedMaterial.estoqueAtual} {selectedMaterial.unidade}</p>

                       <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                       <p className="text-foreground">{selectedMaterial.estoqueMinimo} {selectedMaterial.unidade}</p>
                    </div>
                </div>
                <DialogFooter className="flex-row items-center justify-end gap-2 p-6 pt-0">
                     <Button 
                        variant="outline" 
                        size="icon" 
                        className="rounded-full shadow-soft bg-destructive/20 text-destructive hover:bg-destructive/30"
                        onClick={(e) => handleDeleteClick(e, selectedMaterial)}
                    >
                        <Trash2 />
                        <span className="sr-only">Excluir Material</span>
                    </Button>
                    <Button asChild variant="default" size="icon" className="rounded-full shadow-soft bg-primary text-primary-foreground hover:bg-primary/90">
                       <Link href={`/materiais/editar/${selectedMaterial.id}`}>
                            <Pencil />
                            <span className="sr-only">Editar Material</span>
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
                Esta ação não pode ser desfeita. Isso excluirá permanentemente o material
                <strong className="mx-1">"{materialToDelete?.nome}"</strong>
                do seu estoque.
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

    