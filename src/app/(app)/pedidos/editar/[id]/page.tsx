
'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  PlusCircle,
  Trash2,
  PackageSearch,
  Save,
  PackagePlus,
  UserSearch,
  Search,
  Plus,
  Minus,
  SlidersHorizontal,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useCollection, useDocument } from '@/lib/hooks';
import type { Cliente, Pedido, PedidoStatus, Produto, ProdutoTipo } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';

// Validação para os itens do pedido
const itemSchema = z.object({
  id: z.string().optional(),
  nome: z.string().min(1, "O nome é obrigatório."),
  descricao: z.string().optional(),
  quantidade: z.coerce.number().min(0.01, "A quantidade deve ser maior que 0."),
  precoUnitario: z.coerce.number().min(0),
  desconto: z.coerce.number().min(0).default(0),
});

// Validação para o formulário principal do pedido
const formSchema = z.object({
  numeroPedido: z.string().optional(),
  clienteId: z.string().optional(),
  dataPedido: z.date(),
  dataEntrega: z.date().optional(),
  tema: z.string().optional(),
  validadeOrcamento: z.date().optional(),
  dadosPersonalizar: z.string().optional(),
  codigoRastreio: z.string().optional(),
  isEntrega: z.boolean().default(true),
  localEntrega: z.string().optional(),
  hasQuantidadeMinima: z.boolean().default(false),
  quantidadeMinima: z.coerce.number().optional(),
  itens: z.array(itemSchema).default([]),
  descontoGeral: z.coerce.number().min(0).default(0),
  frete: z.coerce.number().min(0).default(0),
  imagens: z.array(z.string()).optional(),
  status: z.custom<PedidoStatus>().default('Aguardando Sinal'),
});

type FormData = z.infer<typeof formSchema>;

// Validação para o formulário de item manual
const manualItemSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório.'),
  descricao: z.string().optional(),
  quantidade: z.coerce.number().min(0.01, 'Inválido'),
  precoUnitario: z.coerce.number().min(0),
  desconto: z.coerce.number().min(0).default(0),
});
type ManualItemFormData = z.infer<typeof manualItemSchema>;


