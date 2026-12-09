'use client';

import { buttonClass } from '@/components/ui/button';

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <section className="mx-auto my-8 max-w-xl px-4" aria-labelledby="workspace-error">
      <h1 id="workspace-error" className="text-2xl font-semibold">Não foi possível carregar esta tela</h1>
      <p className="mb-4 mt-2 text-ink-2">Tente novamente para continuar com os mesmos filtros e endereço.</p>
      <button type="button" onClick={reset} className={buttonClass({ variant: 'primary' })}>Tentar novamente</button>
    </section>
  );
}
