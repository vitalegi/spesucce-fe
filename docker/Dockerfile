# syntax=docker/dockerfile:1
#
# Immagine del frontend, costruita in GitHub Actions (release.yml) con il workflow condiviso di platform-3-workflows e
# pubblicata su GHCR come ghcr.io/vitalegi/spesucce-fe:X.Y.Z. Contesto di build: la radice del repository.
#  - build: pnpm. Gira sulla piattaforma nativa del runner (BUILDPLATFORM): il risultato sono file statici,
#    indipendenti dall'architettura, quindi per un'immagine arm64 non serve emulare la compilazione;
#  - runtime: nginx non-root con i file statici.

# --- STAGE 1: build ---
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

# Stessa versione di pnpm della CI (ci.yml)
RUN npm install -g pnpm@10

WORKDIR /app

# Transitorio (fase 6 del piano di platform-3): le variabili VITE_* finiscono nel JavaScript, quindi dominio e client
# Cognito sono nell'immagine. Arrivano dalle variabili del repository GitHub (Settings > Variables), mai da segreti.
ARG VITE_COGNITO_DOMAIN
ARG VITE_COGNITO_CLIENT_ID
ARG VITE_REDIRECT_URI

# Prima solo le dipendenze, cosi' il layer resta in cache finche' non cambiano
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

# Il token di GitHub Packages arriva come secret di BuildKit (required: la build si ferma subito se manca), resta
# solo in /root/.npmrc durante l'install e non finisce in nessun layer. L'exit code e' quello di pnpm install.
RUN --mount=type=secret,id=github_packages_token,required=true \
    sh -c ' \
      TOKEN=$(cat /run/secrets/github_packages_token); \
      printf "//npm.pkg.github.com/:_authToken=%s\n" "$TOKEN" > /root/.npmrc; \
      pnpm install --frozen-lockfile; rc=$?; \
      rm -f /root/.npmrc; \
      exit $rc \
    '

COPY . .

# Controlli sulle variabili di produzione: tutte presenti, redirect non su localhost, login simulato assente
RUN for name in VITE_COGNITO_DOMAIN VITE_COGNITO_CLIENT_ID VITE_REDIRECT_URI; do \
      eval "value=\$$name"; \
      if [ -z "$value" ]; then echo "$name mancante: va definita tra le variabili del repository GitHub" >&2; exit 1; fi; \
    done; \
    case "$VITE_REDIRECT_URI" in *localhost*|*127.0.0.1*) echo "VITE_REDIRECT_URI di produzione punta a $VITE_REDIRECT_URI" >&2; exit 1;; esac; \
    if [ -n "$VITE_SANDBOX_USER" ]; then echo "VITE_SANDBOX_USER e' valorizzata: il login simulato non va in produzione" >&2; exit 1; fi

# Compila (con type-check) in dist/
RUN pnpm build

# --- STAGE 2: runtime ---
FROM nginx/nginx-unprivileged:1.31-alpine AS runtime

COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx --from=build /app/dist/ /usr/share/nginx/html/

USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
