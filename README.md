# spesucce-fe

Frontend Vue 3 + PrimeVue di Spesucce (PWA).

## Sviluppo

```shell
pnpm install
pnpm dev
```

Le chiamate a `/api` vengono inoltrate al backend su `http://localhost:8080`.

I pacchetti `@vitalegi/*` (vue-kit) arrivano da GitHub Packages: `.npmrc` legge il token dalla variabile
`GITHUB_PACKAGES_TOKEN` (token GitHub _classic_ con scope `read:packages`), da impostare sul PC di build.
Nella CI usa il `GITHUB_TOKEN` della workflow. Dettagli nel README di `vitalegi/vue-kit`.

## Test e qualita'

```shell
pnpm exec vitest run
pnpm lint
pnpm build
```

## Immagine

```shell
pnpm build
docker build -f docker/Dockerfile .   # contesto = radice, usa docker/Dockerfile.dockerignore
```

Rilascio (versione, tag, release, immagine multi-arch su Docker Hub): [`docs/release.md`](docs/release.md).
