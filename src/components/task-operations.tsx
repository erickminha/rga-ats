'use client';

import { useActionState, useState, useTransition } from 'react';
import { changeCentralTask, saveTaskAutomationAction, type TaskFormState } from '@/app/(app)/tasks/task-actions';
import { btnTonal, inputClass } from '@/components/form-controls';
import { taskPriorities, type TaskChecklistItem, type TaskPriorityValue } from '@/lib/task-fields';

export function TaskOperations({ id, checklist, completed, cancelled }: {
  id: string; checklist: TaskChecklistItem[]; completed: boolean; cancelled: boolean;
}) {
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const disabled = pending || completed || cancelled;
  return <div className="grid gap-2">
    {checklist.length > 0 && <fieldset disabled={disabled} className="grid gap-1">
      <legend className="font-medium">Checklist</legend>
      {checklist.map(item => <label className="flex items-start gap-2 text-sm" key={item.text}>
        <input type="checkbox" className="mt-1" checked={item.checked} onChange={event => {
          const checked = event.target.checked;
          start(async () => setError((await changeCentralTask(id, 'checklist', item.text, checked)).error ?? ''));
        }} />
        <span>{item.text}</span>
      </label>)}
    </fieldset>}
    {!completed && !cancelled && <button className="justify-self-start text-sm underline" disabled={pending} onClick={() => {
      if (!window.confirm('Cancelar esta tarefa? O registro ficará no histórico.')) return;
      start(async () => setError((await changeCentralTask(id, 'cancel', '', false)).error ?? ''));
    }}>Cancelar tarefa</button>}
    {error && <p role="alert" className="text-sm text-critical">{error}</p>}
  </div>;
}

type Rule = {
  id: string; title: string; description: string | null; dueInDays: number; priority: TaskPriorityValue;
  active: boolean; assigneeId: string | null; stage: { id: string; name: string };
};
export function TaskAutomationForm({ rule, staff, stages }: {
  rule?: Rule; staff: { id: string; name: string }[]; stages: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<TaskFormState, FormData>(saveTaskAutomationAction, {});
  return <form action={action} className="grid gap-3">
    {rule && <input type="hidden" name="ruleId" value={rule.id} />}
    <label className="grid gap-1 text-sm">Título da tarefa<input name="title" maxLength={300} required defaultValue={rule?.title} className={inputClass} /></label>
    <label className="grid gap-1 text-sm">Descrição<textarea name="description" rows={2} maxLength={2500} defaultValue={rule?.description ?? ''} className={inputClass} /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Ao mover para a etapa<select name="stageId" required defaultValue={rule?.stage.id ?? ''} className={inputClass}>
        <option value="">Selecione</option>
        {rule && !stages.some(stage => stage.id === rule.stage.id) && <option value={rule.stage.id} disabled>{rule.stage.name} (desativada)</option>}
        {stages.map(stage => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Prazo em dias após a movimentação
        <input name="dueInDays" type="number" min={0} max={365} required defaultValue={rule?.dueInDays ?? 1} className={inputClass} />
      </label>
      <label className="grid gap-1 text-sm">Responsável<select name="assigneeId" defaultValue={rule?.assigneeId ?? ''} className={inputClass}>
        <option value="">Responsável pela seleção ou vaga</option>
        {staff.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">Prioridade<select name="priority" defaultValue={rule?.priority ?? 'NORMAL'} className={inputClass}>
        {Object.entries(taskPriorities).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    <label className="text-sm"><input name="active" type="checkbox" defaultChecked={rule?.active ?? true} /> Regra ativa</label>
    <button className={btnTonal + ' justify-self-start'} disabled={pending}>{rule ? 'Salvar regra' : 'Cadastrar regra'}</button>
    {state.error && <p role="alert" className="text-sm text-critical">{state.error}</p>}
    {state.message && <p role="status" className="text-sm">{state.message}</p>}
  </form>;
}
