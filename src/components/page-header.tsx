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
    <header className="rga-page-header flex flex-wrap items-end justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
      <div className="min-w-0">
        <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.025em] text-ink sm:text-[28px]">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-sm leading-5 text-ink-2">{subtitle}</p> : null}
      </div>
      {actions ? <div className="rga-page-header__actions flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
