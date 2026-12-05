'use client';
import { useEffect, useState, useTransition } from 'react';
import { buttonClass } from '@/components/ui/button';
import { inputClass, textareaClass, surface } from '@/components/form-controls';
import { adLayouts, messageFor, messageKinds, whatsappPhone, whatsappVariables, type MessageKind, type WhatsappTemplates } from '@/lib/rga-productivity';
import { saveAdLayout, confirmWhatsappAction, saveWhatsappTemplatesAction } from '@/app/(app)/productivity-actions';

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return 'Texto copiado.'; }
  catch { return 'Selecione e copie o texto manualmente.'; }
}
function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

export function AdComposer({ published, initial, title, defaultLayout, defaultBackground, logoId, bank }: { defaultBackground?: string | null; bank?: string | null; logoId?: string | null; defaultLayout?: string | null; published: boolean; initial: string; title: string }) {
  const [draft, setDraft] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [layout, setLayout] = useState(defaultLayout ?? adLayouts[0]);
  const [removeBackground, setRemoveBackground] = useState(false);
  const [background, setBackground] = useState<File | null>(null);
  const [art, setArt] = useState<{ preview: string; jpeg: File } | null>(null);
  const [artError, setArtError] = useState('');
  const enabled = published && confirmed && !!draft.trim() && (!bank || draft.includes(bank));
  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    function objectUrl(blob: Blob) {
      const url = URL.createObjectURL(blob); urls.push(url); return url;
    }
    async function picture(url: string) {
      const image = new Image(); image.src = url; await image.decode(); return image;
    }
    async function render() {
      setArt(null); setArtError('');
      // Vector-like text rendered at 1080px; refuse very long copy rather than silently truncate.
      if (draft.length > 4500) { setArtError('Reduza o anúncio para até 4.500 caracteres para gerar a arte, ou use o PDF.'); return; }
      const canvas = document.createElement('canvas'); canvas.width = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) { setArtError('O navegador não conseguiu gerar a arte.'); return; }
      ctx.font = '30px Arial';
      const lines: string[] = [];
      for (const paragraph of draft.split('\n')) {
        if (!paragraph.trim()) { lines.push(''); continue; }
        let line = '';
        for (const word of paragraph.split(/\s+/)) {
          if (ctx.measureText(word).width > 928) {
            if (line) { lines.push(line); line = ''; }
            for (const ch of word) {
              if (ctx.measureText(line + ch).width > 928) { lines.push(line); line = ''; }
              line += ch;
            }
          } else if (line && ctx.measureText(line + ' ' + word).width > 928) {
            lines.push(line); line = word;
          } else line += (line ? ' ' : '') + word;
        }
        if (line) lines.push(line);
      }
      ctx.font = 'bold 52px Arial';
      const titleLines: string[] = [];
      for (const word of title.trim().split(/\s+/)) {
        const last = titleLines.length - 1;
        const combined = last >= 0 ? titleLines[last] + ' ' + word : word;
        if (last >= 0 && ctx.measureText(combined).width <= 928) titleLines[last] = combined;
        else titleLines.push(word);
      }
      const titleExtra = (titleLines.length - 1) * 60;
      const height = Math.max(1350, 410 + titleExtra + lines.length * 42);
      if (height > 4400) { setArtError('O texto ocupa muitas linhas. Reduza o anúncio para a arte ou use o PDF.'); return; }
      canvas.height = height;
      const accent = layout === 'Faixa institucional' ? '#075985' : layout === 'Destaque do cargo' ? '#60265e' : layout === 'Cartão de oportunidade' ? '#155e63' : '#193242';
      ctx.fillStyle = layout === 'Cartão de oportunidade' ? '#d5e5ea' : '#fff';
      ctx.fillRect(0, 0, 1080, height);
      if (background || (defaultBackground && !removeBackground)) {
        const img = await picture(background ? objectUrl(background) : '/api/files/' + encodeURIComponent(defaultBackground!));
        ctx.drawImage(img, 0, 0, 1080, height);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.97)'; ctx.fillRect(44, 32, 992, height - 76);
      ctx.fillStyle = accent;
      if (layout === 'Minimalista') ctx.fillRect(72, 174, 936, 4);
      else if (layout === 'Cartão de oportunidade') ctx.fillRect(44, 32, 12, height - 76);
      else ctx.fillRect(44, 32, 992, 150);
      const logo = await picture(logoId ? '/api/logo/' + encodeURIComponent(logoId) : '/brand/rga/icon-192.png');
      const scale = Math.min(150 / logo.width, 100 / logo.height);
      ctx.fillStyle = '#fff'; ctx.fillRect(72, 54, 160, 112);
      ctx.drawImage(logo, 78, 60, logo.width * scale, logo.height * scale);
      ctx.fillStyle = layout === 'Faixa institucional' || layout === 'Destaque do cargo' ? '#fff' : accent;
      ctx.font = '600 27px Arial'; ctx.fillText('RECRUTAMENTO E SELEÇÃO', 255, 99, 730);
      ctx.font = 'bold 40px Arial'; ctx.fillText('Oportunidade profissional', 255, 142, 730);
      ctx.fillStyle = accent; ctx.font = 'bold 52px Arial';
      titleLines.forEach((line, index) => ctx.fillText(line, 76, 246 + index * 60, 928));
      ctx.fillStyle = accent; ctx.fillRect(76, 273 + titleExtra, 928, 4);
      lines.forEach((line,i) => {
        const y = 326 + titleExtra + i * 42;
        const heading = /^(Atividades e informações|Requisitos|Benefícios:|Remuneração:|Candidate-se:)/i.test(line);
        ctx.fillStyle = heading ? accent : '#161D27';
        ctx.font = heading ? 'bold 30px Arial' : '30px Arial';
        ctx.fillText(line,76,y,928);
      });
      ctx.fillStyle = accent; ctx.fillRect(44, height - 105, 992, 60);
      ctx.fillStyle = '#fff'; ctx.font = '600 24px Arial';
      ctx.fillText(bank ? 'PROCESSO SELETIVO  •  RGA CONSULTORIA DE RH' : 'PROCESSO SELETIVO  •  OPORTUNIDADE PROFISSIONAL', 76, height - 67, 928);
      const toBlob = (type: string) => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error()), type, 0.93));
      const [png, jpeg] = await Promise.all([toBlob('image/png'), toBlob('image/jpeg')]);
      if (active) setArt({ preview: objectUrl(png), jpeg: new File([jpeg], 'anuncio-rga.jpg', { type: 'image/jpeg' }) });
    }
    render().catch(() => { if (active) setArtError('Não foi possível carregar a arte. Confira o logotipo e o fundo.'); });
    return () => { active = false; urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [layout, draft, background, defaultBackground, removeBackground, logoId, title, bank]);
  function downloadJpeg() {
    if (!art) return;
    const url = URL.createObjectURL(art.jpeg);
    const a = document.createElement('a'); a.href = url; a.download = art.jpeg.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function printAd() {
    const popup = window.open('', '_blank');
    if (!popup) { setNotice('Permita a abertura de uma nova janela para imprimir.'); return; }
    popup.opener = null;
    const doc = popup.document;
    doc.title = 'Divulgação — ' + title;
    const style = doc.createElement('style');
    style.textContent = 'body{font:16px/1.55 Arial,sans-serif;color:#161D27;margin:48px;max-width:800px}h1{color:#1581C9;border-bottom:5px solid #6C336E;padding-bottom:16px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}@media print{body{margin:20mm}}';
    doc.head.append(style);
    const h = doc.createElement('h1'); h.textContent = 'RGA • Divulgação de vaga';
    const pre = doc.createElement('pre'); pre.textContent = draft;
    doc.body.append(h, pre); popup.focus(); popup.print();
  }
  return <section className={surface + ' mt-5 grid gap-3 p-5'} id="divulgacao">
    <h2 className="font-semibold">Gerar anúncio da vaga</h2>
    <p className="text-sm text-ink-2">Texto preenchido com os dados da vaga. Confira as informações antes de divulgar. A identificação da empresa só é preenchida quando autorizada na vaga.</p>
    <textarea aria-label="Prévia do anúncio" className={textareaClass} rows={12} value={draft} onChange={e => { setDraft(e.target.value); setConfirmed(false); }} />
    <button type="button" className={buttonClass({ variant: 'ghost', size: 'sm' })} onClick={() => { setDraft(initial); setConfirmed(false); }}>Regerar a partir do cadastro</button>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Modelo da arte <select className={inputClass} value={layout} onChange={e => { setLayout(e.target.value); setConfirmed(false); }}>{adLayouts.map(l => <option key={l}>{l}</option>)}</select></label>
      <button type="button" className={buttonClass({ variant: 'secondary' })} disabled={!art} onClick={async () => {
        const form = new FormData();
        if (background) form.set('png', background);
        if (removeBackground) form.set('remove','1');
        setNotice(await saveAdLayout(layout, form));
      }}>Adotar como padrão</button>
      <label>Fundo personalizado (PNG até 2 MB)<input type="file" accept="image/png" onChange={async e => {
        const file = e.target.files?.[0]; setConfirmed(false);
        if (!file) { setBackground(null); return; }
        const bytes = new Uint8Array(await file.slice(0, 24).arrayBuffer());
        if (file.type !== 'image/png' || file.size > 2 * 1024 * 1024 || bytes.length < 24 ||
          ![137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v) ||
          new DataView(bytes.buffer).getUint32(16) > 4096 || new DataView(bytes.buffer).getUint32(20) > 4096) {
          setNotice('Escolha um PNG de até 2 MB e 4096 pixels por lado.'); setBackground(null); return;
        }
        setRemoveBackground(false); setBackground(file);
      }} /></label>
      {(background || defaultBackground) && <button type="button" className="text-sm underline" onClick={() => {
        setRemoveBackground(true); setBackground(null); setConfirmed(false);
      }}>Usar fundo institucional</button>}
    </div>
    {art && <img src={art.preview} className="w-full max-w-sm" alt="Prévia da arte do anúncio" />}
    {artError && <p role="alert">{artError}</p>}
    {bank && !draft.includes(bank) && <p role="alert">Inclua o endereço oficial do banco no texto: {bank}</p>}
    {!published ? <p className="text-sm">Prévia interna. Publique a vaga para liberar o compartilhamento.</p> : <label className="text-sm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> Revisei e autorizo a divulgação deste texto.</label>}
    <div className="flex flex-wrap gap-2">
      <button disabled={!enabled} className={buttonClass({ variant: 'primary' })} onClick={async () => setNotice(await copyText(draft))}>Copiar anúncio</button>
      <button disabled={!enabled} className={buttonClass({ variant: 'secondary' })} onClick={() => download(draft, 'anuncio-rga.txt')}>Baixar texto</button>
      <button disabled={!enabled} className={buttonClass({ variant: 'secondary' })} onClick={printAd}>Imprimir / salvar PDF</button>
      {enabled && art && <a className={buttonClass({ variant: 'secondary' })} href={art.preview} download="anuncio-rga.png">Baixar arte PNG</a>}
      <button disabled={!enabled || !art} className={buttonClass({ variant: 'secondary' })} onClick={downloadJpeg}>Baixar JPEG</button>
      <button disabled={!enabled || !art} className={buttonClass({ variant: 'secondary' })} onClick={async () => {
        if (!art) return;
        const data = { files: [art.jpeg], text: draft };
        try {
          if (navigator.canShare?.(data)) { await navigator.share(data); return; }
        } catch (error) { if (error instanceof Error && error.name === 'AbortError') return; }
        setNotice('Baixe o JPEG, copie o anúncio e anexe a imagem manualmente no WhatsApp.');
      }}>Compartilhar JPEG e texto</button>
      {enabled && <a className={buttonClass({ variant: 'secondary' })} href={'https://wa.me/?text=' + encodeURIComponent(draft)} target="_blank" rel="noreferrer">Compartilhar no WhatsApp</a>}
    </div>
    <p role="status" className="text-sm">{notice}</p>
  </section>;
}

export function WhatsappComposer({ opportunityId, name, job, brand, phones, status, approved, nextInterview, referenceId, templates }: { opportunityId: string; name: string; job: string; brand: string; phones: string[]; status: string; approved: boolean; nextInterview?: { at: string; location: string }; referenceId?: string; templates?: WhatsappTemplates }) {
  const thirdPartyKinds: MessageKind[] = ['referenceIntro', 'referenceReminder', 'referenceThanks'];
  const available = referenceId ? thirdPartyKinds : (Object.keys(messageKinds) as MessageKind[]).filter(key => {
    if (key === 'approved') return approved;
    if (key === 'closed') return status === 'ARCHIVED';
    return key !== 'disc' && !thirdPartyKinds.includes(key);
  });
  const [kind, setKind] = useState<MessageKind>(referenceId ? 'referenceIntro' : status === 'ARCHIVED' ? 'closed' : approved ? 'approved' : 'contact');
  const [appointment, setAppointment] = useState(nextInterview?.at ?? '');
  const [meeting, setMeeting] = useState(nextInterview?.location ?? '');
  const [edited, setEdited] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, start] = useTransition();
  const phone = phones.map(whatsappPhone).find(Boolean);
  const draft = edited ?? messageFor(kind, { name, job, brand, appointment, meeting }, templates?.[kind]);
  return <details className={surface + ' grid gap-3 p-4'}>
    <summary className="cursor-pointer font-medium">Mensagens para WhatsApp</summary>
    <div className="mt-3 grid gap-3">
      <label className="grid gap-1 text-sm">Modelo <select className={inputClass} value={kind} onChange={e => { setKind(e.target.value as MessageKind); setEdited(null); setConfirmed(false); setNotice(''); }}>
        {available.map(k => <option key={k} value={k}>{messageKinds[k]}</option>)}
      </select></label>
      {kind === 'interview' && <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid text-sm">Data e horário<input className={inputClass} value={appointment} onChange={e => { setAppointment(e.target.value); setEdited(null); setConfirmed(false); }} placeholder="Ex.: 28/11 às 14h" /></label>
        <label className="grid text-sm">Local ou link da entrevista<input className={inputClass} value={meeting} onChange={e => { setMeeting(e.target.value); setEdited(null); setConfirmed(false); }} /></label>
      </div>}
      <textarea aria-label="Prévia da mensagem" className={textareaClass} rows={8} maxLength={3000} value={draft} onChange={e => { setEdited(e.target.value); setConfirmed(false); }} />
      <p className="text-sm">Destinatário: {phone ? '+' + phone : 'Sem telefone válido'}</p>
      <label className="text-sm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> Revisei o texto e o destinatário.</label>
      <div className="flex flex-wrap gap-2">
        <button disabled={!confirmed || !draft.trim()} className={buttonClass({ variant: 'secondary' })} onClick={async () => setNotice(await copyText(draft))}>Copiar mensagem</button>
        {confirmed && draft.trim() && phone && <a className={buttonClass({ variant: 'primary' })} target="_blank" rel="noreferrer" href={'https://wa.me/' + phone + '?text=' + encodeURIComponent(draft)}>Abrir WhatsApp</a>}
        {!referenceId && <button disabled={!confirmed || !draft.trim() || busy} className={buttonClass({ variant: 'secondary' })} onClick={() => {
          if (!window.confirm('Confirma que você efetivamente enviou a mensagem? Abrir o WhatsApp não confirma o envio.')) return;
          start(async () => { setNotice((await confirmWhatsappAction(opportunityId, kind)).message); setConfirmed(false); });
        }}>Registrar envio realizado</button>}
      </div>
      {!phone && <p className="text-sm">Telefone brasileiro não identificado. Use a cópia manual.</p>}
      <p className="text-xs text-ink-2">A plataforma não envia automaticamente nem confirma a entrega. O registro depende da sua confirmação. Para DISC, use a Central DISC e seu link individual.</p>
      <p role="status" className="text-sm">{notice}</p>
    </div>
  </details>;
}

