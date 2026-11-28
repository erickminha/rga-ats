import Link from 'next/link';
import { notFound } from 'next/navigation';
import { btnSecondary } from '@/components/form-controls';
import { isAdmin, requireSession } from '@/lib/session';
import { canViewClientCompanies } from '@/server/client-companies';
import { commercialAccess } from '@/server/commercial/common';

export default async function CommercialLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireSession();
  const [access, agency] = await Promise.all([commercialAccess(ctx), canViewClientCompanies(ctx)]);
  if (!agency || (!access.commercial && !access.finance)) notFound();
  return <div className="min-w-0">
    <nav aria-label="Comercial e financeiro" className="flex flex-wrap gap-2 px-4 pt-5 sm:px-6">
      {access.commercial ? <Link className={btnSecondary} href="/comercial">Oportunidades</Link> : null}
      {access.finance ? <Link className={btnSecondary} href="/comercial/financeiro">Financeiro</Link> : null}
      {isAdmin(ctx) ? <Link className={btnSecondary} href="/comercial/configuracao">Configuração comercial</Link> : null}
    </nav>
    {children}
  </div>;
}
