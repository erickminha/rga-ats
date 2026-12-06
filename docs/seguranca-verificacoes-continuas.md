# Verificações contínuas de segurança

- `CI / check` roda instalação limpa, TypeScript, testes com PostgreSQL descartável e build em PRs e pushes para `main` e `homolog`.
- `Verificações de segurança / Dependências e segredos` compara os avisos novos do npm com o baseline da revisão-base, gera o SBOM CycloneDX e verifica o intervalo de commits com Gitleaks. O workflow usa permissões de leitura e guarda os resultados detalhados apenas no executor.
- `Auditar imagem local de homolog` constrói uma imagem local e gera inventário CycloneDX e scan Trivy. O resultado bloqueia em caso de achados altos/críticos ou erro do scanner. Rode em **Actions → Verificações de segurança → Run workflow**, escolhendo `homolog`, após a primeira inclusão do workflow na branch padrão. A validação da imagem publicada exige triagem separada por digest no ambiente autorizado.

## Baseline e aprovação de uma revisão

O baseline registra os avisos altos e críticos presentes no inventário inicial. Os hashes representam o identificador do advisory, o pacote, a severidade e o caminho reportado pelo npm. Um PR usa o baseline e o verificador da revisão-base quando disponíveis. Na implantação inicial, revise o arquivo do PR com o inventário privado da revisão indicada no campo `source`.

Quando correções eliminarem avisos, gere novo inventário e remova as entradas resolvidas em PR revisado. Acréscimos ao baseline exigem revisão de segurança independente. Registre em canal privado o advisory, alcance, justificativa, mitigação, responsável, aprovação e data de reavaliação de qualquer exceção. O baseline permite detectar regressões. A execução manual em `homolog` também aplica o gate estrito e sinaliza todos os achados npm altos e críticos, inclusive os históricos. Para reproduzir o gate, execute `node scripts/security/npm-audit-gate.mjs --release`.

## Ativação no GitHub

O administrador do repositório deve revisar **Settings → Rules → Rulesets** para proteger `homolog`, exigir PR e tornar obrigatórios os checks `check` e `Dependências e segredos` após a primeira execução. Proteja as alterações em workflows, verificadores e baseline por revisão independente. Mantenha a exigência de revisão das contribuições externas antes da execução de workflows.

Em **Settings → Security**, habilite grafo de dependências, alertas Dependabot, análise de código e varredura de segredos com proteção de push, conforme disponibilidade e permissões do repositório. O GitHub lê `.github/dependabot.yml` na branch padrão para agendar atualizações de npm, Docker e GitHub Actions destinadas a `homolog`. Use o canal de reporte descrito em `SECURITY.md` para triagem privada.

Esses workflows executam exclusivamente no GitHub Actions. O Cloud Build continua responsável pelo build publicado, cache e rotação de tags conforme o fluxo de implantação vigente.
