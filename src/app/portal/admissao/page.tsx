'use client';
import { useEffect, useState } from 'react';
import { documents, submitDocument } from './actions';
import { btnPrimary, surface } from '@/components/form-controls';

export default function AdmissionPage() {
  const [items, setItems] = useState<(string | null)[] | null>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void documents(location.hash.slice(1))
      .then(setItems)
      .catch(() => setItems(null));
  }, []);
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-12">
      <h1 className="text-2xl font-semibold">Documentos de admissão</h1>
      {items === undefined ? (
        <p>Consultando convite…</p>
      ) : items === null ? (
        <p>Link inválido ou expirado. Solicite um novo convite à equipe.</p>
      ) : (
        <>
          <p>
            {items.length === 2
              ? 'Documentos recebidos. Você já pode fechar esta página.'
              : 'Envie um PDF de até 5 MB por documento. Confira o arquivo antes de enviar.'}
          </p>
          {Object.entries({ identity: 'Documento de identidade', address: 'Comprovante de endereço' }).map(
            ([kind, label]) => (
              <form
                key={kind}
                className={surface + ' grid min-w-0 gap-3 p-4'}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  setBusy(true);
                  setError('');
                  try {
                    if (!(await submitDocument(location.hash.slice(1), data))) throw new Error();
                    setItems([...items, kind]);
                  } catch {
                    setError('Não foi possível enviar. Confira o arquivo e a validade do convite.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label htmlFor={kind} className="font-medium">
                  {label}
                </label>
                {items.includes(kind) ? (
                  <p role="status">Recebido</p>
                ) : (
                  <>
                    <input type="hidden" name="kind" value={kind} />
                    <input
                      id={kind}
                      className="w-full min-w-0"
                      required
                      type="file"
                      name="file"
                      accept="application/pdf"
                    />
                    <button disabled={busy} className={btnPrimary}>
                      Enviar documento
                    </button>
                  </>
                )}
              </form>
            ),
          )}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </main>
  );
}
