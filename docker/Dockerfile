# Immagine runtime del frontend, pubblicata su Docker Hub come vitalegi/spesucce-fe
# (deploy/script/build-and-push-frontend.ps1).
# Contesto di build: la radice del repository, dopo `pnpm build` con le variabili di produzione (copia dist/).
FROM nginx/nginx-unprivileged:1.31-alpine

COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx dist/ /usr/share/nginx/html/

USER nginx
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
