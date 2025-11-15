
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
import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ClienteStatus } from '@/types';
import { buscarCep } from '@/ai/flows/busca-cep-flow';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/lib/hooks';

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

export default function NovoClientePage() {
  const { toast } = useToast();
  const router = useRouter();
  const { userProfile } = useAuth();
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
    if (!userProfile?.tenantId) {
        toast({ variant: 'destructive', title: 'Erro de Autenticação', description: 'Identificador de conta não encontrado.' });
        return;
    }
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

      await addDoc(collection(db, 'clientes'), {
        ...values,
        tenantId: userProfile.tenantId,
        endereco: enderecoCompleto,
        createdAt: serverTimestamp(),
      });
      toast({
        variant: 'success',
        title: (
            <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                <span>Sucesso!</span>
            </div>
        ),
        description: 'Seu novo cliente foi salvo.',
      });
      router.push('/clientes');
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar',
        description: 'Não foi possível cadastrar o cliente. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
            <h2 className="text-3xl font-bold tracking-tight">Novo Cliente</h2>
            <p className="text-muted-foreground">
                Adicione um novo contato à sua lista de clientes.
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
                     <Select onValueChange={field.onChange} defaultValue={field.value}>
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
            Salvar Cliente
          </Button>
        </form>
      </Form>
    </div>
  );
}
