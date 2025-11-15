
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { CalendarPlus, ListTodo } from "lucide-react";
import { useItemModal } from "@/hooks/use-item-modal";
import { useToast } from "@/hooks/use-toast";


const compromissoSchema = z.object({
  titulo: z.string().min(3, "O título é obrigatório."),
  data: z.string().min(1, "A data é obrigatória."),
  hora: z.string().optional(),
  cliente: z.string().optional(),
  observacoes: z.string().optional(),
});
type CompromissoFormData = z.infer<typeof compromissoSchema>;

const tarefaSchema = z.object({
  texto: z.string().min(3, "A descrição da tarefa é obrigatória."),
  prioridade: z.enum(['baixa', 'media', 'alta']),
});
type TarefaFormData = z.infer<typeof tarefaSchema>;


export const AddItemModal = () => {
    const itemModal = useItemModal();
    const { toast } = useToast();

    const compromissoForm = useForm<CompromissoFormData>({
      resolver: zodResolver(compromissoSchema),
      defaultValues: { titulo: "", data: "", hora: "", cliente: "", observacoes: "" },
    });

    const tarefaForm = useForm<TarefaFormData>({
        resolver: zodResolver(tarefaSchema),
        defaultValues: { texto: "", prioridade: 'media' },
    });
    
    const handleAddCompromisso = (data: CompromissoFormData) => {
        // TODO: Salvar no banco de dados
        console.log('Novo Compromisso:', data);
        toast({ title: "Sucesso!", description: "Compromisso adicionado (simulado)." });
        compromissoForm.reset();
        itemModal.onClose();
    };

    const handleAddTarefa = (data: TarefaFormData) => {
        // TODO: Salvar no banco de dados
        console.log('Nova Tarefa:', data);
        toast({ title: "Sucesso!", description: "Tarefa adicionada (simulado)." });
        tarefaForm.reset();
        itemModal.onClose();
    };

    return (
        <Dialog open={itemModal.isOpen} onOpenChange={itemModal.onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Adicionar Novo Item</DialogTitle>
                    <DialogDescription>
                        Escolha se deseja adicionar um compromisso ou uma tarefa.
                    </DialogDescription>
                </DialogHeader>
                <Tabs defaultValue="compromisso" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 gap-2">
                        <TabsTrigger value="compromisso" className="data-[state=inactive]:bg-[#ffeef2] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><CalendarPlus className="mr-2 h-4 w-4" /> Compromisso</TabsTrigger>
                        <TabsTrigger value="tarefa" className="data-[state=inactive]:bg-[#ffeef2] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><ListTodo className="mr-2 h-4 w-4" /> Tarefa</TabsTrigger>
                    </TabsList>
                    <TabsContent value="compromisso">
                        <Form {...compromissoForm}>
                            <form onSubmit={compromissoForm.handleSubmit(handleAddCompromisso)} className="space-y-4 pt-4">
                                    <FormField
                                    control={compromissoForm.control}
                                    name="titulo"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Título</FormLabel>
                                        <FormControl><Input placeholder="Ex: Reunião com fornecedor" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={compromissoForm.control}
                                        name="data"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Data</FormLabel>
                                            <FormControl><Input type="date" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={compromissoForm.control}
                                        name="hora"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Hora (Opcional)</FormLabel>
                                            <FormControl><Input type="time" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </div>
                                <FormField
                                    control={compromissoForm.control}
                                    name="cliente"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Cliente (Opcional)</FormLabel>
                                        <FormControl><Input placeholder="Nome do cliente" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                                <FormField
                                    control={compromissoForm.control}
                                    name="observacoes"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Observações (Opcional)</FormLabel>
                                        <FormControl><Input placeholder="Detalhes, lembretes, etc." {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                                <DialogFooter>
                                    <Button type="submit">Salvar Compromisso</Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    </TabsContent>
                    <TabsContent value="tarefa">
                        <Form {...tarefaForm}>
                            <form onSubmit={tarefaForm.handleSubmit(handleAddTarefa)} className="space-y-4 pt-4">
                                <FormField
                                    control={tarefaForm.control}
                                    name="texto"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Descrição da Tarefa</FormLabel>
                                        <FormControl><Textarea placeholder="Ex: Comprar novos materiais" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                                <FormField
                                    control={tarefaForm.control}
                                    name="prioridade"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Prioridade</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Selecione a prioridade" />
                                            </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="baixa">Baixa</SelectItem>
                                                <SelectItem value="media">Média</SelectItem>
                                                <SelectItem value="alta">Alta</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                                    <DialogFooter>
                                    <Button type="submit">Salvar Tarefa</Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}

    