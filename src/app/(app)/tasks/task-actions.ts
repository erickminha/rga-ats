'use server';
import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { cancelTask, createTask, saveTaskAutomation, setTaskChecklistItem, updateTask } from '@/server/tasks';
import { taskDate } from '@/lib/task-dates';

export type TaskFormState={error?:string;message?:string};

export async function saveCentralTask(_prev:TaskFormState,form:FormData):Promise<TaskFormState> {
  const ctx=await requireSession();
  const id=String(form.get('id')??'');
  const title=String(form.get('title')??'').trim();
  if(!title||title.length>300)return {error:'Informe um título com até 300 caracteres.'};
  try{
    const raw=String(form.get('dueAt')??'');
    const number = (name: string) => {
      const value = String(form.get(name) ?? '');
      return value === '' ? null : Number(value);
    };
    const details = { description: String(form.get('description') ?? ''), priority: String(form.get('priority') ?? 'NORMAL'),
      checklist: String(form.get('checklist') ?? ''), repeatDays: number('repeatDays'), reminderDays: number('reminderDays') };
    const input={title,details,assigneeId:String(form.get('assigneeId')??'')||undefined,dueAt:raw?taskDate(raw):undefined};
    const task=id?await updateTask(ctx,id,input):await createTask(ctx,{...input,opportunityId:String(form.get('opportunityId')??'')||undefined});
    revalidatePath('/tasks');revalidatePath('/pipeline/operacao');
    if(task.opportunityId)revalidatePath('/candidates/'+task.opportunityId);
    return {message:id?'Tarefa atualizada.':'Tarefa cadastrada.'};
  }catch{return {error:'Não foi possível salvar. Confira prazo, responsável e acesso à participação.'};}
}

export async function changeCentralTask(id: string, action: 'cancel' | 'checklist', text: string, checked: boolean) {
  const ctx = await requireSession();
  try {
    const task = action === 'cancel' ? await cancelTask(ctx, id) : await setTaskChecklistItem(ctx, id, text, checked);
    revalidatePath('/tasks');
    revalidatePath('/pipeline/operacao');
    if (task.opportunityId) revalidatePath('/candidates/' + task.opportunityId);
    return {};
  } catch {
    return { error: 'A tarefa mudou ou a operação está indisponível.' };
  }
}

export async function saveTaskAutomationAction(_prev: TaskFormState, form: FormData): Promise<TaskFormState> {
  const ctx = await requireSession();
  try {
    await saveTaskAutomation(ctx, form);
    revalidatePath('/tasks');
    return { message: 'Regra salva.' };
  } catch {
    return { error: 'Confira a etapa, os campos e a permissão de administração.' };
  }
}
