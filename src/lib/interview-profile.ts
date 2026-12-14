import { readCareerProfile } from './talent-profile';
import { readResumeView } from './resume-profile';
import { textRecord } from './i18n/pt-BR/assessment';

export const interviewFields = {
  age: 'Idade',
  neighborhood: 'Bairro',
  maritalStatus: 'Estado civil',
  cnh: 'CNH',
  education: 'Formação',
  history: 'Histórico profissional',
  notes: 'Observações da entrevista',
};
export type InterviewProfile = Record<keyof typeof interviewFields, string>;

// Read explicitly identified fields only. Personal data stays in the internal form.
export function interviewProfile(
  parsed: unknown,
  career: unknown,
  text: string | null,
  saved?: Partial<InterviewProfile>,
): InterviewProfile {
  const cv = readResumeView(parsed);
  const profile = readCareerProfile(career);
  const fields = textRecord(parsed);
  const personal = parsed && typeof parsed === 'object' && 'personal' in parsed ? textRecord(parsed.personal) : {};
  const rawAge = parsed && typeof parsed === 'object' && 'age' in parsed ? parsed.age : null;
  const labeled = (label: string) =>
    text?.match(new RegExp('(?:^|[\\n|;])\\s*' + label + '\\s*[:–-]\\s*([^\\n|;]{1,80})', 'i'))?.[1].trim() || '';
  const age = String(rawAge ?? personal.age ?? fields.idade ?? labeled('idade')).match(/^(\d{1,3})(?:\s*anos)?$/i)?.[1];
  const span = (start: string | null, end: string | null) =>
    [start, end === 'present' ? 'atual' : end].filter(Boolean).join(' a ');
  const education = cv?.education
    .map((e) => [e.degree, e.field, e.school, span(e.start, e.end)].filter(Boolean).join(' · '))
    .join('\n');
  const history = cv?.experience
    .map((j) => [j.title, j.company, span(j.start, j.end)].filter(Boolean).join(' · '))
    .join('\n');
  return {
    age: saved?.age ?? (age && Number(age) <= 120 ? age : ''),
    neighborhood:
      saved?.neighborhood ??
      (profile.neighborhood || fields.neighborhood || fields.bairro || personal.neighborhood || labeled('bairro')),
    maritalStatus:
      saved?.maritalStatus ??
      (fields.maritalStatus || fields.estadoCivil || personal.maritalStatus || labeled('estado civil')),
    cnh: saved?.cnh ?? (profile.cnh || fields.cnh || fields.driverLicense || personal.cnh || labeled('CNH')),
    education: saved?.education ?? (profile.education || education || fields.education || ''),
    history: saved?.history ?? (profile.experience || history || fields.experience || ''),
    notes: saved?.notes ?? '',
  };
}
