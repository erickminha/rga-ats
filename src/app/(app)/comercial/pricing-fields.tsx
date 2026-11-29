import { Numeric } from './ui';

export type PricingConditionsInput = {
  minimum?: string;
  discount?: string;
  cancelRate?: string;
  interviewCancelRate?: string;
  warrantyDays?: number;
};

export function PricingConditions({ input }: { input?: PricingConditionsInput }) {
  return <>
    <Numeric label="Valor mínimo (R$)" name="minimum" value={input?.minimum ?? '0'} />
    <Numeric label="Desconto (R$)" name="discount" value={input?.discount ?? '0'} />
    <Numeric label="Multa de cancelamento (%)" name="cancelRate" value={input?.cancelRate ?? '0'} />
    <Numeric label="Multa após entrevistas (%)" name="interviewCancelRate" value={input?.interviewCancelRate ?? '0'} />
    <Numeric label="Garantia em dias" name="warrantyDays" value={input?.warrantyDays ?? 0} integer />
  </>;
}
