import { AdmissionBillingSection } from '@/components/admission-billing-section';
import { interviewProfile } from '@/lib/interview-profile';
import { ReuseRecentDisc } from '@/components/reuse-recent-disc';
import { recentDisc } from '@/lib/talent-disc';
import { SectionLinks } from '@/components/section-links';
import { rgaTalentBank } from '@/server/rga-workspace';
import { CorrectHireForm } from '@/components/correct-hire-form';
import { ProfessionalReferences } from '@/components/professional-references';
import { readReferenceAnswers, referenceOpinionLine, referenceQuestions, referenceStatuses } from '@/lib/professional-references';
import { OriginalResume } from '@/components/original-resume';
import { ResumePreview } from '@/components/resume-preview';
import { DiscInvite } from '@/components/native-disc-controls';
import { pilotDiscAvailable, realDiscAvailable, testDiscOrganization, fictionalDiscContact } from '@/server/native-disc';
import { authorizedDiscKey, isPilotDiscKey, pilotDiscVersion, readDiscScores, dimensions, discProfile, isFlaggedDisc, isInconclusiveDisc, scoreDisc, simulationDiscInstrument, validatedDiscInterpretation, type ScoringKey } from '@/lib/native-disc';
import { OpinionEditor } from '@/components/opinion-editor';
import { isRgaOpinionLayout, opinionTemplates } from '@/lib/professional-opinion';
import { recommendationLabels, requirementLabels } from '@/lib/competency-assessment';
import { availabilityLabels, formatSalary, readCareerProfile } from '@/lib/talent-profile';
import { aiConfigured as opinionAiConfigured } from '@/server/ai-client';
import { CompetencyInterviewForm } from '@/components/competency-assessment';
import { postingRequirements, readInterview, readPlan } from '@/lib/competency-assessment';
import { RecruitingAssessmentForm } from '@/components/recruiting-assessment-form';
import { textRecord } from '@/lib/i18n/pt-BR/assessment';
import { outcomeCategory, outcomeNames, dateBR } from '@/lib/i18n/pt-BR/recruiting';
import { organization } from '@/lib/i18n/pt-BR/organization';
import Link from 'next/link';
import { CandidateLink } from '@/components/candidate-link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { PrivacyControls } from '@/components/privacy-controls';
import { canManageRecruiting, isAdmin, requireSession } from '@/lib/session';
import { addNoteAction, saveCustomFieldsAction } from '@/app/(app)/actions';
import { CandidateStatusControls } from '@/components/archive-controls';
import { ActivityFeed } from '@/components/activity-feed';
import { InterviewSection } from '@/components/interview-section';
import { InterviewFeed } from '@/components/interview-feed';
import { FeedbackSection } from '@/components/feedback-section';
import { AiEvaluationSection } from '@/components/ai-evaluation-section';
import { aiConfigured } from '@/server/ai';
import { TagEditor } from '@/components/tag-editor';
import { DuplicatesBanner } from '@/components/duplicates-banner';
import { findDuplicates } from '@/server/contacts';
import { ocrPending } from '@/server/ocr/status';
import { textPending } from '@/server/text/status';
import { TaskSection } from '@/components/task-section';
import { TranscriptSection } from '@/components/transcript-section';
import { ShareLinkButton } from '@/components/share-link-button';
import { OfferSection } from '@/components/offer-section';
import { approvedForMessage, readWhatsappTemplates } from '@/lib/rga-productivity';
import { WhatsappComposer } from '@/components/rga-productivity';
import { EmailSection } from '@/components/email-section';
import { Field, btnTonal, inputClass, surface, textareaClass, noAutofill } from '@/components/form-controls';
import { buttonClass } from '@/components/ui/button';
import { Avatar, Orb } from '@/components/ui/orb';
import { Badge, SectionHeader, StatusDot } from '@/components/ui/primitives';
import { FormSelect } from '@/components/form-select';
import { RoleOwner } from '@/components/role-owner';
import { ContactCard } from '@/components/contact-card';
import { EducationSection, ExperienceSection, SkillsSection } from '@/components/resume-sections';
import { CopyButton } from '@/components/ui/copy-button';
import { readResumeView } from '@/lib/resume-profile';
import { cleanCriteria, readCriterionResults } from '@/lib/match-criteria';
import { mergeFacts, readInsights } from '@/lib/interview-insights';
import { KeyFactsSection } from '@/components/key-facts';
import { CaseStudiesSection } from '@/components/case-studies-section';
import { HighlightsSection } from '@/components/highlights';
import { mergeHighlights, readHighlights, resumeHighlights } from '@/lib/highlights';
import type { OpportunityStatus } from '@prisma/client';
import { hasUsableNotetaker } from '@/server/notetakers/binding';

const ORIGIN_LABELS: Record<string, string> = {
  APPLIED: "Candidatura",
  SOURCED: "Prospecção",
  REFERRED: "Indicação",
  AGENCY: organization.kinds.AGENCY.title,
  INTERNAL: "Interna",
  UNIVERSITY: "Universidade",
};

/**
 * The order of a candidate's application tiles: open ones first, since
 * those are what someone acts on, then hires, then archived. Newest first
 * within each group.
 */
