'use client';

import { navigation } from '@/lib/i18n/pt-BR/navigation';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, LogOut } from 'lucide-react';
import { RgaDashboard, RgaJobs, RgaPipeline, RgaTalents, RgaClients, RgaInterviews, RgaTasks, RgaReports, RgaReview, RgaReferrals, RgaSettings, RgaSearch, RgaMore, RgaDisc, RgaAi } from '@/components/ui/rga-icons';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/orb';
import { AskBox } from '@/components/ask-box';

/** Items the mobile floating nav shows directly; the rest live under More. */
const MOBILE_PRIMARY = ['/postings', '/contacts', '/clients', '/tasks'];

// Institutional blue from the RGA palette, used on the selection outline.
const activeAccent = 'ring-1 ring-inset ring-[#1581c9]';

const groups = ['Vagas & Funil', 'Banco de Talentos', 'Clientes & Contratos', 'Operação & Pendências'] as const;

const menu = [
  { href: '/dashboard', label: 'Painel', short: 'Painel', icon: RgaDashboard, group: 'Operação & Pendências' },
  { href: '/postings', label: 'Vagas & Funil', short: 'Vagas', icon: RgaJobs, group: 'Vagas & Funil' },
  { href: '/pipeline', label: 'Funil de recrutamento', short: 'Funil', icon: RgaPipeline, group: 'Vagas & Funil' },
  { href: '/contacts', label: 'Banco de Talentos', short: 'Talentos', icon: RgaTalents, group: 'Banco de Talentos' },
  { href: '/clients', label: 'Clientes & Contratos', short: 'Empresas', icon: RgaClients, group: 'Clientes & Contratos' },
  { href: '/interviews', label: 'Entrevistas', short: 'Agenda', icon: RgaInterviews, group: 'Vagas & Funil' },
  { href: '/disc', label: 'Avaliações DISC', short: 'DISC', icon: RgaDisc, group: 'Banco de Talentos' },
  { href: '/tasks', label: 'Operação & Pendências', short: 'Operação', icon: RgaTasks, group: 'Operação & Pendências' },
  { href: '/reports', label: 'Relatórios', short: 'Relatórios', icon: RgaReports, group: 'Operação & Pendências' },
  { href: '/review', label: 'Revisão de candidaturas', short: 'Revisão', icon: RgaReview, group: 'Vagas & Funil' },
  { href: '/referrals', label: 'Indicações', short: 'Indicações', icon: RgaReferrals, group: 'Banco de Talentos' },
  { href: '/settings', label: 'Configurações', short: 'Config.', icon: RgaSettings, group: 'Operação & Pendências' },
];

