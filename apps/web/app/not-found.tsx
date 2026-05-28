import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="text-6xl">🔍</div>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-sm text-zinc-500">A página que você procura não existe ou foi movida.</p>
      <Link href="/" className="btn-primary">
        Voltar ao início
      </Link>
    </main>
  );
}
