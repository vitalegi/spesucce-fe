# Immagine runtime del frontend.
# Il contesto di build e' la cartella che contiene `dist/` (output di `pnpm build`) e `nginx.conf`,
# copiata sul Raspberry insieme a questo Dockerfile: nessuna compilazione avviene qui.
# Per aggiornare solo l'immagine padre: `docker compose build --pull && docker compose up -d`.
FROM nginx/nginx-unprivileged:1.31-alpine

COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx dist/ /usr/share/nginx/html/

USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
