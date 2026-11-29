import {describe,it,expect,vi} from 'vitest';
import {brasiliaDateTime,taskDate,taskDay,taskStatus,taskDateLabel} from '@/lib/task-dates';
import {cancelTask,createTask,processTaskReminders,saveTaskAutomation,setTaskChecklistItem,setTaskCompleted,updateTask} from '@/server/tasks';
import { moveStage } from '@/server/opportunities';
import * as email from '@/server/email';
import {candidate,createOrg} from './fixtures';
import {hasDb} from './setup';
import {db} from '@/lib/db';

describe('Prazos de tarefas',()=>{
  it('usa dia de Brasília e não antecipa vencimento por UTC',()=>{
    expect(taskDay(new Date('2026-11-27T01:00:00Z'))).toBe('2026-11-26');
    expect(taskStatus('2026-11-26T00:00:00.000Z',false,'2026-11-26')).toBe('today');
    expect(taskStatus('2026-11-25T00:00:00.000Z',false,'2026-11-26')).toBe('overdue');
    expect(brasiliaDateTime('2026-11-26T15:20')?.toISOString()).toBe('2026-11-26T18:20:00.000Z');
    expect(brasiliaDateTime('2026-02-30T15:20')).toBeNull();
    expect(taskDateLabel(taskDate('2026-11-26').toISOString())).toBe('26/11/2026');
    expect(()=>taskDate('2026-02-30')).toThrow();
    expect(taskStatus(null,false,'2026-11-26')).toBe('pending');
    expect(taskStatus(null,true,'2026-11-26')).toBe('completed');
  });
});

describe.skipIf(!hasDb)('Central de tarefas',()=>{
  it('cria tarefa geral, edita, conclui, reabre e impede acesso cruzado',async()=>{
    const {org,admin}=await createOrg();
    const other=await createOrg();
    const ctx={orgId:org.id,userId:admin.id,accessRole:'ADMIN'};
    const t=await createTask(ctx,{title:'Retornar ao cliente',dueAt:taskDate('2026-11-26')});
    expect(t.opportunityId).toBeNull();expect(t.assigneeId).toBe(admin.id);
    await expect(updateTask({...ctx,orgId:other.org.id},t.id,{title:'Outro'})).rejects.toThrow();
    await expect(updateTask(ctx,t.id,{title:'Outro',assigneeId:other.admin.id})).rejects.toThrow();
    await expect(createTask({...ctx,accessRole:'INTERVIEWER'},{title:'Sem permissão'})).rejects.toThrow();
    await updateTask(ctx,t.id,{title:'Conferir retorno'});
    expect((await db.task.findUniqueOrThrow({where:{id:t.id}})).title).toBe('Conferir retorno');
    await setTaskCompleted(ctx,t.id,true);await setTaskCompleted(ctx,t.id,true);
    expect(await db.event.count({where:{orgId:org.id,verb:'task.completed',subjectId:t.id}})).toBe(1);
    await expect(setTaskCompleted({...ctx,orgId:other.org.id},t.id,false)).rejects.toThrow();
    expect((await setTaskCompleted(ctx,t.id,false)).completedAt).toBeNull();
  });

  it('registra checklist, prioridade, recorrência única, cancelamento e histórico', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const details = { priority: 'HIGH', description: 'Conferir dados fictícios', checklist: 'Revisar\nConfirmar', repeatDays: 7, reminderDays: 2 };
    const first = await createTask(ctx, { title: 'Revisão semanal', dueAt: taskDate('2099-01-01'), details });
    await setTaskChecklistItem(ctx, first.id, 'Revisar', true);
    await expect(setTaskChecklistItem(ctx, first.id, 'Outro item', true)).rejects.toThrow('Item indisponível');
    await updateTask(ctx, first.id, { title: first.title, dueAt: first.dueAt!, details });
    expect(await db.task.findUniqueOrThrow({ where: { id: first.id } })).toMatchObject({
      description: details.description, priority: 'HIGH', checklist: [{ text: 'Revisar', checked: true }, { text: 'Confirmar', checked: false }],
    });
    await Promise.all([setTaskCompleted(ctx, first.id, true), setTaskCompleted(ctx, first.id, true)]);
    await setTaskCompleted(ctx, first.id, false);
    await setTaskCompleted(ctx, first.id, true);
    const next = await db.task.findUniqueOrThrow({ where: { previousOccurrenceId: first.id } });
    expect(next).toMatchObject({ dueAt: taskDate('2099-01-08'), checklist: [
      { text: 'Revisar', checked: false }, { text: 'Confirmar', checked: false },
    ] });
    await cancelTask(ctx, next.id);
    await expect(setTaskCompleted(ctx, next.id, true)).rejects.toThrow();
    expect(await db.event.count({ where: { orgId: org.id, verb: 'task.cancelled', subjectId: next.id } })).toBe(1);
  });

  it('cria a tarefa automática uma vez ao mover para a etapa configurada', async () => {
    const { org, stages, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const { opportunity } = await candidate(org.id, stages, [[0, 0]]);
    const form = new FormData();
    form.set('title', 'Conferir retorno fictício');
    form.set('priority', 'URGENT');
    form.set('dueInDays', '3');
    form.set('stageId', stages[1].id);
    form.set('active', 'on');
    await expect(saveTaskAutomation({ ...ctx, accessRole: 'TEAM_MEMBER' }, form)).rejects.toThrow('restrito');
    await saveTaskAutomation(ctx, form);
    await moveStage(ctx, opportunity.id, stages[1].id);
    await moveStage(ctx, opportunity.id, stages[0].id);
    await moveStage(ctx, opportunity.id, stages[1].id);
    expect(await db.task.findMany({ where: { opportunityId: opportunity.id } })).toMatchObject([
      { title: 'Conferir retorno fictício', priority: 'URGENT', assigneeId: admin.id },
    ]);
  });

  it('reserva o lembrete por e-mail uma vez e reabre a tentativa após falha de transporte', async () => {
    const { org, admin } = await createOrg();
    const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
    const details = { description: '', priority: 'NORMAL', checklist: '', repeatDays: null, reminderDays: 0 };
    const due = taskDate('2026-11-26');
    const clock = new Date('2026-11-26T15:00:00Z');
    const row = await createTask(ctx, { title: 'Aviso fictício', dueAt: due, details });
    const mock = vi.spyOn(email, 'sendPrivateEmail').mockRejectedValueOnce(new Error('Transporte simulado')).mockResolvedValue(undefined);
    try {
      expect(await processTaskReminders(clock)).toBe(0);
      const concurrent = await Promise.all([processTaskReminders(clock), processTaskReminders(clock)]);
      expect(concurrent.reduce((sum, count) => sum + count, 0)).toBe(1);
      expect(mock).toHaveBeenCalledTimes(2);
      expect(await db.event.count({ where: { orgId: org.id, subjectId: row.id, verb: 'task.reminded' } })).toBe(1);
    } finally { mock.mockRestore(); }
  });

});
