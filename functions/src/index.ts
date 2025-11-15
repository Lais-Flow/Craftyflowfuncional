
/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as puppeteer from "puppeteer";
import * as admin from "firebase-admin";

admin.initializeApp();

const ORIGENS = [
    "https://6000-firebase-studio-29648931-e1f2-410a-9e12-a9b1c5529f79.cluster-1v1-r3h27p7j6.cloudworkstations.dev",
    "http://localhost:3000",
    "http://localhost:5173",
    "https://craftyflow.web.app",
    "https://craftyflow.firebaseapp.com",
];

const formatCurrency = (value?: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

const generateReceiptHtml = (data: any): string => {
  const { pedido, config, recibo } = data;
  const highlightColor = config.pdfHighlightColor || '#D81B60';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="https://cdn.tailwindcss.com"></script>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Nunito', sans-serif; -webkit-font-smoothing: antialiased; }
      </style>
    </head>
    <body class="bg-white p-10 text-sm text-gray-700" style="width: 210mm; min-height: 297mm; box-sizing: border-box;">
      <header class="text-center mb-6">
        ${config.empresaLogoUrl ? `<img src="${config.empresaLogoUrl}" alt="Logo" class="w-20 h-20 object-contain mx-auto mb-2" />` : ''}
        <p class="font-playfair font-bold text-xl">${config.empresaNome || 'Nome da Empresa'}</p>
        <p class="text-gray-600 text-xs">${config.empresaCpfCnpj || 'CPF/CNPJ'}</p>
        <p class="text-gray-600 text-xs">${config.empresaEndereco || 'Endereço da Empresa'}</p>
      </header>
      
      <div class="h-px my-6" style="background-color: ${highlightColor}"></div>

      <div class="text-center my-6">
        <h2 class="text-xl font-bold uppercase" style="color: ${highlightColor};">Recibo de Pagamento</h2>
      </div>

      <section class="text-base leading-relaxed">
        <p>
          Recebemos de <strong>${pedido.cliente?.nome || 'Cliente não informado'}</strong>,
          portador(a) do CPF/CNPJ ${pedido.cliente?.cpfCnpj || 'não informado'}, a quantia de
          <strong>${formatCurrency(recibo.valor)}</strong>.
        </p>
        <p class="mt-2">
          Este valor é referente a ${recibo.descricao ? `<strong>${recibo.descricao}</strong> do` : ''}
          pedido <strong>${pedido.numeroPedido || ''}</strong>.
        </p>
      </section>

      <section class="mt-12">
        <p>Para clareza, firmamos o presente.</p>
      </section>

      <footer class="absolute bottom-10 left-10 right-10 mt-8 pt-4 text-xs">
        <div class="flex justify-between items-center">
            <div class="text-center">
                <div class="border-t-2 w-48 mx-auto pt-2" style="border-color: ${highlightColor};">
                    <p class="font-bold">${config.empresaNome || 'Nome da Empresa'}</p>
                    <p>${config.empresaCpfCnpj || 'CPF/CNPJ'}</p>
                </div>
            </div>
            <div class="text-center">
                 <p>${new Date(recibo.data).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
            </div>
        </div>
      </footer>
    </body>
    </html>
  `;
}

const generateHtml = (data: any): string => {
  const { pedido, config, tipoDocumento } = data;
  const highlightColor = config.pdfHighlightColor || '#D81B60';

  const itemsHtml = pedido.itens.map((item: any) => `
    <tr class="border-b border-gray-100">
      <td class="p-2 align-top">${item.nome}${item.descricao ? `<br/><span class="text-gray-500 text-[10px]">${item.descricao}</span>` : ''}</td>
      <td class="p-2 text-center align-top">${item.quantidade}</td>
      <td class="p-2 text-right align-top">${formatCurrency(item.precoUnitario)}</td>
      <td class="p-2 text-right font-bold align-top" style="color: ${highlightColor};">${formatCurrency((item.precoUnitario || 0) * (item.quantidade || 0))}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="https://cdn.tailwindcss.com"></script>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Nunito', sans-serif; -webkit-font-smoothing: antialiased; }
        .font-playfair { font-family: 'Playfair Display', serif; }
      </style>
    </head>
    <body class="bg-white p-10 text-sm text-gray-700" style="width: 210mm; min-height: 297mm; box-sizing: border-box;">
      <header class="text-center mb-4">
        ${config.empresaLogoUrl ? `<img src="${config.empresaLogoUrl}" alt="Logo" class="w-20 h-20 object-contain mx-auto mb-2" />` : ''}
        <p class="text-gray-600 italic">${config.empresaSlogan || 'Amor em cada pedacinho de papel!'}</p>
      </header>
      <div class="grid grid-cols-2 gap-8 text-xs mt-6 mb-4">
        <div class="space-y-1">
            <p class="font-bold">${config.empresaNome || 'Miba Papelaria'}</p>
            <p>${config.empresaWhatsapp || '96703-4542'}</p>
            <p>${config.empresaSite || 'bit.ly/MibaCreative'}</p>
            <p>${config.empresaInstagram || 'mibapapelaria'}</p>
        </div>
        <div class="space-y-1">
            <p class="font-bold">${config.empresaResponsavel || 'Responsável não informado'}</p>
            <p>${config.empresaCpfCnpj || '49.434.425/0001-06'}</p>
            <p>${config.empresaEmail || 'mibapersonalizados@hotmail.com'}</p>
            <p>${config.empresaFacebook || 'mibapapelaria'}</p>
        </div>
      </div>
       <p class="text-xs">${config.empresaEndereco || 'Rua Professor Eulálio de Arruda Mello, s/n, Jardim São Bernardo, São Paulo, SP, 04844-310'}</p>
      <div class="h-px mt-4" style="background-color: ${highlightColor}"></div>
      <div class="text-center my-5">
        <h2 class="text-lg font-bold" style="color: ${highlightColor};">${tipoDocumento} (${pedido.numeroPedido})</h2>
      </div>
      <section class="bg-gray-100 p-3 rounded-md text-xs grid grid-cols-2 gap-x-6 gap-y-1">
        <p><strong>Cliente:</strong> ${pedido.cliente?.nome}</p>
        <p><strong>Razão social:</strong> ${pedido.cliente?.nome}</p>
        <p><strong>CNPJ:</strong> ${pedido.cliente?.cpfCnpj}</p>
        <p><strong>Whatsapp:</strong> ${pedido.cliente?.whatsapp}</p>
        <p><strong>E-mail:</strong> ${pedido.cliente?.email}</p>
        <p class="col-span-2"><strong>Endereço:</strong> ${pedido.cliente?.endereco}</p>
      </section>
      <section class="mt-4">
        <table class="w-full text-left table-fixed text-xs">
          <thead>
            <tr style="background-color: ${highlightColor.replace(')', ', 0.2)').replace('hsl', 'hsla')};">
              <th class="p-2 font-bold w-3/5">Descrição</th>
              <th class="p-2 font-bold text-center">Qtd.</th>
              <th class="p-2 font-bold text-right">Preço</th>
              <th class="p-2 font-bold text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
      </section>
      <section class="mt-4 flex flex-col items-end text-xs">
        <div class="w-1/2 md:w-1/3">
           <div class="flex justify-between py-1 border-b border-gray-200">
               <span>Subtotal produtos</span>
               <span class="font-bold">${formatCurrency(pedido.subtotal)}</span>
           </div>
           ${(pedido.descontoGeral ?? 0) > 0 ? `<div class="flex justify-between py-1 border-b border-gray-200"><span>Desconto (${pedido.descontoGeral}%)</span><span class="font-bold text-red-500">- ${formatCurrency((pedido.subtotal || 0) * (pedido.descontoGeral / 100))}</span></div>` : ''}
           ${(pedido.frete ?? 0) > 0 ? `<div class="flex justify-between py-1 border-b border-gray-200"><span>Frete</span><span class="font-bold">+ ${formatCurrency(pedido.frete)}</span></div>` : ''}
            <div class="flex justify-between py-1 mt-2 text-base">
               <span class="font-bold">Total</span>
               <span class="font-bold" style="color: ${highlightColor}">${formatCurrency(pedido.total)}</span>
           </div>
        </div>
     </section>
      <footer class="absolute bottom-10 left-10 right-10 mt-8 pt-4 border-t-2 text-xs" style="border-color: ${highlightColor}">
        ${config.pdfFormasPagamento ? `<div class='mb-2'><h4 class="font-bold mb-1" style="color: ${highlightColor}">Forma de pagamento</h4><p>${config.pdfFormasPagamento}</p></div>` : ''}
        ${config.pdfCondicoesPagamento ? `<div class='mb-2'><h4 class="font-bold mb-1" style="color: ${highlightColor}">Condições</h4><p>${config.pdfCondicoesPagamento}</p></div>` : ''}
        ${config.pdfInformacoesAdicionais ? `<div class='mb-2'><h4 class="font-bold mb-1" style="color: ${highlightColor}">Informações Adicionais</h4><p>${config.pdfInformacoesAdicionais}</p></div>` : ''}
        ${pedido.codigoRastreio ? `<div class='mt-4'><h4 class="font-bold mb-1" style="color: ${highlightColor}">Rastreio</h4><p>Use o código <strong>${pedido.codigoRastreio}</strong> para acompanhar seu pedido.</p></div>` : ''}
      </footer>
    </body>
    </html>
  `;
};

export const gerardocumentopdf = onRequest(
  {
    region: "southamerica-east1",
    cors: ORIGENS,
    timeoutSeconds: 120,
    memory: "1GiB",
  },
  async (req, res) => {
    if (req.method === "OPTIONS") {
        res.status(204).send('');
        return;
    }

    if (req.method !== "POST") {
      res.status(405).send("Use POST");
      return;
    }

    logger.info("Iniciando geração de PDF...", { structuredData: true });

    const sanitizeData = (data: any): any => {
      if (data && typeof data === 'object') {
        if (data.hasOwnProperty('seconds') && data.hasOwnProperty('nanoseconds')) {
          return new Date(data.seconds * 1000).toISOString();
        }
        for (const key in data) {
          data[key] = sanitizeData(data[key]);
        }
      }
      return data;
    }

    const originalData = req.body;
    const sanitizedData = sanitizeData(JSON.parse(JSON.stringify(originalData)));

    if (!sanitizedData || !sanitizedData.pedido || !sanitizedData.config) {
      logger.error("Requisição sem os dados necessários (pedido, config).", { body: sanitizedData });
      res.status(400).send("Bad Request: Missing 'pedido' or 'config' in body.");
      return;
    }

    if (sanitizedData.pedido.dataPedido) {
      sanitizedData.pedido.dataPedido = new Date(sanitizedData.pedido.dataPedido).toLocaleDateString('pt-BR');
    }
    
    let html = '';
    if (sanitizedData.tipoDocumento === 'Recibo' && sanitizedData.recibo) {
        html = generateReceiptHtml(sanitizedData);
    } else {
        html = generateHtml(sanitizedData);
    }


    let browser = null;
    try {
      logger.info("Iniciando Puppeteer...");
      browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
      const page = await browser.newPage();

      logger.info("Definindo conteúdo da página...");
      await page.setContent(html, { waitUntil: "networkidle0" });

      logger.info("Gerando buffer do PDF...");
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: {
          top: "0mm",
          right: "0mm",
          bottom: "0mm",
          left: "0mm",
        },
      });

      logger.info("PDF gerado com sucesso. Enviando resposta...");
      const fileName = `${sanitizedData.tipoDocumento} ${sanitizedData.pedido.numeroPedido}.pdf`.replace(/[/\\?%*:|"<>]/g, '-');
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );
      res.status(200).send(pdfBuffer);
    } catch (error) {
      logger.error("Erro durante a geração do PDF:", error);
      res.status(500).send("Internal Server Error: Could not generate PDF.");
    } finally {
      if (browser) {
        logger.info("Fechando o navegador Puppeteer.");
        await browser.close();
      }
    }
  }
);
