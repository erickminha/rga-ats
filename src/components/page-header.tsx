/**
 * Page title block (docs/09 §3): 20/28 at 500, sentence-case subtitle in ink-2.
 * `actions` sits top-right, sharing the md control height with everything else.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="rga-page-header flex flex-wrap items-end justify-between gap-5 px-4 pb-5 pt-6 sm:px-8 sm:pb-6 sm:pt-9">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-3">
          <span aria-hidden="true" className="rga-page-header__marker" />
          Workspace RGA
        </div>
        <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.025em] text-ink sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-5 text-ink-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="rga-page-header__actions flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
