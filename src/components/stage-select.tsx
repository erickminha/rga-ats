'use client';

import { useOptimistic, useState, useTransition } from 'react';
import type { StageType } from '@prisma/client';
import { confirmStageMovement } from '@/lib/stage-movement';
import { ChevronDown } from 'lucide-react';
import { moveStageAction } from '@/app/(app)/actions';
import { Dropdown, dropdownTriggerClass } from '@/components/dropdown';
import { buttonClass } from '@/components/ui/button';
import { toast } from '@/components/toaster';
import { runOptimistic } from '@/lib/optimistic';

/**
 * The stage picker. Until someone reaches for it, it is a plain button that
 * looks exactly like the menu's trigger: a long table would otherwise mount
 * one Radix menu per row. The real menu mounts on hover or focus, so it is
 * ready by the click. A press that reaches the stand-in first — every tap
 * (pointerenter and pointerdown arrive together), a click in the same
 * instant as the pointer, a scripted click — opens the menu as it mounts,
 * the way the real trigger opens on pointerdown; focus moves onto it.
 */
export function StageSelect({
  opportunityId,
  currentStageId,
  postingId,
  stages,
  onSurface = false,
  quickAdvance = false,
  onMove,
  onSaved,
}: {
  opportunityId: string;
  currentStageId: string;
  postingId?: string | null;
  stages: { id: string; name: string; type?: StageType; disabled?: boolean; excludedPostingIds?: string[] }[];
  /** Set when rendered inside a white surface (table rows) so the pill stays visible. */
  onSurface?: boolean;
  quickAdvance?: boolean;
  /**
   * Called inside the move's transition, so a parent list can apply its own
   * optimistic update (re-count tabs, drop the row from a filtered view).
   */
  onMove?: (stageId: string) => void;
  /** Called once the server has saved the move, inside the same transition. */
  onSaved?: (stageId: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  // Shows the new stage the moment it's picked; the server confirms behind it.
  const [stageId, setStageId] = useOptimistic(currentStageId);
  const [armed, setArmed] = useState<null | 'pointer' | 'focus' | 'click'>(null);
  const current = stages.find((s) => s.id === stageId);
  const label = current?.name ?? 'Etapa';

  const nextStage = stages[stages.findIndex((stage) => stage.id === currentStageId) + 1];
  const available = nextStage && !nextStage.disabled && (!postingId || !nextStage.excludedPostingIds?.includes(postingId));
  const advance = quickAdvance && current?.id === currentStageId && available &&
    nextStage.type && nextStage.type !== 'HIRED' && nextStage.type !== 'OFFER';

  function select(next: string) {
    if (pending || !next || next === stageId) return;
    const target = stages.find((stage) => stage.id === next);
    const before = stages.findIndex((stage) => stage.id === stageId);
    const after = stages.findIndex((stage) => stage.id === next);
    const change = confirmStageMovement(target?.type, before >= 0 && after - before !== 1);
    if (!change) return;
    runOptimistic(
      startTransition,
      () => {
        setStageId(next);
        onMove?.(next);
      },
      () => moveStageAction(opportunityId, next, change),
      'Falha ao mover a participação.',
      () => {
        onSaved?.(next);
        if (quickAdvance) toast('Participação movida para ' + target?.name + '.');
      },
    );
  }

  const picker = !armed ? (
    <button
      type="button"
      aria-haspopup="menu"
      aria-label={`Etapa: ${label}`}
      disabled={pending}
      className={dropdownTriggerClass({ compact: true, onSurface })}
      onPointerEnter={() => setArmed('pointer')}
      onPointerDown={(e) => {
        if (e.button === 0 && !e.ctrlKey) setArmed('click');
      }}
      onFocus={() => setArmed('focus')}
      onClick={() => setArmed('click')}
    >
      <span className="truncate">{label}</span>
      <ChevronDown size={14} className="shrink-0 text-ink-2" />
    </button>
  ) : (
    <Dropdown
      compact
      onSurface={onSurface}
      label={label}
      triggerLabel={`Etapa: ${label}`}
      defaultOpen={armed === 'click'}
      autoFocus={armed !== 'pointer'}
      showSelectedInTrigger={false}
      value={stageId}
      options={stages.filter(stage => stage.id === currentStageId || (!stage.disabled && (!postingId || !stage.excludedPostingIds?.includes(postingId)))).map((stage) => ({ value: stage.id, label: stage.name }))}
      onSelect={select}
    />
  );

  if (!quickAdvance) return picker;
  return <div className="grid justify-items-start gap-2" aria-busy={pending}>
    {advance && <button type="button" disabled={pending} className={buttonClass({ variant: 'secondary', size: 'sm' })}
      onClick={() => select(nextStage.id)}>Avançar para {nextStage.name}</button>}
    {picker}
  </div>;
}
