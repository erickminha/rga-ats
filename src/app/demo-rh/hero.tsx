import type { ReactNode } from 'react';
import { br, today } from './model';

export const heroAction =
  'inline-flex h-11 items-center gap-2 rounded-lg bg-[#f9c82b] px-4 text-sm font-bold text-[#161d27] hover:bg-[#ffda60]';

export function Hero({
  company,
  title,
  description,
  children,
}: {
  company: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="rga-hero flex flex-wrap items-end justify-between gap-5 p-5 sm:p-7">
      <div className="min-w-0">
        <p className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#d4e7f6]">
          <span className="size-2 rounded-full bg-[#f9c82b]" />
          {company}
        </p>
        <h1 className="text-white! text-2xl font-semibold sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-[#d4e7f6]">{description}</p>
        <p className="mt-3 text-xs text-[#d4e7f6]">{br(today)}</p>
      </div>
      {children}
    </header>
  );
}
