# Image de production d'OharaBook (Next.js).
# Le build pré-rend les pages en interrogeant l'API chapitres : les variables
# OHARA_* doivent donc être fournies au build (--build-arg) et au runtime.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG OHARA_API_URL
ARG OHARA_IMAGES_URL
ARG OHARA_API_KEY
ARG OHARA_SIGNING_SECRET
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NEXT_TELEMETRY_DISABLED=1
# node_modules complet : next.config.ts a besoin de TypeScript et de Tailwind au démarrage.
COPY --from=build /app/package.json /app/package-lock.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["npx", "next", "start"]
