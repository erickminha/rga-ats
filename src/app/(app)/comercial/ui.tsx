import type { InputHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { btnSecondary, Field, inputClass, noAutofill, selectClass, surface, textareaClass } from '@/components/form-controls';

export const section = surface + ' grid min-w-0 gap-4 p-4 sm:p-5';
export const columns = 'grid min-w-0 gap-3 sm:grid-cols-2';
export const stages = {
  PROSPECTING: 'Prospecção', NEGOTIATION: 'Negociação', SENT: 'Enviada', REVIEW: 'Em análise',
  ACCEPTED: 'Aceita', REFUSED: 'Recusada',
} as const;

export const attemptStatus = {
  PENDING: 'Aguardando confirmação', SUBMITTED: 'Aceito pela Resend', FAILED: 'Sem confirmação da Resend',
  OPENED: 'Encaminhamento preparado', NOTED: 'Registro manual',
} as const;

export function FieldInput({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <Field label={label}><input {...noAutofill} className={inputClass} {...props} /></Field>;
}

export function DateField({ label, name, value, optional }: { label: string; name: string; value?: string; optional?: boolean }) {
  return <FieldInput label={label} name={name} type="date" defaultValue={value} required={!optional} />;
}

export function Numeric({ label, name, value, integer, optional }: {
  label: string; name: string; value?: string | number; integer?: boolean; optional?: boolean;
}) {
  return <FieldInput label={label} name={name} inputMode={integer ? 'numeric' : 'decimal'}
    pattern={integer ? '[0-9]+' : '[0-9]+([.,][0-9]{1,2})?'} maxLength={16} defaultValue={value} required={!optional} />;
}

export function Choice({ label, name, options, value, empty, required }: {
  label: string; name: string; options: { id: string; name: string }[]; value?: string | null; empty?: string; required?: boolean;
}) {
  return <Field label={label}><select className={selectClass} name={name} defaultValue={value ?? ''} required={required}>
    {empty != null ? <option value="">{empty}</option> : null}
    {options.map(option => <option value={option.id} key={option.id}>{option.name}</option>)}
  </select></Field>;
}

export function Notes({ label, name, value, optional }: { label: string; name: string; value?: string; optional?: boolean }) {
  return <Field label={label} className="sm:col-span-full">
    <textarea name={name} defaultValue={value} required={!optional} maxLength={3000} rows={2} className={textareaClass} />
  </Field>;
}

export function Check({ label, name, checked, required }: { label: string; name: string; checked?: boolean; required?: boolean }) {
  return <label className="flex items-start gap-2 text-sm text-ink">
    <input type="checkbox" name={name} defaultChecked={checked} required={required} className="mt-0.5" />{label}
  </label>;
}

export function Expand({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return <details open={open} className="min-w-0 rounded-lg border border-line p-3">
    <summary className="cursor-pointer font-medium">{title}</summary>
    <div className="mt-3 grid min-w-0 gap-3">{children}</div>
  </details>;
}

export function Pager({ page, total, size, href }: { page: number; total: number; size: number; href: (page: number) => string }) {
  return <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
    <span>{total.toLocaleString('pt-BR')} registros</span>
    {page > 1 ? <Link className={btnSecondary} href={href(page - 1)}>Anterior</Link> : null}
    {page * size < total ? <Link className={btnSecondary} href={href(page + 1)}>Próxima</Link> : null}
  </div>;
}
