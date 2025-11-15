
'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2, PlusCircle, Save, Trash2, PackagePlus, Clock, Percent, Users, Target, ChevronLeft, ChevronRight, Image as ImageIcon, Upload, Box, Star } from 'lucide-react';
import { useState, useEffect, useMemo, ChangeEvent } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useCollection, useConfig, useDocument } from '@/lib/hooks';
import type { Material, Produto, ProdutoTipo } from '@/types';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { VALOR_MINUTO_BASE_DEFAULT } from '@/lib/custos';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

const itemMaterialSchema = z.object({
  materialId: z.string().min(1, "Selecione um material."),
  nome: z.string(),
  unidade: z.string(),
  quantidade: z.coerce.number().min(0.01, "Quantidade deve ser maior que 0."),
  valorUnitarioNoMomento: z.coerce.number(),
});

const formSchema = z.object({
  titulo: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  categoria: z.string().optional(),
  descricao: z.string().optional(),
  publicado: z.boolean().default(false),
  imagens: z.array(z.string()).default([]),
  
  isConfeitaria: z.boolean().default(false),
  
  // Artesanato/Gráfica
  tempoProducaoMinutos: z.coerce.number().optional(),

  // Confeitaria
  rendimentoReceita: z.coerce.number().optional(),

  // Comum
  itensMateriais: z.array(itemMaterialSchema),
  itensEmbalagens: z.array(itemMaterialSchema).optional(),
  margemLucroPorcento: z.coerce.number().min(0, "A margem deve ser positiva."),
  perdasPorcento: z.coerce.number().min(0).default(0),
  taxaCartaoPorcento: z.coerce.number().min(0).default(0),
  comissaoPorcento: z.coerce.number().min(0).default(0),
  precoVendaFinal: z.coerce.number().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function EditarProdutoPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const produtoId = params.id as string;
  
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  
  const { data: produto, loading: produtoLoading } = useDocument<Produto>(`produtos/${produtoId}`);
  const { config, loading: configLoading } = useConfig();
  const { data: materiais, loading: materiaisLoading } = useCollection<Material>('materiais');

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      titulo: '',
      categoria: '',
      descricao: '',
      publicado: false,
      imagens: [],
      isConfeitaria: false,
      tempoProducaoMinutos: 0,
      rendimentoReceita: 1,
      itensMateriais: [],
      itensEmbalagens: [],
      margemLucroPorcento: 100,
      perdasPorcento: 0,
      taxaCartaoPorcento: 0,
      comissaoPorcento: 0,
      precoVendaFinal: undefined,
    },
  });

  useEffect(() => {
    if (produto) {
      form.reset({
        ...produto,
        categoria: produto.categoria ?? '',
        descricao: produto.descricao ?? '',
        imagens: produto.imagens ?? [],
        tempoProducaoMinutos: produto.tempoProducaoMinutos ?? 0,
        rendimentoReceita: produto.rendimentoReceita ?? 1,
        itensEmbalagens: produto.itensEmbalagens ?? [],
        precoVendaFinal: produto.precoVendaFinal ?? undefined,
      });
    }
  }, [produto, form]);

  const { fields: materialFields, append: appendMaterial, remove: removeMaterial } = useFieldArray({
    control: form.control,
    name: "itensMateriais"
  });
  const { fields: embalagemFields, append: appendEmbalagem, remove: removeEmbalagem } = useFieldArray({
    control: form.control,
    name: "itensEmbalagens"
  });

  const isConfeitaria = form.watch('isConfeitaria');
  const watchedImages = form.watch('imagens');
  const watchedFormValues = form.watch();

  const handleAddMaterial = () => {
    appendMaterial({ materialId: '', nome: '', unidade: '', quantidade: 1, valorUnitarioNoMomento: 0 });
  };
  const handleAddEmbalagem = () => {
    appendEmbalagem({ materialId: '', nome: '', unidade: '', quantidade: 1, valorUnitarioNoMomento: 0 });
  };

  const handleMaterialChange = (materialId: string, index: number, type: 'materiais' | 'embalagens') => {
    const material = materiais.find(m => m.id === materialId);
    if (material) {
      if (type === 'materiais') {
        form.setValue(`itensMateriais.${index}.nome`, material.nome);
        form.setValue(`itensMateriais.${index}.unidade`, material.unidade);
        form.setValue(`itensMateriais.${index}.valorUnitarioNoMomento`, material.valorUnitario);
      } else {
        form.setValue(`itensEmbalagens.${index}.nome`, material.nome);
        form.setValue(`itensEmbalagens.${index}.unidade`, material.unidade);
        form.setValue(`itensEmbalagens.${index}.valorUnitarioNoMomento`, material.valorUnitario);
      }
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = document.createElement('img');
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800;
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scaleSize;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
            
            const currentImages = [...form.getValues('imagens')];
            currentImages[index] = dataUrl;
            form.setValue('imagens', currentImages);
        };
        img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (indexToRemove: number) => {
      const currentImages = [...form.getValues('imagens')];
      currentImages[indexToRemove] = ''; // Ou `null` ou `undefined`, dependendo de como você quer tratar
      form.setValue('imagens', currentImages.filter(Boolean)); // Remove os vazios para manter a lista limpa
  };
  
  const calculatedPrices = useMemo(() => {
    const { itensMateriais, itensEmbalagens, tempoProducaoMinutos, rendimentoReceita, margemLucroPorcento, isConfeitaria, perdasPorcento, taxaCartaoPorcento, comissaoPorcento } = watchedFormValues;
    const valorMinutoBase = config?.valorMinutoBase ?? VALOR_MINUTO_BASE_DEFAULT;

    const custoTotalMateriais = (itensMateriais ?? []).reduce((acc, item) => {
        return acc + (item.valorUnitarioNoMomento * item.quantidade);
    }, 0);

    const custoTotalEmbalagens = (itensEmbalagens ?? []).reduce((acc, item) => {
        return acc + (item.valorUnitarioNoMomento * item.quantidade);
    }, 0);

    let custoMaoDeObra = (tempoProducaoMinutos ?? 0) * valorMinutoBase;
    
    let custoBaseProducao = custoTotalMateriais + custoMaoDeObra + custoTotalEmbalagens;
    
    const valorPerdas = custoBaseProducao * ((perdasPorcento ?? 0) / 100);
    const custoComPerdas = custoBaseProducao + valorPerdas;

    let custoFinalProducao = custoComPerdas;

    if(isConfeitaria && (rendimentoReceita ?? 1) > 0) {
        custoFinalProducao = custoComPerdas / (rendimentoReceita ?? 1);
    }
    
    const valorLucro = custoFinalProducao * ((margemLucroPorcento ?? 0) / 100);
    const precoBaseVenda = custoFinalProducao + valorLucro;
    
    const valorTaxas = precoBaseVenda * ((taxaCartaoPorcento ?? 0) / 100);
    const valorComissao = precoBaseVenda * ((comissaoPorcento ?? 0) / 100);

    const precoSugerido = precoBaseVenda + valorTaxas + valorComissao;
    
    return {
        custoTotalMateriais,
        custoMaoDeObra,
        custoTotalEmbalagens,
        custoTotalProducao: custoFinalProducao,
        precoSugerido,
    }

  }, [watchedFormValues, config]);


  async function onSubmit(values: FormData) {
    setSaving(true);
    try {
      const tipo: ProdutoTipo = values.isConfeitaria ? 'confeitaria' : 'artesanato_grafica';
      const produtoRef = doc(db, 'produtos', produtoId);
      const precoFinal = values.precoVendaFinal && values.precoVendaFinal > 0 ? values.precoVendaFinal : calculatedPrices.precoSugerido;
      
      await updateDoc(produtoRef, {
        ...values,
        imagens: values.imagens.filter(Boolean), // Garante que apenas imagens válidas sejam salvas
        tipo,
        custoTotalMateriais: calculatedPrices.custoTotalMateriais,
        custoTotalProducao: calculatedPrices.custoTotalProducao,
        precoSugerido: calculatedPrices.precoSugerido,
        precoFinal: precoFinal,
        updatedAt: serverTimestamp(),
      });
      toast({
        variant: 'success',
        title: 'Produto Atualizado!',
        description: `O produto "${values.titulo}" foi atualizado com sucesso.`,
      });
      router.push('/produtos');
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar o produto. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }
  
  const handleNextStep = async () => {
    let fieldsToValidate: (keyof FormData)[] = [];
    if (step === 1) {
        fieldsToValidate = ['titulo'];
    } else if (step === 2) {
        fieldsToValidate = ['itensMateriais'];
        if (isConfeitaria) {
            fieldsToValidate.push('rendimentoReceita');
        } else {
            fieldsToValidate.push('tempoProducaoMinutos');
        }
    }
    
    const isValid = await form.trigger(fieldsToValidate);
    
    if (isValid) {
        setStep(prev => Math.min(prev + 1, 3));
    }
  };

  const handlePrevStep = () => setStep(prev => Math.max(prev - 1, 1));
  
  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  if (produtoLoading || configLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-6 w-2/3" />
        <Card>
            <CardHeader>
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-40 w-full" />
            </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Editar Produto</h2>
          <p className="text-muted-foreground">
            Altere os dados do produto.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="icon" className="rounded-full border-[#CDEBDD] text-[#CDEBDD] hover:bg-[#CDEBDD]/20 hover:text-[#4a3e46]">
              <Link href="/produtos">
                <ArrowLeft />
                <span className="sr-only">Voltar</span>
              </Link>
            </Button>
        </div>
      </div>
      
      <Card>
        <CardHeader>
            <Progress value={(step / 3) * 100} className="mb-4" />
            <CardTitle>Passo {step} de 3</CardTitle>
            <CardDescription>
                {step === 1 && "Primeiro, vamos definir os detalhes básicos do seu produto."}
                {step === 2 && "Agora, liste os materiais ou ingredientes e defina os custos de produção."}
                {step === 3 && "Para finalizar, defina sua margem de lucro e visibilidade do produto."}
            </CardDescription>
        </CardHeader>
        <Form {...form}>
            <form onSubmit={(e) => e.preventDefault()}>
                <CardContent className="space-y-6">
                    {step === 1 && (
                        <div className="space-y-4 animate-in fade-in-0">
                            <FormField
                                control={form.control}
                                name="isConfeitaria"
                                render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base">Precificação de Confeitaria</FormLabel>
                                        <FormDescription>
                                            Ative para usar a lógica de cálculo por rendimento de receita. <br/> Mantenha desativado para Artesanato/Gráfica (cálculo por tempo).
                                        </FormDescription>
                                    </div>
                                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                </FormItem>
                                )}
                            />
                            <FormItem>
                                <FormLabel>Fotos do Produto</FormLabel>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {Array.from({ length: 4 }).map((_, index) => {
                                        const imgSrc = watchedImages[index];
                                        return (
                                            <div key={index} className="relative aspect-square rounded-lg border-2 border-dashed flex items-center justify-center bg-muted/50">
                                                {imgSrc ? (
                                                    <>
                                                        <Image src={imgSrc} alt={`Preview ${index + 1}`} fill className="object-cover rounded-md"/>
                                                        {index === 0 && <Badge className="absolute top-1 left-1" variant="default"><Star className="h-3 w-3 mr-1"/>Principal</Badge>}
                                                        <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => removeImage(index)}><Trash2 className="h-3 w-3"/></Button>
                                                    </>
                                                ) : (
                                                    <div className="text-center text-muted-foreground">
                                                        <Upload className="mx-auto h-8 w-8" />
                                                        <p className="text-xs mt-1">
                                                            {index === 0 ? 'Foto Principal' : `Foto ${index + 1}`}
                                                        </p>
                                                    </div>
                                                )}
                                                <Input 
                                                    type="file" 
                                                    className="absolute w-full h-full opacity-0 cursor-pointer"
                                                    accept="image/png, image/jpeg, image/webp"
                                                    onChange={(e) => handleImageChange(e, index)}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </FormItem>
                            <FormField control={form.control} name="titulo" render={({ field }) => (<FormItem><FormLabel>Nome do Produto</FormLabel><FormControl><Input placeholder="Ex: Kit de Laços, Bolo de Cenoura" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="categoria" render={({ field }) => (<FormItem><FormLabel>Categoria</FormLabel><FormControl><Input placeholder="Ex: Laços, Papelaria, Bolo de Festa" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="descricao" render={({ field }) => (<FormItem><FormLabel>Descrição</FormLabel><FormControl><Textarea placeholder="Descreva os detalhes do produto, tamanho, etc." {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>
                    )}
                    
                    {step === 2 && (
                        <div className="space-y-6 animate-in fade-in-0">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <PackagePlus />
                                        {isConfeitaria ? 'Ingredientes da Receita' : 'Materiais Utilizados'}
                                    </CardTitle>
                                    <CardDescription>
                                        Liste todos os {isConfeitaria ? 'ingredientes' : 'materiais'} e as quantidades usadas para produzir este item.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {materialFields.map((item, index) => (
                                        <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-2 items-end p-2 border rounded-md relative">
                                            <FormField
                                                control={form.control}
                                                name={`itensMateriais.${index}.materialId`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Material</FormLabel>
                                                    <Select onValueChange={(value) => { field.onChange(value); handleMaterialChange(value, index, 'materiais'); }} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {materiaisLoading && <SelectItem value="loading" disabled>Carregando...</SelectItem>}
                                                        {materiais.map(m => <SelectItem key={m.id} value={m.id!}>{m.nome}</SelectItem>)}
                                                    </SelectContent>
                                                    </Select>
                                                </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name={`itensMateriais.${index}.quantidade`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Qtd.</FormLabel>
                                                    <FormControl><Input type="number" className="w-24" {...field} /></FormControl>
                                                </FormItem>
                                                )}
                                            />
                                            <FormItem>
                                                <FormLabel>Unid.</FormLabel>
                                                <Input disabled readOnly value={form.watch(`itensMateriais.${index}.unidade`)} className="w-24 bg-muted" />
                                            </FormItem>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => removeMaterial(index)} className="text-destructive hover:bg-destructive/10">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                    <Button type="button" variant="outline" onClick={handleAddMaterial}>
                                        <PlusCircle className="mr-2 h-4 w-4"/>
                                        Adicionar {isConfeitaria ? 'Ingrediente' : 'Material'}
                                    </Button>
                                </CardContent>
                            </Card>

                            {isConfeitaria && (
                                <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Box /> Embalagens</CardTitle>
                                    <CardDescription>Liste as embalagens usadas para uma unidade do produto final.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {embalagemFields.map((item, index) => (
                                        <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-2 items-end p-2 border rounded-md relative">
                                            <FormField
                                                control={form.control}
                                                name={`itensEmbalagens.${index}.materialId`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Embalagem</FormLabel>
                                                    <Select onValueChange={(value) => { field.onChange(value); handleMaterialChange(value, index, 'embalagens'); }} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {materiaisLoading && <SelectItem value="loading" disabled>Carregando...</SelectItem>}
                                                        {materiais.map(m => <SelectItem key={m.id} value={m.id!}>{m.nome}</SelectItem>)}
                                                    </SelectContent>
                                                    </Select>
                                                </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name={`itensEmbalagens.${index}.quantidade`}
                                                render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Qtd.</FormLabel>
                                                    <FormControl><Input type="number" className="w-24" {...field} /></FormControl>
                                                </FormItem>
                                                )}
                                            />
                                            <FormItem>
                                                <FormLabel>Unid.</FormLabel>
                                                <Input disabled readOnly value={form.watch(`itensEmbalagens.${index}.unidade`)} className="w-24 bg-muted" />
                                            </FormItem>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => removeEmbalagem(index)} className="text-destructive hover:bg-destructive/10">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                    <Button type="button" variant="outline" onClick={handleAddEmbalagem}>
                                        <PlusCircle className="mr-2 h-4 w-4"/>
                                        Adicionar Embalagem
                                    </Button>
                                </CardContent>
                            </Card>
                            )}

                            <Card>
                                <CardHeader><CardTitle className="flex items-center gap-2"><Clock />Tempo de Produção</CardTitle></CardHeader>
                                <CardContent>
                                    <FormField
                                        control={form.control}
                                        name="tempoProducaoMinutos"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Tempo total (em minutos)</FormLabel>
                                            <FormControl><Input type="number" placeholder="Ex: 60" {...field} /></FormControl>
                                            <FormDescription>
                                                {isConfeitaria ? "Tempo para preparar a receita inteira." : "Tempo para produzir UMA unidade do produto."}
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>
                            
                            {isConfeitaria && (
                                <Card>
                                    <CardHeader><CardTitle className="flex items-center gap-2"><Users />Rendimento da Receita</CardTitle></CardHeader>
                                    <CardContent>
                                        <FormField
                                            control={form.control}
                                            name="rendimentoReceita"
                                            render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Rendimento (em unidades)</FormLabel>
                                                <FormControl><Input type="number" placeholder="Ex: 10" {...field} /></FormControl>
                                                <FormDescription>Quantas unidades a receita completa produz?</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                            )}
                                        />
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}
                    
                    {step === 3 && (
                        <div className="space-y-6 animate-in fade-in-0">
                            <Card>
                                <CardHeader><CardTitle className="flex items-center gap-2"><Percent />Margem de Lucro</CardTitle></CardHeader>
                                <CardContent>
                                    <FormField
                                        control={form.control}
                                        name="margemLucroPorcento"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Margem de Lucro (%)</FormLabel>
                                            <FormControl><Input type="number" placeholder="Ex: 100" {...field} /></FormControl>
                                            <FormDescription>Sua margem sobre o custo total de produção.</FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>
                            
                            <Card>
                                <CardHeader>
                                    <CardTitle>Custos Adicionais e Taxas</CardTitle>
                                    <CardDescription>Adicione percentuais para perdas, taxas de pagamento e comissões.</CardDescription>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="perdasPorcento"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Perdas (%)</FormLabel>
                                            <FormControl><Input type="number" placeholder="Ex: 5" {...field} /></FormControl>
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="taxaCartaoPorcento"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Taxa de Cartão (%)</FormLabel>
                                            <FormControl><Input type="number" placeholder="Ex: 4.99" {...field} /></FormControl>
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="comissaoPorcento"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Comissão (%)</FormLabel>
                                            <FormControl><Input type="number" placeholder="Ex: 15" {...field} /></FormControl>
                                        </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>

                            <FormField control={form.control} name="publicado" render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                    <FormLabel className="text-base">Publicar no Catálogo</FormLabel>
                                    <FormDescription>
                                    Disponibiliza este produto no seu catálogo público online.
                                    </FormDescription>
                                </div>
                                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                                </FormItem>
                            )} />
                            <Card className="bg-muted/50 border-dashed">
                                <CardHeader><CardTitle>Prévia do Preço {isConfeitaria && "(por unidade)"}</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex justify-between text-sm"><span>Custo de Materiais:</span><span className="font-medium">{formatCurrency(calculatedPrices.custoTotalMateriais)}</span></div>
                                    <div className="flex justify-between text-sm"><span>Custo de Embalagens:</span><span className="font-medium">{formatCurrency(calculatedPrices.custoTotalEmbalagens)}</span></div>
                                    <div className="flex justify-between text-sm"><span>Custo de M.O.:</span><span className="font-medium">{formatCurrency(calculatedPrices.custoMaoDeObra)}</span></div>
                                    <Separator className="my-2"/>
                                    <div className="flex justify-between font-semibold"><span>Custo de Produção:</span><span>{formatCurrency(calculatedPrices.custoTotalProducao)}</span></div>
                                    <div className="flex justify-between font-semibold text-primary"><span>Preço Sugerido:</span><span>{formatCurrency(calculatedPrices.precoSugerido)}</span></div>
                                
                                    <Separator className="my-2 border-dashed"/>

                                    <FormField
                                        control={form.control}
                                        name="precoVendaFinal"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-semibold text-foreground">Preço Final de Venda (Editável)</FormLabel>
                                                <FormControl>
                                                    <Input 
                                                        type="number" 
                                                        step="0.01"
                                                        placeholder={formatCurrency(calculatedPrices.precoSugerido)} 
                                                        {...field}
                                                        onChange={e => field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
                                                        value={field.value ?? ''}
                                                    />
                                                </FormControl>
                                                <FormDescription>Deixe em branco para usar o preço sugerido.</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </CardContent>
            </form>
        </Form>
        <CardFooter className="flex justify-between">
            <Button type="button" variant="outline" onClick={handlePrevStep} disabled={step === 1}>
                <ChevronLeft className="mr-2 h-4 w-4" /> Anterior
            </Button>

            {step < 3 ? (
                <Button type="button" onClick={handleNextStep}>
                    Próximo <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
            ) : (
                <Button type="button" onClick={form.handleSubmit(onSubmit)} disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Salvar Alterações
                </Button>
            )}
        </CardFooter>
      </Card>
    </div>
  );
}
