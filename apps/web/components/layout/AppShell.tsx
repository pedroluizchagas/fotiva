import Link from 'next/link';
import type { ReactNode } from 'react';
import type { AuthUser } from '@/lib/auth';

type Props = {
  user: AuthUser;
  children: ReactNode;
};

/**
 * Shell mínimo para área autenticada. A barra lateral completa
 * (com 10 itens de menu) entra na fase de implementação das features.
 */
export function AppShell({ user, children }: Props) {
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#0A0A0A]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/dashboard" className="text-lg font-black text-brand-500">
            FOTIVA
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-zinc-400 sm:inline">
              {user.studio_name ?? user.name.split(' ')[0]}
            </span>
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-sm font-bold text-white"
              aria-hidden
            >
              {initials}
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