const STATUS_RANK: Record<OpportunityStatus, number> = { ACTIVE: 0, HIRED: 1, ARCHIVED: 2 };
function orderApplications<T extends { status: OpportunityStatus; createdAt: Date }>(apps: T[]): T[] {
  return [...apps].sort(
    (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.createdAt.getTime() - a.createdAt.getTime(),
  );
}

export async function CandidateProfile({ id }: { id: string }) {
  const ctx = await requireSession();

  // Two rounds: everything keyed by the opportunity id (from the URL) runs
  // alongside the opportunity itself; only the duplicate check needs the
  // loaded contact. Every query is org-scoped, so a foreign id finds nothing.
  const forContact = { orgId: ctx.orgId, contact: { opportunities: { some: { id } } } };
  const [
    opportunity,
    org,
    stages,
    archiveReasons,
    teammates,
    events,
    templates,
    emailMessages,
    networkConsent,
    aiEvaluations,
    fieldDefs,
    schedulingLinks,
    scorecardQuestions,
    applications,
    me,
    notetakerReady,
  ] = await Promise.all([
    db.opportunity.findFirst({
      where: { id, orgId: ctx.orgId },
      include: {
        contact: { include: { resumeFile: true, caseStudies: { orderBy: { position: 'asc' } } } },
        applicationResume: true,
        referenceCheck: { include: { references: { orderBy: { createdAt: 'asc' }, include: { attempts: { orderBy: { occurredAt: 'desc' } } } } } },
        recruitingAssessment: { include: { opinionVersions: { orderBy: { version: 'desc' }, select: { version: true, acceptedAt: true, issuedAt: true, content: true } } } },
        posting: {
          include: {
            planSteps: { orderBy: { order: 'asc' } },
            clientCompany: true,
            owner: { select: { id: true, name: true, email: true } },
          },
        },
        owner: true,
        stage: true,
        archiveReason: true,
        notes: { orderBy: { createdAt: 'desc' }, include: { author: true } },
        interviews: {
          orderBy: { startAt: 'desc' },
          include: { panelists: { orderBy: { name: 'asc' } } },
        },
        feedback: { orderBy: { createdAt: 'desc' }, include: { author: true, interview: true } },
        tasks: { orderBy: [{ completedAt: 'asc' }, { dueAt: 'asc' }], include: { assignee: true } },
        offers: { orderBy: { createdAt: 'desc' } },
        transcripts: { orderBy: { createdAt: 'desc' }, include: { interview: true } },
      },
    }),
    db.organization.findUnique({
      where: { id: ctx.orgId },
      select: { name: true, slug: true, hideFeedbackUntilSubmitted: true, requireOfferApproval: true, opinionTemplate: true, referenceQuestionnaire: true, whatsappTemplates: true },
    }),
    db.stage.findMany({ where: { orgId: ctx.orgId }, orderBy: { order: 'asc' }, include: { postingExclusions: true } }),
    db.archiveReason.findMany({ where: { orgId: ctx.orgId }, orderBy: { name: 'asc' } }),
    db.user.findMany({
      where: { orgId: ctx.orgId, deactivatedAt: null },
      orderBy: { name: 'asc' },
    }),
    db.event.findMany({
      where: { orgId: ctx.orgId, subjectType: 'opportunity', subjectId: id },
      orderBy: { occurredAt: 'desc' },
      take: 50,
    }),
    db.emailTemplate.findMany({ where: { orgId: ctx.orgId }, orderBy: { name: 'asc' } }),
    db.emailMessage.findMany({
      where: { orgId: ctx.orgId, opportunityId: id },
      orderBy: { createdAt: 'desc' },
    }),
    db.consentRecord.findFirst({
      where: { ...forContact, purpose: 'NETWORK_DISCOVERY', withdrawnAt: null },
    }),
    db.aiEvaluation.findMany({
      where: { orgId: ctx.orgId, opportunityId: id },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    db.customFieldDef.findMany({ where: { orgId: ctx.orgId }, orderBy: { label: 'asc' } }),
    db.schedulingLink.findMany({
      where: { orgId: ctx.orgId, opportunityId: id, usedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { panelists: { select: { name: true }, orderBy: { name: 'asc' } } },
    }),
    db.scorecardQuestion.findMany({
      where: { orgId: ctx.orgId, archivedAt: null },
      orderBy: { order: 'asc' },
    }),
    // Every application this person has here, this one included, for the
    // switcher. Same contact, other roles.
    db.opportunity.findMany({
      where: { ...forContact, OR: [{ id }, { confidential: false, OR: [{ postingId: null }, { posting: { orgId: ctx.orgId } }] }] },
      select: {
        id: true,
        status: true,
        origin: true,
        createdAt: true,
        stage: { select: { name: true } },
        archiveReason: { select: { name: true } },
        posting: { select: { id: true, title: true, clientCompany: { select: { name: true } } } },
      },
    }),
    // the viewer's own booking page, offered in the interview panel
    ctx.userId ? db.user.findUnique({ where: { id: ctx.userId }, select: { bookingUrl: true } }) : null,
    // A notetaker of the viewer's own: their interviews offer "Attach a recording"
    hasUsableNotetaker(ctx),
  ]);
  if (!opportunity) notFound();
  const duplicates = await findDuplicates(ctx.orgId, opportunity.contact);
  const answersOf = (raw: unknown) =>
    raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, { label?: string; kind?: string; value?: string }>)
          .filter((a) => a && typeof a.label === 'string' && typeof a.value === 'string')
          .map((a) => ({
            label: a.label as string,
            kind: a.kind === 'TEXT' ? ('TEXT' as const) : ('RATING' as const),
            value: a.value as string,
          }))
      : undefined;
  const customValues =
    opportunity.customFields && typeof opportunity.customFields === 'object'
      ? (opportunity.customFields as Record<string, unknown>)
      : {};
  const saveCustomFields = saveCustomFieldsAction.bind(null, opportunity.id);

  // Bias control: with independent scorecards on, teammates' feedback stays
  // hidden until the viewer has submitted their own.
  const mustSubmitFirst =
    !!org?.hideFeedbackUntilSubmitted &&
    !opportunity.feedback.some((f) => f.authorId === ctx.userId);
  const visibleFeedback = mustSubmitFirst
    ? opportunity.feedback.filter((f) => f.authorId === ctx.userId)
    : opportunity.feedback;
  const hiddenFeedbackCount = opportunity.feedback.length - visibleFeedback.length;

  const addNote = addNoteAction.bind(null, opportunity.id);
  const { contact } = opportunity;
  const resumeFile = [opportunity.applicationResume, contact.resumeFile].find((file) => file?.orgId === ctx.orgId && file.contactId === contact.id && !file.deletePendingAt);
  const resumeText = !resumeFile || resumeFile.id === contact.resumeFileId ? contact.resumeText : null;
  const resume = readResumeView(resumeFile?.parsed);
  const assessment = opportunity.recruitingAssessment;
  const nextInterview = [...opportunity.interviews].filter(iv => iv.state === 'SCHEDULED' && +iv.startAt >= Date.now()).sort((a,b) => +a.startAt - +b.startAt)[0];
  const disc = textRecord(assessment?.disc);
  const previousDiscs = !contact.isAnonymized && !contact.retentionHold && opportunity.postingId
    ? await db.recruitingAssessment.findMany({
      where: { disc: { path: ['complete'], equals: true }, opportunity: { id: { not: id }, orgId: ctx.orgId,
        contactId: contact.id, confidential: false, posting: { orgId: ctx.orgId } } },
      orderBy: { updatedAt: 'desc' }, take: 12,
      select: { opportunityId: true, disc: true, opportunity: { select: { posting: { select: { title: true } } } } },
    }) : [];

  const discComplete = !!assessment?.disc && typeof assessment.disc === 'object'
    && !Array.isArray(assessment.disc) && assessment.disc.complete === true && disc.instrument !== simulationDiscInstrument;
  // Prefer the latest reviewed native evaluation for a new opinion, without
  // changing the historical DISC field or any previously issued opinion.
  const testDisc = ctx.orgId === process.env.RGA_DISC_TEST_ORG_ID && contact.emails.length > 0
    && contact.emails.every(email => email.toLowerCase().endsWith('.invalid'));
  const native = !contact.isAnonymized && !contact.retentionHold && !opportunity.confidential ? await db.nativeDisc.findFirst({
    where: { opportunityId: id, ...(testDisc ? {} : { simulation: false }), opportunity: { orgId: ctx.orgId } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { results: true, answers: true, scoringKey: true, simulation: true, submittedAt: true, reviewedAt: true, cancelledAt: true, expiresAt: true, revision: true },
  }) : null;
  const canViewDisc = canManageRecruiting(ctx) && !contact.isAnonymized && !contact.retentionHold && !opportunity.confidential;
  const candidateDiscScope = { opportunityId: id, opportunity: { orgId: ctx.orgId }, ...(testDisc ? {} : {
    OR: [{ simulation: false }, { simulation: true, scoringKey: { path: ['version'], equals: pilotDiscVersion } }],
  }) };
  const [completedQuestionnaire, activeQuestionnaire] = canViewDisc ? await Promise.all([
    db.nativeDisc.findFirst({ where: { ...candidateDiscScope, submittedAt: { not: null }, cancelledAt: null },
      orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
      select: { results: true, scoringKey: true, simulation: true, submittedAt: true } }),
    db.nativeDisc.count({ where: { ...candidateDiscScope, submittedAt: null, cancelledAt: null, expiresAt: { gt: new Date() } } }),
  ]) : [null, 0] as const;
  const questionnaireResult = completedQuestionnaire?.results as Record<string, unknown> | null;
  const questionnaireSelfReport = !!completedQuestionnaire?.simulation && isPilotDiscKey(completedQuestionnaire.scoringKey);
  const questionnaireScores = readDiscScores(questionnaireSelfReport ? questionnaireResult?.experimentalScores : questionnaireResult);
  const questionnaireAnalysis = completedQuestionnaire && !questionnaireSelfReport && authorizedDiscKey(completedQuestionnaire.scoringKey)
    ? validatedDiscInterpretation(questionnaireResult?.analysis) : null;
  const eligibleDiscInvite = canViewDisc && !!opportunity.postingId && opportunity.status === 'ACTIVE' && opportunity.posting?.state !== 'CLOSED'
    && (pilotDiscAvailable(ctx.orgId) || realDiscAvailable(ctx.orgId) || (testDiscOrganization(ctx.orgId) && fictionalDiscContact(contact.emails)));
  const nativeResult = native?.results as Record<string, unknown> | null;
  const reusable = canViewDisc && !activeQuestionnaire && !completedQuestionnaire && !assessment?.discFileId
    && !Object.keys(assessment?.disc ?? {}).length && opportunity.status === 'ACTIVE' && opportunity.posting?.state !== 'CLOSED'
    ? previousDiscs.filter(row => {
      const value = textRecord(row.disc);
      return value.instrument !== simulationDiscInstrument && recentDisc(value.date, undefined, Number(process.env.RGA_DISC_REUSE_MAX_DAYS));
    }).sort((a,b) => textRecord(b.disc).date.localeCompare(textRecord(a.disc).date))[0] : null;
  const nativeInconclusive = isInconclusiveDisc(nativeResult);
  const authorizedNative = authorizedDiscKey(native?.scoringKey);
  const nativeHistorical = native && !native.simulation && !authorizedNative;
  const nativeAnalysis = native?.reviewedAt && !native.cancelledAt && !nativeInconclusive
    ? validatedDiscInterpretation(nativeResult?.analysis) : null;
  const nativeScores = native && nativeAnalysis && !nativeHistorical ? scoreDisc(native.answers, native.scoringKey as unknown as ScoringKey) : null;
  const nativeBehavior = nativeScores && nativeAnalysis && authorizedNative && !native?.simulation ? [
    dimensions.map(d => d + ' ' + nativeScores[d]).join(' · '),
    'Tendências autorrelatadas — DISC',
    nativeAnalysis.expected, nativeAnalysis.detail, nativeAnalysis.attention, nativeAnalysis.environment, nativeAnalysis.interview,
  ].join('\n') : '';
  const referenceCheck = opportunity.referenceCheck;
  const staffName = (id: string) => teammates.find(person => person.id === id)?.name ?? 'Usuário da organização';
  const referenceRows = referenceCheck?.references ?? [];
  const referenceOptions = referenceRows.filter(row => !row.revokedAt && row.authorization).flatMap(row =>
    readReferenceAnswers(row.answers).map((answer, index) => ({
      id: row.id + '-' + index,
      text: referenceOpinionLine(answer, referenceRows.flatMap(ref => [ref.name, ref.phone, ref.email])),
    })));
  const recordedOpinion = textRecord(assessment?.opinion);
  const preferences = readCareerProfile(contact.careerProfile);
  const review = readInterview(assessment?.competencyInterview);
  const profile = interviewProfile(resumeFile?.parsed, contact.careerProfile, resumeFile?.resumeContent ?? resumeText, review?.profile);
  const opinionPrefill = {
    education: profile.education, history: profile.history,
    experience: contact.headline ?? '',
    interview: profile.notes || (review?.completed ? review.answers.map((answer, i) => answer.evidence ? review.questions[i] + '\n' + answer.evidence : '').filter(Boolean).join('\n\n') : '') || visibleFeedback[0]?.summary || '',
    competencies: [
      review?.completed ? review.answers.flatMap((answer, i) => answer.score === null ? [] :
        [review.questions[i] + ' — ' + review.scale[answer.score - 1]]).join('\n') : '',
      preferences.skills || resume?.skills.length ? 'Competências declaradas: ' + (preferences.skills || resume?.skills.join(', ')) : '',
    ].filter(Boolean).join('\n\n'),
    requirements: review?.completed ? review.requirements.flatMap(({ label, result }) => {
      const status = requirementLabels[result as keyof typeof requirementLabels];
      return result !== 'UNVERIFIED' && status ? [label + ' — ' + status] : [];
    }).join('\n') : '',
    behavior: nativeBehavior,
    strengths: nativeBehavior ? nativeAnalysis?.strengths.join('\n') || '' : '',
    instruments: [review?.completed ? 'Entrevista por competências' : '', nativeBehavior ? 'Inventário comportamental DISC (tendências autorrelatadas)' : ''].filter(Boolean).join('\n'),
    concerns: nativeBehavior && nativeAnalysis ? nativeAnalysis.attention : '',
    recommendation: review?.completed && review.recommendation ? [recommendationLabels[review.recommendation as keyof typeof recommendationLabels], review.justification].filter(Boolean).join('\n') : '',
  };
  const availability = preferences.availability;
  const selectionFacts = [
    ['Formação', opinionPrefill.education],
    ['Trajetória e experiência', opinionPrefill.history],
    ['Pretensão salarial', contact.salaryExpectation == null ? '' : formatSalary(contact.salaryExpectation)],
    ['Disponibilidade', availability ? availabilityLabels[availability as keyof typeof availabilityLabels] ?? availability : ''],
  ];
  for (const key of Object.keys(opinionPrefill) as (keyof typeof opinionPrefill)[]) opinionPrefill[key] = opinionPrefill[key].slice(0, 4000);
  const author = assessment?.opinionAuthorId ? await db.user.findFirst({
    where: { orgId: ctx.orgId, id: assessment.opinionAuthorId }, select: { name: true },
  }) : null;
  const background = resume?.summary ?? null;
  // Promotions and long stays from the resume, then the latest evaluation's.
  const highlights = mergeHighlights(
    resume ? resumeHighlights(resume.experience) : [],
    readHighlights(aiEvaluations[0]?.highlights),
  );
  const stageTrack = stages.map((s) => ({ id: s.id, name: s.name }));
  const aiEnabled = aiConfigured();
  const insightsOf = new Map(opportunity.transcripts.map((t) => [t.id, readInsights(t.insights)]));
  const keyFacts = mergeFacts(
    opportunity.transcripts.map((t) => ({
      insights: insightsOf.get(t.id) ?? null,
      title: t.interview?.title ?? t.title,
      createdAt: t.createdAt.toISOString(),
    })),
  );
  const coverNote =
    opportunity.customFields &&
    typeof opportunity.customFields === 'object' &&
    'coverNote' in opportunity.customFields
      ? String((opportunity.customFields as { coverNote?: string }).coverNote ?? '')
      : '';

  return (
    // data-profile: the drawer crossfades from its skeleton to this (globals.css)
    <div data-profile suppressHydrationWarning className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
      <Link
        href="/pipeline" data-return-to-list
        className={`${buttonClass({ variant: 'ghost', size: 'sm' })} -ml-3 mb-4`}
      >
        <ArrowLeft /> Voltar à lista
      </Link>

      {/* Header: the focal identity — avatar orb, name, a quiet subtitle */}
      <div id="resumo-candidatura" className={`${surface} rga-candidate-identity p-4 sm:p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={contact.name} seed={contact.id} size={44} />
            <div className="min-w-0">
              <h1 className="text-xl font-medium text-ink">{contact.name}</h1>
              {contact.headline || opportunity.posting ? (
                <p className="mt-0.5 text-sm text-ink-2">
                  {contact.headline}
                  {contact.headline && opportunity.posting ? ' · ' : ''}
                  {opportunity.posting ? opportunity.posting.title : null}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManageRecruiting(ctx) && !contact.isAnonymized && !contact.retentionHold && (
              resumeFile ? <ResumePreview fileId={resumeFile.id} prominent /> : <OriginalResume contactId={contact.id} prominent />
            )}
            {!contact.isAnonymized && !contact.retentionHold && !opportunity.confidential && opportunity.postingId &&
            <Link className={btnTonal} href={`/disc?vaga=${opportunity.postingId}&participacao=${opportunity.id}`}>
              {native?.submittedAt && !native.reviewedAt ? 'Abrir revisão e histórico DISC' : 'Solicitar DISC / acompanhar avaliação'}
            </Link>}
            <ShareLinkButton
              scope="candidate"
              id={opportunity.id}
              canCreate={!opportunity.confidential && !contact.isAnonymized}
              label="Compartilhar perfil"
              subject={{
                name: contact.name,
                detail: opportunity.posting?.title ?? contact.headline,
                seed: contact.id,
              }}
            />
          </div>
        </div>

        {/* Where this application stands and what to do with it, then who
            the person is: origin and tags. */}
        <div className="rga-candidate-context mt-5">
          {opportunity.hiredAt && <span>Contratação em {dateBR(opportunity.hiredAt, 'UTC')}</span>}
          <CandidateStatusControls
            opportunityId={opportunity.id}
            status={opportunity.status}
            archiveReason={opportunity.archiveReason ? `${outcomeNames[outcomeCategory(opportunity.archiveReason)]} · ${opportunity.archiveReason.name}` : null}
            stageId={opportunity.stageId}
            stages={stages.filter(stage => stage.id === opportunity.stageId || (!stage.disabled && !stage.postingExclusions.some(row => row.postingId === opportunity.postingId))).map(({ id, name, type }) => ({ id, name, type }))}
            snoozedUntil={opportunity.snoozedUntil?.toISOString() ?? null}
            reasons={archiveReasons.map((r) => ({ id: r.id, name: r.name, category: outcomeCategory(r) }))}
          />
          <span aria-hidden className="mx-1 h-4 w-px bg-line" />
          <Badge>
            {ORIGIN_LABELS[opportunity.origin] ?? opportunity.origin}
            {opportunity.source ? ` · ${opportunity.source}` : ''}
          </Badge>
          {networkConsent ? (
            <span title="Candidato autorizou participação na rede de talentos">
              <Badge tone="positive">Autorização para rede de talentos</Badge>
            </span>
          ) : null}
          <TagEditor contactId={contact.id} tags={contact.tags} />
        </div>

        {coverNote ? (
          <div className="mt-6">
            <p className="mb-1.5 text-xs font-medium text-ink-2">Apresentação da candidatura</p>
            <p className="max-w-prose whitespace-pre-wrap text-sm">{coverNote}</p>
          </div>
        ) : null}
      </div>

      <div className="my-4 grid gap-3">
        <ApplicationList applications={applications} currentId={opportunity.id} stages={stageTrack} stageId={opportunity.stageId} />
        {reusable && <ReuseRecentDisc id={id} source={reusable.opportunityId}
          label={(reusable.opportunity.posting?.title ?? 'Avaliação') + ' · ' + textRecord(reusable.disc).date.split('-').reverse().join('/')} />}
      </div>
      <SectionLinks label="Seções da participação" sections={[
        { id: 'resumo-candidatura', label: 'Resumo' },
        { id: 'entrevistas', label: 'Entrevistas' },
        { id: 'historico', label: 'Anotações' },
        ...(!contact.isAnonymized ? [{ id: 'dados-selecao', label: 'Dados profissionais' }, { id: 'parecer', label: 'Abrir parecer' }] : []),
      ]} />

      <DuplicatesBanner
        contactId={contact.id}
        duplicates={duplicates.map((d) => ({ id: d.id, name: d.name, email: d.emails[0] ?? null }))}
      />

      <div id="participacoes" className="scroll-mt-4 mt-6 flex flex-col gap-6 lg:hidden">
        <RecruiterSection
          postingId={opportunity.posting?.id ?? null}
          roleOwner={opportunity.posting?.owner ?? null}
          candidateOwner={opportunity.owner}
          teammates={teammates.map((t) => ({ id: t.id, name: t.name, email: t.email }))}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <AiEvaluationSection
            opportunityId={opportunity.id}
            aiEnabled={aiConfigured()}
            posting={
              opportunity.posting
                ? {
                    id: opportunity.posting.id,
                    title: opportunity.posting.title,
                    criteria: cleanCriteria(opportunity.posting.matchCriteria),
                  }
                : null
            }
            evaluations={aiEvaluations.map((ev) => ({
              id: ev.id,
              recommendation: ev.recommendation,
              summary: ev.summary,
              strengths: ev.strengths,
              concerns: ev.concerns,
              questions: ev.questions,
              criteria: readCriterionResults(ev.criteria),
              matchScore: ev.matchScore,
              createdAt: ev.createdAt.toISOString(),
            }))}
          />
          <InterviewFeed
            opportunityId={opportunity.id}
            aiEnabled={aiEnabled}
            recordings={notetakerReady ? { candidateName: contact.name } : null}
            createdAt={opportunity.createdAt.toISOString()}
            interviews={opportunity.interviews
              .filter((iv) => iv.state === 'COMPLETED')
              .map((iv) => ({
                id: iv.id,
                title: iv.title,
                startAt: iv.startAt.toISOString(),
                panelists: iv.panelists.map((p) => p.name),
                feedback: visibleFeedback
                  .filter((f) => f.interviewId === iv.id)
                  .map((f) => ({
                    id: f.id,
                    rating: f.overallRating,
                    summary: f.summary,
                    author: f.author.name,
                    answers: answersOf(f.answers),
                  })),
                transcripts: opportunity.transcripts
                  .filter((t) => t.interviewId === iv.id)
                  .map((t) => ({
                    id: t.id,
                    title: t.title,
                    source: t.source,
                    preview: t.content.slice(0, 2000),
                    insights: insightsOf.get(t.id) ?? null,
                  })),
              }))}
          />

          <div id="entrevistas" className="scroll-mt-4"><InterviewSection
            opportunityId={opportunity.id}
            bookingUrl={me?.bookingUrl ?? null}
            candidate={{ name: contact.name, email: contact.emails[0] ?? null }}
            recordings={notetakerReady}
            archived={opportunity.status === 'ARCHIVED'}
            planSteps={(opportunity.posting?.planSteps ?? []).map((s) => ({
              id: s.id,
              title: s.title,
              durationMins: s.durationMins,
              focusAreas: s.focusAreas,
            }))}
            teammates={teammates.map((t) => ({ id: t.id, name: t.name }))}
            schedulingLinks={schedulingLinks.map((l) => ({
              id: l.id,
              title: l.title,
              url: `/schedule/${l.token}`,
              panel: l.panelists.map((p) => p.name),
              windowDays: l.windowDays,
            }))}
            interviews={opportunity.interviews
              .filter((iv) => iv.state !== 'COMPLETED')
              .map((iv) => ({
              id: iv.id,
              title: iv.title,
              startAt: iv.startAt.toISOString(),
              durationMins: iv.durationMins,
              location: iv.location,
              state: iv.state,
              panelists: iv.panelists.map((p) => p.name),
            }))}
          /></div>

          {!contact.isAnonymized && !contact.retentionHold && !opportunity.confidential && <WhatsappComposer
            opportunityId={opportunity.id} templates={readWhatsappTemplates(org?.whatsappTemplates)} name={contact.name} job={opportunity.posting?.title ?? 'processo seletivo'}
            brand={org?.name ?? 'RGA Consultoria de RH'} phones={[preferences.whatsapp ?? '', ...contact.phones]}
            status={opportunity.status} approved={approvedForMessage(opportunity.status, opportunity.posting?.orgId === ctx.orgId ? opportunity.posting.clientCompanyId : null, assessment?.clientFeedback)}
            nextInterview={nextInterview ? { at: nextInterview.startAt.toLocaleString('pt-BR', {timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}) + ' (horário de Brasília)', location: nextInterview.location ?? '' } : undefined} />}
          <EmailSection
            opportunityId={opportunity.id}
            toEmail={contact.emails[0] ?? null}
            templates={templates.map((t) => ({
              id: t.id,
              name: t.name,
              subject: t.subject,
              body: t.body,
            }))}
            emails={emailMessages.map((m) => ({
              id: m.id,
              subject: m.subject,
              toEmail: m.toEmail,
              status: m.status,
              scheduledAt: m.scheduledAt?.toISOString() ?? null,
              sentAt: m.sentAt?.toISOString() ?? null,
              automated: !m.senderId,
            }))}
          />

          <TranscriptSection
            opportunityId={opportunity.id}
            interviews={opportunity.interviews
              .filter((iv) => iv.state !== 'CANCELED')
              .map((iv) => ({ id: iv.id, title: iv.title }))}
            transcripts={opportunity.transcripts
              .filter((t) => !t.interviewId)
              .map((t) => ({
              id: t.id,
              title: t.title,
              source: t.source,
              interviewTitle: t.interview?.title ?? null,
              chars: t.content.length,
              createdAt: t.createdAt.toISOString(),
              preview: t.content.slice(0, 4000),
              insights: insightsOf.get(t.id) ?? null,
            }))}
            aiEnabled={aiEnabled}
          />

          <FeedbackSection
            opportunityId={opportunity.id}
            interviews={opportunity.interviews
              .filter((iv) => iv.state !== 'CANCELED')
              .map((iv) => ({ id: iv.id, title: iv.title }))}
            hiddenCount={hiddenFeedbackCount}
            questions={scorecardQuestions.map((q) => ({
              id: q.id,
              label: q.label,
              kind: q.kind,
            }))}
            feedback={visibleFeedback
              .filter((f) => !f.interviewId)
              .map((f) => ({
              id: f.id,
              overallRating: f.overallRating,
              summary: f.summary,
              authorName: f.author.name,
              interviewTitle: f.interview?.title ?? null,
              createdAt: f.createdAt.toISOString(),
              answers: answersOf(f.answers),
            }))}
          />

          <section id="historico" className="scroll-mt-4">
            <SectionHeader title="Anotações" />
            <form action={addNote} className={`${surface} flex flex-col gap-3 p-4`}>
              <textarea {...noAutofill}
                name="body"
                rows={3}
                required
                placeholder="Adicionar uma anotação…"
                className={textareaClass}
              />
              <div className="flex justify-end">
                <button type="submit" className={btnTonal}>
                  Adicionar anotação
                </button>
              </div>
            </form>
            {opportunity.notes.length ? (
              <div className={`${surface} mt-3 divide-y divide-line`}>
                {opportunity.notes.map((note) => (
                  <div key={note.id} className="px-5 py-4">
                    <p className="whitespace-pre-wrap text-sm">{note.body}</p>
                    <p className="mt-2 text-xs text-ink-2">
                      {note.author.name} · {dateBR(note.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-2">Nenhuma anotação registrada.</p>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <div className="hidden flex-col gap-8 lg:flex">
            <RecruiterSection
              postingId={opportunity.posting?.id ?? null}
              roleOwner={opportunity.posting?.owner ?? null}
              candidateOwner={opportunity.owner}
              teammates={teammates.map((t) => ({ id: t.id, name: t.name, email: t.email }))}
            />
          </div>

          <ContactCard
            opportunityId={opportunity.id}
            contactId={contact.id}
            details={{
              emails: contact.emails,
              phones: contact.phones,
              location: contact.location,
              links: contact.links,
            }}
            resume={
              resumeFile
                ? {
                    fileId: resumeFile.id,
                    href: `/api/files/${resumeFile.id}`,
                    note:
                      !resumeText && resumeFile.textStatus !== 'OK'
                        ? textPending(resumeFile)
                          ? 'Lendo currículo…'
                          : ocrPending(resumeFile)
                            ? 'Lendo currículo digitalizado…'
                            : resumeFile.textStatus === 'EMPTY'
                              ? 'O currículo pode conter apenas uma imagem. Abra o arquivo para conferir.'
                              : 'Não foi possível ler o texto deste currículo.'
                        : resumeFile.ocrStatus === 'OK'
                          ? 'Texto extraído de imagem. Confira possíveis erros.'
                          : null,
                  }
                : null
            }
          />

          {!contact.isAnonymized && <details className={surface + ' min-w-0 p-4'} id="dados-selecao">
            <summary className="cursor-pointer font-medium">Dados profissionais da seleção</summary>
            <dl className="mt-3 grid gap-3 text-sm">
              {selectionFacts.map(([label, value]) => <div className="min-w-0" key={label}>
                <dt className="font-medium">{label}</dt>
                <dd className="whitespace-pre-wrap break-words">{value || 'Não informado'}</dd>
              </div>)}
            </dl>
            <Link className="mt-3 inline-block text-sm underline" href={`/contacts/${contact.id}#curriculos`}>Gerenciar cadastro e versões de currículo</Link>
          </details>}
          {!contact.isAnonymized && <CompetencyInterviewForm key={`competency-${opportunity.id}`} id={opportunity.id}
            profile={contact.retentionHold ? undefined : profile} plan={readPlan(opportunity.posting?.competencyPlan)} review={readInterview(assessment?.competencyInterview)}
            requirements={postingRequirements(opportunity.posting?.matchCriteria, opportunity.posting?.content)} postingId={opportunity.postingId} />}
          {canViewDisc && <section className={surface + ' grid gap-3 p-4'}>
            <h3 className="font-medium">Questionário DISC da candidatura</h3>
            {eligibleDiscInvite && <DiscInvite opportunityId={opportunity.id} test={testDisc} hasActiveInvite={activeQuestionnaire > 0} />}
            {completedQuestionnaire && <p className="text-sm">Respondido em {completedQuestionnaire.submittedAt?.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p>}
            {questionnaireScores && <div className="grid gap-2">
              {dimensions.map(d => <div key={d} className="grid grid-cols-[3rem_1fr] items-center gap-2"><span>{d} {questionnaireScores[d]}</span><progress aria-label={'Pontuação ' + d} className="w-full accent-[#1581C9]" value={questionnaireScores[d]} max={40} /></div>)}
              {questionnaireSelfReport && <p className="text-sm text-ink-2">Somas das respostas autorrelatadas, sem validação para decisão de seleção.</p>}
              {questionnaireAnalysis && <><p>{questionnaireAnalysis.expected}</p><p>{questionnaireAnalysis.detail}</p><p>{questionnaireAnalysis.strengths.join(' · ')}</p><p>{questionnaireAnalysis.attention}</p><p>{questionnaireAnalysis.environment}</p><p>{questionnaireAnalysis.interview}</p></>}
            </div>}
            {completedQuestionnaire && !questionnaireScores && <p className="text-sm">Resposta registrada, sem pontuação disponível. Consulte o histórico na Central DISC.</p>}
          </section>}
          {canViewDisc && native && <section className={surface + ' grid gap-2 p-4'}>
            <h3 className="font-medium">Avaliação DISC {native.simulation ? 'simulada' : 'da participação'}</h3>
            {native.simulation && <p className="text-sm">Simulação para homologação, sem validade para seleção.</p>}
            <p className="text-sm">{nativeHistorical ? 'Registro histórico de metodologia não confirmada, preservado para consulta' : nativeInconclusive ? 'Tentativa inconclusiva, sem pontuação' :
              native.cancelledAt ? 'Convite cancelado' : native.reviewedAt ? 'Revisado pela equipe' :
              native.submittedAt ? (isFlaggedDisc(native.results) ? 'Sinalizado para revisão humana' : 'Aguardando revisão humana') : native.expiresAt <= new Date() ? 'Convite expirado' :
              native.revision ? 'Em preenchimento' : 'Convite gerado'}</p>
            {nativeScores && nativeAnalysis && <>
              <p className="text-sm">DISC RGA · {textRecord(native.scoringKey).version} · {dimensions.map(d => d + ' ' + nativeScores[d]).join(' · ')}</p>
              <p className="text-sm">{discProfile(nativeScores)} · {nativeAnalysis.expected}</p>
            </>}
          </section>}
          {!contact.isAnonymized && <RecruitingAssessmentForm key={opportunity.id}
            id={opportunity.id} screening={textRecord(assessment?.screening)} disc={disc} discComplete={discComplete}
            discFileId={assessment?.discFileId ?? null} previousDiscs={previousDiscs.filter(row => textRecord(row.disc).instrument !== simulationDiscInstrument).map((row) => ({
              id: row.opportunityId, title: row.opportunity.posting?.title ?? 'Vaga anterior',
            }))} />}
          {opportunity.status === 'HIRED' && !contact.isAnonymized && !contact.retentionHold && !opportunity.confidential && <AdmissionBillingSection opportunityId={opportunity.id} />}
          {isAdmin(ctx) && !contact.isAnonymized && opportunity.status === 'HIRED' && <details className={surface + ' p-4'}>
            <summary>Corrigir contratação registrada</summary>
            <CorrectHireForm id={opportunity.id} stages={stages.filter(stage => stage.type !== 'HIRED' && !stage.disabled && !stage.postingExclusions.some(row => row.postingId === opportunity.postingId)).map(({ id, name }) => ({ id, name }))} />
          </details>}
          {!contact.isAnonymized && <ProfessionalReferences id={opportunity.id} templates={readWhatsappTemplates(org?.whatsappTemplates)}
            status={referenceCheck?.status ?? 'NOT_REQUESTED'}
            responsible={referenceCheck ? staffName(referenceCheck.updatedBy) : undefined}
            history={events.flatMap(event => {
              const target = textRecord(event.payload).to;
              return event.verb.startsWith('references.') && Object.hasOwn(referenceStatuses, target)
                ? [{ id: event.id, at: event.occurredAt.toISOString(), actor: event.actorId ? staffName(event.actorId) : 'Sistema', status: target as keyof typeof referenceStatuses }]
                : [];
            })}
            questions={referenceQuestions(org?.referenceQuestionnaire)}
            brand={org?.name ?? 'RGA Consultoria de RH'} job={opportunity.posting?.title ?? 'processo seletivo'}
            references={referenceRows.map(({ attempts, answers, registeredBy, revokedAt, createdAt, opportunityId, ...row }) => ({
              ...row, registeredBy: staffName(registeredBy), revoked: !!revokedAt, answers: readReferenceAnswers(answers),
              attempts: attempts.map(attempt => ({ id: attempt.id, at: attempt.occurredAt.toISOString(),
                channel: attempt.channel, result: attempt.result, actor: staffName(attempt.actorId) })),
            }))} />}
          {!contact.isAnonymized && !contact.retentionHold && <section id="parecer" className="scroll-mt-4"><OpinionEditor key={id} userId={ctx.orgId + ':' + ctx.userId}
            candidate={contact.name} job={opportunity.posting?.orgId === ctx.orgId ? opportunity.posting.title : ''}
            postingId={opportunity.postingId ?? ''} clientId={opportunity.posting?.clientCompanyId ?? ''}
            client={opportunity.posting?.clientCompany?.orgId === ctx.orgId ? opportunity.posting.clientCompany.name : ''} referenceOptions={referenceOptions} editableDocument={!!org && Boolean(rgaTalentBank({ id: ctx.orgId, slug: org.slug }))} id={opportunity.id} content={recordedOpinion} prefill={opinionPrefill}
            templates={opinionTemplates(org?.opinionTemplate).filter((item) => !item.inactive)}
            revision={assessment?.opinionDraftAt?.toISOString() ?? ''}
            issued={assessment?.opinionVersions.map(({ version, acceptedAt, issuedAt, content }) => ({ version, accepted: !!acceptedAt, docx: isRgaOpinionLayout(textRecord(content)._layout), date: issuedAt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) })) ?? []}
            author={author?.name ?? null} finalized={!!assessment?.opinionFinalizedAt} ai={opinionAiConfigured()} /></section>}
          {isAdmin(ctx) && !contact.isAnonymized ? (
            <PrivacyControls contactId={contact.id} onHold={contact.retentionHold} />
          ) : null}

          <KeyFactsSection facts={keyFacts} />

          {background || resumeText ? (
            <section>
              <SectionHeader
                title="Histórico profissional"
                action={background ? <CopyButton text={background} size="sm" className="-my-1.5" /> : null}
              />
              <div className={`${surface} p-5`}>
                {background ? (
                  <p className="whitespace-pre-wrap text-sm text-ink">{background}</p>
                ) : (
                  <p className="whitespace-pre-wrap text-sm text-ink-2">
                    {resumeText!.slice(0, 600)}
                    {resumeText!.length > 600 ? '…' : ''}
                  </p>
                )}
                <p className="mt-4 text-xs text-ink-3">
                  {background ? "Resumo apresentado no currículo" : "Informações do currículo"}
                </p>
              </div>
            </section>
          ) : null}

          <HighlightsSection highlights={highlights} />

          {resume ? (
            <>
              <ExperienceSection experience={resume.experience} />
              <EducationSection education={resume.education} />
              <SkillsSection skills={resume.skills} />
            </>
          ) : null}

          <CaseStudiesSection
            opportunityId={opportunity.id}
            contactId={contact.id}
            studies={contact.caseStudies.map((c) => ({ id: c.id, url: c.url, title: c.title, imageUrl: c.imageUrl }))}
          />

          {fieldDefs.length ? (
            <section>
              <SectionHeader title="Detalhes" />
              <form action={saveCustomFields} className={`${surface} flex flex-col gap-3 p-5`}>
                {fieldDefs.map((def) => (
                  <Field key={def.id} label={def.label}>
                    {def.type === 'SELECT' ? (
                      <FormSelect
                        name={`cf_${def.key}`}
                        defaultValue={String(customValues[def.key] ?? '')}
                        options={[
                          { value: '', label: '—' },
                          ...def.options.map((o) => ({ value: o, label: o })),
                        ]}
                      />
                    ) : (
                      <input {...noAutofill}
                        name={`cf_${def.key}`}
                        type={def.type === 'NUMBER' ? 'number' : def.type === 'DATE' ? 'date' : 'text'}
                        defaultValue={String(customValues[def.key] ?? '')}
                        className={inputClass}
                      />
                    )}
                  </Field>
                ))}
                <div className="flex justify-end">
                  <button type="submit" className={btnTonal}>
                    Salvar detalhes
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          <TaskSection
            opportunityId={opportunity.id}
            teammates={teammates.map((t) => ({ id: t.id, name: t.name }))}
            tasks={opportunity.tasks.map((t) => ({
              id: t.id,
              title: t.title,
              dueAt: t.dueAt?.toISOString() ?? null,
              completed: !!t.completedAt,
              assigneeName: t.assignee?.name ?? null,
            }))}
          />

          <OfferSection
            opportunityId={opportunity.id}
            archived={opportunity.status === 'ARCHIVED'}
            canApprove={ctx.accessRole === 'SUPER_ADMIN' || ctx.accessRole === 'ADMIN'}
            approvalRequired={org?.requireOfferApproval ?? false}
            offers={opportunity.offers.map((o) => ({
              id: o.id,
              status: o.status,
              jobTitle: o.jobTitle,
              salaryAmount: o.salaryAmount,
              salaryCurrency: o.salaryCurrency,
              equity: o.equity,
              startDate: o.startDate?.toISOString() ?? null,
              notes: o.notes,
              createdAt: o.createdAt.toISOString(),
              offerUrl: o.token ? `/offer/${o.token}` : null,
              signedName: o.signedName,
              signedAt: o.signedAt?.toISOString() ?? null,
            }))}
          />

          <section>
            <SectionHeader title="Histórico" />
            <ActivityFeed
              events={events.map((e) => ({
                actorName: e.actorId ? teammates.find((person) => person.id === e.actorId)?.name ?? 'Usuário da equipe' : null,
                id: e.id,
                verb: e.verb,
                payload: e.payload as Record<string, unknown> | null,
                occurredAt: e.occurredAt.toISOString(),
              }))}
            />
            {ctx.accessRole === 'SUPER_ADMIN' || ctx.accessRole === 'ADMIN' ? (
              <a
                href={`/api/contacts/${contact.id}/export`}
                className="mt-3 inline-block text-xs text-ink-2 underline underline-offset-2 hover:text-ink"
              >
                Exportar dados do titular
              </a>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}

/**
 * Every application this person has here. Everything else on the page
 * belongs to the selected one, which links to its posting; the other rows
 * switch to theirs.
 */
function ApplicationList({
  applications,
  currentId,
  stages,
  stageId,
}: {
  applications: {
    id: string;
    status: OpportunityStatus;
    origin: string;
    createdAt: Date;
    stage: { name: string };
    archiveReason: { name: string } | null;
    posting: { id: string; title: string; clientCompany: { name: string } | null } | null;
  }[];
  currentId: string;
  /** The pipeline, in order, for the selected application's progress. */
  stages: { id: string; name: string }[];
  stageId: string;
}) {
  return (
    <section>
      <SectionHeader title={applications.length > 1 ? "Candidaturas" : "Candidatura"} />
      <nav aria-label="Candidaturas" className={`${surface} flex flex-col gap-1 p-1.5`}>
        {orderApplications(applications).map((app) => {
          const added = dateBR(app.createdAt);
          const summary = (
            <span className="flex min-w-0 items-center gap-3">
              <Orb seed={app.posting?.id ?? app.id} size={24} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-ink">
                  {app.posting?.title ?? "Sem vaga vinculada"}
                  {app.posting?.clientCompany ? (
                    <span className="font-normal text-ink-2"> @ {app.posting.clientCompany.name}</span>
                  ) : null}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-2">
                  {app.status === 'HIRED' ? <StatusDot tone="positive" /> : null}
                  <span className="truncate">
                    {app.status === 'HIRED'
                      ? "Contratado"
                      : app.status === 'ARCHIVED'
                        ? `Encerrado${app.archiveReason ? ` · ${app.archiveReason.name}` : ''}`
                        : app.stage.name}
                    <span className="text-ink-3"> · {added}</span>
                  </span>
                </span>
              </span>
            </span>
          );
          const title = `${app.origin === 'APPLIED' ? "Candidatura" : 'Incluído'} ${added}`;

          if (app.id !== currentId) {
            return (
              <CandidateLink
                key={app.id}
                id={app.id}
                replace
                title={title}
                className="selectable rounded-field px-3 py-2.5 hover:bg-muted"
              >
                {summary}
              </CandidateLink>
            );
          }
          return (
            <div key={app.id} aria-current="page" title={title} className="is-selected rounded-field px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                {summary}
                {app.posting ? (
                  <Link
                    href={`/postings/${app.posting.id}`}
                    className={buttonClass({ variant: 'tonal', size: 'xs' })}
                  >
                    Abrir vaga
                  </Link>
                ) : null}
              </div>
              <StageProgress stages={stages} stageId={stageId} status={app.status} />
            </div>
          );
        })}
      </nav>
    </section>
  );
}

/**
 * How far through the pipeline this application is: one segment per stage,
 * filled up to the current one. Hired fills it; archived keeps where it got
 * to, dimmed.
 */
function StageProgress({
  stages,
  stageId,
  status,
}: {
  stages: { id: string; name: string }[];
  stageId: string;
  status: OpportunityStatus;
}) {
  const at = status === 'HIRED' ? stages.length - 1 : stages.findIndex((s) => s.id === stageId);
  if (stages.length < 2 || at < 0) return null;
  const fill = status === 'HIRED' ? 'bg-positive' : status === 'ARCHIVED' ? 'bg-ink-3' : 'bg-ink';
  return (
    <div
      role="img"
      aria-label={`Etapa ${at + 1} de ${stages.length}: ${stages[at].name}`}
      className="mt-2.5 ml-9 flex gap-1"
    >
      {stages.map((s, i) => (
        <span
          key={s.id}
          title={s.name}
          className={`h-1 flex-1 rounded-full ${i <= at ? fill : 'bg-recessed'}`}
        />
      ))}
    </div>
  );
}

type Person = { id: string; name: string; email: string };

/**
 * The recruiter who owns this role (the posting's owner), changeable here
 * for everyone on it. When this candidate is assigned to someone else, a
 * line says so; an application without a posting shows its own owner.
 */
function RecruiterSection({
  postingId,
  roleOwner,
  candidateOwner,
  teammates,
}: {
  postingId: string | null;
  roleOwner: Person | null;
  candidateOwner: Person | null;
  teammates: Person[];
}) {
  if (!postingId) {
    return (
      <section>
        <SectionHeader title="Responsável" />
        <div className={`${surface} p-1.5`}>
          <div className="flex min-w-0 items-center gap-3 px-3 py-2.5">
            {candidateOwner ? (
              <>
                <Avatar name={candidateOwner.name} size={24} />
                <p className="truncate text-sm font-medium text-ink">{candidateOwner.name}</p>
              </>
            ) : (
              <p className="text-sm text-ink-2">Sem responsável</p>
            )}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section>
      <SectionHeader title="Recrutamento" />
      <div className={`${surface} p-1.5`}>
        <RoleOwner postingId={postingId} owner={roleOwner} teammates={teammates} />
      </div>
      {candidateOwner && candidateOwner.id !== roleOwner?.id ? (
        <p className="mt-2 px-1 text-xs text-ink-2">Responsável pela participação {candidateOwner.name}.</p>
      ) : null}
    </section>
  );
}
