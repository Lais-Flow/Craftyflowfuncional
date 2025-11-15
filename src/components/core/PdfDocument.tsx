
'use client';

import { Page, Text, View, Document, StyleSheet, Font, Image } from '@react-pdf/renderer';
import type { Pedido, Config, Cliente } from '@/types';
import { formatarTempoProducao } from '@/lib/formatters';
import type { Timestamp } from 'firebase/firestore';

// --- Registro das Fontes ---
Font.register({
  family: 'Nunito',
  fonts: [
    { src: '/fonts/Nunito-Regular.ttf' },
    { src: '/fonts/Nunito-SemiBold.ttf', fontWeight: 600 },
    { src: '/fonts/Nunito-Bold.ttf', fontWeight: 'bold' },
  ],
});
Font.register({
    family: 'Playfair Display',
    fonts: [
      { src: '/fonts/PlayfairDisplay-Bold.ttf', fontWeight: 'bold' },
    ],
});
// --- Fim do Registro das Fontes ---


const styles = StyleSheet.create({
  page: {
    fontFamily: 'Nunito',
    fontSize: 9,
    padding: 30,
    color: '#424242',
    backgroundColor: '#FFFFFF',
  },
  header: {
    textAlign: 'center',
    marginBottom: 15,
  },
  companyName: {
    fontFamily: 'Playfair Display',
    fontSize: 20,
    fontWeight: 'bold',
  },
  companyLogo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    objectFit: 'cover',
    alignSelf: 'center',
    marginBottom: 5,
  },
  contactInfo: {
    fontSize: 8,
    color: '#555555',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: '#EAEAEA',
    marginVertical: 10,
  },
  documentTitleContainer: {
    textAlign: 'center',
  },
  documentTitle: {
    fontSize: 14,
  },
  clientSection: {
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderRadius: 5,
    marginVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  clientColumn: {
      flexBasis: '48%',
      gap: 2,
  },
  clientInfo: {
    flexDirection: 'row',
  },
  clientLabel: {
    fontWeight: 'bold',
    marginRight: 3,
  },
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 5,
  },
  infoColumn: {
    flexBasis: '32%',
    gap: 4,
  },
  infoItem: {},
  infoLabel: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  infoValue: {
    fontSize: 9,
  },
  sectionTitleContainer: {
      textAlign: 'center',
      marginVertical: 8,
  },
  sectionTitle: {
      fontSize: 12,
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAEA',
    backgroundColor: '#F9F9F9',
  },
  tableHeaderCell: {
    padding: 5,
    fontWeight: 'bold',
    fontSize: 9,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAEA',
  },
  tableCell: {
    padding: 5,
  },
  colDescription: { width: '45%' },
  colTime: { width: '15%', textAlign: 'center' },
  colPrice: { width: '15%', textAlign: 'right' },
  colQty: { width: '10%', textAlign: 'center' },
  colTotal: { width: '15%', textAlign: 'right', fontWeight: 'bold' },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  summaryBox: {
    width: '40%',
    gap: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontWeight: 'bold',
    fontSize: 11,
    borderTopWidth: 1,
    borderTopColor: '#AAAAAA',
    marginTop: 3,
    paddingTop: 3,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
  },
  footerText: {
      fontSize: 8,
      color: '#555555'
  },
  footerInfoSection: {
      marginBottom: 8,
  },
  footerInfoTitle: {
      fontWeight: 'bold',
      fontSize: 9,
      marginBottom: 2,
  },
  footerInfoContent: {
      fontSize: 8.5,
      whiteSpace: 'pre-wrap',
  },
  pageNumber: {
    position: 'absolute',
    fontSize: 8,
    bottom: 15,
    left: 0,
    right: 30,
    textAlign: 'right',
    color: 'grey',
  },
});

