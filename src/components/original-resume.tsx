'use client';

import { useState, useTransition } from 'react';
import { originalResumeAction } from '@/app/(app)/contacts/[id]/curriculo-drive/actions';
import { ResumePreview } from '@/components/resume-preview';
import { buttonClass } from '@/components/ui/button';

export function OriginalResume({ contactId, prominent = false, fallbackFileId }: { contactId: string; fallbackFileId?: string; prominent?: boolean }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState('');
  const [local, setLocal] = useState(false);
  const [link, setLink] = useState('');
  const className = prominent ? buttonClass({ variant: 'secondary', size: 'sm' }) : 'underline';
  return <div className="text-sm">
    <button type="button" className={className} disabled={pending} onClick={() => {
      const tab = window.open('about:blank', '_blank');
      if (tab) tab.opener = null;
      setMessage(''); setLocal(false);
      setLink('');
      start(async () => {
        try {
          const result = await originalResumeAction(contactId);
          if (result.url) {
            if (tab && !tab.closed) tab.location.replace(result.url);
            else setLink(result.url);
            return;
          }
          if (fallbackFileId && result.privatePreviewAllowed) setLocal(true);
          setMessage(result.error ?? 'Currículo original indisponível.');
        } catch { setMessage('A consulta falhou. Tente novamente.'); }
        tab?.close();
      });
    }}>{pending ? 'Buscando currículo…' : 'Currículo'}</button>
    {link && <a href={link} target="_blank" rel="noreferrer" className="ml-2 underline">Abrir currículo</a>}
    {message && <div role="status">{message} {local && fallbackFileId ? <ResumePreview fileId={fallbackFileId} /> :
      <a className="underline" target="_blank" rel="noreferrer" href={`/contacts/${contactId}#curriculos`}>Consultar documentos na ficha</a>}</div>}
  </div>;
}
