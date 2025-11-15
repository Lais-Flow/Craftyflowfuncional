
'use client';

import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, collection, query, orderBy, Query, DocumentData, setDoc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { Config } from '@/types';
import { useAuth as useAuthFromProvider } from '@/components/providers/AuthProvider';
import { VALOR_MINUTO_BASE_DEFAULT, TAXA_CARTAO_PORCENTO_DEFAULT } from '@/lib/custos';
import { useToast } from '@/hooks/use-toast';

export const useAuth = useAuthFromProvider;

// Config Hook (New version for SaaS)
export const useConfig = () => {
  const { userProfile, loading: authLoading } = useAuth();
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [docRef, setDocRef] = useState<any>(null);
  const { toast } = useToast();

  const tenantId = userProfile?.tenantId;

  // Set document reference when tenantId is available
  useEffect(() => {
    if (tenantId) {
      setDocRef(doc(db, 'public_config', tenantId));
    }
  }, [tenantId]);

  // Create config if it doesn't exist, then listen for changes
  useEffect(() => {
    if (!docRef) {
      if (!authLoading) setLoading(false);
      return;
    }

    const unsub = onSnapshot(docRef, async (snapshot) => {
      if (snapshot.exists()) {
        setConfig({ id: snapshot.id, ...snapshot.data() } as Config);
      } else {
        // Document doesn't exist, create it with default values
        console.log(`Config for tenant ${tenantId} not found. Creating with defaults.`);
        const defaultConfig: Partial<Config> = {
          catalogoAtivo: false,
          setupDone: true, // Assuming if we are here, setup is done.
          valorMinutoBase: VALOR_MINUTO_BASE_DEFAULT,
          taxaCartaoPorcento: TAXA_CARTAO_PORCENTO_DEFAULT,
          empresaNome: `${userProfile?.displayName}'s Ateliê` || 'Meu Ateliê',
          empresaEmail: userProfile?.email || '',
          empresaResponsavel: userProfile?.displayName || '',
        };
        try {
          await setDoc(docRef, defaultConfig);
          setConfig({ id: tenantId, ...defaultConfig } as Config);
        } catch (error) {
          console.error("Error creating default config:", error);
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("Error listening to config document:", error);
      setLoading(false);
    });

    return () => unsub();
  }, [docRef, authLoading, tenantId, userProfile]);

  // Function to update the config
  const updateConfig = useCallback(async (data: Partial<Config>) => {
    if (!docRef) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Referência de configuração não encontrada.' });
      return;
    }
    try {
      await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
      toast({ variant: 'success', title: 'Sucesso!', description: 'Configurações salvas.' });
    } catch (error) {
      console.error("Error updating config:", error);
      toast({ variant: 'destructive', title: 'Erro ao Salvar', description: 'Não foi possível salvar as configurações.' });
    }
  }, [docRef, toast]);


  return { config, loading, updateConfig };
};


// Generic Firestore Collection Hook
export function useCollection<T>(path: string, order?: string) {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!path) return;
        let q: Query<DocumentData> = collection(db, path);
        if(order) {
            q = query(q, orderBy(order, 'desc'));
        }
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const result: T[] = [];
            snapshot.forEach((doc) => {
                result.push({ id: doc.id, ...doc.data() } as T);
            });
            setData(result);
            setLoading(false);
        }, (error) => {
            console.error(`Error fetching collection ${path}:`, error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [path, order]);

    return { data, loading };
}

// Generic Firestore Document Hook
export function useDocument<T>(path: string) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!path) return;
        const docRef = doc(db, path);
        const unsubscribe = onSnapshot(docRef, (doc) => {
            if (doc.exists()) {
                setData({ id: doc.id, ...doc.data() } as T);
            } else {
                setData(null);
            }
            setLoading(false);
        }, (error) => {
            console.error(`Error fetching document ${path}:`, error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [path]);

    return { data, loading };
}
