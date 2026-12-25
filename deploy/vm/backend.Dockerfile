FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM dependencies AS migrations
COPY migrations ./migrations
COPY database.json ./
COPY scripts/verify-migration-checksums.cjs ./scripts/
USER node
CMD ["npm", "run", "migrate:up"]

FROM dependencies AS build
COPY tsconfig*.json ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-alpine AS backend
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist/src ./dist/src
RUN mkdir /documents && chown node:node /documents && chmod 700 /documents
USER node
CMD ["node","dist/src/main.js"]
