# CircleFund API

TypeScript + Fastify API foundation for CircleFund. PostgreSQL is the app metadata and projection store; contract state remains authoritative for circle membership and funds.

## Local setup

Requirements: Node.js 22+, npm, and Docker Compose.

```sh
cp backend/.env.example backend/.env
docker compose up -d postgres
cd backend
npm install
npm run db:generate
npm run db:deploy
npm run dev
```

The API listens on `http://localhost:3001`. Liveness is at `/health/live`, dependency readiness is at `/health/ready`, and the OpenAPI UI is at `/docs`.

In this workspace, the checked-in SQL migrations have already been applied directly to the local Compose database. npm registry requests are currently timing out, so Prisma CLI migration tracking has not been initialized. Once npm installation works, mark all three migrations as applied before running later deploys:

```sh
npx prisma migrate resolve --applied 20261228220000_init
npx prisma migrate resolve --applied 20261229090000_circle_setup_config
npx prisma migrate resolve --applied 20261229110000_prepared_transaction_hash
```

For a fresh database, use the normal `npm run db:deploy` command instead.

Configure the Vite app with `frontend/.env.example` as a starting point and set `VITE_API_BASE_URL=http://localhost:3001`.

## Implemented routes

- `POST /v1/auth/challenge`: create a 5-minute, one-time wallet challenge.
- `POST /v1/auth/verify`: verify the wallet signature, consume the challenge, and issue a random bearer session token. Only the token hash is stored.
- `GET /v1/me`: return the verified wallet and optional profile for a valid bearer session.
- `POST /v1/auth/logout`: revoke the current wallet session.
- `GET /v1/circles`: list setup drafts and circle memberships associated with the authenticated wallet.
- `GET /v1/circles/:id`: return the circle draft and, when a contract ID is present, query status, member count, pool, paid-out amount, accounting summary, and config from Soroban RPC.
- `POST /v1/circles`: validate and save a circle setup draft. This is off-chain metadata only; it does not deploy or initialize a Soroban instance.
- `POST /v1/circles/:id/contract`: organizer-only association of an initialized Testnet instance after the API verifies its on-chain config matches the setup draft.
- `POST /v1/circles/:id/transactions/:method/prepare`: authenticate the caller, validate an allowlisted contract operation, simulate it against Soroban, and persist a prepared transaction intent. Requires an `Idempotency-Key` header.
- `POST /v1/transactions/:id/submit`: accept a wallet-signed XDR only when its transaction hash matches the prepared intent, then relay it to Testnet RPC.
- `GET /v1/transactions/:id`: reconcile a submitted transaction with Soroban RPC and update its status. Successful `join` confirmation also updates the membership projection.

The wallet challenge is verified as a SEP-53 signed message (64-byte signature encoded as hex or base64). Circle overview calls read through Soroban RPC. Contract operations are simulated and prepared by the API, while wallet signatures remain in the browser wallet. Every wallet write must be polled to final status; a prepared or submitted transaction is not shown as a completed operation.

Circle drafts do not yet deploy a contract instance. The organizer/operator must deploy and initialize the configured WASM on Testnet, then the organizer can associate its contract ID using `POST /v1/circles/:id/contract`. The API requires a readable initialized contract and compares its organizer, asset, name, purpose, contribution, dates, member limit, and consent version to the draft before association. The backend does not hold a deployer secret. Event indexing and invitations remain outstanding; there is no event activity feed yet.

## Security and configuration

- Do not commit `.env` files or put a wallet/deployer secret in this service.
- Challenges expire after five minutes and can be consumed once. Session tokens are random and stored as SHA-256 hashes.
- All monetary values added in later milestones must use base-unit decimal strings at the API boundary and PostgreSQL `NUMERIC(39,0)` in projections.
- The current environment config intentionally supports Testnet only.
