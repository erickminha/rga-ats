export const commercialBilling = { PER_VACANCY: 'Honorários por vaga', MONTHLY: 'Plano mensal' } as const;

export function commercialAmount(value: string, label: string) {
  const text = value.trim();
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(text)) throw new Error('Informe ' + label + ' em formato brasileiro.');
  const [integer, decimal = ''] = text.replaceAll('.', '').split(',');
  const cents = Number(integer) * 100 + Number(decimal.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > 2_147_483_647) throw new Error('Valor fora do intervalo permitido.');
  return cents;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const displayBrl = (cents: number) => brl.format(cents / 100);
export const moneyInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

export type CommercialTerms = {
  planName: string;
  billing: keyof typeof commercialBilling;
  fixedCents: number;
  rateBps: number;
  minimumCents: number;
  deliveryDays: number;
  guaranteeDays: number;
  conditions: string;
  quantity: number;
  salaryCents: number;
  discountCents: number;
  installments: number;
  totalCents: number;
  firstDueOn: string;
};

export type CommercialSnapshot = CommercialTerms & {
  clientName: string;
  cnpj: string | null;
  position: string;
  proposalNumber: string;
  validUntil: string;
};

export function commercialTotal(input: Pick<CommercialTerms, 'billing' | 'fixedCents' | 'rateBps' | 'minimumCents' | 'quantity' | 'salaryCents' | 'installments' | 'discountCents'>) {
  const base = input.billing === 'MONTHLY'
    ? input.fixedCents * input.installments
    : Math.max(input.minimumCents, input.fixedCents + Math.round(input.salaryCents * input.rateBps / 10_000)) * input.quantity;
  const total = base - input.discountCents;
  if (!Number.isSafeInteger(total) || total > 2_147_483_647 || total < input.installments) {
    throw new Error('Confira preço, desconto e número de parcelas.');
  }
  return total;
}

export function installmentsFor(total: number, first: Date, count: number) {
  const amount = Math.floor(total / count);
  const remainder = total % count;
  return Array.from({ length: count }, (_, index) => {
    const month = first.getUTCMonth() + index;
    const year = first.getUTCFullYear();
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return {
      ordinal: index + 1,
      amountCents: amount + (index < remainder ? 1 : 0),
      dueOn: new Date(Date.UTC(year, month, Math.min(last, first.getUTCDate()))),
    };
  });
}
