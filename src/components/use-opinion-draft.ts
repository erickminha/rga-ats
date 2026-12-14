'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveOpinionAction } from '@/app/(app)/recruiting-actions';

type Fields = Record<string, string>;

export function useOpinionDraft(id: string, userId: string, content: Fields, initial: string, issued?: number) {
  const router = useRouter();
  const storageKey = 'opinion:' + userId + ':' + id;
  const [fields, render] = useState(content);
  const [revision, setRevision] = useState(initial);
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [version, setVersion] = useState(issued);
  const current = useRef(content);
  const base = useRef(initial);
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  function backup(value?: Fields) {
    try {
      if (value)
        sessionStorage.setItem(storageKey, JSON.stringify({ fields: value, revision: base.current, time: Date.now() }));
      else sessionStorage.removeItem(storageKey);
    } catch {
      if (value) setMessage('Armazenamento local indisponível. Aguarde a confirmação antes de sair.');
    }
  }

  function save(intent: string) {
    clearTimeout(timer.current);
    const form = formRef.current!;
    const data = new FormData(form);
    const snapshot = current.current;
    const upload = data.get('referenceImage');
    if (intent === 'auto') {
      data.delete('referenceImage');
      data.delete('removeReferenceImage');
    }
    if (
      intent === 'publish' &&
      version &&
      !(upload instanceof File && upload.size) &&
      !data.has('removeReferenceImage')
    )
      data.set('reuseVersion', String(version));
    data.set('intent', intent);
    queue.current = queue.current
      .then(async () => {
        data.set('opinionRevision', base.current);
        const result = await saveOpinionAction(id, data);
        if ('revision' in result && result.revision) {
          base.current = result.revision;
          setRevision(result.revision);
          const unsavedContext =
            !snapshot.complementary?.trim() &&
            Object.keys(snapshot).some((key) => key.startsWith('_verification') && snapshot[key]);
          backup(snapshot === current.current && !unsavedContext ? undefined : current.current);
          if (snapshot !== current.current) return;
          setVersion(result.version);
          if (intent !== 'auto') {
            for (const key of [
              'referenceImage',
              'removeReferenceImage',
              'reviewConfirmed',
              'referenceImageAuthorized',
            ]) {
              const input = form.elements.namedItem(key);
              if (input instanceof HTMLInputElement) {
                if (input.type === 'file') input.value = '';
                else input.checked = false;
              }
            }
            router.refresh();
          }
        }
        if (result.error) {
          setMessage(result.error);
          return;
        }
        if ('link' in result && result.link) {
          setLink(result.link);
          try {
            await navigator.clipboard.writeText(result.link);
            setMessage('Publicado no portal. Drive em fila. Link copiado para o WhatsApp.');
          } catch {
            setMessage('Publicado no portal. Drive em fila. Copie o link abaixo.');
          }
        } else setMessage(intent === 'finalize' ? 'Parecer finalizado.' : 'Rascunho salvo.');
      })
      .catch(() => setMessage('Falha ao salvar. Confira a conexão e tente novamente.'));
    return queue.current;
  }

  function setFields(change: Fields | ((old: Fields) => Fields), restoring = false) {
    const next = typeof change === 'function' ? change(current.current) : change;
    if (!restoring && Object.keys(next).every((k) => next[k] === current.current[k])) return;
    current.current = next;
    render(next);
    setVersion(undefined);
    setLink('');
    setMessage('Alterações pendentes…');
    backup(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save('auto'), 1500);
  }

  useEffect(() => {
    try {
      const pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (pending?.fields && Date.now() - pending.time < 3600000) {
        if (pending.revision === base.current) setFields(pending.fields, true);
        else {
          setMessage('Há uma edição local de outra revisão. Confira os dados antes de continuar.');
          setConflict(pending.fields);
        }
      } else sessionStorage.removeItem(storageKey);
    } catch {
      /* Server saves still work without storage. */
    }
    return () => clearTimeout(timer.current);
    // The storage key is fixed for this keyed editor's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [conflict, setConflict] = useState<Fields>();
  return { fields, setFields, revision, version, message, setMessage, link, formRef, save, conflict };
}
