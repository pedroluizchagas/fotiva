import Link from 'next/link';

export const metadata = { title: 'Entrar' };

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <div className="card space-y-6">
        <div>
          <div className="text-2xl font-black text-brand-500">FOTIVA</div>
          <h1 className="mt-2 text-xl font-bold">Entrar</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Em construção. O fluxo de autenticação será implementado na F01.
          </p>
        </div>

        <form className="space-y-4" aria-disabled="true">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              disabled
              className="w-full rounded-lg border border-white/10 bg-[#161616] px-4 py-2 text-sm text-zinc-300 outline-none focus:border-brand-500"
              placeholder="voce@email.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-bold uppercase tracking-wide text-zinc-500">
              Senha
            </label>
            <input
              id="password"
              type="password"
              disabled
              className="w-full rounded-lg border border-white/10 bg-[#161616] px-4 py-2 text-sm text-zinc-300 outline-none focus:border-brand-500"
              placeholder="********"
            />
          </div>
          <button type="button" disabled className="btn-primary w-full">
            Entrar (em breve)
          </button>
        </form>

        <div className="text-center text-sm text-zinc-500">
          Ainda não tem conta?{' '}
          <Link href="/sign-up" className="text-brand-500 hover:underline">
            Criar agora
          </Link>
        </div>
      </div>
    </main>
  );
}
