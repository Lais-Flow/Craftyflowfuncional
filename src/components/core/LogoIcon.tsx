
'use client';

import { cn } from '@/lib/utils';
import Image from 'next/image';

interface LogoIconProps extends React.HTMLAttributes<HTMLDivElement> {
    className?: string;
    logoUrl?: string;
}

export function LogoIcon({ className, logoUrl: customLogoUrl, ...props }: LogoIconProps) {
  const logoUrl = customLogoUrl || '/logo.png'; 

  return (
    <div className={cn("relative h-10 w-10", className)} {...props}>
        <Image
            src={logoUrl}
            alt="Logo"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className={cn('rounded-full object-cover')}
            data-ai-hint="logo"
            key={logoUrl}
        />
    </div>
  );
}
