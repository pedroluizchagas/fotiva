import Link from 'next/link';

export const metadata = { title: 'Criar conta' };

export default function SignUpPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <div className="card space-y-6">
        <div>
          <div className="text-2xl font-black text-brand-500">FOTIVA</div>
          <h1 className="mt-2 text-xl font-bold">Criar conta</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Em construção. O cadastro será implementado na F01 com trial de 14 dias automático.
          </p>
        </div>

        <div className="rounded-lg border border-brand-500/20 bg-brand-500/5 p-4 text-sm text-zinc-300">
          🎯 Plano de implementação completo em <code>docs/spec/features/F01-auth.md</code>.
        </div>

        <div className="text-center text-sm text-zinc-500">
          Já tem conta?{' '}
          <Link href="/sign-in" className="text-brand-500 hover:underline">
            Entrar
          </Link>
        </div>
      </div>
    </main>
  );
}
