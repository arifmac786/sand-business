# Sand Business Manager

Monorepo for a MERN business accounting system.

## Structure

- `client/` - React frontend (created in later implementation phases)
- `server/` - Node.js, Express, and MongoDB backend

## Development

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

## API

The REST API is served at `/api/v1`. Authentication uses an HttpOnly
`access_token` cookie. Select a business with the `x-business-id` header for
endpoints that operate on business-scoped resources.

Main route groups:

- `/auth`, `/users`
- `/businesses`, `/business-members`
- `/accounts`, `/journals`
- `/parties`, `/purchases`, `/sales`
- `/inventory`, `/payments`, `/cash-banks`
- `/expenses`, `/capital`
- `/reports`, `/dashboard`, `/audit-logs`

Every journal line uses integer paise. A line can contain either debit or
credit, and every posted journal must debit and credit the same paise total.
Posted and reversed entries are immutable.

## Run locally

1. Start MongoDB locally or use `docker compose up -d mongo`.
2. Copy `server/.env.example` to `server/.env` and set `JWT_SECRET`.
3. Install and run the backend:

```bash
npm run install:all
npm run dev
```

4. In another terminal, run the frontend:

```bash
npm run dev:client
```

Open `http://localhost:5173`.

## Production deployment

- Use MongoDB Atlas or a replica set, because financial posting uses MongoDB transactions.
- Set `NODE_ENV=production`, a long random `JWT_SECRET`, trusted `CLIENT_ORIGIN`, and the production MongoDB URI.
- Place the API behind HTTPS and set cookies to `Secure` automatically via `NODE_ENV=production`.
- Restrict CORS to the exact frontend origin.
- Set database/network firewall rules, backups, monitoring, and log retention.
- Run `npm test` and `npm run build:client` before deployment.
