
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2, Sparkles, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useDocument } from '@/lib/hooks';
import type { Cliente, ClienteStatus } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { buscarCep } from '@/ai/flows/busca-cep-flow';
import { Separator } from '@/components/ui/separator';


const formSchema = z.object({
  nome: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  email: z.string().email('E-mail inválido.').optional().or(z.literal('')),
  whatsapp: z.string().optional(),
  cpfCnpj: z.string().optional(),
  observacoes: z.string().optional(),
  status: z.custom<ClienteStatus>().optional(),
  cep: z.string().optional(),
  logradouro: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function EditarClientePage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const clienteId = params.id as string;
  
  const { data: cliente, loading: clienteLoading } = useDocument<Cliente>(`clientes/${clienteId}`);

  const [saving, setSaving] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        nome: '',
        email: '',
        whatsapp: '',
        cpfCnpj: '',
        observacoes: '',
        status: 'Prospect',
        cep: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        estado: '',
    },
  });

  useEffect(() => {
    if (cliente) {
        form.reset({
          ...cliente,
          cep: cliente.cep ?? '',
          logradouro: cliente.logradouro ?? '',
          numero: cliente.numero ?? '',
          complemento: cliente.complemento ?? '',
          bairro: cliente.bairro ?? '',
          cidade: cliente.cidade ?? '',
          estado: cliente.estado ?? '',
        });
    }
  }, [cliente, form]);
  
  const handleWhatsAppChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, ''); // Remove tudo que não é dígito
    if (value.length > 13) {
      value = value.substring(0, 13);
    }

    if (value.length > 11) {
      value = value.replace(/^(\d{2})(\d{2})(\d{5})(\d{4}).*/, '$1 ($2) $3-$4');
    } else if (value.length > 6) {
        value = value.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
    } else if (value.length > 2) {
        value = value.replace(/^(\d{2})(\d{0,5}).*/, '($1) $2');
    }

    form.setValue('whatsapp', value, { shouldValidate: true });
  };
  
  const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, '');
    if (cep.length !== 8) {
      return;
    }
    setBuscandoCep(true);
    try {
      const endereco = await buscarCep(cep);
      if (endereco.logradouro) form.setValue('logradouro', endereco.logradouro);
      if (endereco.bairro) form.setValue('bairro', endereco.bairro);
      if (endereco.cidade) form.setValue('cidade', endereco.cidade);
      if (endereco.estado) form.setValue('estado', endereco.estado);
      form.setFocus('numero');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro ao buscar CEP',
        description: 'Não foi possível encontrar o endereço. Verifique o CEP e tente novamente.',
      });
    } finally {
      setBuscandoCep(false);
    }
  };


  async function onSubmit(values: FormData) {
    setSaving(true);
    try {
      const { ...rest } = values;
      const enderecoCompleto = [
        rest.logradouro,
        rest.numero,
        rest.complemento,
        rest.bairro,
        rest.cidade,
        rest.estado,
        rest.cep,
      ].filter(Boolean).join(', ');

      const clienteRef = doc(db, 'clientes', clienteId);
      await updateDoc(clienteRef, {
        ...values,
        endereco: enderecoCompleto,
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
        description: 'As informações do cliente foram atualizadas.',
      });
      router.push('/clientes');
    } catch (error) {
        console.error(error)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar o cliente. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  if (clienteLoading) {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-6 w-2/3" />
            <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-40 w-full" /></CardContent></Card>
        </div>
    )
  }

  if (!cliente) {
    return <p>Cliente não encontrado.</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
            <h2 className="text-3xl font-bold tracking-tight">Editar Cliente</h2>
            <p className="text-muted-foreground">
                Modifique as informações do seu cliente.
            </p>
        </div>
        <Button asChild variant="outline" size="icon" className="rounded-full border-[#CDEBDD] text-[#CDEBDD] hover:bg-[#CDEBDD]/20 hover:text-[#4a3e46]">
            <Link href="/clientes">
                <ArrowLeft />
                <span className="sr-only">Voltar</span>
            </Link>
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card className="shadow-soft border-primary/20">
            <CardHeader>
              <CardTitle>Informações do Cliente</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome do cliente" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                     <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Prospect">Prospect</SelectItem>
                        <SelectItem value="Cliente ativo">Cliente ativo</SelectItem>
                        <SelectItem value="Cliente inativo">Cliente inativo</SelectItem>
                        <SelectItem value="VIP">VIP</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="cliente@email.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="whatsapp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp</FormLabel>
                    <FormControl>
                       <Input 
                        placeholder="55 (11) 99999-8888" 
                        {...field}
                        onChange={handleWhatsAppChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cpfCnpj"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CPF/CNPJ (Opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Documento do cliente" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
          
           <Card className="shadow-soft border-primary/20">
            <CardHeader>
              <CardTitle>Endereço</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="cep"
                  render={({ field }) => (
                    <FormItem className="md:col-span-1">
                      <FormLabel>CEP</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input placeholder="00000-000" {...field} onBlur={handleCepBlur} />
                        </FormControl>
                        {buscandoCep && (
                          <div className="absolute right-2 top-1/2 -translate-y-1/2">
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
                  <FormField
                      control={form.control}
                      name="logradouro"
                      render={({ field }) => (
                          <FormItem className="md:col-span-4">
                              <FormLabel>Logradouro</FormLabel>
                              <FormControl><Input placeholder="Rua, Avenida, etc." {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                  <FormField
                      control={form.control}
                      name="numero"
                      render={({ field }) => (
                          <FormItem className="md:col-span-2">
                              <FormLabel>Número</FormLabel>
                              <FormControl><Input placeholder="Ex: 123" {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                  <FormField
                      control={form.control}
                      name="complemento"
                      render={({ field }) => (
                          <FormItem className="md:col-span-3">
                              <FormLabel>Complemento (Opcional)</FormLabel>
                              <FormControl><Input placeholder="Apto, Bloco, etc." {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                  <FormField
                      control={form.control}
                      name="bairro"
                      render={({ field }) => (
                          <FormItem className="md:col-span-3">
                              <FormLabel>Bairro</FormLabel>
                              <FormControl><Input placeholder="Bairro" {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                   <FormField
                      control={form.control}
                      name="cidade"
                      render={({ field }) => (
                          <FormItem className="md:col-span-4">
                              <FormLabel>Cidade</FormLabel>
                              <FormControl><Input placeholder="Cidade" {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                   <FormField
                      control={form.control}
                      name="estado"
                      render={({ field }) => (
                          <FormItem className="md:col-span-2">
                              <FormLabel>Estado</FormLabel>
                              <FormControl><Input placeholder="UF" {...field} /></FormControl>
                              <FormMessage />
                          </FormItem>
                      )}
                  />
              </div>
               
               <Separator />

               <FormField
                control={form.control}
                name="observacoes"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Alguma anotação sobre o cliente, preferências, etc." {...field} />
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
