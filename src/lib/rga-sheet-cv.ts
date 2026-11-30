export function sheetResumeFileId(value: string) {
  const m = value.trim().match(/^https:\/\/drive\.google\.com\/(?:file\/d\/([-\w]{10,180})(?:\/view)?\/?(?:\?[^\s#]*)?(?:#[^\s]*)?|open\?id=([-\w]{10,180})(?:&[^\s#]*)?)$/i)
    ?? value.trim().match(/^https:\/\/docs\.google\.com\/document\/d\/([-\w]{10,180})(?:\/(?:edit|view|preview))?\/?(?:\?[^\s#]*)?(?:#[^\s]*)?$/i);
  return m?.[1] || m?.[2] || '';
}

export function sheetCvStatus(text: string): 'valid' | 'empty_cv' | 'invalid_cv' {
  const value = text.trim();
  if (!value) return 'empty_cv';
  if (text.length > 50000 || text.includes('\0') ||
    /^(?:erro(?:\s+(?:de|no)\s+ocr)?\s*[:–-]|ocr\s*[:–-]\s*(?:erro|falha)|falha\s+(?:de|no)\s+ocr|#(?:REF!|VALUE!|ERROR!|N\/A|DIV\/0!|NAME\?|NUM!|NULL!))/i.test(value)) return 'invalid_cv';
  return 'valid';
}

export function explicitTalentConsent(value: string) {
  return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '') === 'li as informacoes acima e concordo';
}

export function prepareTalentRows(rows: string[][], known: { origin: string; file: string }[], newId: (file: string, date: string) => string) {
  const header = rows[0] ?? [];
  const unique = (name: string) => header.indexOf(name) === header.lastIndexOf(name) ? header.indexOf(name) : -1;
  const originCol = unique('ID Origem'), fileCol = unique('Upload de Currículo'), dateCol = unique('Carimbo de data/hora');
  const acceptCols = header.flatMap((h, i) => h.startsWith('Ao enviar este formulário, autorizo a RGA Consultoria de RH') ? [i] : []);
  if (originCol < 0 || fileCol < 0 || acceptCols.length !== 1) return rows;
  const files = rows.slice(1).map(row => sheetResumeFileId(row[fileCol] ?? ''));
  const counts = new Map<string, number>();
  for (const file of files) if (file) counts.set(file, (counts.get(file) ?? 0) + 1);
  const lookup = new Map<string, string[]>();
  for (const ref of known) if (ref.file) lookup.set(ref.file, [...(lookup.get(ref.file) ?? []), ref.origin]);
  return [header, ...rows.slice(1).map((row, i) => {
    if ((row[originCol] ?? '').trim() || !explicitTalentConsent(row[acceptCols[0]] ?? '')) return row;
    const file = files[i];
    if (!file || counts.get(file) !== 1) return row;
    const refs = lookup.get(file) ?? [];
    if (refs.length > 1) return row;
    const copy = [...row];
    while (copy.length <= originCol) copy.push('');
    copy[originCol] = refs[0] ?? newId(file, row[dateCol] ?? '');
    return copy;
  })];
}

export const cvReviewReasons: Record<string, string> = {
  ambiguous_identity: 'ID de origem repetido ou arquivo do Drive compartilhado por mais de uma linha.',
  invalid_origin: 'ID de origem ausente ou inválido.',
  conflicting_drive_link: 'Referências de origem e arquivo do Drive em conflito.',
  missing_drive_link: 'Arquivo do Drive ausente ou endereço incompatível.',
  unconfirmed_cv_link: 'Vínculo do arquivo à ficha ainda não confirmado.',
  missing_contact: 'Nenhum cadastro conciliado para a referência da linha.',
  no_applicable_consent: 'Sem autorização aplicável ou com restrição de acesso.',
  empty_cv: 'Coluna Texto CV vazia na origem.',
  invalid_cv: 'Coluna Texto CV contém erro de extração ou conteúdo inválido.',
  import_error: 'Cadastro com erro de validação no relatório do lote.',
  previous_import_error: 'Erro registrado em rodada anterior. Confira o relatório e reprocese após revisão.',
};
