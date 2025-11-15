'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Pedido, PedidoStatusAgenda, Cliente } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Calendar as CalendarIcon,
  List,
  Grid3x3,
  Plus,
  Clock,
  User,
  CheckCircle2,
  Circle,
  ArrowRight,
  PlusCircle,
  CalendarPlus,
  ListTodo,
  FileText,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { useState, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useItemModal } from '@/hooks/use-item-modal';
import { useCollection } from '@/lib/hooks';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue
} from '@/components/ui/select';

type Compromisso = {
  id: number;
  titulo: string;
  data: string;
  hora?: string;
  cliente?: string;
  observacoes?: string;
}

type Tarefa = {
  id: number;
  texto: string;
  concluida: boolean;
  prioridade: 'alta' | 'media' | 'baixa';
}

const prioridadeConfig = {
  alta: 'bg-destructive/10 text-destructive border-destructive/20',
  media: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  baixa: 'bg-blue-100 text-blue-800 border-blue-200',
}

const statusConfig: { [key in Exclude<PedidoStatusAgenda, 'A Fazer' | 'Cancelado'>]: { color: string } } = {
  'Pendente': { color: 'bg-yellow-500' },
  'Em Andamento': { color: 'bg-purple-500' },
  'Concluído': { color: 'bg-green-500' },
};

