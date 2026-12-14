import { fakeSmtp } from './fake-smtp';
import { remindPending } from '@/server/disc-operations';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { discToday, recentDisc } from '@/lib/talent-disc';
import { askCorpus } from '@/server/ai';
import { saveTalentProfile } from '@/server/talent-profile';
import { searchTalents } from '@/server/talent-search';
import { createCandidate } from '@/server/opportunities';
import { decideReview, nextReview } from '@/server/quick-review';
import { saveRecruitingAssessment } from '@/server/recruiting-assessment';
import { candidate, createOrg } from './fixtures';
import { hasDb } from './setup';

function form(fields: Record<string,string>) {
  const data = new FormData();
  for (const [k,v] of Object.entries(fields)) data.set(k,v);
  return data;
}

it('calcula seis meses pelo calendário, inclusive fim do mês e ano bissexto', () => {
  expect(recentDisc('2023-08-31', '2024-02-28')).toBe(true);
  expect(recentDisc('2023-08-31', '2024-02-29')).toBe(false);
  expect(recentDisc('2024-05-01', '2024-04-30')).toBe(false);
  expect(recentDisc('2024-04-01', '2024-04-30', 14)).toBe(false);
  expect(recentDisc(undefined)).toBe(false);
});

async function setup() {
  const { org, stages, admin } = await createOrg(['Candidatura','Triagem','Avaliação DISC','Contratação']);
  const ctx = { orgId: org.id, userId: admin.id, accessRole: 'ADMIN' };
  const job = await db.posting.create({ data: { orgId: org.id, title: 'Mecânico', slug: 'mecanico', state: 'PUBLISHED' } });
  return { ctx, stages, job };
}