export default function EditarPedidoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const pedidoId = params.id as string;

  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('info');
  const [isManualMode, setIsManualMode] = useState(false);
  const [isAdvancedSearchOpen, setIsAdvancedSearchOpen] = useState(false);

  const { data: pedido, loading: pedidoLoading } = useDocument<Pedido>(`pedidos/${pedidoId}`);
  const { data: clientes, loading: clientesLoading } = useCollection<Cliente>('clientes');
  const { data: produtos, loading: produtosLoading } = useCollection<Produto>('produtos');

  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    categoria: '',
    faixaPreco: '',
    tipo: '' as ProdutoTipo | '',
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      numeroPedido: '',
      clienteId: '',
      dataPedido: new Date(),
      dataEntrega: undefined,
      tema: '',
      validadeOrcamento: undefined,
      dadosPersonalizar: '',
      codigoRastreio: '',
      isEntrega: true,
      localEntrega: '',
      hasQuantidadeMinima: false,
      quantidadeMinima: 0,
      itens: [],
      descontoGeral: 0,
      frete: 0,
      imagens: [],
      status: 'Aguardando Sinal',
    },
  });

  useEffect(() => {
    if (pedido) {
        const { dataPedido, dataEntrega, validadeOrcamento, ...rest } = pedido;
        form.reset({
            ...rest,
            dataPedido: dataPedido ? (dataPedido as any).toDate() : new Date(),
            dataEntrega: dataEntrega ? (dataEntrega as any).toDate() : undefined,
            validadeOrcamento: validadeOrcamento ? (validadeOrcamento as any).toDate() : undefined,
            // Garantir que valores potencialmente undefined sejam strings vazias
            numeroPedido: rest.numeroPedido || '',
            clienteId: rest.clienteId || '',
            tema: rest.tema || '',
            dadosPersonalizar: rest.dadosPersonalizar || '',
            codigoRastreio: rest.codigoRastreio || '',
            localEntrega: rest.localEntrega || '',
        });
    }
  }, [pedido, form]);

  const manualItemForm = useForm<ManualItemFormData>({
    resolver: zodResolver(manualItemSchema),
    defaultValues: {
      nome: '',
      descricao: '',
      quantidade: 1,
      precoUnitario: 0,
      desconto: 0,
    }
  })

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'itens',
  });
  
  const handleUpdateQuantity = (index: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    const item = fields[index];
    update(index, { ...item, quantidade: newQuantity });
  };

  const { getValues, setValue, watch: watchPedidoForm, control } = form;
  
  const selectedClienteId = watchPedidoForm('clienteId');
  const isEntrega = watchPedidoForm('isEntrega');
  const hasQuantidadeMinima = watchPedidoForm('hasQuantidadeMinima');
  
  const handleAddProductFromCatalog = (produto: Produto) => {
    if (!produto) return;

    append({
        id: produto.id,
        nome: produto.titulo,
        descricao: produto.descricao,
        quantidade: 1,
        precoUnitario: produto.precoFinal,
        desconto: 0,
    });
    setSearchQuery('');
    toast({
        title: "Produto Adicionado!",
        description: `"${produto.titulo}" foi adicionado ao pedido.`,
        variant: "success",
    });
  };

  const handleAddManualItem = () => {
    const data = manualItemForm.getValues();
    const result = manualItemSchema.safeParse(data);

    if (!result.success) {
      manualItemForm.trigger();
      return;
    }
    
     append({
      nome: data.nome,
      descricao: data.descricao,
      quantidade: data.quantidade,
      precoUnitario: data.precoUnitario,
      desconto: data.desconto,
    });
    manualItemForm.reset({
      nome: '',
      descricao: '',
      quantidade: 1,
      precoUnitario: 0,
      desconto: 0,
    });
    manualItemForm.setFocus('nome');
  }

  const totais = useMemo(() => {
    const itens = getValues('itens');
    const descontoGeral = Number(getValues('descontoGeral')) || 0;
    const frete = Number(getValues('frete')) || 0;

    const subtotal = (itens ?? []).reduce((acc, item) => {
        const itemTotal = item.quantidade * item.precoUnitario;
        const itemDesconto = itemTotal * ((item.desconto ?? 0) / 100);
        return acc + (itemTotal - itemDesconto);
    }, 0);

    const descontoGeralValor = subtotal * (descontoGeral / 100);
    const total = subtotal - descontoGeralValor + frete;

    return {
        subtotal,
        descontoGeralValor,
        total
    }
  }, [getValues, watchPedidoForm('itens'), watchPedidoForm('descontoGeral'), watchPedidoForm('frete')]);
  
  const uniqueCategories = useMemo(() => {
    const categories = new Set(produtos.map(p => p.categoria).filter(Boolean));
    return Array.from(categories);
  }, [produtos]);

  const filteredProducts = useMemo(() => {
    return produtos
      .filter(p => {
        const searchMatch = searchQuery ? p.titulo.toLowerCase().includes(searchQuery.toLowerCase()) : true;
        const categoryMatch = filters.categoria ? p.categoria === filters.categoria : true;
        const typeMatch = filters.tipo ? p.tipo === filters.tipo : true;
        const priceMatch = filters.faixaPreco ? (() => {
          const [min, max] = filters.faixaPreco.split('-').map(Number);
          if (isNaN(max)) return p.precoFinal >= min;
          return p.precoFinal >= min && p.precoFinal <= max;
        })() : true;
        
        return searchMatch && categoryMatch && typeMatch && priceMatch;
      })
      .slice(0, 4);
  }, [searchQuery, produtos, filters]);

  
   useEffect(() => {
    const cliente = clientes.find(c => c.id === selectedClienteId);
    if (isEntrega) {
      setValue('localEntrega', cliente?.endereco || '');
    }
  }, [selectedClienteId, isEntrega, setValue, clientes]);


  async function onSubmit(values: FormData) {
    setSaving(true);
    try {
      const pedidoRef = doc(db, 'pedidos', pedidoId);
      const dataToSave: { [key: string]: any } = { ...values };
  
      Object.keys(dataToSave).forEach(key => {
        if (dataToSave[key] === undefined) {
          delete dataToSave[key];
        }
      });
      
      await updateDoc(pedidoRef, {
        ...dataToSave,
        subtotal: totais.subtotal,
        total: totais.total,
        updatedAt: serverTimestamp(),
      });

      toast({
        variant: 'success',
        title: 'Sucesso!',
        description: 'O pedido foi atualizado.',
      });
      router.push('/pedidos');
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description:
          'Não foi possível atualizar o pedido. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  const selectedCliente = clientes.find(c => c.id === selectedClienteId);

  if (pedidoLoading || clientesLoading || produtosLoading) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-6 w-2/3" />
            <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-40 w-full" /></CardContent></Card>
        </div>
    )
  }

  if (!pedido) {
    return <p>Pedido não encontrado.</p>;
  }

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Editar Pedido</h2>
              <p className="text-muted-foreground">
                Altere os detalhes do pedido.
              </p>
            </div>
            <div className="flex items-center gap-2">
               <Button type="submit" disabled={saving} variant="outline" size="icon" className="rounded-full border-[#CDEBDD] text-[#CDEBDD] hover:bg-[#CDEBDD]/20 hover:text-[#4a3e46]">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4"/>}
                <span className="sr-only">Salvar</span>
              </Button>
              <Button
                asChild
                type="button"
                variant="outline"
                size="icon"
                className="rounded-full border-[#CDEBDD] text-[#CDEBDD] hover:bg-[#CDEBDD]/20 hover:text-[#4a3e46]"
              >
                <Link href="/pedidos">
                  <ArrowLeft />
                  <span className="sr-only">Voltar</span>
                </Link>
              </Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList 
                className="grid w-full grid-cols-1 md:grid-cols-3 h-auto bg-transparent p-0 gap-2"
            >
              <TabsTrigger value="info" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B]">Informações Básicas</TabsTrigger>
              <TabsTrigger value="produtos" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B]">Produtos e Serviços</TabsTrigger>
              <TabsTrigger value="financeiro" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-lightpink-800 data-[state=inactive]:text-[#7E776B]">Financeiro e Finalização</TabsTrigger>
            </TabsList>
            
            <Card className="mt-4 rounded-t-none">
              <CardContent className="p-6">
                <TabsContent value="info" className="space-y-6">
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={control}
                        name="numeroPedido"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Número do Pedido</FormLabel>
                            <FormControl>
                              <Input {...field} disabled className="font-semibold" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                       <FormItem>
                        <FormLabel>Data do Pedido</FormLabel>
                         <FormField
                          control={control}
                          name="dataPedido"
                          render={({ field }) => (
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    type="button"
                                    variant={"outline"}
                                    className={cn("w-full pl-3 font-normal", !field.value && "text-muted-foreground")}
                                  >
                                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus locale={ptBR} />
                              </PopoverContent>
                            </Popover>
                          )}
                        />
                        <FormMessage />
                      </FormItem>
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        <FormField
                          control={control}
                          name="clienteId"
                          render={({ field }) => (
                              <FormItem>
                                  <FormLabel>Cliente</FormLabel>
                                   <Select onValueChange={field.onChange} value={field.value}>
                                      <FormControl>
                                          <SelectTrigger disabled={clientesLoading}>
                                              <SelectValue placeholder="Selecione um cliente" />
                                          </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                          {clientes.map(cliente => (
                                              <SelectItem key={cliente.id} value={cliente.id!}>{cliente.nome}</SelectItem>
                                          ))}
                                      </SelectContent>
                                  </Select>
                                  <FormMessage />
                              </FormItem>
                          )}
                        />
                    </div>
                    
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={control}
                        name="dataEntrega"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Data da Entrega</FormLabel>
                             <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    type="button"
                                    variant={"outline"}
                                    className={cn("w-full pl-3 font-normal", !field.value && "text-muted-foreground")}
                                  >
                                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} locale={ptBR} />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={control}
                        name="validadeOrcamento"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Validade do Orçamento</FormLabel>
                             <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    type="button"
                                    variant={"outline"}
                                    className={cn("w-full pl-3 font-normal", !field.value && "text-muted-foreground")}
                                  >
                                    {field.value ? format(field.value, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione uma data</span>}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={field.value} onSelect={field.onChange} locale={ptBR} />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                      <FormField control={control} name="tema" render={({ field }) => (<FormItem><FormLabel>Tema</FormLabel><FormControl><Input placeholder="Ex: Safari, Princesa, etc." {...field} /></FormControl><FormMessage /></FormItem>)} />
                    </div>
                    
                    <FormField control={control} name="dadosPersonalizar" render={({ field }) => (<FormItem><FormLabel>Dados a Personalizar</FormLabel><FormControl><Textarea placeholder="Nomes, datas, cores ou outras informações importantes para a personalização..." {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={control} name="codigoRastreio" render={({ field }) => (<FormItem><FormLabel>Código de Rastreio</FormLabel><FormControl><Input placeholder="Insira o código de rastreio aqui" {...field} /></FormControl><FormMessage /></FormItem>)} />

                    <Separator />

                    <div className="space-y-4">
                       <FormField
                          control={control}
                          name="isEntrega"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">Entrega / Retirada</FormLabel>
                                <FormDescription>
                                  Ative para gerenciar uma entrega, desative para retirada no local.
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        {isEntrega && (
                           <FormField control={control} name="localEntrega" render={({ field }) => (<FormItem><FormLabel>Local de Entrega</FormLabel><FormControl><Input placeholder="Endereço de entrega" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        )}
                    </div>
                     <div className="space-y-4">
                       <FormField
                          control={control}
                          name="hasQuantidadeMinima"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">Exigir Quantidade Mínima</FormLabel>
                                 <FormDescription>
                                  Ative se o pedido exige uma quantidade mínima de itens.
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        {hasQuantidadeMinima && (
                           <FormField control={control} name="quantidadeMinima" render={({ field }) => (<FormItem><FormLabel>Quantidade Mínima</FormLabel><FormControl><Input type="number" placeholder="Ex: 10" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="produtos">
                    <div className="space-y-4">
                        <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                <Input 
                                    type="search"
                                    placeholder="Buscar produto precificado..." 
                                    className="pl-10" 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <Collapsible open={isAdvancedSearchOpen} onOpenChange={setIsAdvancedSearchOpen}>
                                    <CollapsibleTrigger asChild>
                                        <Button type="button" variant="outline" size="sm" className="h-9 text-sm bg-highlight text-foreground hover:bg-highlight/80 border-primary/20">
                                            <SlidersHorizontal className="mr-2 h-4 w-4" />
                                            Busca Avançada
                                        </Button>
                                    </CollapsibleTrigger>
                                    <CollapsibleContent className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 animate-in fade-in-0 zoom-in-95">
                                         <Select value={filters.categoria} onValueChange={(v) => setFilters(f => ({...f, categoria: v === 'all' ? '' : v}))}>
                                            <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Todas</SelectItem>
                                                {uniqueCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <Select value={filters.faixaPreco} onValueChange={(v) => setFilters(f => ({...f, faixaPreco: v === 'all' ? '' : v}))}>
                                            <SelectTrigger><SelectValue placeholder="Faixa de Preço" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Qualquer</SelectItem>
                                                <SelectItem value="0-50">R$0 - R$50</SelectItem>
                                                <SelectItem value="51-100">R$51 - R$100</SelectItem>
                                                <SelectItem value="101-200">R$101 - R$200</SelectItem>
                                                <SelectItem value="201-999999">Acima de R$200</SelectItem>
                                            </SelectContent>
                                        </Select>
                                         <Select value={filters.tipo} onValueChange={(v) => setFilters(f => ({...f, tipo: v === 'all' ? '' : v as ProdutoTipo | ''}))}>
                                            <SelectTrigger><SelectValue placeholder="Tipo de Produto" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Todos</SelectItem>
                                                <SelectItem value="artesanato_grafica">Artesanato/Gráfica</SelectItem>
                                                <SelectItem value="confeitaria">Confeitaria</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </CollapsibleContent>
                                </Collapsible>
                                <div className="flex items-center space-x-2">
                                    <Switch id="manual-mode" checked={isManualMode} onCheckedChange={setIsManualMode} />
                                    <Label htmlFor="manual-mode">Modo Manual</Label>
                                </div>
                            </div>
                        </div>

                        {filteredProducts.length > 0 && !isManualMode && (
                            <div className="mt-4 space-y-2">
                                <h4 className="text-sm font-semibold text-muted-foreground px-1">Mini Cards</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {filteredProducts.map((product) => (
                                        <div 
                                            key={product.id}
                                            className="flex items-center justify-between gap-4 p-3 border rounded-lg hover:bg-muted cursor-pointer shadow-soft hover:shadow-md transition-shadow"
                                            onClick={() => handleAddProductFromCatalog(product)}
                                        >
                                            <div className="flex flex-col flex-1 min-w-0">
                                                <p className="font-semibold truncate">{product.titulo}</p>
                                                <p className="text-sm text-primary">{formatCurrency(product.precoFinal)}</p>
                                            </div>
                                            <Button type="button" size="icon" variant="ghost" className="shrink-0">
                                                <Plus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                  
                    {isManualMode && (
                        <div className="mt-4 p-4 border rounded-lg bg-muted/50 space-y-4">
                        <h4 className="font-semibold text-foreground">Adicionar Item Manual</h4>
                        <Form {...manualItemForm}>
                            <div className='space-y-4'>
                                <FormField
                                    control={manualItemForm.control}
                                    name="nome"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="sr-only">Nome</FormLabel>
                                            <FormControl><Input placeholder="Nome do item" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={manualItemForm.control}
                                    name="descricao"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="sr-only">Descrição</FormLabel>
                                            <FormControl><Textarea placeholder="Descrição do item (opcional)" {...field} rows={2} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid grid-cols-2 md:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
                                <FormField
                                    control={manualItemForm.control}
                                    name="quantidade"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Qtd.</FormLabel>
                                            <FormControl><Input type="number" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={manualItemForm.control}
                                    name="precoUnitario"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Preço Unit.</FormLabel>
                                            <FormControl><Input type="number" {...field} step="0.01" /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={manualItemForm.control}
                                    name="desconto"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Desc. (%)</FormLabel>
                                            <FormControl><Input type="number" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="button" size="icon" onClick={handleAddManualItem}>
                                    <Plus className="h-4 w-4"/>
                                </Button>
                                </div>
                            </div>
                        </Form>
                        </div>
                    )}
                    
                    <Separator className="my-6" />

                    <Card>
                        <CardHeader>
                            <CardTitle>Itens do Pedido</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                           {fields.map((item, index) => {
                                const total = (item.quantidade * item.precoUnitario) * (1 - (item.desconto ?? 0) / 100);
                                return (
                                    <div key={item.id || index} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-x-4 gap-y-2 p-3 border rounded-lg bg-background/50">
                                        <div className="flex-1 min-w-0 space-y-1 mb-2 sm:mb-0">
                                            <p className="font-semibold truncate">{item.nome}</p>
                                            {item.descricao && <p className="text-sm text-muted-foreground truncate">{item.descricao}</p>}
                                        </div>

                                        <div className="flex items-center gap-2 flex-wrap justify-end w-full sm:w-auto sm:flex-shrink-0">
                                            <div className="flex items-center gap-1">
                                                <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(index, item.quantidade - 1)} disabled={item.quantidade <= 1}>
                                                    <Minus className="h-4 w-4" />
                                                </Button>
                                                <span className="font-bold text-center w-8">{item.quantidade}</span>
                                                <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateQuantity(index, item.quantidade + 1)}>
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            </div>
                                            <p className="font-semibold w-24 text-right">{formatCurrency(total)}</p>
                                            <Button type="button" variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => remove(index)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                            {fields.length === 0 && (
                                <div className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                                    <PackageSearch className="mx-auto h-8 w-8 mb-2" />
                                    <p>Nenhum item adicionado ainda.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="financeiro">
                    <Card>
                      <CardHeader>
                          <CardTitle>Financeiro</CardTitle>
                          <CardDescription>Gerencie os custos e status do pedido.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <FormField
                                  control={control}
                                  name="descontoGeral"
                                  render={({ field }) => (
                                  <FormItem>
                                      <FormLabel>Desconto Geral (%)</FormLabel>
                                      <FormControl><Input type="number" placeholder="0" {...field} /></FormControl>
                                      <FormMessage />
                                  </FormItem>
                                  )}
                              />
                              <FormField
                                  control={control}
                                  name="frete"
                                  render={({ field }) => (
                                  <FormItem>
                                      <FormLabel>Frete (R$)</FormLabel>
                                      <FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl>
                                      <FormMessage />
                                  </FormItem>
                                  )}
                              />
                          </div>
                           <FormField
                              control={control}
                              name="status"
                              render={({ field }) => (
                              <FormItem>
                                  <FormLabel>Status do Pedido</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                      <SelectTrigger>
                                      <SelectValue placeholder="Selecione o status" />
                                      </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                      <SelectItem value="Orçamento aguardando aprovação">Orçamento aguardando aprovação</SelectItem>
                                      <SelectItem value="Aguardando Sinal">Aguardando Sinal</SelectItem>
                                      <SelectItem value="Aprovado">Aprovado</SelectItem>
                                      <SelectItem value="Em produção">Em produção</SelectItem>
                                      <SelectItem value="Aguardando retirada">Aguardando retirada</SelectItem>
                                      <SelectItem value="Enviado">Enviado</SelectItem>
                                      <SelectItem value="Concluído">Concluído</SelectItem>
                                      <SelectItem value="Cancelado">Cancelado</SelectItem>
                                  </SelectContent>
                                  </Select>
                                  <FormMessage />
                              </FormItem>
                              )}
                          />
                      </CardContent>
                      <CardFooter className="bg-muted/50 p-6 rounded-b-lg flex flex-col gap-2 text-right items-end">
                          <div className="flex justify-between w-full text-sm">
                              <span className="text-muted-foreground">Subtotal:</span>
                              <span>{formatCurrency(totais.subtotal)}</span>
                          </div>
                           <div className="flex justify-between w-full text-sm">
                              <span className="text-muted-foreground">Desconto:</span>
                              <span>- {formatCurrency(totais.descontoGeralValor)}</span>
                          </div>
                           <div className="flex justify-between w-full text-sm">
                              <span className="text-muted-foreground">Frete:</span>
                              <span>+ {formatCurrency(Number(getValues('frete')) || 0)}</span>
                          </div>
                          <Separator className="my-2" />
                          <div className="flex justify-between w-full text-lg font-bold">
                              <span className="text-foreground">Total:</span>
                              <span className="text-primary">{formatCurrency(totais.total)}</span>
                          </div>
                      </CardFooter>
                    </Card>
                </TabsContent>
              </CardContent>
            </Card>
          </Tabs>
        </form>
      </Form>
    </>
  );
}
