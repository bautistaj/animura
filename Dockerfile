# ── Animura: imagen de producción ─────────────────────────────
# Etapa 1: valida data/*.json, genera imágenes y prerenderiza Angular.
# Etapa 2: Nginx Alpine sirve el build de Angular y el visor AR.

FROM node:22-alpine AS build
WORKDIR /repo

COPY package.json package-lock.json .npmrc ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY libs/shared/package.json libs/shared/
RUN npm ci --no-audit --no-fund

COPY . .
ARG PUBLIC_BASE_URL=https://animura.bautistaj.dev
ENV PUBLIC_BASE_URL=${PUBLIC_BASE_URL}
RUN npm run data \
 && npm run images \
 && npm exec -w apps/web -- ng build --define "PUBLIC_BASE_URL='${PUBLIC_BASE_URL}'"

FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# Redirecciones 301 de las URLs anteriores, generadas por npm run data
COPY --from=build /repo/docker/redirecciones.generadas.conf /etc/nginx/animura/redirecciones.conf

# Angular prerenderizado (/es, /es/:artista, /es/m/:slug, /media/**)
COPY --from=build /repo/apps/web/dist/web/browser/ /app/
# Visor AR (sin build step)
COPY apps/ar/index.html apps/ar/viewer.html /app/ar/
COPY apps/ar/assets/ /app/assets/
COPY --from=build /repo/apps/ar/artworks.json /app/artworks.json

EXPOSE 3000
