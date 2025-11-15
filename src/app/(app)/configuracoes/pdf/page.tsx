
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, FileText, Image as ImageIcon, Building2, Phone, Mail, Globe, Share2, User, Landmark, CaseSensitive, Palette, Eye, Clock, Save, Loader2, Printer } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useConfig } from '@/lib/hooks';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { ColorPickerDialog } from '@/components/core/ColorPickerDialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatarTempoProducao } from '@/lib/formatters';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { PedidoPdfLayout, mockData } from '@/components/core/PedidoPdfLayout';

const pdfFormSchema = z.object({
  pdfFormasPagamento: z.string().optional(),
  pdfCondicoesPagamento: z.string().optional(),
  pdfInformacoesAdicionais: z.string().optional(),
  pdfExibirTempo: z.boolean().default(false),
});

type PdfFormData = z.infer<typeof pdfFormSchema>;

// Componente para a Pré-visualização Responsiva
const ResponsivePdfPreview = ({ config, pedido }: { config: any, pedido: any }) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const A4_WIDTH = 794; // approx 210mm in pixels at 96dpi
  const A4_HEIGHT = 1123; // ~297mm @96dpi
  const PAD = 32;         // p-4 (16px) em cada lado → 32px total

  useEffect(() => {
    const calculateScale = () => {
        if (!viewportRef.current) return;
        const { clientWidth, clientHeight } = viewportRef.current;

        const availW = Math.max(0, clientWidth - PAD);
        const availH = Math.max(0, clientHeight - PAD);

        const widthScale = availW / A4_WIDTH;
        const heightScale = availH / A4_HEIGHT;

        const s = Math.min(widthScale, heightScale, 1); // nunca > 1
        setScale(Math.max(0.4, s)); // limite inferior 0.4
    };

    calculateScale();
    window.addEventListener('resize', calculateScale);

    return () => window.removeEventListener('resize', calculateScale);
  }, []);

  return (
    <div
      ref={viewportRef}
      className="h-[75vh] w-full overflow-y-auto overflow-x-hidden flex justify-center bg-muted/50 p-4"
    >
        {/* Wrapper que tem a LARGURA já escalada (evita overflow de layout) */}
        <div className="mx-auto" style={{ width: `${A4_WIDTH * scale}px` }}>
        <div
            className="origin-top-left"
            style={{
            width: `${A4_WIDTH}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            }}
        >
            <PedidoPdfLayout config={config} pedido={pedido} />
        </div>
        </div>
    </div>
  );
};


export default function ConfiguracoesPdfPage() {
  const { config, loading: configLoading } = useConfig();
  const { toast } = useToast();
  
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [highlightColor, setHighlightColor] = useState('hsl(340, 82%, 52%)');
  const [saving, setSaving] = useState(false);

  const form = useForm<PdfFormData>({
    resolver: zodResolver(pdfFormSchema),
    defaultValues: {
        pdfFormasPagamento: '',
        pdfCondicoesPagamento: '',
        pdfInformacoesAdicionais: '',
        pdfExibirTempo: false,
    }
  });

  useEffect(() => {
    if (config) {
      form.reset({
        pdfFormasPagamento: config.pdfFormasPagamento ?? 'PIX, Cartão de Crédito (até 3x sem juros), Dinheiro.',
        pdfCondicoesPagamento: config.pdfCondicoesPagamento ?? 'Sinal de 50% para confirmação do pedido. O restante deve ser pago na entrega.',
        pdfInformacoesAdicionais: config.pdfInformacoesAdicionais ?? 'Este orçamento é válido por 7 dias. Os produtos são artesanais e podem sofrer pequenas variações.',
        pdfExibirTempo: config.pdfExibirTempo ?? false,
      });
      setHighlightColor(config.pdfHighlightColor ?? 'hsl(340, 82%, 52%)');
    }
  }, [config, form]);

  const watchedForm = form.watch();

  async function onSubmit(data: PdfFormData) {
    setSaving(true);
    try {
      const configRef = doc(db, 'config', 'main');
      await updateDoc(configRef, {
        ...data,
        pdfHighlightColor: highlightColor,
      });
      toast({
        variant: 'success',
        title: 'Sucesso!',
        description: 'As configurações do PDF foram salvas.',
      });
    } catch (error) {
      console.error("Erro ao salvar configurações do PDF: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar as configurações. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  const currentConfigForPreview = {
    ...config,
    ...watchedForm,
    pdfHighlightColor: highlightColor,
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
              <h2 className="text-3xl font-bold tracking-tight">Configurações do PDF</h2>
              <p className="text-muted-foreground">
                  Personalize os orçamentos e relatórios que você envia aos clientes.
              </p>
          </div>
          <div className="flex items-center gap-2">
              <Dialog>
                <DialogTrigger asChild>
                    <Button variant="outline" size="icon" className="rounded-full">
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">Pré-visualizar</span>
                    </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl w-full h-[90vh] flex flex-col p-0">
                    <DialogHeader className='p-6 pb-2 border-b'>
                        <DialogTitle>Pré-visualização do Documento</DialogTitle>
                        <DialogDescription>
                            Esta é uma amostra de como seu documento será gerado.
                        </DialogDescription>
                    </DialogHeader>
                    <ResponsivePdfPreview config={currentConfigForPreview} pedido={mockData} />
                </DialogContent>
              </Dialog>
              <Button asChild variant="outline" size="icon" className="rounded-full">
                  <Link href="/configuracoes">
                      <ArrowLeft />
                      <span className="sr-only">Voltar</span>
                  </Link>
              </Button>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6">
              <Card>
                  <CardHeader>
                      <CardTitle className="flex items-center gap-2"><FileText className="text-primary"/> Conteúdo Padrão</CardTitle>
                      <CardDescription>Defina os textos e informações padrão para seus documentos.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <FormField control={form.control} name="pdfFormasPagamento" render={({ field }) => (<FormItem><FormLabel>Formas de Pagamento</FormLabel><FormControl><Textarea placeholder="Ex: PIX, Cartão de Crédito (até 3x sem juros)..." {...field} rows={3} /></FormControl></FormItem>)} />
                      <FormField control={form.control} name="pdfCondicoesPagamento" render={({ field }) => (<FormItem><FormLabel>Condições de Pagamento</FormLabel><FormControl><Textarea placeholder="Ex: Sinal de 50%..." {...field} rows={3} /></FormControl></FormItem>)} />
                      <FormField control={form.control} name="pdfInformacoesAdicionais" render={({ field }) => (<FormItem><FormLabel>Informações Adicionais</FormLabel><FormControl><Textarea placeholder="Ex: Validade do orçamento, detalhes sobre produção artesanal..." {...field} rows={4} /></FormControl></FormItem>)} />
                  </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2'><Palette className="text-primary" /> Estilo do Documento</CardTitle>
                  <CardDescription>Personalize a aparência dos seus PDFs.</CardDescription>
                </CardHeader>
                <CardContent className='flex flex-col gap-4'>
                   <div className='flex items-center gap-4'>
                        <FormLabel>Cor de Destaque</FormLabel>
                        <div className="h-6 w-6 rounded-full border" style={{ backgroundColor: highlightColor }} />
                   </div>
                   <Button type="button" variant="outline" onClick={() => setIsColorPickerOpen(true)}>Alterar Cor de Destaque</Button>
                </CardContent>
              </Card>

              <Card>
                  <CardHeader>
                      <CardTitle>Campos Visíveis para o Cliente</CardTitle>
                      <CardDescription>Escolha quais detalhes técnicos serão visíveis no orçamento.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <FormField control={form.control} name="pdfExibirTempo" render={({ field }) => (<FormItem className="flex flex-row items-center justify-between rounded-lg border p-4"><div className="space-y-0.5"><FormLabel>Tempo de Produção</FormLabel><CardDescription className="text-xs">Exibe uma coluna com o tempo de mão de obra para cada item.</CardDescription></div><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl></FormItem>)} />
                  </CardContent>
              </Card>

              <Button type="submit" className="w-full" disabled={saving || configLoading}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Salvar Alterações
              </Button>
          </form>
        </Form>
      </div>

      <ColorPickerDialog
        isOpen={isColorPickerOpen}
        onClose={() => setIsColorPickerOpen(false)}
        onColorSelect={setHighlightColor}
        currentColor={highlightColor}
      />
    </>
  );
}
