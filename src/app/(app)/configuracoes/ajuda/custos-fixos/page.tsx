'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AjudaCustosFixosPage() {
    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-sidebar-foreground">Ajuda: Custos Fixos</h2>
                    <p className="text-muted-foreground">
                        Entenda como calcular os custos da sua estrutura.
                    </p>
                </div>
                <Button asChild variant="outline" size="icon" className="rounded-full border-[#B8DBC5] text-[#B8DBC5] hover:bg-[#B8DBC5]/20 hover:text-sidebar-foreground">
                    <Link href="/configuracoes">
                        <ArrowLeft />
                        <span className="sr-only">Voltar</span>
                    </Link>
                </Button>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Como calcular os Custos Fixos de Estrutura?</CardTitle>
                    <CardDescription>
                        Inclua os gastos mensais necessários para manter sua operação funcionando. Use valores médios mensais.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 text-muted-foreground break-words">
                    <div>
                        <h4 className="font-semibold text-foreground mb-2">O que entra no cálculo?</h4>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Aluguel (total ou proporcional ao espaço usado no negócio)</li>
                            <li>Luz, água, gás, internet e telefone (somente a parte usada no trabalho)</li>
                            <li>Condomínio, IPTU, limpeza/manutenção do espaço</li>
                            <li>DAS (imposto mensal do MEI ou Simples Nacional)</li>
                            <li>Taxas fixas de bancos/maquininha, se houver (não incluir taxas por venda aqui)</li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-semibold text-foreground mb-2">Se você trabalha em casa:</h4>
                        <p>Estime a porcentagem do espaço e/ou do uso destinado ao negócio (ex.: 25% da casa ou 30% da cozinha) e aplique essa proporção sobre as contas. Você também pode definir um “aluguel simbólico” para o ambiente de trabalho.</p>
                    </div>
                    <div>
                        <h4 className="font-semibold text-foreground mb-2">Exemplos rápidos:</h4>
                         <ul className="list-disc list-inside space-y-1">
                            <li>Conta de luz: R$ 200 → 30% usados no ateliê → R$ 60</li>
                            <li>Internet: R$ 100 → 50% uso profissional → R$ 50</li>
                            <li>Espaço equivalente a 1/4 da casa → aluguel simbólico → R$ 300/mês</li>
                        </ul>
                    </div>
                    <div className='p-4 bg-muted rounded-md'>
                        <h4 className="font-semibold text-foreground mb-2">Fórmula prática:</h4>
                        <p className='italic'>Estrutura mensal = (aluguel total/proporcional + contas proporcionais + condomínio/IPTU + limpeza/manutenção + DAS + taxas fixas)</p>
                    </div>
                     <div>
                        <p className="font-semibold text-primary">📌 Objetivo: garantir que cada produto contribua para a manutenção da estrutura, formando um preço justo e sustentável.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
