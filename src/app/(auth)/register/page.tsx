
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createUserWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

const formSchema = z.object({
  displayName: z.string().min(2, 'O nome deve ter no mínimo 2 caracteres.'),
  email: z.string().email('E-mail inválido.'),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.'),
});

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [setupDone, setSetupDone] = useState(true);
  const [checkingSetup, setCheckingSetup] = useState(true);

  useEffect(() => {
    async function checkSetup() {
      try {
        const configRef = doc(db, 'public_config', 'setup');
        const configSnap = await getDoc(configRef);
        setSetupDone(configSnap.exists() && configSnap.data().setupDone === true);
      } catch (error) {
        console.warn("Could not check config, assuming setup is not done.", error);
        setSetupDone(false);
      } finally {
        setCheckingSetup(false);
      }
    }
    checkSetup();
  }, []);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: values.displayName });

      // Cria o documento do usuário owner, que servirá de base para o tenant
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        displayName: values.displayName,
        email: values.email,
        role: 'owner',
        planId: 'atelie_pro',
        tenantId: user.uid, // O tenant do owner é o próprio UID
        createdAt: serverTimestamp(),
      });

      // Cria um documento de controle para indicar que o setup foi feito
      const setupRef = doc(db, 'public_config', 'setup');
      await setDoc(setupRef, { setupDone: true });

      toast({
        title: 'Conta de proprietário criada com sucesso!',
        description: 'O ambiente foi configurado. Faça login para começar.',
      });
      
      await signOut(auth);
      router.push('/login');

    } catch (error: any) {
      console.error("Erro no registro: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro no Registro',
        description: error.code === 'auth/email-already-in-use' 
          ? 'Este e-mail já está em uso.'
          : 'Ocorreu um erro. Verifique as regras do Firestore ou tente novamente.',
      });
    } finally {
      setLoading(false);
    }
  }
  
  if (checkingSetup) {
     return (
        <div className="flex h-screen w-full flex-col items-center justify-center bg-background">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Verificando configuração...</p>
        </div>
      );
  }

  if (setupDone) {
    return (
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>Registro Desabilitado</CardTitle>
        </CardHeader>
        <CardContent>
          <p>O sistema já foi configurado com uma conta de proprietário.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Apenas um proprietário é permitido para garantir a integridade dos dados.
          </p>
        </CardContent>
        <CardFooter>
           <Button asChild className="w-full">
            <Link href="/login">Ir para o Login</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Criar Conta Principal</CardTitle>
        <CardDescription>
          Esta será a conta de proprietário. Após a criação, o registro será desabilitado.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Seu Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome do Artesão(ã)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-mail</FormLabel>
                  <FormControl>
                    <Input placeholder="seu@email.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Mínimo 8 caracteres" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Criar Conta e Configurar
            </Button>
             <p className="text-sm text-muted-foreground">
              Já tem uma conta? <Link href="/login" className="text-primary hover:underline">Faça login</Link>
            </p>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
