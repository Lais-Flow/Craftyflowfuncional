'use client';

import { useEffect, useMemo, useState } from "react";
import {
  Timestamp,
  arrayUnion,
  doc,
  updateDoc,
  onSnapshot,
  DocumentData,
} from "firebase/firestore";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { db } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useFinanceiroModal } from "@/hooks/use-financeiro-modal";
import { useConfig } from "@/lib/hooks";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Loader2,
  PlusCircle,
  Trash2,
  Printer,
  FileWarning,
} from "lucide-react";

/* ================= Utils ================= */

const formatCurrency = (value?: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);

function normalizePhoneBR(phone?: string) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return null;
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function firstName(name?: string) {
  if (!name) return "cliente";
  return name.trim().split(/\s+/)[0];
}

function buildPendingMsg(pedido: any, valor: number, empresa: string) {
  const nome = firstName(pedido?.cliente?.nome);
  const numero = pedido?.numeroPedido ?? "";
  const valorFmt = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);

  return (
    `Oi, ${nome}! Tudo bem? 💗\n\n` +
    `Passando para lembrar que há um valor em aberto de ${valorFmt} ` +
    `referente ao pedido ${numero} da ${empresa}.\n\n` +
    `Se já tiver feito o pagamento, por favor desconsidere esta mensagem. ` +
    `Qualquer dúvida, fico à disposição. Obrigada! 🌸`
  );
}

/** Faz o download programático de um Blob como arquivo */
async function downloadResponseAsFile(resp: Response, fallbackName: string) {
  const blob = await resp.blob();

  // tenta extrair nome do header Content-Disposition (se existir)
  let fileName = fallbackName;
  const dispo = resp.headers.get("Content-Disposition") || resp.headers.get("content-disposition");
  if (dispo) {
    const match = /filename\*=UTF-8''([^;]+)|filename="?([^"]+)"?/i.exec(dispo);
    const nameFromHeader = decodeURIComponent((match?.[1] || match?.[2] || "")).trim();
    if (nameFromHeader) fileName = nameFromHeader;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ============ Schemas (forms) ============ */

const pagamentoSchema = z.object({
  valor: z.coerce.number().min(0.01, "O valor deve ser maior que zero."),
  descricao: z.string().optional(),
});
type PagamentoFormData = z.infer<typeof pagamentoSchema>;

const despesaSchema = z.object({
  valor: z.coerce.number().min(0.01, "O valor deve ser maior que zero."),
  descricao: z.string().min(1, "A descrição é obrigatória."),
});
type DespesaFormData = z.infer<typeof despesaSchema>;

/* ============ Componente principal ============ */

