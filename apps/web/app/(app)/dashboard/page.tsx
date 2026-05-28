import { requireUser } from '@/lib/auth';
import { AppShell } from '@/components/layout/AppShell';
import { t } from '@/lib/i18n';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name.split(' ')[0];

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">
            {t('Olá, {nome} 👋', { nome: firstName })}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Visão geral do seu estúdio. Em construção — métricas reais entram na F03.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Faturamento do mês', value: 'R$ 0,00' },
            { label: 'Eventos futuros', value: '0' },
            { label: 'Total de clientes', value: '0' },
            { label: 'Pagamentos pendentes', value: 'R$ 0,00' },
          ].map((card) => (
            <div key={card.label} className="card">
              <div className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                {card.label}
              </div>
              <div className="mt-2 text-2xl font-extrabold tracking-tight">{card.value}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-500">
            Próximos passos do projeto
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>• F01 — Auth completo (signup, login, reset, perfil).</li>
            <li>• F02 — CRUD de clientes com busca.</li>
            <li>• F03 — Eventos com 4 status e agenda.</li>
            <li>• F04 — Pagamentos com transações atômicas.</li>
            <li>• F05 — Galerias com Sharp + R2.</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
