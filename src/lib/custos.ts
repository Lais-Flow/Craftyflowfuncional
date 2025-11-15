import type { Produto } from '@/types';
import type { Config } from '@/types';

export const VALOR_MINUTO_BASE_DEFAULT = 0.50;
export const TAXA_CARTAO_PORCENTO_DEFAULT = 5;

interface PricingInput {
  produto: Partial<Produto>;
  config: Partial<Config>;
}

interface PricingOutput {
  custoMateriais: number;
  custoMaoDeObra: number;
  custoTotal: number;
  precoComLucro: number;
  valorTaxa: number;
  precoFinal: number;
}

export function calcularPreco(input: PricingInput): PricingOutput {
  const { produto, config } = input;

  const valorMinutoBase = config.valorMinutoBase ?? VALOR_MINUTO_BASE_DEFAULT;
  const taxaCartaoPorcento = config.taxaCartaoPorcento ?? TAXA_CARTAO_PORCENTO_DEFAULT;

  const custoMateriais = produto.itensMateriais?.reduce((acc, item) => {
    return acc + (item.valorUnitarioNoMomento * item.quantidade);
  }, 0) ?? 0;

  const custoMaoDeObra = (produto.tempoMinutos ?? 0) * valorMinutoBase;
  
  const custoTotal = custoMateriais + custoMaoDeObra;

  const precoComLucro = custoTotal * (1 + (produto.margemLucroPorcento ?? 0) / 100);

  let valorTaxa = 0;
  if (produto.formaPagamento === 'cartao') {
    valorTaxa = precoComLucro * (taxaCartaoPorcento / 100);
  }

  const precoFinal = precoComLucro + valorTaxa;

  return {
    custoMateriais,
    custoMaoDeObra,
    custoTotal,
    precoComLucro,
    valorTaxa,
    precoFinal,
  };
}
