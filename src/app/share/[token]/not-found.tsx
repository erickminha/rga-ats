import { PoweredBySource } from '@/components/powered-by';

export default function ShareNotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Link de acompanhamento indisponível</h1>
      <p className="mt-3 text-ink-2">O link pode ter expirado ou sido revogado. Solicite um novo link à equipe de recrutamento que o enviou.</p>
      <PoweredBySource className="mt-8" />
    </main>
  );
}
