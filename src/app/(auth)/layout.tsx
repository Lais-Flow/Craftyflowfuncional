import { Logo } from '@/components/core/Logo';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
       <div className="mb-8">
        <Logo isLink={false} />
      </div>
      {children}
    </main>
  );
}
