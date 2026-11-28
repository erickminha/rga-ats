import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import { db } from '@/lib/db';
import { getSessionContext, canManageRecruiting } from '@/lib/session';
import { summaryConsent } from '@/server/talent-summary';
import { dimensions, localDiscInterpretation, validatedDiscInterpretation, type Scores } from '@/lib/native-disc';
import { talentDiscScope } from '@/server/talent-disc';
import { textRecord } from '@/lib/i18n/pt-BR/assessment';

export async function GET(_request: Request, {params}: {params: Promise<{id:string}>}) {
  const ctx=await getSessionContext();
  if (!ctx || !canManageRecruiting(ctx)) return new Response(null,{status:404});
  const {id}=await params;
  const external=await db.talentDisc.findFirst({where:{id,...talentDiscScope(ctx.orgId),status:'COMPLETED'},include:{contact:{select:{name:true}}}});
  const native = external ? null : await db.nativeDisc.findFirst({
    where: { id, independentContact: summaryConsent(ctx.orgId), cancelledAt: null, reviewedAt: { not: null } },
    include: { independentContact: { select: { name: true } } },
  });
  const nativeResult = native?.results as (Partial<Scores> & { analysis?: unknown }) | null;
  const scores = nativeResult && dimensions.every(d => Number.isInteger(nativeResult[d]) && nativeResult[d]! >= 10 && nativeResult[d]! <= 40)
    ? nativeResult as Scores : null;
  const analysis = validatedDiscInterpretation(nativeResult?.analysis);
  const person = external?.contact ?? native?.independentContact;
  if (!person || (!external && (!native || !scores || !analysis))) return new Response(null,{status:404});
  const org=await db.organization.findUnique({where:{id:ctx.orgId},select:{name:true}});
  const result = external ? textRecord(external.result) : {
    date: native?.submittedAt?.toISOString().slice(0, 10), profile: localDiscInterpretation(scores!).profile,
    scaleMin: '10', scaleMax: '40', scaleName: 'pontos',
    ...Object.fromEntries(dimensions.map(axis => [axis, String(scores![axis])])),
    traits: [analysis!.expected, analysis!.detail].join('\n'), strengths: analysis!.strengths.join('\n'),
    development: analysis!.attention, environment: analysis!.environment, interview: analysis!.interview,
  };
  const fields = result as Record<string, string | undefined>;
  const pdf=await PDFDocument.create();
  const source = external ? 'registro externo' : native?.simulation ? 'simulação' : 'questionário nativo';
  pdf.setTitle('Relatório DISC — ' + source);
  const normal=await pdf.embedFont(StandardFonts.Helvetica), bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const chars=new Set(normal.getCharacterSet());
  const clean=(s:string)=>Array.from(s.normalize('NFC')).map(c=>c==='\n'?'\n':chars.has(c.codePointAt(0)??0)?c:'?').join('');
  const [width,height]=PageSizes.A4, margin=48, max=width-2*margin;
  let page=pdf.addPage(PageSizes.A4), y=height-margin;
  function line(s:string, heading=false) {
    const font=heading?bold:normal, size=heading?13:11;
    for(const p of clean(s).split('\n')){
      let chunk='';
      for(const ch of p){
        if(chunk && font.widthOfTextAtSize(chunk+ch,size)>max){
          if(y<60){page=pdf.addPage(PageSizes.A4);y=height-margin;}
          page.drawText(chunk,{x:margin,y,size,font,color:rgb(.10,.16,.23)}); y-=size+5;chunk='';
        }
        chunk+=ch;
      }
      if(y<60){page=pdf.addPage(PageSizes.A4);y=height-margin;}
      page.drawText(chunk,{x:margin,y,size,font,color:rgb(.10,.16,.23)});y-=size+5;
    }
    y-=5;
  }
  line(org?.name??'RGA ATS',true);line('Relatório DISC individual — '+source,true);
  line('Profissional: '+person.name);line('Instrumento: '+(external?.instrument ?? 'DISC RGA'));line('Data da avaliação: '+(fields.date??''));
  line('Perfil: '+(fields.profile??''),true);
  if (scores) {
    for (const axis of dimensions) {
      line(axis + ' · ' + scores[axis] + ' de 40');
      page.drawRectangle({ x: margin, y, width: max / 2, height: 7, color: rgb(.88,.91,.94) });
      page.drawRectangle({ x: margin, y, width: (max / 2) * (scores[axis] / 40), height: 7, color: rgb(.13,.32,.54) });
      y -= 15;
    }
  } else {
    line(dimensions.filter(axis => fields[axis]).map(axis => axis+' '+fields[axis]).join(' | '));
  }
  if(fields.scaleMin)line('Escala: '+fields.scaleMin+' a '+fields.scaleMax+' '+(fields.scaleName??''));
  for(const [k,label] of Object.entries({traits:'Características profissionais',strengths:'Pontos fortes',development:'Pontos de desenvolvimento',communication:'Comunicação',environment:'Tendências profissionais',interview:'Aspectos a explorar na entrevista',notes:'Observações'})){
    if(fields[k]){line(label,true);line(fields[k]);}
  }
  line('Validade: '+((external?.validUntil ?? native?.validUntil)?.toISOString().slice(0,10)??'Não comprovada'));
  line(external ? 'Registro conferido de avaliação externa. Use como referência complementar na entrevista.' :
    native?.simulation ? 'Resultado fictício para homologação.' : 'Tendências autorrelatadas, revisadas para uso complementar na entrevista.');

  pdf.getPages().forEach((p,i)=>p.drawText('Uso interno | '+(i+1)+' / '+pdf.getPageCount(),{x:margin,y:25,size:8,font:normal}));
  return new Response(Buffer.from(await pdf.save()),{headers:{'Content-Type':'application/pdf','Content-Disposition':'inline; filename="relatorio-disc.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive'}});
}
