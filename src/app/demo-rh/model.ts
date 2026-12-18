export const today = '2026-12-18';
export const br = (date: string) => date.split('-').reverse().join('/');
export type Person = { id: string; name: string; role: string; teamId: string };
type Item = { id: string; title: string };
export type Modules = {
  teams: Item[];
  benefits: (Item & { monthlyCents: number })[];
  requests: (Item & { personId: string; status: string })[];
  documents: (Item & { personId: string; version: number })[];
  surveys: (Item & { teamIds: string[] })[];
  reviews: (Item & { personId: string; cycle: string })[];
};
export type RequestData = { title: string; quantity: number; deadline: string; requirements: string };
type Decision = { approved: boolean; reason: string; date: string };
type Finalist = { id: string; name: string; decision?: Decision };
export type Job = RequestData & {
  id: string;
  owner: string;
  stages: string[];
  finalists: Finalist[];
};
export type Company = Modules & {
  id: string;
  name: string;
  people: Person[];
  jobs: Job[];
  notices: string[];
  agenda: { kind: 'Admissões previstas' | 'Férias'; date: string; name: string }[];
};

function company(id: string, name: string, names: string[], title: string): Company {
  return {
    id,
    name,
    teams: [{ id: 'ops', title: 'Operações' }],
    benefits: [],
    requests: [],
    documents: [],
    surveys: [],
    reviews: [],
    people: names.map((name, i) => ({ id: id + i, name, teamId: 'ops', role: i ? 'Assistente' : 'Supervisora' })),
    notices: [
      'Encontro da equipe em 21/12, às 10h, na sala Horizonte.',
      'O calendário de janeiro já está no mural de Operações.',
    ],
    agenda: [
      { kind: 'Férias', date: '2026-12-22', name: names[1] },
      { kind: 'Admissões previstas', date: '2027-01-04', name: id === 'a' ? 'Cris Vale' : 'Alex Sol' },
    ],
    jobs: [
      {
        id: id + '01',
        title,
        quantity: 1,
        deadline: '2026-12-28',
        owner: 'Lia Prado',
        requirements: 'Experiência com planilhas e indicadores',
        stages: ['Triagem', 'Entrevistas', 'Finalistas'],
        finalists: (id === 'a' ? ['Dani Luz', 'Caio Sena'] : ['João Lua']).map((name, i) => ({
          id: id + 'f' + i,
          name,
        })),
      },
      {
        id: id + '02',
        title: 'Assistente de operações',
        quantity: 2,
        deadline: '2027-01-08',
        owner: 'Rui Dias',
        requirements: 'Organização de pedidos',
        stages: ['Triagem'],
        finalists: [],
      },
    ],
  };
}
export function initial() {
  return [
    company('a', 'Aurora Têxtil', ['Bia Lago', 'Ivo Monte'], 'Analista de logística'),
    company('b', 'Bosque Solar', ['Eva Neves', 'Nina Rio'], 'Analista financeiro'),
  ];
}
export const person = (c: Company, id: string) => c.people.find((p) => p.id === id);
export const pending = (job: Job) => job.finalists.filter((f) => !f.decision);
export type Action =
  | { type: 'request'; data: RequestData }
  | { type: 'decide'; job: string; finalist: string; approved: boolean; reason: string };

export function apply(c: Company, view: 'empresa' | 'colaborador', action: Action, date = today): Company {
  if (view !== 'empresa') throw Error('Operação indisponível.');
  if (action.type === 'request') {
    const { quantity, deadline } = action.data;
    const title = action.data.title.trim(),
      requirements = action.data.requirements.trim();
    if (
      !title ||
      !requirements ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      deadline < date ||
      !Number.isFinite(Date.parse(deadline)) ||
      new Date(deadline).toISOString().slice(0, 10) !== deadline
    )
      throw Error('Confira cargo, requisitos, quantidade e prazo.');
    if (c.jobs.some((j) => j.title.toLowerCase() === title.toLowerCase() && j.deadline === deadline))
      throw Error('Já existe uma vaga com esse cargo e prazo.');
    const job: Job = {
      id: c.id + 'r' + c.jobs.length,
      title,
      quantity,
      deadline,
      requirements,
      owner: 'Lia Prado',
      stages: ['Solicitada'],
      finalists: [],
    };
    return { ...c, jobs: [job, ...c.jobs] };
  }
  const job = c.jobs.find((j) => j.id === action.job);
  const finalist = job?.finalists.find((f) => f.id === action.finalist);
  if (!job || !finalist || finalist.decision) throw Error('Finalista indisponível ou já avaliado.');
  const reason = action.reason.trim();
  if (!action.approved && !reason) throw Error('Justifique a devolutiva.');
  if (action.approved && job.finalists.filter((f) => f.decision?.approved).length >= job.quantity)
    throw Error('Limite de aprovações atingido.');
  const decision = { approved: action.approved, reason, date };
  return {
    ...c,
    jobs: c.jobs.map((j) =>
      j !== job ? j : { ...job, finalists: j.finalists.map((f) => (f === finalist ? { ...f, decision } : f)) },
    ),
  };
}
