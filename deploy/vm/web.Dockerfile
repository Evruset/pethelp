FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server.mjs public-catalog.mjs guest-bridge.mjs demo-catalog.mjs ./
COPY src ./src
USER node
CMD ["node","server.mjs"]
