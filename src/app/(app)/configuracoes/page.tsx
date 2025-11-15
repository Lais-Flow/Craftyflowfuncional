

'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth, useConfig } from '@/lib/hooks';
import { useEffect, useState, useMemo, useRef, ChangeEvent } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Building, Calculator, Clock, DollarSign, Info, Loader2, Save, Sparkles, Upload, FileText, Briefcase, User, CalendarDays } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import Link from 'next/link';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const formSchema = z.object({
  empresaNome: z.string().optional(),
  empresaResponsavel: z.string().optional(),
  empresaCpfCnpj: z.string().optional(),
  empresaEmail: z.string().email('E-mail inválido.').optional().or(z.literal('')),
  empresaWhatsapp: z.string().optional(),
  empresaEndereco: z.string().optional(),
  empresaLogoUrl: z.string().optional(),
  empresaSite: z.string().optional(),
  empresaSlogan: z.string().optional(),
  empresaInstagram: z.string().optional(),
  empresaFacebook: z.string().optional(),
  
  custoFerramentas: z.coerce.number().min(0).default(0),
  custoManutencao: z.coerce.number().min(0).default(0),
  custoApoio: z.coerce.number().min(0).default(0),
  custoInvestimento: z.coerce.number().min(0).default(0),
  proLabore: z.coerce.number().min(0).default(0),
  custosFixos: z.coerce.number().min(0).default(0),

  maoDeObraBase: z.coerce.number().min(0).default(0),
  encargoFeriasPorcento: z.coerce.number().min(0).default(8.33),
  encargo13Porcento: z.coerce.number().min(0).default(8.33),

  diasTrabalhoMes: z.coerce.number().min(0).max(31).default(22),
  horasTrabalhoDia: z.coerce.number().min(0).max(24).default(8),
  
  taxaCartaoPorcento: z.coerce.number().min(0).default(5),
});

type FormData = z.infer<typeof formSchema>;

