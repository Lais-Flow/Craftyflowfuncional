
'use client';

import type { Pedido, Config } from '@/types';
import type { Timestamp } from 'firebase/firestore';
import { Building2, Phone, Globe, Instagram, Mail, Facebook, User, CaseSensitive, Package, Info, Truck, Star } from 'lucide-react';

const formatCurrency = (value?: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const formatDate = (date?: Date | Timestamp, includeTime = false) => {
    if (!date) return 'N/A';
    const jsDate = date instanceof Date ? date : date.toDate();
    const options: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC'
    };
    if (includeTime) {
        options.hour = '2-digit';
        options.minute = '2-digit';
    }
    return jsDate.toLocaleDateString('pt-BR', options).replace(',', ' -');
};

interface PdfLayoutProps {
  pedido: Partial<Pedido>;
  config: Partial<Config>;
  tipoDocumento?: string;
}

export const PedidoPdfLayout = ({
  pedido,
  config,
  tipoDocumento = 'Orçamento',
}: PdfLayoutProps) => {
  const highlightColor = config.pdfHighlightColor ?? '#D81B60';
  
  const descontoGeralValor = (pedido.subtotal ?? 0) * ((pedido.descontoGeral ?? 0) / 100);

  return (
    <div className="bg-white p-4 sm:p-10 font-sans text-sm text-gray-700 shadow-lg mx-auto" style={{ width: '100%', minHeight: '297mm', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-grow">
        {/* Cabeçalho */}
        <header className="text-center mb-4">
          {config.empresaLogoUrl && (
            <img src={config.empresaLogoUrl} alt="Logo" className="w-20 h-20 object-contain mx-auto mb-2" data-ai-hint="logo" style={{ maxWidth: '100%', height: 'auto' }}/>
          )}
          <p className="text-gray-600 italic">{config.empresaSlogan || 'Amor em cada pedacinho de papel!'}</p>
        </header>
  
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs mt-6 mb-4">
          {/* Coluna Esquerda - Empresa */}
          <div className="space-y-1">
              <p className="font-bold">{config.empresaNome || 'Miba Papelaria'}</p>
              <p className="flex items-center gap-2"><Phone size={12}/> {config.empresaWhatsapp || '96703-4542'}</p>
              <p className="flex items-center gap-2"><Globe size={12}/> {config.empresaSite || 'bit.ly/MibaCreative'}</p>
              <p className="flex items-center gap-2"><Instagram size={12}/> {config.empresaInstagram || 'mibapapelaria'}</p>
          </div>
          {/* Coluna Direita - Contato */}
          <div className="space-y-1">
              <p className="font-bold">{config.empresaResponsavel || 'Responsável não informado'}</p>
              <p className="flex items-center gap-2"><CaseSensitive size={12}/> {config.empresaCpfCnpj || '49.434.425/0001-06'}</p>
              <p className="flex items-center gap-2"><Mail size={12}/> {config.empresaEmail || 'mibapersonalizados@hotmail.com'}</p>
              <p className="flex items-center gap-2"><Facebook size={12}/> {config.empresaFacebook || 'mibapapelaria'}</p>
          </div>
        </div>
        <p className="text-xs">{config.empresaEndereco || 'Rua Professor Eulálio de Arruda Mello, s/n, Jardim São Bernardo, São Paulo, SP, 04844-310'}</p>
        
        <div className="h-px mt-4" style={{ backgroundColor: highlightColor }} />
        
        {/* Título do Documento */}
        <div className="text-center my-5">
          <h2 className="text-lg font-bold" style={{ color: highlightColor }}>
            {tipoDocumento} ({pedido.numeroPedido})
          </h2>
        </div>
  
        {/* Dados do Cliente */}
        <section className="bg-gray-100 p-3 rounded-md text-xs grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
            <p><strong>Cliente:</strong> {pedido.cliente?.nome}</p>
            <p><strong>Razão social:</strong> {pedido.cliente?.nome}</p>
            <p><strong>CNPJ:</strong> {pedido.cliente?.cpfCnpj}</p>
            <p><strong>Whatsapp:</strong> {pedido.cliente?.whatsapp}</p>
            <p><strong>E-mail:</strong> {pedido.cliente?.email}</p>
            <p className="col-span-1 sm:col-span-2"><strong>Endereço:</strong> {pedido.cliente?.endereco}</p>
        </section>
  
        {/* Informações Básicas do Pedido */}
        <section className="mt-4">
            <h3 className="text-center font-bold mb-3" style={{color: highlightColor}}>Informações do Pedido</h3>
            <div className="bg-gray-50 p-3 rounded-md text-xs grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                <p><strong>Data da Entrega:</strong> {formatDate(pedido.dataEntrega, true)}</p>
                {pedido.validadeOrcamento && <p><strong>Validade da Proposta:</strong> {formatDate(pedido.validadeOrcamento)}</p>}
                {pedido.tema && <p><strong>Tema:</strong> {pedido.tema}</p>}
                {pedido.hasQuantidadeMinima && <p><strong>Qtd. Mínima:</strong> {pedido.quantidadeMinima} unidades</p>}
                <p><strong>Entrega/Retirada:</strong> {pedido.isEntrega ? `Entrega` : 'Retirada no local'}</p>
                {pedido.isEntrega && pedido.localEntrega && <p className="col-span-1 sm:col-span-2"><strong>Local de Entrega:</strong> {pedido.localEntrega}</p>}
                {pedido.dadosPersonalizar && <p className="col-span-1 sm:col-span-2"><strong>Dados para Personalização:</strong> {pedido.dadosPersonalizar}</p>}
            </div>
        </section>
        
        {/* Tabela de Produtos */}
        <section className="mt-4">
          <h3 className="text-center font-bold mb-3" style={{color: highlightColor}}>Produtos e Serviços</h3>
          <div className="flow-root">
            <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
              <div className="inline-block min-w-full py-2 align-middle">
                <table className="min-w-full divide-y divide-gray-300 text-xs" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ backgroundColor: `${highlightColor.replace(')', ', 0.2)').replace('hsl', 'hsla')}` }}>
                      <th scope="col" className="w-1/2 py-3.5 pl-4 pr-3 text-left font-semibold text-gray-900 sm:pl-0">Descrição</th>
                      <th scope="col" className="px-3 py-3.5 text-right font-semibold text-gray-900">Preço Unit.</th>
                      <th scope="col" className="px-3 py-3.5 text-center font-semibold text-gray-900">Qtd.</th>
                      <th scope="col" className="py-3.5 pl-3 pr-4 text-right font-semibold text-gray-900 sm:pr-0">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(pedido.itens || []).map((item, index) => (
                      <tr key={index}>
                        <td className="py-4 pl-4 pr-3 text-gray-900 sm:pl-0">
                          <p className="font-semibold">{item.nome}</p>
                          {item.descricao && <p className="text-gray-500">{item.descricao}</p>}
                        </td>
                        <td className="px-3 py-4 text-right text-gray-700">{formatCurrency(item.precoUnitario)}</td>
                        <td className="px-3 py-4 text-center text-gray-700">{item.quantidade}</td>
                        <td className="py-4 pl-3 pr-4 text-right font-medium text-gray-900 sm:pr-0">
                          {formatCurrency((item.precoUnitario || 0) * (item.quantidade || 0))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

  
        {/* Totalizador */}
        <section className="mt-4 flex flex-col items-end text-xs">
           <div className="w-full sm:w-1/2 md:w-1/3">
              <div className="flex justify-between py-1 border-b border-gray-200">
                  <span>Subtotal produtos</span>
                  <span className="font-bold">{formatCurrency(pedido.subtotal)}</span>
              </div>
              {(pedido.descontoGeral ?? 0) > 0 && (
                <div className="flex justify-between py-1 border-b border-gray-200">
                    <span>Desconto ({pedido.descontoGeral}%)</span>
                    <span className="font-bold text-red-500">- {formatCurrency(descontoGeralValor)}</span>
                </div>
              )}
              {(pedido.frete ?? 0) > 0 && (
                 <div className="flex justify-between py-1 border-b border-gray-200">
                    <span>Frete</span>
                    <span className="font-bold">+ {formatCurrency(pedido.frete)}</span>
                </div>
              )}
               <div className="flex justify-between py-1 mt-2 text-base">
                  <span className="font-bold">Total</span>
                  <span className="font-bold" style={{color: highlightColor}}>{formatCurrency(pedido.total)}</span>
              </div>
           </div>
        </section>
      </div>

      {/* Rodapé */}
      <footer className="mt-8 pt-4 border-t-2 text-xs" style={{borderColor: highlightColor}}>
        {config.pdfFormasPagamento && (
          <div className='mb-2'>
            <h4 className="font-bold mb-1" style={{color: highlightColor}}>Forma de pagamento</h4>
            <p>{config.pdfFormasPagamento}</p>
          </div>
        )}
         {config.pdfCondicoesPagamento && (
          <div className='mb-2'>
            <h4 className="font-bold mb-1" style={{color: highlightColor}}>Condições</h4>
            <p>{config.pdfCondicoesPagamento}</p>
          </div>
        )}
         {config.pdfInformacoesAdicionais && (
          <div className='mb-2'>
            <h4 className="font-bold mb-1" style={{color: highlightColor}}>Informações Adicionais</h4>
            <p>{config.pdfInformacoesAdicionais}</p>
          </div>
        )}
        
        {pedido.codigoRastreio && (
             <div className='mt-4'>
                <h4 className="font-bold mb-1" style={{color: highlightColor}}>Rastreio</h4>
                <p>Use o código <strong>{pedido.codigoRastreio}</strong> para acompanhar seu pedido.</p>
            </div>
        )}

        <div className='text-gray-500 mt-4 text-center'>
            <p>Data do Documento: {formatDate(pedido.dataPedido)}</p>
        </div>
        <div className='text-right text-xs text-gray-400 mt-2'>
            Página 1 de 1
        </div>
      </footer>
    </div>
  );
};


// Dados de exemplo para o preview
export const mockData: Partial<Pedido> = {
  numeroPedido: 'Nº 00-2024',
  cliente: {
    nome: 'Cliente Fictício Exemplo',
    email: 'contato@emailficticio.com',
    whatsapp: '(11) 91234-5678',
    cpfCnpj: '00.000.000/0001-00',
    endereco: 'Rua das Flores, 123, Bairro dos Sonhos, Cidade Imaginária - SP, 01234-567'
  },
  dataPedido: new Date(),
  dataEntrega: new Date('2025-08-23T17:59:00'),
  validadeOrcamento: new Date('2025-07-30T23:59:59'),
  itens: [
    { id: '1', nome: 'Produto A (Exemplo)', descricao: 'Detalhe do produto A', quantidade: 2, precoUnitario: 50.0 },
    { id: '2', nome: 'Produto B (Exemplo)', descricao: 'Detalhe do produto B', quantidade: 1, precoUnitario: 75.5 },
    { id: '3', nome: 'Produto C com descrição longa para testar quebra de linha no PDF.', descricao: 'Detalhe do produto C', quantidade: 5, precoUnitario: 10.0 },
    { id: '4', nome: 'Produto D', descricao: 'Detalhes adicionais sobre o produto D.', quantidade: 11, precoUnitario: 6.00 },
    { id: '5', nome: 'Produto E', descricao: 'Detalhes finais do produto E', quantidade: 1, precoUnitario: 6.00 },
  ],
  subtotal: 297.5,
  frete: 15.0,
  descontoGeral: 10,
  total: (297.5 - (297.5 * 0.1)) + 15.0,
  tema: "Floresta Encantada",
  dadosPersonalizar: "Nome: Sofia, Idade: 5 anos. Cores: tons de verde, rosa e dourado.",
  isEntrega: true,
  localEntrega: "Rua das Flores, 123, Apto 4B, Jardim Primavera, São Paulo - SP",
  hasQuantidadeMinima: true,
  quantidadeMinima: 10,
  codigoRastreio: "BR123456789BR"
};
