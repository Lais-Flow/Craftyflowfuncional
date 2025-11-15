
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { LogoIcon } from './LogoIcon';

interface LogoProps {
  className?: string;
  isLink?: boolean;
  empresaNome?: string;
  empresaSlogan?: string;
  empresaLogoUrl?: string;
}

export function Logo({ 
  className, 
  isLink = true, 
  empresaNome, 
  empresaSlogan,
  empresaLogoUrl
}: LogoProps) {

  const nome = empresaNome || 'Craftyflow';
  const slogan = empresaSlogan || (empresaNome ? '' : 'Light - Orders');

  const logoContent = (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <LogoIcon logoUrl={empresaLogoUrl} />
      <div className='flex flex-col items-center'>
        <span className="font-sans font-bold text-xl text-foreground leading-tight">{nome}</span>
        {slogan && <span className="text-xs text-muted-foreground leading-tight">{slogan}</span>}
      </div>
    </div>
  );

  if (isLink) {
    return (
      <Link href="/dashboard" className="text-foreground">
        {logoContent}
      </Link>
    );
  }

  return logoContent;
}
