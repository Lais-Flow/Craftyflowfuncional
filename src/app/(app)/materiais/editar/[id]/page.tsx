
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter, useParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';
import { useDocument } from '@/lib/hooks';
import type { Material } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const formSchema = z.object({
  nome: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  categoria: z.string().min(2, 'A categoria é obrigatória.'),
  unidade: z.string().min(1, 'A unidade é obrigatória.'),
  fornecedor: z.string().optional(),
  valorPacote: z.coerce.number().min(0, 'O valor deve ser positivo.'),
  qtdNoPacote: z.coerce.number().min(0.01, 'A quantidade deve ser maior que zero.'),
  frete: z.coerce.number().min(0, 'O frete deve ser positivo.'),
  estoqueAtual: z.coerce.number().min(0, 'O estoque deve ser positivo.'),
  estoqueMinimo: z.coerce.number().min(0, 'O estoque mínimo deve ser positivo.'),
});

type FormData = z.infer<typeof formSchema>;

export default function EditarMaterialPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const materialId = params.id as string;
  
  const { data: material, loading: materialLoading } = useDocument<Material>(`materiais/${materialId}`);

  const [saving, setSaving] = useState(false);
  const [valorUnitario, setValorUnitario] = useState(0);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: '',
      categoria: '',
      unidade: '',
      fornecedor: '',
      valorPacote: 0,
      qtdNoPacote: 1,
      frete: 0,
      estoqueAtual: 0,
      estoqueMinimo: 0,
    },
  });

  const { watch, setValue, reset } = form;
  const valorPacote = watch('valorPacote');
  const qtdNoPacote = watch('qtdNoPacote');
  const frete = watch('frete');

  useEffect(() => {
    if (material) {
        reset(material);
    }
  }, [material, reset])

  useEffect(() => {
    const vp = Number(valorPacote) || 0;
    const qp = Number(qtdNoPacote) || 1;
    const f = Number(frete) || 0;

    if (qp > 0) {
      const unitario = (vp + f) / qp;
      setValorUnitario(unitario);
    } else {
        setValorUnitario(0)
    }
  }, [valorPacote, qtdNoPacote, frete]);

  async function onSubmit(values: FormData) {
    setSaving(true);
    try {
      const materialRef = doc(db, 'materiais', materialId);
      await updateDoc(materialRef, {
        ...values,
        valorUnitario: valorUnitario,
        updatedAt: serverTimestamp(),
      });
      toast({
        variant: 'success',
        title: (
            <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                <span>Sucesso!</span>
            </div>
        ),
        description: 'O material foi atualizado.',
      });
      router.push('/materiais');
    } catch (error) {
        console.error(error)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar o material. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  if (materialLoading) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-6 w-2/3" />
            <div className="space-y-8">
                <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-24 w-full" /></CardContent></Card>
                <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-24 w-full" /></CardContent></Card>
                <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-24 w-full" /></CardContent></Card>
            </div>
        </div>
    )
  }

  if (!material) {
    return <p>Material não encontrado.</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
            <h2 className="text-3xl font-bold tracking-tight">Editar Material</h2>
            <p className="text-muted-foreground">
                Modifique as informações do seu item de estoque.
            </p>
        </div>
        <Button asChild variant="outline" size="icon" className="rounded-full border-[#CDEBDD] text-[#CDEBDD] hover:bg-[#CDEBDD]/20 hover:text-[#4a3e46]">
            <Link href="/materiais">
                <ArrowLeft />
                <span className="sr-only">Voltar</span>
            </Link>
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card className="shadow-soft border-primary/20">
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Material</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Linha de Algodão" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoria</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Fio, Aviamento, Ferramenta" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="unidade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidade de Medida</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione a unidade" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="Unidades">Unidade(s)</SelectItem>
                            <SelectItem value="Rolos">Rolo(s)</SelectItem>
                            <SelectItem value="Metros">Metro(s)</SelectItem>
                            <SelectItem value="Pacotes">Pacote(s)</SelectItem>
                            <SelectItem value="Gramas">Grama(s)</SelectItem>
                            <SelectItem value="Litros">Litro(s)</SelectItem>
                            <SelectItem value="Quilogramas">Quilograma(s)</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fornecedor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fornecedor (Opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Armarinho Local" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="shadow-soft border-primary/20">
            <CardHeader>
              <CardTitle>Custos e Quantidade</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <FormField
                control={form.control}
                name="valorPacote"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor do Pacote (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="qtdNoPacote"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Qtd. no Pacote</FormLabel>
                    <FormControl>
                      <Input type="number" step="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="frete"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frete (R$)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                <FormLabel>Valor Unitário (Auto)</FormLabel>
                <FormControl>
                  <Input readOnly disabled value={formatCurrency(valorUnitario)} className="bg-muted" />
                </FormControl>
              </FormItem>
            </CardContent>
          </Card>

          <Card className="shadow-soft border-primary/20">
            <CardHeader>
              <CardTitle>Estoque</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={form.control}
                    name="estoqueAtual"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Estoque Atual</FormLabel>
                        <FormControl>
                        <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="estoqueMinimo"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Estoque Mínimo</FormLabel>
                        <FormControl>
                        <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </CardContent>
          </Card>
          
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Alterações
          </Button>
        </form>
      </Form>
    </div>
  );
}
