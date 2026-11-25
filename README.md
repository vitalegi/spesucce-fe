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
mkdir -p build-ctx && cp -r dist docker/nginx.conf build-ctx/
docker build -f docker/Dockerfile build-ctx/
```

Sul Raspberry il contesto di build e' la cartella con `dist/`, `nginx.conf` e `Dockerfile`, copiata dal PC.
