'use server';
/**
 * @fileOverview Um fluxo para buscar informações de endereço a partir de um CEP.
 * - buscarCep - Função que busca o endereço correspondente a um CEP.
 * - Endereco - O tipo de dados para o endereço retornado.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { Endereco } from '@/types';
import { EnderecoSchema } from '@/types';

async function fetchCep(cep: string): Promise<Endereco> {
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    
    if (!response.ok) {
      // Captura erros de rede ou da API (4xx, 5xx)
      throw new Error(`Falha na API ViaCEP com status: ${response.status}`);
    }
    
    const data = await response.json();

    // A API ViaCEP retorna status 200 OK mesmo para CEPs inválidos,
    // mas com um corpo de resposta indicando o erro.
    if (data.erro) {
      // Lança um erro específico para CEP não encontrado, que será tratado no lado do cliente.
      throw new Error('CEP não encontrado');
    }

    return {
      cep: data.cep,
      logradouro: data.logradouro,
      bairro: data.bairro,
      cidade: data.localidade,
      estado: data.uf,
    };
  } catch (error) {
    // Loga o erro detalhado no console do servidor para fins de depuração.
    console.error('Erro detalhado na função fetchCep:', error);
    
    // Relança o erro para que o Genkit Flow o propague para o cliente.
    // Isso permite que o `catch` no componente do lado do cliente funcione como esperado.
    if (error instanceof Error) {
        // Se a mensagem já for amigável (como 'CEP não encontrado'), a usamos.
        // Caso contrário, usamos uma mensagem mais genérica.
        if (error.message === 'CEP não encontrado') {
            throw error;
        }
        throw new Error('Não foi possível conectar ao serviço de busca de CEP.');
    }
    
    // Fallback para erros não padronizados.
    throw new Error('Ocorreu um erro inesperado ao buscar o CEP.');
  }
}

const buscaCepFlow = ai.defineFlow(
  {
    name: 'buscaCepFlow',
    inputSchema: z.string(),
    outputSchema: EnderecoSchema,
  },
  async (cep) => {
    return await fetchCep(cep);
  }
);

export async function buscarCep(cep: string): Promise<Endereco> {
  return buscaCepFlow(cep);
}
