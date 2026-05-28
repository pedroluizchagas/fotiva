import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <header className="space-y-3">
        <div className="text-4xl font-black tracking-tight text-brand-500">FOTIVA</div>
        <h1 className="text-3xl font-bold sm:text-5xl">
          Seu estúdio na palma da mão.
        </h1>
        <p className="mx-auto max-w-xl text-base text-zinc-400">
          Agenda, clientes, parcelas, galerias e contratos em um único app
          em português brasileiro. Sem planilha. Sem inglês. Sem dólar.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/sign-up" className="btn-primary px-8 py-3">
          Começar trial de 14 dias
        </Link>
        <Link href="/sign-in" className="btn-ghost px-8 py-3">
          Já tenho conta
        </Link>
      </div>

      <p className="text-xs text-zinc-600">
        Sem cartão de crédito · Cancele quando quiser
      </p>

      <footer className="mt-8 text-xs text-zinc-700">
        v0.1.0 · em desenvolvimento ·{' '}
        <Link href="/api/health" className="underline hover:text-zinc-500">
          health
        </Link>
      </footer>
    </main>
  );
}