export default function ConfiguracoesPage() {
  const { userProfile } = useAuth();
  const { config, loading: configLoading, updateConfig } = useConfig();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState('empresa');

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        empresaNome: '',
        empresaResponsavel: '',
        empresaCpfCnpj: '',
        empresaEmail: '',
        empresaWhatsapp: '',
        empresaEndereco: '',
        empresaLogoUrl: '',
        empresaSite: '',
        empresaSlogan: '',
        empresaInstagram: '',
        empresaFacebook: '',
        custoFerramentas: 0,
        custoManutencao: 0,
        custoApoio: 0,
        custoInvestimento: 0,
        proLabore: 0,
        custosFixos: 0,
        maoDeObraBase: 0,
        encargoFeriasPorcento: 8.33,
        encargo13Porcento: 8.33,
        diasTrabalhoMes: 22,
        horasTrabalhoDia: 8,
        taxaCartaoPorcento: 5,
    },
  });

  const watchAllFields = form.watch();

  const calculatedValues = useMemo(() => {
    const fields = watchAllFields;
    
    const maoDeObraBase = Number(fields.maoDeObraBase) || 0;
    const encargoFeriasPorcento = Number(fields.encargoFeriasPorcento) || 0;
    const encargo13Porcento = Number(fields.encargo13Porcento) || 0;
    const diasTrabalhoMes = Number(fields.diasTrabalhoMes) || 0;
    const horasTrabalhoDia = Number(fields.horasTrabalhoDia) || 0;
    const custoFerramentas = Number(fields.custoFerramentas) || 0;
    const custoManutencao = Number(fields.custoManutencao) || 0;
    const custoApoio = Number(fields.custoApoio) || 0;
    const custoInvestimento = Number(fields.custoInvestimento) || 0;
    const proLabore = Number(fields.proLabore) || 0;
    const custosFixos = Number(fields.custosFixos) || 0;

    const totalHorasMes = diasTrabalhoMes * horasTrabalhoDia;
    const totalMinutosMes = totalHorasMes * 60;

    const valorFerias = maoDeObraBase * (encargoFeriasPorcento / 100);
    const valor13 = maoDeObraBase * (encargo13Porcento / 100);
    const maoDeObraTotalMensal = maoDeObraBase + valorFerias + valor13;

    const custosFixosTotais = custoFerramentas + custoManutencao + custoApoio + custoInvestimento + proLabore + custosFixos;
    
    const maoDeObraValorHora = totalHorasMes > 0 ? maoDeObraTotalMensal / totalHorasMes : 0;
    const maoDeObraValorMinuto = totalMinutosMes > 0 ? maoDeObraTotalMensal / totalMinutosMes : 0;
    
    const custosProporcionaisValorHora = totalHorasMes > 0 ? custosFixosTotais / totalHorasMes : 0;
    const custosProporcionaisValorMinuto = totalMinutosMes > 0 ? custosFixosTotais / totalMinutosMes : 0;

    const valorMinutoFinal = maoDeObraValorMinuto + custosProporcionaisValorMinuto;

    return {
        totalHorasMes,
        totalMinutosMes,
        valorFerias,
        valor13,
        maoDeObraTotalMensal,
        custosFixosTotais,
        maoDeObraValorHora,
        maoDeObraValorMinuto,
        custosProporcionaisValorHora,
        custosProporcionaisValorMinuto,
        valorMinutoFinal
    }
  }, [watchAllFields])


  useEffect(() => {
    if (config) {
      form.reset({
        empresaNome: config.empresaNome ?? '',
        empresaResponsavel: config.empresaResponsavel ?? '',
        empresaCpfCnpj: config.empresaCpfCnpj ?? '',
        empresaEmail: config.empresaEmail ?? '',
        empresaWhatsapp: config.empresaWhatsapp ?? '',
        empresaEndereco: config.empresaEndereco ?? '',
        empresaLogoUrl: config.empresaLogoUrl ?? '',
        empresaSite: config.empresaSite ?? '',
        empresaSlogan: config.empresaSlogan ?? '',
        empresaInstagram: config.empresaInstagram ?? '',
        empresaFacebook: config.empresaFacebook ?? '',
        custoFerramentas: config.custoFerramentas ?? 0,
        custoManutencao: config.custoManutencao ?? 0,
        custoApoio: config.custoApoio ?? 0,
        custoInvestimento: config.custoInvestimento ?? 0,
        proLabore: config.proLabore ?? 0,
        custosFixos: config.custosFixos ?? 0,
        maoDeObraBase: config.maoDeObraBase ?? 0,
        encargoFeriasPorcento: config.encargoFeriasPorcento ?? 8.33,
        encargo13Porcento: config.encargo13Porcento ?? 8.33,
        diasTrabalhoMes: config.diasTrabalhoMes ?? 22,
        horasTrabalhoDia: config.horasTrabalhoDia ?? 8,
        taxaCartaoPorcento: config.taxaCartaoPorcento ?? 5,
      });
    }
  }, [config, form]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!userProfile?.tenantId) {
        toast({ variant: 'destructive', title: 'Erro de Autenticação', description: 'Você precisa estar logado para enviar uma logo.' });
        return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
        const storageRef = ref(storage, `logos/${userProfile.tenantId}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        await uploadTask;
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

        await updateConfig({ empresaLogoUrl: downloadURL });
        form.setValue('empresaLogoUrl', downloadURL);

        toast({ variant: 'success', title: 'Sucesso!', description: 'Sua logo foi atualizada.' });
    } catch (error) {
        console.error("Erro no upload:", error);
        toast({ variant: 'destructive', title: 'Erro no Upload', description: 'Não foi possível enviar a imagem. Tente novamente.' });
    } finally {
        setUploadingLogo(false);
    }
  };


  async function onSubmit(values: FormData) {
    if (!config?.id) return;
    setSaving(true);
    try {
      await updateConfig({
        ...values,
        valorMinutoBase: calculatedValues.valorMinutoFinal // Saving the final calculated value
      });
    } catch (error) {
      // O hook `updateConfig` já mostra um toast de erro.
      console.error("Falha ao submeter formulário de configurações:", error);
    } finally {
      setSaving(false);
    }
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  const empresaLogoPreview = form.watch('empresaLogoUrl');


  if (configLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-1/4" /><Skeleton className="h-6 w-1/2" /><Card><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="space-y-6"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></CardContent></Card></div>
  }

  return (
    <>
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-3xl font-bold tracking-tight">Configurações</h2>
            <p className="text-muted-foreground">Ajuste as configurações gerais e de precificação da sua loja.</p>
        </div>
        <div className='flex items-center gap-2'>
            <Button asChild variant="outline" className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90">
                <Link href="/configuracoes/pdf">
                    <FileText className="mr-2 h-4 w-4"/>
                    PDF
                </Link>
            </Button>
            <Button onClick={form.handleSubmit(onSubmit)} disabled={saving} size="icon" variant="outline" className="rounded-full border-[#B8DBC5] text-[#B8DBC5] hover:bg-[#B8DBC5]/20 hover:text-sidebar-foreground w-10 h-10">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span className="sr-only">Salvar</span>
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
           <Form {...form}>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 h-auto bg-transparent p-0 gap-2">
                    <TabsTrigger value="empresa" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B]"><Building className="mr-2 h-4 w-4"/>Empresa</TabsTrigger>
                    <TabsTrigger value="precificacao" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B]"><DollarSign className="mr-2 h-4 w-4"/>Precificação</TabsTrigger>
                    <TabsTrigger value="jornada" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B]"><Clock className="mr-2 h-4 w-4"/>Jornada</TabsTrigger>
                </TabsList>
                <form className="space-y-6 mt-6">
                  <TabsContent value="empresa" className="space-y-6 m-0">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Building className="text-primary"/> Dados da Empresa</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                           <div className="flex items-center gap-6">
                                <Image 
                                    src={empresaLogoPreview || '/placeholder-logo.png'} 
                                    alt="Logo da empresa do cliente" 
                                    width={80} 
                                    height={80} 
                                    className="rounded-full object-cover aspect-square border-2 border-primary/20 p-1"
                                    key={empresaLogoPreview} 
                                />
                                <div className="space-y-2">
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleLogoUpload}
                                        className="hidden"
                                        accept="image/png, image/jpeg, image/gif, image/webp"
                                    />
                                    <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingLogo}>
                                        {uploadingLogo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4"/>}
                                        {uploadingLogo ? 'Enviando...' : 'Trocar Logo'}
                                    </Button>
                                    <p className="text-xs text-muted-foreground">Recomendado: 200x200px, PNG ou JPG.</p>
                                </div>
                          </div>
                           <Separator />
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="empresaNome" render={({ field }) => (<FormItem><FormLabel>Nome da Empresa</FormLabel><FormControl><Input placeholder="Nome do seu ateliê" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaResponsavel" render={({ field }) => (<FormItem><FormLabel>Responsável</FormLabel><FormControl><Input placeholder="Nome do responsável" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaSlogan" render={({ field }) => (<FormItem><FormLabel>Slogan</FormLabel><FormControl><Input placeholder="Slogan do seu ateliê" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaCpfCnpj" render={({ field }) => (<FormItem><FormLabel>CPF/CNPJ</FormLabel><FormControl><Input placeholder="Seu CPF ou CNPJ" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaWhatsapp" render={({ field }) => (<FormItem><FormLabel>WhatsApp</FormLabel><FormControl><Input placeholder="5511999998888" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaEmail" render={({ field }) => (<FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="seu@email.com" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaSite" render={({ field }) => (<FormItem><FormLabel>Site</FormLabel><FormControl><Input placeholder="https://seusite.com.br" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaInstagram" render={({ field }) => (<FormItem><FormLabel>Instagram</FormLabel><FormControl><Input placeholder="@seuinstagram" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaFacebook" render={({ field }) => (<FormItem><FormLabel>Facebook</FormLabel><FormControl><Input placeholder="seufacebook" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="empresaEndereco" render={({ field }) => (<FormItem className="md:col-span-2"><FormLabel>Endereço</FormLabel><FormControl><Input placeholder="Rua, Número, Bairro, Cidade - Estado" {...field} /></FormControl></FormItem>)} />
                           </div>
                        </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="precificacao" className="space-y-6 m-0">
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <DollarSign className="text-primary"/> Custos Mensais Fixos
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <FormField control={form.control} name="custosFixos" render={({ field }) => (
                                <FormItem>
                                     <FormLabel className="flex items-center gap-1.5">
                                        Custos Fixos
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <button type="button">
                                                    <Info className="h-4 w-4 text-muted-foreground" />
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="max-w-xs p-3 space-y-3" side="top">
                                                 <p className="text-sm">
                                                    Inclua aluguel (total ou proporcional), luz, água, gás, internet, telefone, condomínio/IPTU, manutenção e DAS.
                                                 </p>
                                                 <Button asChild variant="link" size="sm" className="p-0 h-auto">
                                                    <Link href="/configuracoes/ajuda/custos-fixos">Saiba mais</Link>
                                                 </Button>
                                            </PopoverContent>
                                        </Popover>
                                    </FormLabel>
                                    <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                                    <FormDescription>Aluguel, luz, internet, DAS, etc.</FormDescription>
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="custoFerramentas" render={({ field }) => (<FormItem><FormLabel>Ferramentas</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="custoManutencao" render={({ field }) => (<FormItem><FormLabel>Manutenção</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="custoApoio" render={({ field }) => (<FormItem><FormLabel>Apoio</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="custoInvestimento" render={({ field }) => (<FormItem><FormLabel>Investimento</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="proLabore" render={({ field }) => (<FormItem><FormLabel>Pró-labore</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>)} />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Briefcase className="text-primary"/> Mão de Obra</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                                <FormField control={form.control} name="maoDeObraBase" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Salário Base (R$)</FormLabel>
                                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                                        <FormDescription>Seu salário desejado.</FormDescription>
                                    </FormItem>
                                )} />
                                
                                <div className="space-y-2">
                                    <FormField control={form.control} name="encargoFeriasPorcento" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Férias (%)</FormLabel>
                                            <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                                        </FormItem>
                                    )} />
                                    <p className="text-sm text-muted-foreground pt-2">Valor: <span className="font-bold">{formatCurrency(calculatedValues.valorFerias)}</span></p>
                                </div>

                                <div className="space-y-2">
                                    <FormField control={form.control} name="encargo13Porcento" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>13º Salário (%)</FormLabel>
                                            <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                                        </FormItem>
                                    )} />
                                     <p className="text-sm text-muted-foreground pt-2">Valor: <span className="font-bold">{formatCurrency(calculatedValues.valor13)}</span></p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><DollarSign className="text-primary"/> Taxas Adicionais</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
                             <FormField control={form.control} name="taxaCartaoPorcento" render={({ field }) => (<FormItem><FormLabel>Taxa de Cartão Padrão (%)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormDescription>Usado no cálculo de preço.</FormDescription></FormItem>)} />
                        </CardContent>
                    </Card>
                  </TabsContent>
                   <TabsContent value="jornada" className="space-y-6 m-0">
                      <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CalendarDays className="text-primary"/> Jornada de Trabalho
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="diasTrabalhoMes" render={({ field }) => (<FormItem><FormLabel>Dias úteis/mês</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)} />
                            <FormField control={form.control} name="horasTrabalhoDia" render={({ field }) => (<FormItem><FormLabel>Horas úteis/dia</FormLabel><FormControl><Input type="number" {...field} /></FormControl></FormItem>)} />
                        </CardContent>
                      </Card>
                  </TabsContent>
                </form>
            </Tabs>
           </Form>
        </div>

        <div className="lg:col-span-1 space-y-6">
            <Card className="bg-muted/50 border-dashed">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Calculator className="text-primary"/> Cálculos Automáticos</CardTitle>
                    <CardDescription>Estes valores são calculados com base nas suas configurações e usados para precificar produtos.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Total de Horas/Mês</span>
                        <span className="font-bold">{calculatedValues.totalHorasMes.toFixed(2)} h</span>
                    </div>
                     <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Total de Minutos/Mês</span>
                        <span className="font-bold">{calculatedValues.totalMinutosMes.toFixed(2)} min</span>
                    </div>
                    
                    <Separator />

                     <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Mão de Obra (Hora)</span>
                        <span className="font-bold">{formatCurrency(calculatedValues.maoDeObraValorHora)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Mão de Obra (Minuto)</span>
                        <span className="font-bold">{formatCurrency(calculatedValues.maoDeObraValorMinuto)}</span>
                    </div>

                    <Separator />

                     <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Custos Fixos (Hora)</span>
                        <span className="font-bold">{formatCurrency(calculatedValues.custosProporcionaisValorHora)}</span>
                    </div>
                     <div className="flex justify-between items-center p-3 bg-background rounded-lg">
                        <span className="text-sm font-medium text-muted-foreground">Custos Fixos (Minuto)</span>
                        <span className="font-bold">{formatCurrency(calculatedValues.custosProporcionaisValorMinuto)}</span>
                    </div>

                    <Separator className="my-4 border-dashed" />

                     <div className="p-4 bg-primary/10 rounded-lg text-center">
                        <p className="text-sm font-medium text-primary uppercase tracking-wider">Custo Final do Minuto</p>
                        <p className="text-3xl font-bold text-primary">{formatCurrency(calculatedValues.valorMinutoFinal)}</p>
                        <p className="text-xs text-primary/70">Este é o valor salvo em "Precificação" para os cálculos.</p>
                    </div>

                </CardContent>
            </Card>
            <Card className="border-destructive/50 bg-destructive/5">
                <CardHeader className="flex-row gap-3 items-center">
                    <AlertCircle className="w-5 h-5 text-destructive" />
                    <CardTitle className="text-destructive text-lg m-0 p-0">Atenção</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-destructive/90">Salvar as configurações irá recalcular o preço de custo de todos os produtos que não foram vendidos. Esta ação não pode ser desfeita.</p>
                </CardContent>
            </Card>
        </div>

      </div>
    </div>
    </>
  );
}
