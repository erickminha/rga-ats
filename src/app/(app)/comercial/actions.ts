'use server';

import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/session';
import { CommercialError } from '@/server/commercial/common';
import { addDealTask, changeProposal, copyProposal, noteDeal, saveDeal, saveGrant, savePlan, saveProposal, saveRule } from '@/server/commercial/deals';
import {
  cancelContract, closeReplacement, convertContract, linkContractJob, reconcileContract, recordWarranty,
  renewContract, requestReplacement,
} from '@/server/commercial/contracts';
import { cancelInvoice, recordInvoice, saveContractDocument } from '@/server/commercial/documents';
import { attributeReceivable, recordExpense, recordMovement, saveTaxRate } from '@/server/commercial/finance';
import { contactReceivable, registerExternalSend, sendProposal } from '@/server/commercial/messages';

const commands = {
  saveDeal, addDealTask, noteDeal, saveProposal, copyProposal, changeProposal, saveRule, savePlan, saveGrant, saveTaxRate,
  registerExternalSend, sendProposal, convertContract, linkContractJob, renewContract, cancelContract, reconcileContract,
  saveContractDocument, recordMovement, attributeReceivable, recordInvoice, cancelInvoice, recordExpense,
  contactReceivable, recordWarranty, requestReplacement, closeReplacement,
};

export type CommercialCommand = keyof typeof commands;
export type CommercialState = { error?: string; message?: string; url?: string; navigate?: string };

export async function runCommercial(command: CommercialCommand, form: FormData): Promise<CommercialState> {
  const ctx = await requireSession();
  if (!Object.hasOwn(commands, command)) return { error: 'Operação indisponível.' };
  try {
    let state: CommercialState = {};
    if (command === 'saveDeal') {
      const result = await saveDeal(ctx, form);
      if (!form.get('dealId')) state = { navigate: '/comercial/' + result.id };
    } else if (command === 'copyProposal') {
      const proposal = await copyProposal(ctx, form);
      if (proposal.dealId !== form.get('dealId')) state = { navigate: '/comercial/' + proposal.dealId };
    } else if (command === 'contactReceivable') {
      state = await contactReceivable(ctx, form);
    } else {
      await commands[command](ctx, form);
    }
    revalidatePath('/comercial', 'layout');
    if (command === 'addDealTask') revalidatePath('/tasks');
    return { message: state.url ? 'Encaminhamento registrado.' :
      command === 'sendProposal' ? 'Envio aceito pela Resend.' : 'Registro salvo.', ...state };
  } catch (error) {
    revalidatePath('/comercial', 'layout');
    if (error instanceof CommercialError) return { error: error.message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { error: 'Já existe um registro com esses dados. Atualize a página para conferir o histórico.' };
    }
    const message = error instanceof Error ? error.message : undefined;
    if (message?.startsWith('FILE_') || message?.startsWith('File storage')) {
      return { error: 'Armazenamento privado ou verificação de arquivos indisponível. Peça ao administrador para conferir o R2 e o ClamAV.' };
    }
    console.error('commercial_action_failed', { command, code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined });
    return { error: 'A operação não foi confirmada. Atualize a página e confira os dados antes de tentar novamente.' };
  }
}