describe.skipIf(!hasDb)('Operação da vaga', () => {
  it('busca por radical, acento, erro de digitação, bairro, formação, CNH e currículo', async () => {
    const {ctx} = await setup();
    const a = await saveTalentProfile(ctx,null,form({name:'João da Silva',headline:'Auxiliar',neighborhood:'São José',cnh:'AB',education:'Mecatrônica'}));
    const b = await db.contact.create({data:{orgId:ctx.orgId,name:'Maria',resumeText:'Experiência como auxiliares de produção'}});
    const ids = async (q: string) => (await searchTalents(ctx,{q})).rows.map(r=>r.id);
    const original = await ids('Auxiliar');
    expect(original.sort()).toEqual([a.id,b.id].sort());
    for (const q of ['auxiliares','auxiliar']) expect((await ids(q)).sort()).toEqual(original);
    for (const q of ['joao','sao jose','AB','mecatronica','auxilar']) expect(await ids(q)).toContain(a.id);
  });

  it('serializa cadastros concorrentes e mantém inscrições por vaga no mesmo contato', async () => {
    const {ctx,stages,job} = await setup();
    const create = (whatsapp: string) => saveTalentProfile(ctx,null,form({name:'João',whatsapp,cpf:'123.456.789-09',email:'JOAO@EXAMPLE.TEST'}));
    const results = await Promise.allSettled([create('+55 (11) 98888-1234'), create('11988881234')]);
    expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
    for (const fields of [{cpf:'12345678909'}, {phone:'11988881234'}, {email:'joao@example.test'}] as Record<string,string>[]) {
      await expect(saveTalentProfile(ctx,null,form({name:'Outra',...fields}))).rejects.toThrow('Já existe');
    }
    const second = await db.posting.create({ data:{orgId:ctx.orgId,title:'Outro',slug:'outro'} });
    for (const postingId of [job.id,second.id]) await createCandidate(ctx,{name:'João',email:' joao@example.test ',postingId,stageId:stages[0].id,origin:'SOURCED'});
    expect(await db.contact.count({where:{orgId:ctx.orgId}})).toBe(1);
    const rows = await db.opportunity.findMany({where:{orgId:ctx.orgId}});
    expect(rows).toHaveLength(2);
    expect(rows[0].contactId).toBe(rows[1].contactId);
  });

  it('protege os arquivos, não aprova sem envio e mantém o banco sem reprovação', async () => {
    const {ctx,stages,job} = await setup();
    const {opportunity:o} = await candidate(ctx.orgId,stages,[[0,0]],{postingId:job.id});
    const other = await setup();
    expect(await nextReview(other.ctx,job.id)).toBeNull();
    await expect(decideReview(ctx,job.id,o.id,o.stageId,'approve','',null)).rejects.toThrow('DISC');
    await expect(decideReview(ctx,job.id,o.id,o.stageId,'reject','',null)).rejects.toThrow('motivo');
    expect(await nextReview(ctx,job.id)).toMatchObject({id:o.id});
    await decideReview(ctx,job.id,o.id,o.stageId,'bank','',null);
    expect(await nextReview(ctx,job.id)).toBeNull();
    const saved = await db.opportunity.findUniqueOrThrow({where:{id:o.id}, include:{archiveReason:true}});
    expect(saved.archiveReason).toMatchObject({category:'ADMINISTRATIVE',countsAsRejection:false});
  });

  it('revalida origem, prazo e destino ao reaproveitar sem sobrescrever resultados', async () => {
    const {ctx,stages,job} = await setup();
    const {opportunity:o} = await candidate(ctx.orgId,stages,[[0,0]],{postingId:job.id});
    const target = await db.opportunity.create({data:{orgId:ctx.orgId,postingId:job.id,stageId:o.stageId,contactId:o.contactId}});
    const reuse = () => saveRecruitingAssessment(ctx,target.id,'disc',form({reuseId:o.id,reusePurpose:'Seleção',reuseConfirmed:'on',recentOnly:'on'}));
    await db.recruitingAssessment.create({data:{opportunityId:o.id,disc:{date:'2020-01-01',complete:true}}});
    await expect(reuse()).rejects.toThrow('indisponível');
    await db.recruitingAssessment.update({where:{opportunityId:o.id},data:{disc:{date:discToday(),complete:true}}});
    await reuse();
    await expect(reuse()).rejects.toThrow('indisponível');
  });

  it('emite um convite sob concorrência e revalida as cobranças no servidor', async () => {
    const {ctx,stages,job} = await setup();
    const smtp = await fakeSmtp();
    try {
      vi.stubEnv('SMTP_URL', smtp.url);
      vi.stubEnv('RGA_WORKSPACE_ID', ctx.orgId);
      vi.stubEnv('RGA_DISC_APPROVED_KEY', '');
      const {opportunity:o} = await candidate(ctx.orgId,stages,[[0,0]],{postingId:job.id,emails:['ana@example.test']});
      const approve = () => decideReview(ctx,job.id,o.id,o.stageId,'approve','','https://example.test');
      const attempts = await Promise.allSettled([approve(),approve()]);
      expect(attempts.filter(r=>r.status==='fulfilled')).toHaveLength(1);
      expect(smtp.messages).toHaveLength(1);
      expect(smtp.messages[0]).toContain('/avaliacao-disc#');
      const invite = await db.nativeDisc.findFirstOrThrow({where:{opportunityId:o.id}});
      expect((await db.opportunity.findUniqueOrThrow({where:{id:o.id}})).stageId).toBe(stages[2].id);
      expect(await remindPending(ctx,[invite.id,invite.id])).toBe(1);
      expect(await remindPending(ctx,[invite.id])).toBe(0);
      expect(smtp.messages).toHaveLength(2);
      expect((await askCorpus(ctx,'Quais pareceres pendentes na vaga de Mecânico?')).sources[0].opportunityId).toBe(o.id);
    } finally {
      vi.unstubAllEnvs();
      await smtp.close();
    }
  });

  it('roteia via JSON Schema e só devolve convites pendentes da vaga e organização certas', async () => {
    const {ctx,stages,job} = await setup();
    const {opportunity:o} = await candidate(ctx.orgId,stages,[[0,0]],{postingId:job.id});
    const data = {opportunityId:o.id,createdById:ctx.userId,simulation:false,questionnaireVersion:'rga-disc-1',scoringKey:{},expiresAt:new Date(Date.now()+86400000)};
    const row = await db.nativeDisc.create({data:{...data,tokenHash:crypto.randomUUID()}});
    await db.nativeDisc.createMany({data:[{...data,tokenHash:crypto.randomUUID(),cancelledAt:new Date()},{...data,tokenHash:crypto.randomUUID(),simulation:true}]});
    const mock = vi.fn(async (_url: string, init: RequestInit) => {
      expect(JSON.parse(String(init.body)).response_format.type).toBe('json_schema');
      return Response.json({choices:[{message:{content:JSON.stringify({postingQuery:'Mecânico',discStatus:'pending',stageType:null,stageName:null,city:null,uf:null,interviewStatus:null,staleDays:null,opinionPending:null,referencesPending:null})}}]});
    });
    vi.stubGlobal('fetch',mock);
    for(const [k,v] of Object.entries({ALLOW_EXTERNAL_AI:'true',MODEL:'openai/gpt-oss-20b',PROVIDER:'groq',TOKEN:'teste'})) vi.stubEnv('RGA_ASSISTANT_'+k,v);
    try {
      const q='Quem ainda deve o DISC de Mecânico?';
      expect((await askCorpus(ctx,q)).reminders).toEqual([row.id]);
      expect(mock).toHaveBeenCalledTimes(1);
      const other=await setup();
      expect((await askCorpus(other.ctx,q)).sources).toEqual([]);
      vi.stubEnv('RGA_ASSISTANT_ALLOW_EXTERNAL_AI','false');
      expect((await askCorpus(ctx,'Quem falta responder o DISC na vaga de Mecanico?')).reminders).toEqual([row.id]);
      await db.nativeDisc.update({where:{id:row.id},data:{submittedAt:new Date()}});
      expect((await askCorpus(ctx,'DISC pendente na vaga de Mecânico')).sources).toEqual([]);
    } finally { vi.unstubAllEnvs(); vi.unstubAllGlobals(); }
  });
});
