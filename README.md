# spesucce-fe

Frontend Vue 3 + PrimeVue di Spesucce (PWA).

## Sviluppo

```shell
pnpm install
pnpm dev
```

Le chiamate a `/api` vengono inoltrate al backend su `http://localhost:8080`.

I pacchetti `@vitalegi/*` (vue-kit) arrivano da GitHub Packages. Il `.npmrc` del progetto indica solo il
registry: il token sta nella configurazione utente, perché pnpm 12 ignora le credenziali con variabili nei file
versionati.

- PC: in `~/.npmrc` (Windows: `C:\Users\<utente>\.npmrc`) la riga
  `//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}`, con un token GitHub _classic_ con scope `read:packages`.
- CI: `actions/setup-node` con `registry-url` e `NODE_AUTH_TOKEN` = `GITHUB_TOKEN` della workflow.

Dettagli nel README di `vitalegi/vue-kit`.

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
