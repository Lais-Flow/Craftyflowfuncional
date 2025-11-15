
'use client';

import { useCollection, useConfig } from '@/lib/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Material, Pedido, Produto } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { BarChart, CheckCircle, Circle, DollarSign, Flower2, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Bar as RechartsBar, BarChart as RechartsBarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { useMemo } from 'react';


function StatCard({ title, value, icon, loading, description }: { title: string; value: string | number; icon?: React.ReactNode, loading?: boolean, description?: string }) {
  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-1/2" />
        ) : (
          <>
            <div className="text-2xl font-bold">{value}</div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

const chartData = [
  { month: "Jan", desktop: 186 },
  { month: "Fev", desktop: 305 },
  { month: "Mar", desktop: 237 },
  { month: "Abr", desktop: 73 },
  { month: "Mai", desktop: 209 },
  { month: "Jun", desktop: 214 },
]

const chartConfig = {
  desktop: {
    label: "Vendas",
    color: "hsl(var(--primary))",
  },
}


export default function DashboardPage() {
    const { data: materiais, loading: materiaisLoading } = useCollection<Material>('materiais');
    const { data: produtos, loading: produtosLoading } = useCollection<Produto>('produtos');
    const { data: pedidos, loading: pedidosLoading } = useCollection<Pedido>('pedidos');
    const { config, loading: configLoading } = useConfig();
    
    const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

    const dashboardData = useMemo(() => {
        const agora = new Date();
        const mesAtual = agora.getMonth();
        const anoAtual = agora.getFullYear();

        const pedidosAtivos = pedidos.filter(p => p.status !== 'Concluído' && p.status !== 'Cancelado').length;

        const pedidosDoMes = pedidos.filter(p => {
            const dataPedido = (p.dataPedido as any)?.toDate();
            return dataPedido && dataPedido.getMonth() === mesAtual && dataPedido.getFullYear() === anoAtual;
        });
        
        const pedidosConcluidosDoMes = pedidosDoMes.filter(p => p.status === 'Concluído');
        
        const receitaNoMes = pedidosConcluidosDoMes.reduce((acc, p) => acc + (p.total ?? 0), 0);
        
        const ticketMedio = pedidosConcluidosDoMes.length > 0 ? receitaNoMes / pedidosConcluidosDoMes.length : 0;
        
        const totalOrcamentos = pedidosDoMes.filter(p => p.status === 'Orçamento aguardando aprovação' || p.status === 'Cancelado').length;
        const totalPedidosFechados = pedidosDoMes.filter(p => p.status !== 'Orçamento aguardando aprovação' && p.status !== 'Cancelado').length;
        const conversao = totalOrcamentos + totalPedidosFechados > 0 ? (totalPedidosFechados / (totalOrcamentos + totalPedidosFechados)) * 100 : 0;

        return {
            pedidosAtivos,
            receitaNoMes,
            ticketMedio,
            conversao
        }

    }, [pedidos]);
    
    const isLoading = pedidosLoading || produtosLoading || materiaisLoading || configLoading;


  return (
    <div className="space-y-6">
       <Card className="border p-6 shadow-soft" style={{ background: 'var(--welcome-grad)' }}>
          <div className="flex items-center gap-4">
            <div className="bg-white/80 p-3 rounded-full">
              <Flower2 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Bem-vinda(o)!</h3>
              <p className="text-sm text-muted-foreground">Aqui está o resumo do seu negócio hoje.</p>
            </div>
          </div>
       </Card>
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
            title="Pedidos Ativos"
            value={dashboardData.pedidosAtivos}
            loading={isLoading}
            icon={<ShoppingBag className="h-4 w-4 text-muted-foreground" />}
            description="Pedidos em aberto."
        />
        <StatCard 
            title="Receita no mês"
            value={formatCurrency(dashboardData.receitaNoMes)}
            loading={isLoading}
            icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
            description="Total de pedidos concluídos."
        />
        <StatCard 
            title="Ticket médio"
            value={formatCurrency(dashboardData.ticketMedio)}
            loading={isLoading}
            icon={<Users className="h-4 w-4 text-muted-foreground" />}
            description="Valor médio por pedido."
        />
        <StatCard 
            title="Conversão"
            value={`${dashboardData.conversao.toFixed(0)}%`}
            loading={isLoading}
            icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
            description="De orçamentos para vendas."
        />
      </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 shadow-soft">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Vendas (7 dias)</CardTitle>
                  <CardDescription>Tudo dentro do prazo.</CardDescription>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Estoque OK</Badge>
            </CardHeader>
            <CardContent>
               <ChartContainer config={chartConfig} className="min-h-64 w-full">
                <RechartsBarChart accessibilityLayer data={chartData}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                    tickFormatter={(value) => value.slice(0, 3)}
                  />
                  <YAxis hide={true} />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <RechartsBar
                    dataKey="desktop"
                    fill="var(--color-desktop)"
                    radius={8}
                  />
                </RechartsBarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card className="shadow-soft">
            <CardHeader>
                <CardTitle>Checklist Rápido</CardTitle>
                <CardDescription>Siga estes passos para configurar sua loja.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                    {materiais.length > 0 ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Circle className="h-5 w-5 text-muted-foreground/30" />}
                    <span>Cadastrar seus primeiros materiais.</span>
                </div>
                <div className="flex items-center gap-3">
                    {produtos.length > 0 ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Circle className="h-5 w-5 text-muted-foreground/30" />}
                    <span>Criar seu primeiro produto.</span>
                </div>
                <div className="flex items-center gap-3">
                     {config?.empresaWhatsapp ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Circle className="h-5 w-5 text-muted-foreground/30" />}
                    <span>Configurar seu WhatsApp.</span>
                </div>
                 <div className="flex items-center gap-3">
                    {config?.catalogoAtivo ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Circle className="h-5 w-5 text-muted-foreground/30" />}
                    <span>Ativar o catálogo público.</span>
                </div>
            </CardContent>
          </Card>
       </div>
    </div>
  );
}
