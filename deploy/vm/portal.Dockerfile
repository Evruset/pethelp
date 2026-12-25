FROM node:22-bookworm-slim AS build
WORKDIR /repo/apps/clinic-portal
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY next.config.ts next-env.d.ts tsconfig.json proxy.ts postcss.config.mjs ./
COPY app ./app
COPY components ./components
COPY lib ./lib
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
WORKDIR /repo/apps/clinic-portal
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build /repo/apps/clinic-portal/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/apps/clinic-portal/.next ./.next
COPY package.json ./
USER node
CMD ["node","node_modules/next/dist/bin/next","start","-H","0.0.0.0"]
