
'use client';

import { Logo } from "@/components/core/Logo";
import { useConfig } from "@/lib/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Facebook, Instagram } from "lucide-react";
import Link from "next/link";
import { LogoIcon } from "@/components/core/LogoIcon";
import { Button } from "@/components/ui/button";

// Função para analisar HSL e retornar [h, s, l] como números
const parseHsl = (hslString?: string): [number, number, number] => {
  if (!hslString) return [340, 82, 52]; // Cor padrão se não houver
  const match = hslString.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (match) {
    return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])];
  }
  return [340, 82, 52]; // Cor padrão em caso de falha
};


export default function CatalogoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { config, loading: configLoading } = useConfig();

  // Lógica de cores refinada
  const [h, s, l] = parseHsl(config?.pdfHighlightColor);
  const isLightColor = l > 65; // Consideramos "clara" se a luminosidade for alta

  // Se a cor for clara, use-a como fundo e escureça para o primário (botões)
  // Se for escura, clareie MUITO para o fundo e mantenha a original para o primário
  const primaryColor = `${h} ${s}% ${isLightColor ? Math.max(l - 20, 10) : l}%`;
  const backgroundColor = `${h} ${s}% ${isLightColor ? Math.min(l + 15, 98) : 97}%`;


  return (
    <>
      <style jsx global>{`
        :root {
          --catalogo-primary: ${primaryColor};
          --catalogo-bg: ${backgroundColor};
        }
        .catalogo-page {
          background-color: hsl(var(--catalogo-bg));
        }
        .catalogo-page .catalogo-button {
          background-color: hsl(var(--catalogo-primary));
          color: white;
        }
         .catalogo-page .catalogo-button:hover {
          opacity: 0.9;
        }
      `}</style>
      <div className="min-h-screen bg-background catalogo-page">
        <header className="py-4 border-b bg-transparent">
          <div className="container mx-auto grid grid-cols-[auto,1fr,auto] items-center gap-2">
            {configLoading ? (
              <>
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-1 justify-self-center">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="flex gap-2 justify-self-end">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              </>
            ) : (
             <>
                <div className="justify-self-start">
                    <LogoIcon logoUrl={config?.empresaLogoUrl} className="h-12 w-12" />
                </div>
                <div className="text-center justify-self-center overflow-hidden">
                    <h1 className="font-quicksand font-semibold text-lg md:text-2xl tracking-tight text-foreground whitespace-nowrap">{config?.empresaNome}</h1>
                    <p className="text-[10px] sm:text-xs text-muted-foreground whitespace-nowrap">{config?.empresaSlogan}</p>
                </div>
                <div className="flex items-center gap-1 justify-self-end">
                    {config?.empresaFacebook && (
                        <Button asChild variant="ghost" size="icon" className="rounded-full catalogo-button text-white h-8 w-8">
                            <Link href={`https://facebook.com/${config.empresaFacebook}`} target="_blank">
                                <Facebook className="h-4 w-4"/>
                                <span className="sr-only">Facebook</span>
                            </Link>
                        </Button>
                    )}
                    {config?.empresaInstagram && (
                         <Button asChild variant="ghost" size="icon" className="rounded-full catalogo-button text-white h-8 w-8">
                            <Link href={`https://instagram.com/${config.empresaInstagram.replace('@', '')}`} target="_blank">
                                <Instagram className="h-4 w-4"/>
                                <span className="sr-only">Instagram</span>
                            </Link>
                        </Button>
                    )}
                </div>
             </>
            )}
          </div>
        </header>
        <main className="container mx-auto p-4 md:p-8">
          {children}
        </main>
        <footer className="py-4 border-t mt-8 bg-transparent">
          <div className="container mx-auto text-center text-sm text-muted-foreground">
              <p>&copy; {new Date().getFullYear()} {config?.empresaNome || 'CraftyFlow'}. Todos os direitos reservados.</p>
          </div>
        </footer>
      </div>
    </>
  );
}
