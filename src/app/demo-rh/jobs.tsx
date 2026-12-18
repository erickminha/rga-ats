import { Hero, heroAction } from './hero';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';
import { inputClass } from '@/components/form-controls';
import { br, today, pending, type Company, type Action } from './model';

export function Jobs({ c, dispatch }: { c: Company; dispatch: (action: Action) => void }) {
  const [query, search] = useState(''),
    [stage, filter] = useState(''),
    [owner, assign] = useState('');
  const [detail, open] = useState(''),
    [creating, create] = useState(false);
  const [message, notify] = useState('');
  const rows = c.jobs.filter(
    (j) =>
      (!stage || stage === j.stages.at(-1)) &&
      (!owner || owner === j.owner) &&
      (j.title + ' ' + j.requirements).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const job = rows.find((j) => j.id === detail);
  function clear() {
    search('');
    filter('');
    assign('');
    open('');
  }
  function submit(action: Action) {
    try {
      if (
        action.type === 'decide' &&
        !confirm(action.approved ? 'Aprovar sem gerar admissão?' : 'Registrar devolutiva para a RGA?')
      )
        return;
      dispatch(action);
      if (action.type === 'request') {
        clear();
        create(false);
        notify('Pedido registrado na demonstração.');
      } else notify('Decisão registrada no histórico. Nenhuma admissão gerada.');
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <>
      <Hero
        company={c.name}
        title="Vagas"
        description="Consulte as etapas da seleção e simule a devolutiva à equipe RGA."
      >
        <button
          type="button"
          className={heroAction}
          onClick={() => {
            create(!creating);
            notify('');
            open('');
          }}
        >
          {creating ? <X size={18} /> : <Plus size={18} />}
          {creating ? 'Cancelar' : 'Solicitar vaga'}
        </button>
      </Hero>
      {creating && (
        <Card className="rga-card p-5">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              submit({
                type: 'request',
                data: {
                  title: String(data.get('title')),
                  quantity: Number(data.get('quantity')),
                  deadline: String(data.get('deadline')),
                  requirements: String(data.get('requirements')),
                },
              });
            }}
          >
            <label>
              Cargo
              <input name="title" className={inputClass} required />
            </label>
            <label>
              Quantidade
              <input name="quantity" type="number" min="1" defaultValue="1" className={inputClass} required />
            </label>
            <label>
              Prazo
              <input name="deadline" type="date" min={today} className={inputClass} required />
            </label>
            <label>
              Requisitos
              <input name="requirements" className={inputClass} required />
            </label>
            <Button type="submit">Confirmar pedido</Button>
          </form>
        </Card>
      )}
      <p role="status" className="font-medium">
        {message}
      </p>
      <div className="rga-card grid gap-3 p-4 text-sm font-bold sm:grid-cols-3">
        <label>
          Buscar
          <input
            className={inputClass}
            placeholder="Cargo ou requisito"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              open('');
            }}
          />
        </label>
        <label>
          Etapa
          <select
            className={inputClass}
            value={stage}
            onChange={(e) => {
              filter(e.target.value);
              open('');
            }}
          >
            <option value="">Todas</option>
            {Array.from(new Set(c.jobs.map((j) => j.stages.at(-1)))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Responsável RGA
          <select
            className={inputClass}
            value={owner}
            onChange={(e) => {
              assign(e.target.value);
              open('');
            }}
          >
            <option value="">Todos</option>
            {Array.from(new Set(c.jobs.map((j) => j.owner))).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid gap-2">
          {rows.length ? (
            rows.map((j) => (
              <button
                key={j.id}
                className="rga-card p-5 text-left hover:bg-muted aria-pressed:outline-2 aria-pressed:outline-brand"
                aria-pressed={j === job}
                onClick={() => {
                  open(j.id);
                  notify('');
                  create(false);
                }}
              >
                <strong className="block text-lg">{j.title}</strong>
                {j.stages.at(-1)} · {br(j.deadline)} · {pending(j).length} pendente(s)
              </button>
            ))
          ) : (
            <p>
              Nenhuma vaga encontrada. <Button onClick={clear}>Limpar filtros</Button>
            </p>
          )}
        </div>
        {job ? (
          <Card key={job.id} className="rga-card space-y-4 p-5">
            <h2 className="text-xl font-semibold">{job.title}</h2>
            <p>
              {job.quantity} posição(ões) · Até {br(job.deadline)} · RGA — {job.owner}
            </p>
            <p>{job.requirements}</p>
            <p className="text-brand">{job.stages.join(' → ')}</p>
            <h3 className="font-medium">Finalistas e histórico</h3>
            {!job.finalists.length && <p>Aguardando finalistas.</p>}
            {job.finalists.map((f) => (
              <div key={f.id} className="space-y-2 border-t border-line pt-3">
                <strong>{f.name}</strong>
                {f.decision ? (
                  <p>
                    {br(f.decision.date)} ·{' '}
                    {f.decision.approved ? 'Aprovação' : 'Devolutiva à RGA — ' + f.decision.reason}
                  </p>
                ) : (
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submit({
                        type: 'decide',
                        job: job.id,
                        finalist: f.id,
                        approved: false,
                        reason: String(new FormData(e.currentTarget).get('reason')),
                      });
                    }}
                  >
                    <label>
                      Justificativa da devolutiva
                      <input required className={inputClass} name="reason" />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit">Dar devolutiva</Button>
                      <Button
                        type="button"
                        variant="tonal"
                        onClick={() =>
                          submit({ type: 'decide', job: job.id, finalist: f.id, approved: true, reason: '' })
                        }
                      >
                        Aprovar
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </Card>
        ) : (
          <p className="p-4 text-ink-2">
            {detail ? 'Vaga indisponível.' : 'Selecione uma vaga para consultar a ficha.'}
          </p>
        )}
      </div>
    </>
  );
}
