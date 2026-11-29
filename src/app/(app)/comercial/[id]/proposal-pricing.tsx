'use client';

import { useId, useState } from 'react';
import { selectClass } from '@/components/form-controls';
import { PricingConditions, type PricingConditionsInput } from '../pricing-fields';
import { Numeric } from '../ui';

type PricingOption = { id: string; name: string };

export function ProposalPricing({ rates, plans, currentPlan, currentRate, conditions }: {
  rates: (PricingOption & { percentage: string })[];
  plans: PricingOption[];
  currentPlan: boolean;
  currentRate?: string;
  conditions?: PricingConditionsInput;
}) {
  const id = useId();
  const planId = id + '-plan';
  const rateId = id + '-rate';
  const [plan, setPlan] = useState(currentPlan ? 'current' : '');
  const [rate, setRate] = useState(currentRate !== undefined ? 'current' : rates.length ? '' : 'custom');
  const rule = rates.find(option => option.id === rate);
  const usePlan = plan !== '';
  const custom = !usePlan && rate === 'custom';

  return <>
    <div className="flex flex-col gap-1.5">
      <label htmlFor={planId} className="text-sm font-medium text-ink">Plano recorrente</label>
      <select id={planId} value={plan} className={selectClass} onChange={event => setPlan(event.currentTarget.value)}>
        <option value="">Serviço avulso</option>
        {currentPlan ? <option value="current">Manter o plano atual</option> : null}
        {plans.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
    </div>
    {usePlan && plan !== 'current' ? <input type="hidden" name="planId" value={plan} /> : null}
    {currentPlan && !usePlan ? <input type="hidden" name="resetPlan" value="on" /> : null}
    <input type="hidden" name="feeKind" value="PERCENT" />
    {!usePlan || rates.length ? <div className="flex flex-col gap-1.5">
      <label htmlFor={rateId} className="text-sm font-medium text-ink">
        {usePlan ? 'Regra para desconto, multa e garantia' : 'Percentual sobre o salário'}
      </label>
      <select id={rateId} value={usePlan ? rule?.id ?? '' : rate} className={selectClass}
        required={!usePlan} onChange={event => setRate(event.currentTarget.value)}>
        <option value="" disabled={!usePlan}>{usePlan ? 'Condições preenchidas no formulário' : 'Selecione um percentual'}</option>
        {!usePlan && currentRate !== undefined ? <option value="current">{currentRate.replace('.', ',')}% · Atual da proposta</option> : null}
        {rates.map(option => <option key={option.id} value={option.id}>
          {usePlan ? option.name : option.percentage + '% · ' + option.name}
        </option>)}
        {!usePlan ? <option value="custom">Outro percentual</option> : null}
      </select>
    </div> : null}
    {rule ? <input type="hidden" name="ruleId" value={rule.id} /> : null}
    {rule && !usePlan ? <input type="hidden" name="selectedPercentage" value={rule.percentage} /> : null}
    {usePlan || rate === 'current' ? <input type="hidden" name="fee" value={usePlan ? '0' : currentRate} /> : null}
    {custom ? <Numeric label="Percentual negociado (%)" name="fee" value={currentRate} /> : null}
    {!rule ? <PricingConditions input={conditions} /> : <p className="text-sm text-ink-2 sm:col-span-full">
      {usePlan ? 'A mensalidade vem do plano. A regra preenche desconto, multa e garantia.'
        : 'A proposta usa o percentual e as condições da regra selecionada.'}
    </p>}
  </>;
}