const formatCurrency = (value?: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const formatDate = (date?: Date | Timestamp) => {
    if (!date) return 'N/A';
    const jsDate = date instanceof Date ? date : date.toDate();
    return jsDate.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

interface PdfDocumentProps {
    pedido: Pedido;
    config: Config;
    tipoDocumento: string;
}

export const PdfDocument = ({ 
    pedido: pedidoProp, 
    config: configProp, 
    tipoDocumento = 'Orçamento' 
}: PdfDocumentProps) => {
    
    // Define valores padrão para evitar erros se os props forem nulos/undefined
    const pedido = pedidoProp || {};
    const config = configProp || {};

    // Usa desestruturação com valores padrão para acessar as propriedades com segurança
    const { 
        cliente = {} as Cliente, 
        itens = [],
        subtotal = 0,
        frete = 0,
        descontoGeral = 0,
        total = 0,
        numeroPedido = '',
        dataPedido
    } = pedido;

    const highlightColor = config.pdfHighlightColor ?? '#D81B60';

    return (
        <Document title={`${tipoDocumento} - ${numeroPedido}`}>
            <Page size="A4" style={styles.page}>
                {/* Cabeçalho */}
                <View style={styles.header}>
                    {config.empresaLogoUrl && <Image src={config.empresaLogoUrl} style={styles.companyLogo} />}
                    <Text style={styles.companyName}>{config.empresaNome || 'Nome da Empresa'}</Text>
                    <View style={styles.contactInfo}>
                        <Text>{config.empresaWhatsapp}</Text>
                        <Text>{config.empresaEmail}</Text>
                    </View>
                </View>

                <View style={styles.separator} />
                <View style={styles.documentTitleContainer}>
                    <Text style={{ ...styles.documentTitle, color: highlightColor }}>
                        {tipoDocumento} {numeroPedido}
                    </Text>
                </View>

                {/* Dados do Cliente */}
                <View style={styles.clientSection}>
                    <View style={styles.clientColumn}>
                         <View style={styles.clientInfo}><Text style={styles.clientLabel}>Cliente:</Text><Text>{cliente.nome || ''}</Text></View>
                         <View style={styles.clientInfo}><Text style={styles.clientLabel}>CPF/CNPJ:</Text><Text>{cliente.cpfCnpj || ''}</Text></View>
                    </View>
                     <View style={styles.clientColumn}>
                         <View style={styles.clientInfo}><Text style={styles.clientLabel}>Email:</Text><Text>{cliente.email || ''}</Text></View>
                         <View style={styles.clientInfo}><Text style={styles.clientLabel}>WhatsApp:</Text><Text>{cliente.whatsapp || ''}</Text></View>
                    </View>
                </View>
                
                 {/* Tabela de Itens */}
                <View style={styles.table}>
                    <View style={{...styles.tableHeader, backgroundColor: `${highlightColor}1A`}} fixed>
                        <Text style={{...styles.tableHeaderCell, ...styles.colDescription}}>Descrição</Text>
                        {config.pdfExibirTempo && <Text style={{...styles.tableHeaderCell, ...styles.colTime}}>Tempo</Text>}
                        <Text style={{...styles.tableHeaderCell, ...styles.colPrice}}>Preço Unit.</Text>
                        <Text style={{...styles.tableHeaderCell, ...styles.colQty}}>Qtd.</Text>
                        <Text style={{...styles.tableHeaderCell, ...styles.colTotal, color: highlightColor}}>Total</Text>
                    </View>
                    {itens.map((item, index) => (
                        <View key={index} style={styles.tableRow} wrap={false}>
                           <Text style={{...styles.tableCell, ...styles.colDescription}}>{item.nome}</Text>
                            {config.pdfExibirTempo && <Text style={{...styles.tableCell, ...styles.colTime}}>{formatarTempoProducao(item.tempoProducaoMinutos)}</Text>}
                            <Text style={{...styles.tableCell, ...styles.colPrice}}>{formatCurrency(item.precoUnitario)}</Text>
                            <Text style={{...styles.tableCell, ...styles.colQty}}>{item.quantidade}</Text>
                            <Text style={{...styles.tableCell, ...styles.colTotal, color: highlightColor}}>{formatCurrency(item.precoUnitario * item.quantidade)}</Text>
                        </View>
                    ))}
                </View>

                {/* Resumo Financeiro */}
                <View style={styles.summaryContainer}>
                    <View style={styles.summaryBox}>
                        <View style={styles.summaryRow}><Text>Subtotal:</Text><Text>{formatCurrency(subtotal)}</Text></View>
                        <View style={styles.summaryRow}><Text>Frete:</Text><Text>{formatCurrency(frete)}</Text></View>
                         <View style={styles.summaryRow}>
                            <Text>Desconto:</Text>
                            <Text>- {formatCurrency(subtotal * (descontoGeral/100))}</Text>
                        </View>
                        <View style={styles.summaryTotalRow}><Text>Total:</Text><Text style={{color: highlightColor}}>{formatCurrency(total)}</Text></View>
                    </View>
                </View>


                {/* Rodapé */}
                <View style={styles.footer} fixed>
                     <View style={styles.footerInfoSection}>
                        {config.pdfFormasPagamento && <View style={{marginBottom: 4}}><Text style={styles.footerInfoTitle}>Formas de Pagamento</Text><Text style={styles.footerInfoContent}>{config.pdfFormasPagamento}</Text></View>}
                        {config.pdfCondicoesPagamento && <View style={{marginBottom: 4}}><Text style={styles.footerInfoTitle}>Condições</Text><Text style={styles.footerInfoContent}>{config.pdfCondicoesPagamento}</Text></View>}
                        {config.pdfInformacoesAdicionais && <View><Text style={styles.footerInfoTitle}>Informações Adicionais</Text><Text style={styles.footerInfoContent}>{config.pdfInformacoesAdicionais}</Text></View>}
                    </View>
                    <View style={styles.separator} />
                    <View style={styles.footerText}><Text>Data do Documento: {formatDate(dataPedido)}</Text></View>
                    <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
                </View>

            </Page>
        </Document>
    )
};

    