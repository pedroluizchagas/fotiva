import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  studio_name: string | null;
  is_admin: boolean;
};

/**
 * Retorna o User autenticado ou `null` se não há sessão.
 * Cacheado por request (`React.cache`) — chamar várias vezes é barato.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) return null;

  const user = await db.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      email: true,
      name: true,
      studio_name: true,
      is_admin: true,
    },
  });

  return user;
});

/**
 * Garante User autenticado. Redireciona para `/sign-in` quando ausente.
 * Use no início de Server Actions e páginas protegidas.
 */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  return user;
}
