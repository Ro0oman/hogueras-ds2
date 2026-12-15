FROM node:22-alpine AS build
WORKDIR /app
COPY build.mjs ./
COPY scripts/check-videos.mjs ./scripts/check-videos.mjs
COPY src ./src
COPY public ./public
COPY majula.mp3 ./
ARG SITE_URL=https://ds2bonfires.romandev.app
ENV SITE_URL=$SITE_URL
RUN node scripts/check-videos.mjs && node build.mjs

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -qO- http://127.0.0.1/es/ >/dev/null || exit 1
