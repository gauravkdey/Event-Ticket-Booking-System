# One image that serves both the API and the built website on port 4000.
FROM node:22-slim AS build
WORKDIR /app
# Prisma needs to know the database dialect when it generates the client.
ARG DATABASE_URL=postgresql://stub:stub@localhost:5432/stub
ENV DATABASE_URL=$DATABASE_URL
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backend/package*.json backend/
COPY backend/scripts backend/scripts
COPY backend/prisma backend/prisma
COPY frontend/package*.json frontend/
RUN npm --prefix backend ci && npm --prefix frontend ci
COPY backend backend
COPY frontend frontend
RUN npm --prefix frontend run build && npm --prefix backend run build

FROM node:22-slim
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production PORT=4000 STATIC_DIR=/app/frontend/dist
COPY --from=build /app/backend/node_modules ./node_modules
COPY --from=build /app/backend/dist ./dist
COPY --from=build /app/backend/package.json ./package.json
COPY --from=build /app/frontend/dist /app/frontend/dist
EXPOSE 4000
USER node
CMD ["node", "dist/server.js"]
