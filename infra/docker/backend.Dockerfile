FROM node:24-alpine AS base

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.28.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json

FROM base AS deps

RUN pnpm install --frozen-lockfile

FROM deps AS build

COPY . .
RUN pnpm --filter backend build
RUN HUSKY=0 pnpm --filter backend deploy --prod --legacy /opt/backend

FROM node:24-alpine AS runner

WORKDIR /app

COPY --from=build /opt/backend ./
COPY --from=build /app/backend/dist ./dist

EXPOSE 3000

CMD ["node", "dist/src/index.js"]
