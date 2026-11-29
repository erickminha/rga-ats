import type { CommercialPricingRule } from '@prisma/client';
import { Choice, Numeric } from './ui';

export function PricingFields({ input }: { input?: Pick<CommercialPricingRule, 'feeKind' | 'fee' | 'minimum' | 'discount' | 'cancelRate' | 'interviewCancelRate' | 'warrantyDays'> }) {
  return <>
    <Choice label="Tipo de honorário" name="feeKind" value={input?.feeKind} options={[
      { id: 'PERCENT', name: 'Percentual por vaga' }, { id: 'FIXED', name: 'Valor fixo por vaga' },
    ]} />
    <Numeric label="Honorários (% ou R$)" name="fee" value={input?.fee.toFixed(2) ?? '0'} />
    <Numeric label="Valor mínimo (R$)" name="minimum" value={input?.minimum.toFixed(2) ?? '0'} />
    <Numeric label="Desconto (R$)" name="discount" value={input?.discount.toFixed(2) ?? '0'} />
    <Numeric label="Multa de cancelamento (%)" name="cancelRate" value={input?.cancelRate.toFixed(2) ?? '0'} />
    <Numeric label="Multa após entrevistas (%)" name="interviewCancelRate" value={input?.interviewCancelRate.toFixed(2) ?? '0'} />
    <Numeric label="Garantia em dias" name="warrantyDays" value={input?.warrantyDays ?? 0} integer />
  </>;
}