export default function AgendaPage() {
  const itemModal = useItemModal();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');

  const { data: pedidosData, loading: pedidosLoading } = useCollection<Pedido>('pedidos');
  const { data: clientesData, loading: clientesLoading } = useCollection<Cliente>('clientes');

  // --- Dados de Exemplo para Compromissos e Tarefas ---
  const [compromissos] = useState<Compromisso[]>([
    { id: 1, titulo: 'Retirada do Pedido #1028', data: '2024-09-02', hora: '14:00', cliente: 'Juliana' },
    { id: 2, titulo: 'Definir cores do Kit Maternidade', data: '2024-09-05', hora: '10:30', cliente: 'Carla' },
  ]);

  const [tarefas, setTarefas] = useState<Tarefa[]>([
    { id: 1, texto: 'Comprar linha rosa bebê e azul marinho', concluida: false, prioridade: 'alta' },
    { id: 2, texto: 'Postar fotos dos novos laços no Instagram', concluida: true, prioridade: 'media' },
    { id: 3, texto: 'Pesquisar novos modelos de amigurumi', concluida: false, prioridade: 'baixa' },
    { id: 4, texto: 'Responder orçamentos pendentes', concluida: false, prioridade: 'alta' }
  ]);
  // --- Fim dos Dados de Exemplo ---

  const getClienteNome = useCallback((clienteId?: string) => {
    if (!clienteId) return 'Cliente não informado';
    if (clientesLoading) return 'Carregando...';
    const cliente = clientesData.find(c => c.id === clienteId);
    return cliente?.nome || 'Cliente não encontrado';
  }, [clientesData, clientesLoading]);

  // ===== Estados / utilitários para navegação mensal e filtros =====
  const [mesAtual, setMesAtual] = useState<number>(new Date().getUTCMonth()); // 0-11
  const [anoAtual, setAnoAtual] = useState<number>(new Date().getUTCFullYear());
  const [statusSelecionado, setStatusSelecionado] = useState<"Todos" | "Pendente" | "Em Andamento" | "Concluído">("Todos");
  const [busca, setBusca] = useState<string>("");

  const toJSDate = (value: any): Date | null => {
    try {
      if (!value) return null;
      if (typeof value?.toDate === "function") return value.toDate(); // Firestore Timestamp
      if (typeof value?.seconds === "number") return new Date(value.seconds * 1000);
      const d = new Date(value);
      return isNaN(d.getTime()) ? null : d;
    } catch { return null; }
  };

  const monthNameLong = (y:number, m:number) =>
    new Date(Date.UTC(y, m, 1)).toLocaleString("pt-BR", { month: "long", timeZone: "UTC" });

  // Qual data de referência: entrega -> pedido -> createdAt -> updatedAt
  const resolvePedidoDate = (p: Pedido): Date | null => {
    return (
      toJSDate((p as any).dataEntrega) ||
      toJSDate((p as any).dataPedido) ||
      toJSDate((p as any).createdAt) ||
      toJSDate((p as any).updatedAt) ||
      null
    );
  };

  // Mapa de status da produção (mesma base que seu Kanban)
  const mapStatusAgenda = (status: string | undefined, statusAgenda?: PedidoStatusAgenda | null) => {
    const statusMap: { [key: string]: PedidoStatusAgenda | null } = {
      'Orçamento aguardando aprovação': 'Pendente',
      'Aguardando Sinal': 'Pendente',
      'Aprovado': 'Em Andamento',
      'Em produção': 'Em Andamento',
      'Aguardando retirada': 'Concluído',
      'Enviado': 'Concluído',
      'Concluído': 'Concluído',
      'Cancelado': null,
    };
    const s = statusAgenda ?? (status ? statusMap[status] ?? 'Pendente' : 'Pendente');
    if (!s || s === 'A Fazer' || s === 'Cancelado') return null;
    return s as Exclude<PedidoStatusAgenda, 'A Fazer' | 'Cancelado'>;
  };

  const formatBRL = (v?: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v ?? 0);

  const gotoMesAnterior = () => {
    if (mesAtual === 0) { setMesAtual(11); setAnoAtual(a => a - 1); }
    else setMesAtual(m => m - 1);
  };
  const gotoProxMes = () => {
    if (mesAtual === 11) { setMesAtual(0); setAnoAtual(a => a + 1); }
    else setMesAtual(m => m + 1);
  };

  // ===== Cálculo filtrado do mês + KPIs =====
  const { pedidosMes, porStatus, kpis } = useMemo(() => {
    const start = new Date(Date.UTC(anoAtual, mesAtual, 1, 0, 0, 0));
    const end   = new Date(Date.UTC(anoAtual, mesAtual + 1, 0, 23, 59, 59));

    const arr: Pedido[] = [];
    let pend = 0, anda = 0, conc = 0, totalValor = 0;

    const q = busca.trim().toLowerCase();

    pedidosData.forEach(p => {
      const d = resolvePedidoDate(p);
      if (!d || d < start || d > end) return;

      const s = mapStatusAgenda(p.status, p.statusAgenda);
      if (!s) return;

      if (statusSelecionado !== "Todos" && s !== statusSelecionado) return;

      const nomeCliente = getClienteNome(p.clienteId)?.toLowerCase() || "";
      const tema = (p.tema || "").toLowerCase();
      if (q && !(nomeCliente.includes(q) || tema.includes(q))) return;

      arr.push(p);

      totalValor += Number(p.total ?? 0);
      if (s === "Pendente") pend++;
      if (s === "Em Andamento") anda++;
      if (s === "Concluído") conc++;
    });

    const porStatus = {
      "Pendente": arr.filter(p => mapStatusAgenda(p.status, p.statusAgenda) === "Pendente"),
      "Em Andamento": arr.filter(p => mapStatusAgenda(p.status, p.statusAgenda) === "Em Andamento"),
      "Concluído": arr.filter(p => mapStatusAgenda(p.status, p.statusAgenda) === "Concluído"),
    } as const;

    const kpis = {
      totalPedidos: arr.length,
      pendentes: pend,
      emAndamento: anda,
      concluidos: conc,
      valorTotal: totalValor,
    };

    return { pedidosMes: arr, porStatus, kpis };
  }, [pedidosData, mesAtual, anoAtual, statusSelecionado, busca, getClienteNome]);

  const toggleTarefa = (id: number) => {
    setTarefas(tarefas.map(tarefa =>
      tarefa.id === id ? { ...tarefa, concluida: !tarefa.concluida } : tarefa
    ));
  };

  const movePedido = async (pedidoId: string, from: PedidoStatusAgenda, to: PedidoStatusAgenda) => {
    try {
      const pedidoRef = doc(db, 'pedidos', pedidoId);
      await updateDoc(pedidoRef, { statusAgenda: to });
      toast({
        title: 'Status do Pedido Atualizado!',
        description: 'O pedido foi movido para a nova coluna.',
        variant: 'success'
      });
    } catch (error) {
      console.error('Erro ao mover pedido:', error);
      toast({
        title: 'Erro!',
        description: 'Não foi possível atualizar o status do pedido.',
        variant: 'destructive'
      });
    }
  };

  // === Mantendo seu KanbanCard ===
  const KanbanCard = ({ pedido, column }: { pedido: Pedido, column: PedidoStatusAgenda }) => (
    <Card className="shadow-soft mb-3 transition-shadow hover:shadow-md rounded-xl">
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-semibold text-foreground truncate">{getClienteNome(pedido.clienteId)}</h4>
          <span className="text-sm text-primary font-medium">
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.total ?? 0)}
          </span>
        </div>
        <p className="text-muted-foreground text-sm mb-3 truncate">{pedido.tema || 'Sem tema'}</p>
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <span>
            Prazo: {pedido.dataEntrega
              ? new Date((pedido.dataEntrega as any).seconds * 1000)
                  .toLocaleDateString('pt-BR', { timeZone: 'UTC' })
              : 'N/D'}
          </span>
          {column !== 'Concluído' && (
            <Button
              onClick={() => {
                const toColumn: PedidoStatusAgenda = column === 'Pendente' ? 'Em Andamento' : 'Concluído';
                movePedido(pedido.id!, column, toColumn);
              }}
              variant="ghost"
              size="icon"
              className="text-primary hover:text-primary/80 h-6 w-6"
              title={`Mover para ${column === 'Pendente' ? 'em andamento' : 'concluído'}`}
            >
              <ArrowRight size={16} />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  // === Pedidos (produção) com navegação mensal, filtros e KPIs ===
  const renderPedidos = () => {
    if (pedidosLoading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      );
    }

    const statusOrder: Exclude<PedidoStatusAgenda, 'A Fazer' | 'Cancelado'>[] =
      statusSelecionado === "Todos"
        ? ['Pendente', 'Em Andamento', 'Concluído']
        : [statusSelecionado];

    return (
      <div className="space-y-6">
        {/* Navegação mensal + filtros */}
        <Card className="shadow-soft">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={gotoMesAnterior} className="rounded-xl">
                <ChevronLeft size={18}/>
              </Button>
              <CardTitle className="capitalize">
                {monthNameLong(anoAtual, mesAtual)} {anoAtual}
              </CardTitle>
              <Button variant="outline" size="icon" onClick={gotoProxMes} className="rounded-xl">
                <ChevronRight size={18}/>
              </Button>

              {/* Alternativamente permitir escolher mês/ano direto */}
              <div className="hidden md:flex items-center gap-2 ml-2">
                <Select value={String(mesAtual)} onValueChange={(v)=>setMesAtual(Number(v))}>
                  <SelectTrigger className="w-36 rounded-xl">
                    <SelectValue placeholder="Mês" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({length:12},(_,i)=>(
                      <SelectItem key={i} value={String(i)}>
                        {new Date(Date.UTC(2024,i,1)).toLocaleString('pt-BR',{month:'long'})}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={String(anoAtual)} onValueChange={(v)=>setAnoAtual(Number(v))}>
                  <SelectTrigger className="w-28 rounded-xl">
                    <SelectValue placeholder="Ano" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Liste anos úteis (ex.: atual-2..atual+1) */}
                    {Array.from({length:4},(_,k)=>anoAtual-2+k).map(y=>(
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={busca}
                onChange={(e)=>setBusca(e.target.value)}
                placeholder="Buscar por cliente ou tema…"
                className="w-full sm:w-56 rounded-xl"
              />
              <Select value={statusSelecionado} onValueChange={(v:any)=>setStatusSelecionado(v)}>
                <SelectTrigger className="w-48 rounded-xl">
                  <SelectValue placeholder="Filtrar status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Todos">Todos</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                  <SelectItem value="Concluído">Concluído</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="outline" className="flex items-center gap-1 rounded-xl">
                <Filter size={14}/> {pedidosMes.length}
              </Badge>
            </div>
          </CardHeader>

          {/* Estatísticas mensais */}
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Card className="rounded-xl">
                <CardContent className="p-3 text-center">
                  <div className="text-xs text-muted-foreground">Pedidos no mês</div>
                  <div className="text-2xl font-bold">{kpis.totalPedidos}</div>
                </CardContent>
              </Card>
              <Card className="rounded-xl">
                <CardContent className="p-3 text-center">
                  <div className="text-xs text-yellow-700">Pendentes</div>
                  <div className="text-2xl font-bold">{kpis.pendentes}</div>
                </CardContent>
              </Card>
              <Card className="rounded-xl">
                <CardContent className="p-3 text-center">
                  <div className="text-xs text-purple-700">Em Andamento</div>
                  <div className="text-2xl font-bold">{kpis.emAndamento}</div>
                </CardContent>
              </Card>
              <Card className="rounded-xl">
                <CardContent className="p-3 text-center">
                  <div className="text-xs text-green-700">Concluídos</div>
                  <div className="text-2xl font-bold">{kpis.concluidos}</div>
                </CardContent>
              </Card>
              <Card className="rounded-xl md:col-auto col-span-2">
                <CardContent className="p-3 text-center">
                  <div className="text-xs text-muted-foreground">Valor Total</div>
                  <div className="text-xl md:text-2xl font-bold">{formatBRL(kpis.valorTotal)}</div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Listagem por status (cards compactos e responsivos) */}
        {statusOrder.map(status => {
          const lista =
            status === 'Pendente' ? porStatus['Pendente']
            : status === 'Em Andamento' ? porStatus['Em Andamento']
            : porStatus['Concluído'];

          return (
            <div key={status}>
              <h3 className="text-lg font-semibold mb-3 px-1 flex items-center gap-2">
                <span className={cn("w-3 h-3 rounded-full", statusConfig[status]?.color)} />
                <span className="text-sidebar-foreground">{status}</span>
                <Badge variant="outline" className="ml-2 rounded-xl">{lista.length}</Badge>
              </h3>

              {lista.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {lista.map(pedido => (
                    <KanbanCard key={pedido.id} pedido={pedido} column={status} />
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                  <p>Nenhum pedido aqui.</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderCalendario = () => (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle>Próximos Compromissos</CardTitle>
        <CardDescription>Visualize seus agendamentos.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {compromissos.map(compromisso => (
          <div key={compromisso.id} className="flex items-start gap-4 p-4 bg-muted/50 rounded-xl border shadow-soft">
            <div className="px-3 py-2 rounded-lg text-center min-w-16 shadow-soft text-sidebar-foreground dark:text-pink-900" style={{ backgroundColor: '#ffeef2' }}>
              <div className="text-sm">{new Date(compromisso.data).toLocaleDateString('pt-BR', { day: '2-digit', timeZone: 'UTC' })}</div>
              <div className="text-xs font-bold uppercase">{new Date(compromisso.data).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })}</div>
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="font-semibold text-foreground">{compromisso.titulo}</h4>
              {compromisso.cliente && <p className="text-muted-foreground text-sm flex items-center gap-1.5"><User size={12}/> {compromisso.cliente}</p>}
              {compromisso.observacoes && <p className="text-muted-foreground text-sm flex items-center gap-1.5"><FileText size={12}/> {compromisso.observacoes}</p>}
            </div>
            <div className="text-right">
              {compromisso.hora && <div className="text-primary font-semibold">{compromisso.hora}</div>}
              <div className="text-xs text-muted-foreground">{new Date(compromisso.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );

  const renderTarefas = () => (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle>Lista de Tarefas</CardTitle>
        <CardDescription>Gerencie suas tarefas manuais aqui.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {tarefas.map(tarefa => (
          <div key={tarefa.id} className={cn(
            "flex items-center gap-3 p-3 rounded-xl border",
            tarefa.concluida ? 'bg-green-100/50 border-green-200/50' : 'bg-muted/50'
          )}>
            <Button onClick={() => toggleTarefa(tarefa.id)} variant="ghost" size="icon" className="h-8 w-8 rounded-full">
              {tarefa.concluida ? (
                <CheckCircle2 className="text-green-500" size={20} />
              ) : (
                <Circle className="text-muted-foreground/60" size={20} />
              )}
            </Button>
            <span className={cn("flex-1", tarefa.concluida ? 'line-through text-muted-foreground' : 'text-foreground')}>
              {tarefa.texto}
            </span>
            <Badge variant="outline" className={cn("text-xs", prioridadeConfig[tarefa.prioridade])}>
              {tarefa.prioridade}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );

  const renderDashboard = () => {
    const pedidosAtivos = pedidosData.filter(p => p.status !== 'Concluído' && p.status !== 'Cancelado').length;

    if (pedidosLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-soft text-center" style={{ backgroundColor: '#FFE8F3' }}>
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-sidebar-foreground dark:text-pink-900">Pedidos Ativos</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
            <div className="h-16 w-16 rounded-full flex items-center justify-center" style={{ backgroundColor: '#F8BBD9' }}>
              <div className="text-3xl font-bold text-sidebar-foreground dark:text-pink-900">{pedidosAtivos}</div>
            </div>
            <p className="text-sidebar-foreground/80 dark:text-pink-900/80 text-sm">Em progresso</p>
          </CardContent>
        </Card>
        <Card className="shadow-soft text-sidebar-foreground dark:text-purple-900 text-center" style={{ backgroundColor: '#F0E2F0' }}>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Compromissos Hoje</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
            <div className="h-16 w-16 rounded-full flex items-center justify-center" style={{ backgroundColor: '#E1BEE7' }}>
              <div className="text-3xl font-bold">{compromissos.length}</div>
            </div>
            <p className="text-sidebar-foreground/80 dark:text-purple-900/80 text-sm">Agendados</p>
          </CardContent>
        </Card>
        <Card className="shadow-soft text-center" style={{ backgroundColor: '#CDEBDD', color: '#4a3e46' }}>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Tarefas Pendentes</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
            <div className="h-16 w-16 rounded-full flex items-center justify-center" style={{ backgroundColor: '#B2D8C0' }}>
              <div className="text-3xl font-bold">{tarefas.filter(t => !t.concluida).length}</div>
            </div>
            <p className="text-sm" style={{color: 'rgba(74, 62, 70, 0.8)'}}>Para fazer</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Agenda</h1>
          <p className="text-muted-foreground">
            Gerencie pedidos, compromissos e tarefas em um só lugar.
          </p>
        </div>
        <Button
          onClick={itemModal.onOpen}
          className="bg-[#CDEBDD] text-[#4a3e46] hover:bg-[#CDEBDD]/90 rounded-xl shadow-soft w-full sm:w-auto font-quicksand"
        >
          <PlusCircle className="mr-2 h-4 w-4" /> Novo Item
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList
          className="grid w-full grid-cols-2 md:grid-cols-4 h-auto bg-transparent p-0 gap-2"
        >
          <TabsTrigger value="dashboard" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><Grid3x3 className="mr-2 h-4 w-4" />Dashboard</TabsTrigger>
          <TabsTrigger value="pedidos" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><ListTodo className="mr-2 h-4 w-4" />Pedidos</TabsTrigger>
          <TabsTrigger value="compromissos" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><CalendarIcon className="mr-2 h-4 w-4" />Compromissos</TabsTrigger>
          <TabsTrigger value="tarefas" className="rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[#e6c1cf] data-[state=inactive]:bg-[#ffeef2] data-[state=active]:text-[#696259] data-[state=inactive]:text-[#7E776B] dark:data-[state=inactive]:bg-highlight/30 dark:data-[state=inactive]:text-foreground"><List className="mr-2 h-4 w-4" />Tarefas</TabsTrigger>
        </TabsList>

        <div className="mt-6">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'pedidos' && renderPedidos()}
          {activeTab === 'compromissos' && renderCalendario()}
          {activeTab === 'tarefas' && renderTarefas()}
        </div>
      </Tabs>
    </div>
  );
}
