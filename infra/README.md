# Infra Runbook

## Prerequisites
- Docker with Compose plugin installed.

## Run
```bash
docker compose -f infra/docker-compose.yml up --build
```

Services:
- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:3000/health`
- Postgres: `localhost:5432`

## Stop
```bash
docker compose -f infra/docker-compose.yml down
```

## Reset database volume
```bash
docker compose -f infra/docker-compose.yml down -v
```

## Optional environment override
Copy and customize:
```bash
cp infra/.env.example infra/.env
```

Then run with:
```bash
docker compose --env-file infra/.env -f infra/docker-compose.yml up --build
```

## Keep init SQL synced with Drizzle
Before pushing infra changes, regenerate the SQL snapshot used by Postgres init:
```bash
pnpm run db:init-sql:sync
```
