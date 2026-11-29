export const taskPriorities = { LOW: 'Baixa', NORMAL: 'Normal', HIGH: 'Alta', URGENT: 'Urgente' } as const;
export type TaskPriorityValue = keyof typeof taskPriorities;
export type TaskChecklistItem = { text: string; checked: boolean };

export function readTaskChecklist(value: unknown): TaskChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is TaskChecklistItem =>
    !!item && typeof item === 'object' && typeof item.text === 'string' && typeof item.checked === 'boolean');
}

export function taskChecklist(input: string, previous: TaskChecklistItem[]) {
  const rows = input.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (rows.length > 20 || rows.some(row => row.length > 200) || new Set(rows).size !== rows.length) {
    throw new Error('Use até 20 itens distintos, com até 200 caracteres por item.');
  }
  return rows.map(text => ({ text, checked: previous.find(item => item.text === text)?.checked ?? false }));
}

export const taskEventLabels = {
  'task.created': 'Criada',
  'task.updated': 'Editada',
  'task.completed': 'Concluída',
  'task.reopened': 'Reaberta',
  'task.cancelled': 'Cancelada',
  'task.checklist_updated': 'Checklist atualizado',
  'task.repeated': 'Próxima ocorrência criada',
  'task.reminded': 'Lembrete enviado',
} as const;
