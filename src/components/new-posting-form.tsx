'use client';

import { adFieldLabels, type AdFields } from '@/lib/rga-productivity';
import { organization } from '@/lib/i18n/pt-BR/organization';
import { useState, useActionState } from 'react';
import type { Posting } from '@prisma/client';
import { createPostingAction, updatePostingDetailsAction, type FormState } from '@/app/(app)/actions';
import {
  Field,
  btnPrimary,
  inputClass,
  textareaClass,
  noAutofill,
} from '@/components/form-controls';
import { FormSelect } from '@/components/form-select';
import { TextSwap } from '@/components/ui/motion';

export function NewPostingForm({
  isAgency,
  rga = false,
  schedules = [],
  groups,
  initialClientId,
  initialPosting,
}: {
  rga?: boolean;
  schedules?: string[];
  isAgency?: boolean;
  initialClientId?: string;
  groups?: { id: string; name: string }[];
  initialPosting?: Pick<Posting, 'id' | 'title' | 'location' | 'workplaceType' | 'commitment' | 'salaryMin' | 'salaryMax' | 'salaryCurrency'> & { fixedSalaryCents?: number | null; description: string; advertisement?: AdFields; requirements?: string[] };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    initialPosting ? updatePostingDetailsAction.bind(null, initialPosting.id) : createPostingAction,
    undefined,
  );

  const options = schedules.length ? schedules : ['Comercial', '5×2', '6×1', '12×36', 'Turno noturno'];
  const previous = initialPosting?.advertisement?.schedule ?? '';
  const [schedule, setSchedule] = useState(!previous || options.includes(previous) ? previous : 'custom');
  const historicalRange = initialPosting?.salaryMin != null || initialPosting?.salaryMax != null;
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <fieldset className="grid min-w-0 gap-4">
      <legend className="mb-3 text-base font-semibold">Dados essenciais</legend>
      <Field label="Título">
        <input {...noAutofill} name="title" required defaultValue={initialPosting?.title} placeholder="Analista de RH" className={inputClass} />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!initialPosting ? <Field label={isAgency ? organization.client.singular : organization.department.singular}>
          <FormSelect
            name={isAgency ? 'clientCompanyId' : 'departmentId'}
            defaultValue={initialClientId ?? ''}
            options={[
              { value: '', label: isAgency ? organization.client.none : organization.department.none },
              ...(groups ?? []).map((g) => ({ value: g.id, label: g.name })),
            ]}
          />
        </Field> : null}
        <Field label="Localidade">
          <input {...noAutofill} name="location" defaultValue={initialPosting?.location ?? ''} placeholder="Recife, PE" className={inputClass} />
        </Field>
        <Field label="Modalidade">
          <FormSelect
            name="workplaceType"
            defaultValue={initialPosting?.workplaceType ?? 'HYBRID'}
            options={[
              { value: 'ONSITE', label: 'Presencial' },
              { value: 'HYBRID', label: 'Híbrida' },
              { value: 'REMOTE', label: 'Remota' },
            ]}
          />
        </Field>
        <Field label="Jornada ou tipo de vínculo">
          <FormSelect
            name="commitment"
            defaultValue={initialPosting?.commitment ?? 'FULL_TIME'}
            options={[
              { value: 'FULL_TIME', label: 'Tempo integral' },
              { value: 'PART_TIME', label: 'Meio período' },
              { value: 'CONTRACT', label: 'Contrato' },
              { value: 'INTERNSHIP', label: 'Estágio' },
            ]}
          />
        </Field>
      </div>

      <Field label="Descrição">
        <textarea {...noAutofill}
          name="description"
          defaultValue={initialPosting?.description}
          rows={6}
          placeholder="Descreva as atividades e os requisitos da vaga"
          className={textareaClass}
        />
      </Field>

      <Field label="Requisitos (um por linha)">
        <textarea name="requirements" rows={4} defaultValue={initialPosting?.requirements?.join('\n')} className={textareaClass} />
      </Field>
      </fieldset>

      <fieldset className="grid min-w-0 gap-4 rounded-card border border-line p-4">
        <legend className="px-2 text-base font-semibold">Remuneração e divulgação <span className="text-sm font-normal text-ink-2">(opcionais)</span></legend>
      {rga && !historicalRange ? <Field label="Salário fixo (R$)">
        <input name="fixedSalary" inputMode="decimal" placeholder="3.500,00" className={inputClass}
          defaultValue={initialPosting?.fixedSalaryCents == null ? '' : (initialPosting.fixedSalaryCents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          onBlur={event => {
            const value = event.target.value.trim();
            if (/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value)) event.target.value = Number(value.replaceAll('.', '').replace(',', '.')).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
          }} />
      </Field> : <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Salário mínimo">
          <input {...noAutofill} name="salaryMin" defaultValue={initialPosting?.salaryMin ?? ''} type="number" min="0" placeholder="1518" className={inputClass} />
        </Field>
        <Field label="Salário máximo">
          <input {...noAutofill} name="salaryMax" defaultValue={initialPosting?.salaryMax ?? ''} type="number" min="0" placeholder="2200" className={inputClass} />
        </Field>
        <Field label="Moeda">
          <input {...noAutofill} name="salaryCurrency" defaultValue={initialPosting?.salaryCurrency ?? 'BRL'} placeholder="BRL" className={inputClass} />
        </Field>
      </div>}

      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(adFieldLabels).map(([key,label]) => <Field key={key} label={label}>
          {key === 'schedule' && rga ? <>
            <select aria-label={label} name={schedule === 'custom' ? undefined : 'ad_schedule'} className={inputClass} value={schedule} onChange={event => setSchedule(event.target.value)}>
              <option value="">Não informado</option>{options.map(s => <option key={s}>{s}</option>)}<option value="custom">Personalizado</option>
            </select>
            {schedule === 'custom' && <input aria-label="Horário personalizado" className={inputClass} name="ad_schedule" defaultValue={previous} maxLength={1000} />}
          </> : <textarea name={'ad_' + key} placeholder={key === 'deadline' ? 'DD/MM/AAAA' : undefined} rows={key === 'benefits' ? 3 : 1} maxLength={1000} defaultValue={initialPosting?.advertisement?.[key as keyof AdFields]} className={textareaClass} />}
        </Field>)}
      </div>
      <p className="text-xs text-ink-2">Os dados de divulgação devem conter apenas informações que podem ser publicadas.</p>
      </fieldset>
      {state?.error ? (
        <p role="alert" className="rounded-field bg-critical/10 px-3 py-2 text-sm text-critical">{state.error}</p>
      ) : null}

      <div className="flex justify-end">
        <button type="submit" disabled={pending} className={btnPrimary}>
          <TextSwap>{pending ? 'Salvando…' : initialPosting ? 'Salvar alterações' : 'Criar rascunho'}</TextSwap>
        </button>
      </div>
    </form>
  );
}
