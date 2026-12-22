FROM node:24-bookworm-slim AS build

WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src/ ./src/
# Backend TypeScript imports shared catalog types and validators from the client.
COPY client/src/entities/catalog/ /app/client/src/entities/catalog/
COPY client/src/entities/pets/model.ts /app/client/src/entities/pets/model.ts
COPY client/src/shared/config/stores.ts /app/client/src/shared/config/stores.ts
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim

ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 MEDIA_DIR=/app/server/media
WORKDIR /app/server
RUN mkdir -p /app/server/media && chown node:node /app/server/media
COPY --from=build /app/server/package.json ./
COPY --from=build /app/server/node_modules/ ./node_modules/
COPY --from=build /app/server/dist/ ./dist/
USER node
EXPOSE 3000
CMD ["node", "dist/server/src/main.js"]