export function WhatsappTemplateSettings({ templates }: { templates: WhatsappTemplates }) {
  const [notice, setNotice] = useState('');
  const [busy, start] = useTransition();
  return <form className="grid gap-3" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    start(async () => {
      const result = await saveWhatsappTemplatesAction(form);
      setNotice(result.error ?? result.message ?? '');
    });
  }}>
    <p className="text-sm">Deixe o campo vazio para usar o modelo padrão da organização. Use as variáveis conforme o tipo de mensagem.</p>
    <ul className="grid gap-1 text-sm sm:grid-cols-2">
      {Object.entries(whatsappVariables).map(([key, label]) => <li key={key}><code>{'{{' + key + '}}'}</code> · {label}</li>)}
    </ul>
    <fieldset className="grid min-w-0 gap-2" disabled={busy}>
      {(Object.keys(messageKinds) as MessageKind[]).map(kind => <details key={kind} className="rounded-lg border border-line p-3">
        <summary className="cursor-pointer">{messageKinds[kind]}</summary>
        <textarea aria-label={messageKinds[kind]} className={textareaClass + ' mt-2'} name={kind} rows={5} maxLength={2000} defaultValue={templates[kind]} />
      </details>)}
      <button className={buttonClass({ variant: 'primary' })}>Salvar modelos de WhatsApp</button>
    </fieldset>
    <p className="text-sm" role="status">{notice}</p>
  </form>;
}
