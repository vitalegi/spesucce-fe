# spesucce-fe

Frontend Vue 3 + PrimeVue di Spesucce (PWA).

## Sviluppo

```shell
pnpm install
pnpm dev
```

Le chiamate a `/api` vengono inoltrate al backend su `http://localhost:8080`.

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
