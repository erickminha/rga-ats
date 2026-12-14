# Deploy manual de homologação pelo GitHub

O workflow só roda em `main` por acionamento manual. O SHA informado precisa
ser o HEAD remoto de `homolog`. O Cloud Build existente publica a imagem e
confirma o digest que recebeu todo o tráfego.

## Preparação única

Rode no Cloud Shell com uma conta autorizada a administrar IAM no projeto de
homologação. Confira primeiro o ID, a região e a conta de execução do gatilho
existente usando a página de gatilhos do Cloud Build. Use o campo de localização
do gatilho, que pode ser diferente da região do serviço Cloud Run.

Após aprovação, com as APIs IAM, IAM Credentials e STS habilitadas:

```bash
project=rga-ats-homolog
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
account="github-homolog-deploy@$project.iam.gserviceaccount.com"

gcloud iam service-accounts create github-homolog-deploy --project="$project"
gcloud iam workload-identity-pools create github-deploy --location=global --project="$project"
gcloud iam workload-identity-pools providers create-oidc github-homolog \
  --project="$project" --location=global --workload-identity-pool=github-deploy \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
  --attribute-condition="assertion.repository_id == '1468712097' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'erickminha/rga-ats/.github/workflows/deploy-homolog.yml@refs/heads/main' && assertion.event_name == 'workflow_dispatch'"

gcloud iam service-accounts add-iam-policy-binding "$account" --project="$project" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/github-deploy/attribute.repository_id/1468712097"

gcloud iam roles create githubHomologBuildInvoker --project="$project" \
  --title='GitHub homolog build invoker' --stage=GA \
  --permissions=cloudbuild.builds.create,cloudbuild.builds.get,cloudbuild.builds.list

gcloud projects add-iam-policy-binding "$project" \
  --member="serviceAccount:$account" --role="projects/$project/roles/githubHomologBuildInvoker"

gcloud run services add-iam-policy-binding rga-ats --project="$project" --region=us-west1 \
  --member="serviceAccount:$account" --role=roles/run.viewer

gh variable set RGA_HOMOLOG_WIF_PROVIDER --repo erickminha/rga-ats \
  --body "projects/$number/locations/global/workloadIdentityPools/github-deploy/providers/github-homolog"
gh variable set RGA_HOMOLOG_DEPLOY_ACCOUNT --repo erickminha/rga-ats --body "$account"
```

Configure também as variáveis `RGA_HOMOLOG_BUILD_TRIGGER` e
`RGA_HOMOLOG_BUILD_REGION` com os valores do gatilho existente. Se o gatilho
usa uma conta de execução própria e exige `iam.serviceAccounts.actAs`, conceda
`roles/iam.serviceAccountUser` apenas sobre essa conta, após conferir suas
permissões. A permissão `cloudbuild.builds.create` permite criar builds no
projeto de homologação e tem alcance além de um único gatilho. Proteja a branch
`main` e revise alterações no workflow antes de integrá-las.

## Uso após validação

```bash
gh workflow run deploy-homolog.yml --repo erickminha/rga-ats --ref main \
  -f commit='<SHA completo aprovado de homolog>'
```

Acompanhe a execução na aba Actions. O resumo informa o build, o SHA e a
revisão do Cloud Run com 100% do tráfego.