export function Sidebar({
  user,
  org,
  signOutAction,
  aiEnabled = false,
  showClients = false,
}: {
  user: { name: string; email: string };
  org: { name: string; logoFileId: string | null };
  signOutAction: () => Promise<void>;
  /** Whether the ask box answers questions (AI on) or only searches. */
  aiEnabled?: boolean;
  showClients?: boolean;
}) {
  const pathname = usePathname();
  const nav = menu.filter((item) => item.href !== '/clients' || showClients);
  const [askOpen, setAskOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTrigger = useRef<HTMLButtonElement>(null);
  const searchFromMore = useRef(false);
  // ⌘K / Ctrl+K opens the ask box from anywhere in the app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setAskOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  /** Search opens the ask box on a plain click; a modified click still opens /search. */
  const openAsk = (href: string, e: React.MouseEvent, fromMore = false) => {
    if (href !== '/search' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    e.preventDefault();
    if (fromMore) {
      searchFromMore.current = true;
      setMoreOpen(false);
    } else {
      setAskOpen(true);
    }
    return true;
  };
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const mobileSignOut = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');
  const go = (href: string) => {
    if (!isActive(href)) setPendingHref(href);
  };
  // The active pill slides to where you're going (transitions.dev "tabs sliding",
  // vertical). It moves on click, before the route resolves, so nav feels instant.
  const pendingLabel = nav.find(({ href }) => href === pendingHref)?.label;

  const primary = MOBILE_PRIMARY.flatMap(href => nav.filter(n => n.href === href));
  const [expanded, setExpanded] = useState<string>(() => nav.find(item => isActive(item.href))?.group ?? groups[0]);
  const overflow = nav.filter((n) => !MOBILE_PRIMARY.includes(n.href));

  return (
    <>
      <a href="#rga-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[400] focus:rounded-field focus:bg-surface focus:p-3 focus:text-ink">Ir para o conteúdo</a>
      <aside className="rga-sidebar sticky top-0 hidden h-dvh w-60 shrink-0 flex-col md:flex">
        <Link href="/dashboard" className="flex items-center gap-3 px-5 pb-5 pt-6">
          {org.logoFileId ? (
            // eslint-disable-next-line @next/next/no-img-element -- organization logo
            <img src={`/api/logo/${org.logoFileId}`} alt="" className="size-11 rounded-xl bg-white object-contain p-1" />
          ) : (
            <span className="rga-display grid size-11 place-items-center rounded-xl bg-[#1581c9] text-sm font-bold text-white">RGA</span>
          )}
          <span className="min-w-0">
            <span className="rga-display block text-lg font-semibold leading-6 text-white">RGA ATS</span>
            <span className="block truncate text-xs text-[#b7c8dc]">{org.name}</span>
          </span>
        </Link>
        <button type="button" onClick={() => setAskOpen(true)} className="mx-3 mb-3 flex items-center gap-2 rounded-xl border border-[#35445a] px-3 py-2.5 text-left text-sm text-[#dce8f5] hover:bg-[#27384b]">
          <RgaSearch size={20} /> <span className="flex-1">Busca global</span><kbd className="text-[10px] text-[#b7c8dc]">Ctrl K</kbd>
        </button>
        <button type="button" onClick={() => setAskOpen(true)} className="mx-3 mb-3 flex items-center gap-2.5 rounded-xl bg-[#6C336E] px-3 py-3 text-left text-white hover:bg-[#7b407d] focus-visible:ring-2 focus-visible:ring-[#F9C82B]">
          <RgaAi size={26} className="shrink-0" />
          <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Assistente IA</span><span className="block text-xs text-white/85">{aiEnabled ? 'Consultar registros' : 'Busca disponível · IA não configurada'}</span></span>
        </button>
        <nav aria-label={navigation.main} className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3">
          {primary.map(({ href, label, group, icon: Icon }) => {
            const children = overflow.filter(item => item.group === group);
            const active = isActive(href) || children.some(item => isActive(item.href));
            return <div key={href}>
              <div className={cn('flex items-center rounded-lg text-sm text-white',active && 'bg-[#304560]')}>
                <Link href={href} className="flex min-h-11 flex-1 items-center gap-2 px-2 font-semibold" onNavigate={() => go(href)} aria-current={isActive(href) ? 'page' : undefined}>
                  <Icon size={20} className="shrink-0"/>{label}
                </Link>
                {!!children.length && <button type="button" className="grid size-10 place-items-center rounded-lg hover:bg-white/10"
                  aria-label={'Opções de ' + label} aria-expanded={expanded === group} onClick={() => setExpanded(expanded === group ? '' : group)}>
                  <ChevronDown size={16} className={expanded === group ? 'rotate-180' : ''}/>
                </button>}
              </div>
              {expanded === group && children.map(item => <Link key={item.href} href={item.href} onNavigate={() => go(item.href)}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className="ml-4 block border-l border-white/20 px-4 py-2 text-sm text-[#dae5f2] hover:text-white">{item.label}</Link>)}
            </div>;
          })}
        </nav>
        <div role="group" aria-label={navigation.account} className="m-3 flex items-center gap-3 rounded-xl border border-[#35445a] bg-[#202c3b] p-2.5">
          <Avatar name={user.name || user.email} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user.name || 'Minha conta'}</p>
            <p className="truncate text-xs text-[#b7c8dc]">{user.email}</p>
          </div>
          <form action={signOutAction}>
            <button type="submit" title={navigation.signOut} aria-label={navigation.signOut} className="flex size-9 items-center justify-center rounded-lg text-[#dce8f5] hover:bg-[#35445a]">
              <LogOut size={17} />
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile: floating white pill nav — icon over an 11px label */}
      <nav aria-label={navigation.main} className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 md:hidden">
        <div style={{gridTemplateColumns: `repeat(${primary.length + 2}, minmax(0,1fr))`}} className="grid w-full max-w-sm items-center gap-0.5 rounded-2xl border border-line bg-surface p-1.5 shadow-float">
          {primary.map(({ href, short, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={(e) => openAsk(href, e)}
                onNavigate={() => go(href)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-center text-2xs leading-tight transition-colors duration-[120ms]',
                  active ? ['bg-muted text-ink', activeAccent] : 'text-ink-2',
                )}
              >
                <Icon size={22} strokeWidth={1.65} className={cn(pendingHref === href && 'animate-pulse')} />
                {short}
              </Link>
            );
          })}
          <button type="button" onClick={() => setAskOpen(true)} aria-label={aiEnabled ? 'Assistente IA' : 'Assistente IA — busca sem IA'} className="flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#6C336E] px-0.5 text-2xs font-bold text-white">
            <RgaAi size={22} /> IA
          </button>
          <DropdownMenu.Root open={moreOpen} onOpenChange={setMoreOpen}>
            <DropdownMenu.Trigger
              ref={moreTrigger}
              aria-label={navigation.moreOptions}
              className={cn(
                'flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-center text-2xs leading-tight outline-none transition-colors duration-[120ms] data-[state=open]:bg-muted',
                overflow.some((n) => isActive(n.href)) ? ['bg-muted text-ink', activeAccent] : 'text-ink-2',
              )}
            >
              <RgaMore size={22} strokeWidth={1.75} />
              {navigation.more}
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                side="top"
                align="end"
                sideOffset={10}
                onCloseAutoFocus={(event) => {
                  if (!searchFromMore.current) return;
                  event.preventDefault();
                  // Let the menu close before the dialog takes focus.
                  moreTrigger.current?.focus();
                  setAskOpen(true);
                }}
                className="menu-animate z-[350] max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[200px] overflow-y-auto rounded-card bg-surface p-1 shadow-float"
              >
                <DropdownMenu.Item onSelect={() => { searchFromMore.current = true; }} className="flex items-center gap-3 min-h-11 rounded-field px-3 py-2 text-sm outline-none data-[highlighted]:bg-muted"><RgaSearch size={20} /> Busca global</DropdownMenu.Item>
                {groups.filter(group => overflow.some(item => item.group === group)).map((group) => (
                  <DropdownMenu.Group key={group}>
                    <DropdownMenu.Label className="px-3 pt-2 text-xs font-semibold text-ink-2">{group}</DropdownMenu.Label>
                    {overflow.filter((item) => item.group === group).map(({ href, label, icon: Icon }) => (
                  <DropdownMenu.Item key={href} asChild>
                    <Link
                      href={href}
                      aria-current={isActive(href) ? 'page' : undefined}
                      title={href === '/search' ? navigation.searchShortcut : undefined}
                      onClick={(e) => openAsk(href, e, true)}
                      onNavigate={() => go(href)}
                      className={cn(
                        'flex items-center gap-3 min-h-11 rounded-field px-3 py-2 text-sm outline-none data-[highlighted]:bg-muted',
                        isActive(href) ? 'bg-muted text-ink' : 'text-ink',
                      )}
                    >
                      <Icon size={20} strokeWidth={1.65} className="text-ink-2" />
                      {label}
                    </Link>
                  </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Group>
                ))}
                <DropdownMenu.Item
                  onSelect={() => mobileSignOut.current?.requestSubmit()}
                  className="flex items-center gap-3 rounded-field px-3 py-2 text-sm text-ink-2 outline-none data-[highlighted]:bg-muted"
                >
                  <LogOut size={16} strokeWidth={1.75} />
                  {navigation.signOut}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
        <form ref={mobileSignOut} action={signOutAction} hidden />
      </nav>
      <span role="status" className="sr-only">
        {pendingLabel ? navigation.loadingPage(pendingLabel) : null}
      </span>
      <AskBox
        open={askOpen}
        onOpenChange={setAskOpen}
        aiEnabled={aiEnabled}
        onCloseAutoFocus={(event) => {
          if (!searchFromMore.current) return;
          searchFromMore.current = false;
          event.preventDefault();
          moreTrigger.current?.focus();
        }}
      />
    </>
  );
}
