import { questionnaireVersion, discItemIds, dimensions } from '@/lib/native-disc';

export const authorizedFixture = {
  version: 'versao-exclusiva-de-teste', questionnaire: questionnaireVersion,
  engine: 'sum-ranks-4-1', state: 'authorized', purpose: 'recruiting', mode: 'remote', qualityRule: 'human-review',
  authorEdition: 'Edição fictícia de teste', reference: 'Manual fictício',
  licenseReference: 'Licença fictícia', evidenceReference: 'Evidência fictícia', approvalReference: 'Aprovação fictícia',
  itemMapping: Object.fromEntries(discItemIds.flatMap((ids) => ids.map((id, index) => [id, dimensions[index]]))),
};
