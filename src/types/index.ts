
import type { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'owner' | 'tester';
  createdAt: Timestamp;
}

export interface Config {
  id?: string;
  // Empresa
  empresaNome?: string;
  empresaResponsavel?: string;
  empresaCpfCnpj?: string;
  empresaWhatsapp?: string;
  empresaEmail?: string;
  empresaEndereco?: string;
  empresaLogoUrl?: string;
  empresaSite?: string;
  empresaSlogan?: string;
  empresaInstagram?: string;
  empresaFacebook?: string;

  // Custos Fixos Mensais
  custoFerramentas?: number;
  custoManutencao?: number;
  custoApoio?: number;
  custoInvestimento?: number;
  proLabore?: number;
  custosFixos?: number; // Novo campo
  
  // Mão de Obra
  maoDeObraBase?: number; // Salário base desejado
  encargoFeriasPorcento?: number; // % para Férias (ex: 8.33)
  encargo13Porcento?: number; // % para 13º (ex: 8.33)

  // Jornada
  diasTrabalhoMes?: number;
  horasTrabalhoDia?: number;

  // Valor final calculado (armazenado para referência)
  valorMinutoBase?: number;

  // Configurações do PDF
  pdfHighlightColor?: string;
  pdfFormasPagamento?: string;
  pdfCondicoesPagamento?: string;
  pdfInformacoesAdicionais?: string;
  pdfExibirTempo?: boolean;

  // Configurações antigas/outras
  catalogoAtivo: boolean;
  setupDone: boolean;
  taxaCartaoPorcento?: number;
}


export interface Material {
  id?: string;
  nome: string;
  unidade: string;
  fornecedor: string;
  valorPacote: number;
  qtdNoPacote: number;
  frete: number;
  valorUnitario: number;
  categoria: string;
  estoqueAtual: number;
  estoqueMinimo: number;
  createdAt: Timestamp;
}

export type PedidoStatus = 
  | 'Orçamento aguardando aprovação' 
  | 'Aguardando Sinal'
  | 'Aprovado' 
  | 'Em produção' 
  | 'Aguardando retirada' 
  | 'Enviado' 
  | 'Concluído' 
  | 'Cancelado';

export type PedidoStatusAgenda = 'Pendente' | 'A Fazer' | 'Em Andamento' | 'Concluído' | 'Cancelado';

export interface Pagamento {
    id: string;
    data: Timestamp;
    valor: number;
    descricao?: string;
}

export interface Despesa {
    id: string;
    data: Timestamp;
    valor: number;
    descricao: string;
}

export interface AvisoPendencia {
    id: string;
    canal: 'whatsapp' | 'email' | 'outro';
    telefone?: string | null;
    valor: number;
    mensagem: string;
    data: Timestamp;
    usuario: string; 
}


export interface Pedido {
  id?: string;
  numeroPedido: string;
  clienteId?: string;
  cliente?: Partial<Cliente>;
  dataPedido: Timestamp | Date;
  dataEntrega?: Timestamp | Date;
  status: PedidoStatus;
  tema?: string;
  validadeOrcamento?: Timestamp | Date;
  dadosPersonalizar?: string;
  codigoRastreio?: string;
  isEntrega: boolean;
  localEntrega?: string;
  hasQuantidadeMinima: boolean;
  quantidadeMinima?: number;
  
  itens: {
    id?: string; // ID do produto original, se aplicável
    nome: string;
    descricao?: string;
    quantidade: number;
    precoUnitario: number;
    desconto?: number;
    tempoProducaoMinutos?: number;
  }[];

  descontoGeral?: number;
  frete?: number;
  imagens?: string[];

  subtotal?: number;
  total?: number;
  
  titulo?: string; // Campo antigo, pode ser removido/migrado
  descricao?: string; // Campo antigo, pode ser removido/migrado
  precoBase?: number; // Campo antigo, pode ser removido/migrado
  publicado: boolean; // Campo antigo, pode ser removido/migrado
  itensMateriais: { // Campo antigo, será substituído por `itens`
    materialId: string;
    nome: string;
    quantidade: number;
    valorUnitarioNoMomento: number;
  }[];
  tempoMinutos: number; // Campo antigo, será substituído pela soma do tempo dos itens
  formaPagamento: 'pix' | 'dinheiro' | 'cartao'; // Campo antigo
  margemLucroPorcento: number; // Campo antigo
  createdAt?: Timestamp;
  statusAgenda?: PedidoStatusAgenda;
  
  // Novos campos financeiros
  pagamentos?: Pagamento[];
  despesas?: Despesa[];
  avisosPendencia?: AvisoPendencia[];
  ultimoAvisoPendenciaAt?: Timestamp;
}

export type ClienteStatus = 'Prospect' | 'Cliente ativo' | 'Cliente inativo' | 'VIP';

export interface Cliente {
  id?: string;
  nome: string;
  email?: string;
  whatsapp?: string;
  cpfCnpj?: string;
  observacoes?: string;
  status?: ClienteStatus;
  createdAt: Timestamp;
  // Endereço
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  endereco?: string;
}

export const EnderecoSchema = z.object({
  cep: z.string().optional(),
  logradouro: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
});
export type Endereco = z.infer<typeof EnderecoSchema>;

export type ProdutoTipo = 'artesanato_grafica' | 'confeitaria';

interface ItemCusto {
  materialId: string;
  nome: string;
  unidade: string;
  quantidade: number;
  valorUnitarioNoMomento: number;
}

export interface Produto {
  id?: string;
  titulo: string;
  categoria?: string;
  descricao?: string;
  imagens: string[];
  publicado: boolean;
  createdAt?: Timestamp;

  // Lógica de precificação
  tipo: ProdutoTipo;
  isConfeitaria: boolean;
  
  // Para Artesanato/Gráfica
  tempoProducaoMinutos?: number; 
  
  // Para Confeitaria
  rendimentoReceita?: number; // Quantos itens a receita rende
  
  // Comum a ambos
  itensMateriais: ItemCusto[];
  itensEmbalagens?: ItemCusto[]; // Novo campo de embalagens
  margemLucroPorcento: number;
  perdasPorcento: number;
  taxaCartaoPorcento: number;
  comissaoPorcento: number;
  
  // Preços calculados (armazenados)
  custoTotalMateriais: number;
  custoTotalProducao: number; // Custo de materiais + mão de obra (ou por receita)
  precoFinal: number; // Preço de venda final (seja o sugerido ou o manual)
  precoSugerido: number; // Preço calculado pelo sistema
  precoVendaFinal?: number; // Preço editável pelo usuário
}
