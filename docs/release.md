# Rilascio: versione e immagine Docker

> Processo attuale. Lo standard comune (immagini in GitHub Actions su GHCR) è in
> [`platform-3/docs/architecture.md`](https://github.com/vitalegi/platform-3/blob/main/docs/architecture.md#rilascio): spesucce ci passa con FE-28.

Procedura completa (versione unica di backend e frontend, tag, release, immagini su Docker Hub) in
[spesucce-be/docs/release.md](https://github.com/vitalegi/spesucce-be/blob/main/docs/release.md).

Per il frontend:
- la versione in `package.json` la imposta `spesucce-be/deploy/script/bump-version.ps1`;
- `deploy/script/build-and-push-frontend.ps1 -baseDir <cartella dei due repo> -version X.Y.Z` compila `dist/` con le
  variabili di produzione di `.env.production.local` (non versionato) e pubblica `vitalegi/spesucce-fe:X.Y.Z` e
  `:latest` per `linux/amd64` e `linux/arm64`. Si ferma se il repository non è sul tag `vX.Y.Z`, se mancano variabili,
  se il redirect punta a localhost o se `VITE_SANDBOX_USER` è valorizzata;
- `docker/Dockerfile` (contesto = radice del repository) copia `dist/` e `docker/nginx.conf` su
  `nginx/nginx-unprivileged:1.31-alpine`, senza compilare nulla.
