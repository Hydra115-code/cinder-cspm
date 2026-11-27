FROM node:24-bookworm-slim AS build
WORKDIR /workspace
ARG VITE_DATA_SOURCE=api
ARG VITE_CSPM_API_URL=/api/v1
ENV VITE_DATA_SOURCE=${VITE_DATA_SOURCE} \
    VITE_CSPM_API_URL=${VITE_CSPM_API_URL}
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build:all

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    CSPM_API_HOST=0.0.0.0 \
    CSPM_API_PORT=3100
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY --from=build /workspace/server.js ./server.js
COPY --from=build /workspace/scripts/db-migrate.js ./scripts/db-migrate.js
COPY --from=build /workspace/server/persistence/migrations ./server/persistence/migrations
COPY --from=build /workspace/dist ./dist
USER node
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3100/api/v1/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