export const FinanceiroModal = () => {
  const { isOpen, onClose, pedido: pedidoFromHook } = useFinanceiroModal();
  const { toast } = useToast();
  const { config } = useConfig();
  const companyName = config?.empresaNome ?? "Sua empresa";

  // estado local com snapshot em tempo real do pedido
  const [pedido, setPedido] = useState<any | null>(pedidoFromHook || null);

  const [isPrinting, setIsPrinting] = useState(false);
  const [isWarning, setIsWarning] = useState(false);

  // assina o doc do pedido quando o modal abre
  useEffect(() => {
    if (!isOpen || !pedidoFromHook?.id) {
      setPedido(pedidoFromHook || null);
      return;
    }

    const ref = doc(db, "pedidos", pedidoFromHook.id);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as DocumentData;
        setPedido({ id: snap.id, ...data });
      }
    });

    return () => unsub();
  }, [isOpen, pedidoFromHook?.id]);

  const pagamentoForm = useForm<PagamentoFormData>({
    resolver: zodResolver(pagamentoSchema),
    defaultValues: { valor: 0, descricao: "" },
  });

  const despesaForm = useForm<DespesaFormData>({
    resolver: zodResolver(despesaSchema),
    defaultValues: { valor: 0, descricao: "" },
  });

  const balanco = useMemo(() => {
    if (!pedido) {
      return {
        totalPedido: 0,
        totalPago: 0,
        totalDespesas: 0,
        restanteAPagar: 0,
        balancoFinal: 0,
        custoTotalProducaoItens: 0,
      };
    }

    const totalPedido = pedido?.total ?? 0;
    const totalPago = pedido?.pagamentos?.reduce((acc: number, p: any) => acc + (p?.valor || 0), 0) ?? 0;
    const totalDespesas = pedido?.despesas?.reduce((acc: number, d: any) => acc + (d?.valor || 0), 0) ?? 0;

    const custoTotalProducaoItens =
      (pedido?.itens || []).reduce((acc: number, item: any) => {
        const custoItem = (item?.custoProducao || 0) * (item?.quantidade || 1);
        return acc + custoItem;
      }, 0) || 0;

    const restanteAPagar = Math.max(0, totalPedido - totalPago);
    const balancoFinal = totalPago - custoTotalProducaoItens - totalDespesas;

    return { totalPedido, totalPago, totalDespesas, restanteAPagar, balancoFinal, custoTotalProducaoItens };
  }, [pedido]);

  /* ========= Ações (add receita/despesa) ========= */

  async function handleAddPagamento(data: PagamentoFormData) {
    if (!pedido?.id) return;
    try {
      const pedidoRef = doc(db, "pedidos", pedido.id);
      await updateDoc(pedidoRef, {
        pagamentos: arrayUnion({
          id: new Date().toISOString(),
          data: Timestamp.now(),
          valor: data.valor,
          descricao: data.descricao?.trim() || null,
        }),
      });
      toast({ title: "Sucesso!", description: "Pagamento adicionado." });
      pagamentoForm.reset();
      // onSnapshot já atualiza a UI automaticamente
    } catch {
      toast({ variant: "destructive", title: "Erro!", description: "Não foi possível adicionar o pagamento." });
    }
  }

  async function handleAddDespesa(data: DespesaFormData) {
    if (!pedido?.id) return;
    try {
      const pedidoRef = doc(db, "pedidos", pedido.id);
      await updateDoc(pedidoRef, {
        despesas: arrayUnion({
          id: new Date().toISOString(),
          data: Timestamp.now(),
          valor: data.valor,
          descricao: data.descricao,
        }),
      });
      toast({ title: "Sucesso!", description: "Despesa adicionada." });
      despesaForm.reset();
      // onSnapshot já atualiza a UI automaticamente
    } catch {
      toast({ variant: "destructive", title: "Erro!", description: "Não foi possível adicionar a despesa." });
    }
  }

  /* ========== Aviso de pendência (WhatsApp) ========== */

  async function onAvisarPendencia() {
    if (!pedido?.id) return;
    try {
      setIsWarning(true);

      const valor = balanco.restanteAPagar || 0;
      if (valor <= 0) {
        toast({
          variant: "destructive",
          title: "Nada pendente",
          description: "Este pedido não possui valores em aberto.",
        });
        return;
      }

      const rawPhone = pedido?.cliente?.whatsapp;
      const phone = normalizePhoneBR(rawPhone);
      if (!phone) {
        toast({
          variant: "destructive",
          title: "Telefone ausente",
          description: "Não encontrei telefone/WhatsApp do cliente.",
        });
        return;
      }

      const msg = buildPendingMsg(pedido, valor, companyName);
      const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank");

      await updateDoc(doc(db, "pedidos", pedido.id), {
        avisosPendencia: arrayUnion({
          id: new Date().toISOString(),
          canal: "whatsapp",
          telefone: rawPhone ?? null,
          valor,
          mensagem: msg,
          data: Timestamp.now(),
          usuario: "sistema",
        }),
        ultimoAvisoPendenciaAt: Timestamp.now(),
      });

      toast({
        title: "Aviso de pendência",
        description: "Mensagem aberta no WhatsApp e registro salvo.",
      });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "Falha ao enviar aviso",
        description: "Tente novamente em instantes.",
      });
    } finally {
      setIsWarning(false);
    }
  }

  /* ========== Geração de recibos (PDF) ========== */

  const FUNCTION_URL =
    process.env.NEXT_PUBLIC_FUNCTION_URL ??
    "https://southamerica-east1-craftyflow.cloudfunctions.net/gerardocumentopdf";

  /** Recibo parcial (por linha) — usa o valor da linha */
  async function handlePrintReceiptParcial(pagamento: any) {
    if (!pedido) return;
    try {
      setIsPrinting(true);

      const payload = {
        tipoDocumento: "Recibo",
        config: { ...(config || {}) },
        pedido,
        recibo: {
          valor: Number(pagamento?.valor || 0),
          descricao: pagamento?.descricao || "Pagamento parcial",
          dataPagamento: pagamento?.data?.toDate
            ? pagamento.data.toDate().toISOString()
            : new Date().toISOString(),
        },
      };

      const resp = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error("Falha ao gerar recibo parcial");

      // download (sem abrir nova aba)
      await downloadResponseAsFile(
        resp,
        `Recibo ${pedido.numeroPedido ?? ""} - Parcial.pdf`
      );
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Erro ao gerar recibo", description: "Tente novamente." });
    } finally {
      setIsPrinting(false);
    }
  }

  /** Recibo total (rodapé) — força uso do total do pedido */
  async function onGerarReciboTotal() {
    if (!pedido) return;
    if ((pedido?.pagamentos?.length ?? 0) === 0) {
      toast({
        variant: "destructive",
        title: "Sem pagamentos",
        description: "Adicione um pagamento para gerar recibo.",
      });
      return;
    }

    try {
      setIsPrinting(true);

      const payload = {
        tipoDocumento: "Recibo",
        config: { ...(config || {}) },
        pedido,
        recibo: {
          valor: Number(pedido.total || 0), // <- total do pedido
          descricao: "Pagamento total",
          dataPagamento: new Date().toISOString(),
        },
      };

      const resp = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error("Falha ao gerar recibo total");

      await downloadResponseAsFile(
        resp,
        `Recibo ${pedido.numeroPedido ?? ""} - Total.pdf`
      );
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Erro ao gerar recibo", description: "Tente novamente." });
    } finally {
      setIsPrinting(false);
    }
  }

  /* =================== UI =================== */

  if (!pedido) return null;

  const countReceitas = pedido?.pagamentos?.length || 0;
  const countDespesas = pedido?.despesas?.length || 0;

  const pctPago = (() => {
    const total = balanco.totalPedido || 0;
    const pago = balanco.totalPago || 0;
    return Math.min(100, Math.round((pago / Math.max(total, 1)) * 100));
  })();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl flex flex-col max-h-[90vh] overflow-hidden p-0">
        {/* HEADER */}
        <DialogHeader className="p-6 pb-4 rounded-t-lg border-b bg-highlight/30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <DialogTitle className="text-xl font-semibold text-foreground">
                  Financeiro — Pedido {pedido.numeroPedido}
                </DialogTitle>
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium shadow-sm ring-1",
                    pedido.status === "Concluído"
                      ? "bg-white dark:bg-background ring-border"
                      : "bg-muted ring-border"
                  )}
                >
                  {pedido.status === "Concluído" ? "Concluído" : "Em andamento"}
                </span>
              </div>
              <DialogDescription className="text-sm text-muted-foreground">
                Receitas, despesas e saldo deste pedido.
              </DialogDescription>
            </div>
          </div>

          {/* Progresso */}
          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1 text-muted-foreground">
              <span>{pctPago}% pago</span>
              <span>
                {formatCurrency(balanco.totalPago)} de {formatCurrency(balanco.totalPedido)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full ring-1 ring-border overflow-hidden bg-background">
              <div
                className="h-full rounded-full transition-all bg-primary"
                style={{ width: `${pctPago}%` }}
              />
            </div>
          </div>
        </DialogHeader>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-muted/30">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Pedido", value: balanco.totalPedido, tone: "base" },
              { label: "Total Pago", value: balanco.totalPago, tone: "ok" },
              { label: "Restante", value: balanco.restanteAPagar, tone: "warn" },
              { label: "Balanço", value: balanco.balancoFinal, tone: balanco.balancoFinal >= 0 ? "ok" : "err" },
            ].map((kpi, i) => (
              <Card
                key={i}
                className={cn(
                  "border shadow-sm text-center",
                  kpi.tone === "base"
                    ? "bg-card"
                    : kpi.tone === "ok"
                    ? "bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-900"
                    : kpi.tone === "warn"
                    ? "bg-yellow-50 dark:bg-yellow-950/50 border-yellow-200 dark:border-yellow-900"
                    : "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900"
                )}
              >
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                    {kpi.label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <p
                    className={cn(
                      "text-lg font-bold",
                      kpi.tone === "err" ? "text-destructive" : "text-foreground"
                    )}
                  >
                    {formatCurrency(kpi.value)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* TABS */}
          <Tabs defaultValue="pagamentos" className="mt-2">
            <TabsList className="grid w-full grid-cols-2 p-1 rounded-xl bg-highlight/40">
              <TabsTrigger
                value="pagamentos"
                className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                Receitas
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary-foreground">
                  {countReceitas}
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="despesas"
                className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                Despesas
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary-foreground">
                  {countDespesas}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* RECEITAS */}
            <TabsContent value="pagamentos" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base text-foreground">
                    Adicionar Nova Receita
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...pagamentoForm}>
                    <form
                      onSubmit={pagamentoForm.handleSubmit(handleAddPagamento)}
                      className="flex flex-col sm:flex-row sm:items-end gap-2"
                    >
                      <FormField
                        control={pagamentoForm.control}
                        name="valor"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-muted-foreground">Valor Recebido</FormLabel>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                R$
                              </span>
                              <Input
                                type="number"
                                step="0.01"
                                inputMode="decimal"
                                className="pl-8 text-right"
                                {...field}
                              />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={pagamentoForm.control}
                        name="descricao"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-muted-foreground">Descrição (Opcional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Ex: Sinal, 2ª parcela" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" disabled={pagamentoForm.formState.isSubmitting}>
                        {pagamentoForm.formState.isSubmitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <PlusCircle className="h-4 w-4" />
                        )}
                        <span className="ml-2 sm:hidden">Adicionar</span>
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              {(pedido.pagamentos?.length ?? 0) === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-6 text-center text-sm text-muted-foreground">
                    Nenhuma receita ainda. Adicione acima para começar.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {pedido.pagamentos!.map((p: any) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-card p-3 shadow-sm ring-1 ring-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-primary-foreground"
                          aria-hidden
                        >
                          R$
                        </span>
                        <div className="leading-tight">
                          <div className="font-medium text-foreground">
                            {p.descricao || "Pagamento recebido"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {p.data?.toDate ? p.data.toDate().toLocaleDateString("pt-BR") : "-"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-green-600 dark:text-green-400">
                          {formatCurrency(p.valor)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Gerar recibo"
                          onClick={() => handlePrintReceiptParcial(p)}
                          disabled={isPrinting}
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Excluir">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* DESPESAS */}
            <TabsContent value="despesas" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base text-foreground">
                    Adicionar Nova Despesa
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...despesaForm}>
                    <form
                      onSubmit={despesaForm.handleSubmit(handleAddDespesa)}
                      className="flex flex-col sm:flex-row sm:items-end gap-2"
                    >
                      <FormField
                        control={despesaForm.control}
                        name="descricao"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-muted-foreground">Descrição da Despesa</FormLabel>
                            <FormControl>
                              <Input placeholder="Ex: Motoboy, Material extra" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={despesaForm.control}
                        name="valor"
                        render={({ field }) => (
                          <FormItem className="w-full sm:w-40">
                            <FormLabel className="text-muted-foreground">Valor</FormLabel>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                R$
                              </span>
                              <Input type="number" step="0.01" inputMode="decimal" className="pl-8 text-right" {...field} />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" disabled={despesaForm.formState.isSubmitting}>
                        {despesaForm.formState.isSubmitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <PlusCircle className="h-4 w-4" />
                        )}
                        <span className="ml-2 sm:hidden">Adicionar</span>
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>

              {(pedido.despesas?.length ?? 0) === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-6 text-center text-sm text-muted-foreground">
                    Nenhuma despesa lançada. Adicione acima para começar.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {pedido.despesas!.map((d: any) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-lg bg-card p-3 shadow-sm ring-1 ring-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10 text-destructive"
                          aria-hidden
                        >
                          R$
                        </span>
                        <div className="leading-tight">
                          <div className="font-medium text-foreground">
                            {d.descricao}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {d.data?.toDate ? d.data.toDate().toLocaleDateString("pt-BR") : "-"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-destructive">{formatCurrency(d.valor)}</span>
                        <Button variant="ghost" size="icon" title="Excluir">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* FOOTER */}
        <DialogFooter className="p-4 bg-background/80 backdrop-blur border-t rounded-b-lg">
          <div className="flex w-full flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              {balanco.restanteAPagar > 0 ? (
                <>Restam {formatCurrency(balanco.restanteAPagar)} a receber.</>
              ) : (
                <>Pagamento concluído 🎉</>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={balanco.restanteAPagar <= 0 || isWarning}
                onClick={onAvisarPendencia}
              >
                {isWarning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileWarning className="mr-2 h-4 w-4" />}
                Avisar Pendência
              </Button>

              {/* Recibo TOTAL (usa o valor total do pedido) */}
              <Button
                variant="outline"
                size="sm"
                onClick={onGerarReciboTotal}
                disabled={isPrinting || (pedido.pagamentos?.length ?? 0) === 0}
              >
                {isPrinting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
                Gerar Recibo
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
