# spesucce-fe

Frontend Vue 3 + Nuxt UI di Spesucce (PWA).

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
# compila nell'immagine; serve un token con read:packages e le tre variabili di produzione (docs/release.md)
docker build -f docker/Dockerfile --secret id=github_packages_token,env=NODE_AUTH_TOKEN \
  --build-arg VITE_COGNITO_DOMAIN=... --build-arg VITE_COGNITO_CLIENT_ID=... --build-arg VITE_REDIRECT_URI=... .
```

Rilascio (versione, tag, release, immagine `linux/arm64` su GHCR costruita da GitHub Actions): [`docs/release.md`](docs/release.md).
