# Rilascio: versione e immagine Docker

> Lo standard comune (immagini in GitHub Actions su GHCR) è in
> [`platform-3/docs/architecture.md`](https://github.com/vitalegi/platform-3/blob/main/docs/architecture.md#rilascio).

Procedura completa (versione unica di backend e frontend, tag, release, workflow) in
[spesucce-be/docs/release.md](https://github.com/vitalegi/spesucce-be/blob/main/docs/release.md).

Per il frontend:
- la versione in `package.json` la imposta `spesucce-be/deploy/script/bump-version.ps1`, che crea anche il tag
  `vX.Y.Z`: il push del tag avvia `.github/workflows/release.yml`;
- senza PC: Actions → *Bump version* → Run workflow, con la stessa versione lanciata anche in spesucce-be (vedi la
  procedura completa);
- `release.yml` esegue la CI (`ci.yml`) e il workflow condiviso di `platform-3-workflows`: build `linux/arm64`,
  scansione Trivy, push su `ghcr.io/vitalegi/spesucce-fe:X.Y.Z`. `build-images-check.yml` costruisce l'immagine senza
  pubblicarla sulle PR che toccano `docker/`, `package.json` o `pnpm-lock.yaml`; `cleanup-images.yml` tiene le ultime 5 versioni;
- `docker/Dockerfile` (contesto = radice del repository), in due stage: `node:22-alpine` con pnpm 10 (la versione della
  CI) sulla piattaforma del runner (`pnpm install --frozen-lockfile` e `pnpm build`, con type-check), poi
  `nginx/nginx-unprivileged:1.31-alpine` con `dist/` e `docker/nginx.conf`. Il token di GitHub Packages entra come
  secret di BuildKit (`github_packages_token`) solo durante `pnpm install`;
- il Dockerfile si ferma se manca una variabile di produzione, se il redirect punta a localhost o se
  `VITE_SANDBOX_USER` è valorizzata: il login simulato non deve finire in produzione.

## Variabili di produzione (transitorie)
Dominio e client Cognito sono compilati nel JavaScript (`VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID`,
`VITE_REDIRECT_URI` = `https://<dominio>/callback`); spariscono con la fase 6 del piano di platform-3. Si definiscono come
**variabili** del repository `spesucce-fe` (Settings > Secrets and variables > Actions > *Variables*, non Secrets né
Environment variables: sono pubbliche, finiscono nel bundle) e `release.yml` le passa come `ARG` del Dockerfile.
`.env.production.local` non serve più.

## Configurazione di GitHub
Il pacchetto `spesucce-fe` (creato dal primo push) deve consentire l'accesso alle Actions del repository:
Packages > `spesucce-fe` > Package settings > *Manage Actions access* > aggiungere `spesucce-fe` con ruolo *Write*.
