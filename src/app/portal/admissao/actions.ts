'use server';
import { checklist, uploadAdmission } from '@/server/admissions';

export async function documents(token: string) {
  return checklist(token).catch(() => null);
}

export async function submitDocument(token: string, data: FormData) {
  const file = data.get('file');
  if (!(file instanceof File)) return false;
  try {
    await uploadAdmission(token, String(data.get('kind')), file);
    return true;
  } catch {
    return false;
  }
}
