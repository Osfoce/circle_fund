# CircleFund MVP: Frontend, TypeScript Backend, Database, and Soroban Integration

## Purpose and scope

This document defines the implementation needed to turn the current React prototype into a working Stellar Testnet MVP. It maps the existing screens to backend and Soroban behavior, identifies missing contract-driven UI, and sets the database and API boundaries.

The scope is the deployed CircleFund contract MVP (D-01 through D-08). D-09 target-amount behavior and broader D-10 permissions remain deferred. The contract address below is deployed but uninitialized. It is a reference deployment, not a usable circle yet.

## Current frontend review

The frontend is React 19, TypeScript, Vite, and React Router. It has no API client, authentication, database, or Stellar wallet integration. `CreateCirclePage` saves a placeholder record in `localStorage`; `SettingsPage` saves profile preferences there. Circles, contributions, activity, overview cards, and goals use hard-coded sample arrays. The current routes are useful visual shells, but their sample values must be replaced by API-backed state before they represent real on-chain activity.

| Existing UI | Current state | MVP integration work |
|---|---|---|
| Dashboard and overview cards | Hard-coded totals, funding journey illustration, sample circle list/activity | Load wallet-specific circle summaries and recent indexed contract events. Show loading, empty, stale-index, and error states. |
| My Circles | Static circle fixtures and local filtering | Query backend memberships/circles; map on-chain lifecycle values (`Setup`, `Active`, `Cancelling`, `Closing`, `Closed`). |
| Create Circle | Name, purpose, category, and goal; creates only a local record and falsely marks it Active | Collect contribution amount, start/end timestamps, 3–20 member limit, consent version/acceptance, organizer wallet, and initial member wallets. Remove goal as an on-chain field while D-09 is deferred. Create a Setup instance and provide explicit activation after members join. |
| Circle Details | Static progress, no member accounting or actions | Show contract ID/network, current status, member roster/status, per-member contribution schedule, pool/accounting, expense proposals, lifecycle proposals, and available actions. |
| Contributions | Static transaction table | Show on-chain paid periods per wallet, due date/deadline, catch-up periods, and transaction links. Add a wallet-signed `contribute` action for the oldest unpaid period. |
| Invite | Copy-invite UI with no real invite or join flow | Create expiring server-side invite tokens tied to a circle; invite route resolves the contract/config and wallet; acceptance is recorded as an off-chain invite and followed by wallet-signed `join`. Enforce 20 member limit on-chain. |
| Goals | Static target amounts and “goal reached” state | D-09 is deferred. Replace with cycle health/accounting (total contributed, executed expenses, distributable pool, outstanding claims) or clearly mark any future goal as off-chain metadata. Never derive a contract “goal reached” status. |
| Activity / Recent Activity | Static events | Build an indexed activity feed from Soroban events and transaction results; store event cursor and deduplicate by network + transaction hash + event index. |
| Settings | Name/email/notification preferences in `localStorage` | Keep nonfinancial profile/preferences in the backend. Wallet identity comes from signed wallet proof; never accept a wallet address as authenticated solely because it was sent in JSON. |
| Docs | Describes features such as goal behavior and generic contribution completion | Update help text to match actual MVP rules, deadlines, voting, claims, Testnet token, and wallet-signing flow. |

## Contract deployment and lifecycle model

The currently deployed contract ID is `CCEDL7QXFYQ4DOGAI2AIGNZA3GR3Y7RRJMDJKPPRHWIWBRTQH4GLRMLC` (Testnet, currently uninitialized). Its WASM hash is `46366b6c9a74cb88f78d6152bc9dceef712d8e8a76dc02352f4bdaff0258deee`.

`CircleFund` stores one circle's config and state. A new circle therefore needs its own contract instance. The MVP create flow must deploy the known WASM for each circle and initialize that instance. The deployer key must never be held by the web app or ordinary backend. Prefer an organizer-authorized wallet flow for deployment and initialization; if the Soroban JS transaction flow cannot safely compose deployment with organizer authorization, provide a small documented CLI/operator-assisted Testnet deployment step for MVP and save the returned contract ID. Do not make the backend a custodial signer.

Initialization values must satisfy the contract: exact Testnet USDC SAC address `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals, future `start_at`, `start_at < end_at`, 3–20 maximum members including organizer, and the fixed approved governance values. Members must join and accept the current consent version; the organizer then calls `start_circle`. The UI must render Setup until activation is confirmed on-chain.

Important contract rules the UI must explain:

- Period IDs are UTC calendar months (`YYYYMM`). The full contribution amount is due by 23:59:59 UTC on the 5th. Catch-up is allowed one oldest unpaid period at a time; future or skipped periods cannot be paid.
- Voting is suspended at 00:00 UTC on the 11th for an unpaid period and resumes after the oldest unpaid period is paid, subject to any other overdue period.
- Expense proposals require a description, one of the eight contract categories, amount, recipient, and optional evidence URL. The amount is capped at 20% of the current pool. Voting lasts 48 hours; quorum is strictly greater than half of eligible active members and approval is at least two-thirds of votes cast. Votes are immutable. An active eligible member executes an approved proposal.
- Removal requires `ceil(2N/3)` yes votes from eligible active members excluding the target. A removed member retains a payout claim.
- Cancellation can be proposed before any contribution; it requires `floor(N/2)+1` yes votes from admitted members. Both lifecycle proposal kinds have a 48-hour window.
- Closing freezes payout entitlements. Members, including removed members, claim individually. Residual withdrawal is available to the organizer only after claims are settled and only for excess balance.
- Contract storage TTL needs periodic `refresh_storage_ttl()` calls. A backend keeper can submit this permissionless call using a funded, isolated operations wallet; monitor its health and surface maintenance warnings.

## Recommended MVP architecture

```mermaid
flowchart LR
  UI[React + TypeScript UI] -->|HTTPS JSON API| API[Node.js + TypeScript API]
  UI -->|wallet signs XDR| WALLET[Freighter / Stellar wallet]
  WALLET -->|submits signed tx| RPC[Stellar Testnet RPC]
  API -->|read/simulate/build unsigned tx| RPC
  RPC --> CONTRACT[One Soroban instance per circle]
  API --> DB[(PostgreSQL + Prisma)]
  RPC -->|events and tx status| INDEXER[Backend indexer / reconciler]
  INDEXER --> DB
  API -->|read projected state + metadata| UI
```

### Backend stack

- Node.js LTS with TypeScript, Fastify, Zod validation, and Prisma.
- PostgreSQL for app users, wallet sessions, invite tokens, circle metadata, contract deployment records, event projections, transaction intents, and indexer cursors.
- `@stellar/stellar-sdk` for Soroban RPC, contract invocation, simulation, transaction building, fee/resource preparation, and Horizon/Network access where needed. Pin a known compatible version and keep the SDK version aligned with the Soroban protocol/tooling used by the deployed WASM.
- OpenAPI generated from route schemas; JSON logs with request IDs; health/readiness endpoints.
- Docker Compose for local API + PostgreSQL. Keep the frontend as a separate Vite app and configure `VITE_API_BASE_URL`.

The backend is a coordinator, validator, and indexer. It is not the financial ledger. Contract reads and finalized events are authoritative for wallet membership and all monetary state. PostgreSQL stores query-friendly projections and app-only data. On-chain writes are submitted by the member's wallet except for maintenance calls such as TTL refresh.

## Database model

Use UUID primary keys for app tables, timestamps in UTC, and unique indexes for idempotency. Store amounts as PostgreSQL `NUMERIC(39,0)` and serialize them as decimal strings; do not use JavaScript floating-point numbers or signed 64-bit `BIGINT` for Soroban `i128` values. The SAC uses 7 decimals, so `1 USDC = 10_000_000` base units.

| Table | Key fields | Purpose / source of truth |
|---|---|---|
| `User` | `id`, `displayName`, `email?`, `createdAt`, `updatedAt` | Optional app profile only; no financial authority. |
| `Wallet` | `id`, `userId?`, `publicKey`, `network`, `verifiedAt`, `createdAt` | Wallet identity and signed-login verification. Unique `(network, publicKey)`. |
| `WalletSession` | `id`, `walletId`, `nonceHash`, `expiresAt`, `consumedAt` | Replay-safe challenge for wallet proof. Store nonce hash only. |
| `Circle` | `id`, `name`, `purpose`, `category?`, `network`, `contractId?`, `wasmHash`, `organizerWallet`, `statusProjection`, `consentVersion`, `createdAt`, `updatedAt` | App metadata plus cached contract pointer/status. Status is a projection and must reconcile with chain. |
| `CircleMember` | `id`, `circleId`, `walletId`, `inviteId?`, `joinedAt?`, `roleLabel?` | App relationship and invite context. Chain membership/status remains authoritative. |
| `Invite` | `id`, `circleId`, `tokenHash`, `createdByWallet`, `expiresAt`, `acceptedAt?`, `revokedAt?` | Opaque, expiring invite links; hash token at rest. Does not itself join on-chain. |
| `ChainTransaction` | `id`, `network`, `circleId?`, `wallet`, `operation`, `idempotencyKey`, `txHash?`, `status`, `contractMethod`, `createdAt`, `confirmedAt?`, `errorCode?` | Track submitted transaction state; unique `(network, wallet, idempotencyKey)`. Never treat a pending intent as completed chain state. |
| `ChainEvent` | `id`, `network`, `contractId`, `ledger`, `txHash`, `eventIndex`, `type`, `payloadJson`, `createdAt` | Immutable deduplicated event projection. Unique `(network, txHash, eventIndex)`. |
| `IndexerCursor` | `id`, `network`, `contractId`, `lastLedger`, `lastPagingToken`, `updatedAt` | Restartable event indexing and reconciliation position. |
| `NotificationPreference` | `id`, `userId`, `contributionAlerts`, `proposalAlerts`, `createdAt`, `updatedAt` | Optional app settings. Notifications are not required for MVP transaction correctness. |

Do not create database tables pretending to own contributions, proposal votes, expenses, balances, or claims. They can be materialized from events and contract reads for lists, but should retain transaction/event references and be rebuildable. Keep a `CircleMember` projection separate from the contract's canonical member record.

### Initial Prisma shape (outline)

```prisma
enum Network {
  TESTNET
}

enum TxStatus {
  PREPARED
  SUBMITTED
  CONFIRMED
  FAILED
}

model Circle {
  id              String   @id @default(uuid())
  name            String
  purpose         String
  category        String?
  network         Network  @default(TESTNET)
  contractId      String?  @unique
  wasmHash        String
  organizerWallet String
  statusProjection String @default("Setup")
  consentVersion  Int
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  invites         Invite[]
  transactions    ChainTransaction[]
}

model ChainTransaction {
  id             String   @id @default(uuid())
  network        Network  @default(TESTNET)
  circleId       String?
  wallet         String
  operation      String
  idempotencyKey String
  txHash         String?
  status         TxStatus @default(PREPARED)
  contractMethod String
  createdAt      DateTime @default(now())
  confirmedAt    DateTime?
  errorCode      String?
  circle         Circle?  @relation(fields: [circleId], references: [id])
  @@unique([network, wallet, idempotencyKey])
  @@index([circleId, createdAt])
}

model MonetaryProjectionExample {
  id            String  @id @default(uuid())
  amountBaseUnits Decimal @db.Decimal(39, 0)
}
```

This outline is not a complete migration. Add the remaining tables and relations above, use Prisma migrations committed to the repo, and choose a PostgreSQL provider before deploying the service.

## API contract

All wallet-specific endpoints require a verified wallet session or a fresh wallet signature appropriate to the transaction. Use `Authorization: Bearer <short-lived session token>` for reads and metadata; never accept a request-body `wallet` as proof of ownership. Return consistent errors as `{ "error": { "code": "...", "message": "...", "details": {} } }`.

| Method and route | Purpose | Chain behavior |
|---|---|---|
| `GET /health/live`, `GET /health/ready` | Process and DB/RPC readiness | Read-only. |
| `POST /v1/auth/challenge` | Create wallet nonce | No chain call. |
| `POST /v1/auth/verify` | Verify signed nonce and issue session | Verify signature for configured Testnet network. |
| `GET /v1/me` | Current profile and verified wallets | No chain write. |
| `GET /v1/circles?wallet=...` | User's circles and summary | Resolve contract state from projection + refresh critical state from RPC. |
| `POST /v1/circles` | Create app draft and unsigned deployment/initialization step | Validate config and return a wallet-signable transaction plan. Persist as `SetupPending`; mark contract active only after chain confirmation. |
| `GET /v1/circles/:id` | Metadata, current config, members and accounting | Read contract (`get_config`, `get_status`, `get_member_count`, pages, accounting). |
| `POST /v1/circles/:id/invites` | Create invite token/URL | Off-chain only. |
| `GET /v1/invites/:token` | Resolve invite details and contract | Off-chain lookup, then public chain reads. |
| `POST /v1/circles/:id/transactions/:method/prepare` | Validate operation, simulate, and return unsigned XDR plus `transactionId` | Allowlist contract methods only. Client wallet signs and submits. |
| `POST /v1/transactions/:id/submit` | Accept tx hash from wallet and track confirmation | Verify tx belongs to expected network/contract/method where possible; poll RPC and reconcile finalized state. |
| `GET /v1/transactions/:id` | Pending/success/failure status | RPC reconciliation. |
| `GET /v1/circles/:id/activity?cursor=...` | Paginated indexed event timeline | Projection from contract events. |
| `GET /v1/circles/:id/members/:wallet/contributions` | Period payments and wallet's next due period | Read `get_member_contribution_summary`, `get_contribution`, `get_member`, and config. |
| `GET /v1/circles/:id/proposals` | Expense and lifecycle proposal pages | Reads proposal IDs/pages/details and lifecycle proposal reads. |
| `GET /v1/circles/:id/claims/:wallet` | Claim entitlement/claimed state | `get_payout_entitlement`, `get_claim_status`. |

The `:method` allowlist covers these wallet-signed contract actions: `initialize`, `join`, `start_circle`, `contribute`, `propose_expense`, `vote`, `finalize_proposal`, `execute_expense`, `propose_member_removal`, `propose_cancellation`, `vote_lifecycle`, `finalize_lifecycle_proposal`, `close_cycle`, `claim_payout`, and `withdraw_residual`. The backend must not expose arbitrary contract invocation or arbitrary destination/asset injection. Validate all args against the deployed contract spec and check the caller's verified wallet matches the auth source address. For `initialize`, enforce the configured Testnet SAC and fixed governance constants; do not accept arbitrary values from the browser.

## Soroban write flow

1. The UI calls the prepare endpoint with the user's intent and an idempotency key.
2. The API authenticates the wallet, validates input and current state, builds and simulates a Soroban invocation, and stores a short-lived `ChainTransaction` intent. It returns unsigned XDR, the network passphrase identifier, required wallet address, and expiry.
3. The browser asks Freighter or another supported wallet to sign and submit. The wallet owns the private key.
4. The browser posts the returned transaction hash. The API polls Testnet RPC until confirmed or failed, then reads the contract state and stores the result/event cursor. A successful HTTP response from prepare or wallet submit is never displayed as final success.
5. UI refreshes authoritative state. Show a transaction link and distinguish `Awaiting signature`, `Submitted`, `Confirmed`, and `Failed`.

Deployment needs a special first-circle path because an instance does not exist until a contract deployment transaction is submitted. Keep any deployer secret in Stellar CLI/operator custody. The backend can store the WASM hash and deployment metadata; it must not receive the deployer secret. Organizer authorization for `initialize` must come from the organizer's wallet.

## UI additions required for contract parity

Add the following to the existing route structure (reuse pages where possible):

1. **Wallet connect and identity:** connect/disconnect, Testnet indicator, verified address, session challenge, wrong-network handling, and wallet-required callouts.
2. **Create/setup circle:** required contribution amount (USDC, 7 decimals), purpose/name, start and end in UTC with displayed conversion, max members (3–20), current consent version and checkbox, organizer wallet, member invitation, deployment status, and setup checklist. Remove the funding goal field from the on-chain form while D-09 is deferred.
3. **Member join/consent:** invite details, wallet confirmation, consent text/version, `join` transaction, and setup status. Organizer-only `Start circle` button becomes available after 3–20 members joined and all consent versions match.
4. **Circle dashboard:** actual contract status, total contributed, expenses, remaining distributable amount, total paid out, outstanding claims, actual token balance, residual, member count, period, and clear data freshness/last indexed ledger. `get_accounting_summary` is the financial summary source.
5. **Contribution schedule:** period calendar, due by 5th UTC, suspension from 11th UTC, each outstanding oldest period, payment action and transaction history. Show that late catch-up is sequential and does not waive missed obligations.
6. **Expenses and governance:** proposal create form (recipient wallet, amount, category enum, description, optional evidence URL); proposal detail with deadline, eligible electorate/quorum, immutable yes/no vote controls, finalize action, approved execution action, and status. Show why a voter is ineligible when `get_voting_suspended` is true.
7. **Membership governance:** propose removal with target/reason, votes, threshold and deadline; removed member status and retained claim. Cancellation proposal UI before contributions, votes, result, and disabled reason once any contribution exists.
8. **Cycle close and claims:** organizer close-cycle readiness (no unresolved proposals and lifecycle requests); member payout entitlement; claim action for active or removed members; organizer residual withdrawal only after all claims settle. Never promise a payout amount until entitlement is frozen after close.
9. **Activity and transactions:** events for circle created/activated, joined, contribution recorded, proposals/votes/finalization, expenses, lifecycle actions, closure, claims, and residual withdrawal. Include ledger/time, actor, amount/category, transaction hash and explorer link.
10. **Storage maintenance signal:** expose backend keeper health and last TTL refresh in circle operations/admin diagnostics; alert before the contract's persistent entries approach expiry.

## MVP implementation milestones

### Current implementation status

- Milestone 1 scaffolding is in place under `backend/`: Fastify server, validated Testnet environment, PostgreSQL/Prisma schema and initial SQL migration, Docker Compose database service, OpenAPI UI, and signed-wallet challenge/session/logout routes.
- The frontend uses the Stellar wallet SDK to request a Testnet account, sign the SEP-53 challenge, and keep a bearer session for authenticated dashboard requests.
- The checked-in contract method/type surface is in `backend/src/stellar/contract-spec.ts` and is intended to stay aligned with the contract WASM spec.
- Authenticated off-chain circle draft create/list routes are now present; their status is explicitly `SetupPending` until an on-chain deployment and initialization is confirmed.
- The authenticated circle detail route reads live status, member count, pool, payout, accounting, and config from Soroban RPC when a contract ID exists; it labels RPC failures as unavailable and keeps cached status as a projection.
- Wallet transaction preparation, signed-XDR relay, and RPC status reconciliation routes are implemented for the contract's allowlisted write methods. The API stores the prepared transaction hash and rejects a signed envelope that does not match the prepared intent. Join membership is projected after RPC confirmation.
- The frontend create-circle form, dashboard circle list, and circle details page use backend data. The detail page can verify and associate an initialized matching contract instance, then wallet-sign `join` and organizer `start_circle` transactions and poll their status.
- The frontend API client has typed prepare, submit, status, read, create, and contract-association helpers. Wallet session restore checks both server session and current wallet/network.
- Wallet authentication uses SEP-53 verification in the backend; this matches the browser wallet's signed-message interface.
- PostgreSQL is running locally and all three checked-in SQL migrations have been applied. Direct TypeScript checks now pass for the frontend and backend sources. Prisma Client generation is blocked because the Prisma binary host could not be resolved; the frontend's Vite/Rolldown native binding also exits with SIGBUS during bundling in this workspace.
- Organizer/operator deployment and initialization, event indexing, invitation endpoints, contribution/governance/claims UI, and the remaining static dashboard pages are still future work. Compilation/runtime verification remains pending.

### Milestone 1 — Backend foundation

- Add `backend/` as a TypeScript Fastify service with environment validation, Prisma, PostgreSQL, OpenAPI, structured errors, health routes, and Docker Compose.
- Create the schema and first migration for users, wallets/sessions, circle metadata, invites, transactions, chain events, and indexer cursors.
- Add a typed contract-client module generated from or checked against the actual Soroban contract spec. Keep network, RPC URL, SAC address, deployed WASM hash, and consent version in validated configuration.
- Add wallet challenge/verify and request authentication. Add API client and typed DTOs in the frontend.

### Milestone 2 — Read path and event projection

- Implement contract read helpers and circle list/detail endpoints.
- Index contract events with a persisted cursor, idempotent writes, retry/backoff, and reorg/ledger reconciliation strategy appropriate to Testnet finality.
- Replace static dashboard, circle, contribution, activity, and detail fixtures with API data and explicit empty/loading/error states.
- Add reconciliation jobs comparing projected status/accounting/member pages against live RPC reads.

### Milestone 3 — Wallet transaction flow

- Implemented: allowlisted method validation, generated-client simulation, unsigned XDR preparation, idempotency record, wallet-signed envelope relay, prepared-hash matching, and RPC confirmation polling.
- Implemented: frontend API helpers and Freighter/Varial wallet signing for prepare, submit, and transaction status; join and start actions are wired on circle details.
- Implemented: authenticated association of an already initialized contract instance after matching its config against the saved draft.
- Remaining: organizer/operator deploy and initialize runbook/automation, broader contract events into `ChainEvent`, invitation flow, and other write actions.
- Verification pending: dependency installation and TypeScript compilation in this workspace.

### Milestone 4 — Circle setup and wallet writes

- Implement draft/setup metadata and the organizer wallet deployment/init sequence; keep deployer operations outside the API.
- Implement invite token lifecycle and join/consent UI.
- Add prepare/sign/submit/confirm transaction flow for `initialize`, `join`, and `start_circle`.
- Require an integration run on Testnet with at least three separate wallets before marking circle setup complete.

### Milestone 5 — Contributions and governance

- Integrate `contribute`, expense proposal/vote/finalize/execute, removal/cancellation proposal and voting/finalization.
- Add wallet-signed transaction status UI and replay-safe operation records.
- Replace goal screens with accounting/cycle health and implement actual contract activity.

### Milestone 6 — Close, claims, and operations

- Integrate cycle close, claims, residual withdrawal, and read-only accounting reconciliation.
- Add keeper process for TTL refresh, with isolated funded Testnet account, idempotency, monitoring, and failure alerting. Keep its key out of source control and ordinary app request handling.
- Add deployment instructions, environment templates without secrets, backup/migration instructions, and a Testnet runbook.

## Environment and deployment configuration

Commit `.env.example`, never an actual `.env` or secret. Suggested variables:

```dotenv
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://circlefund:circlefund@localhost:5432/circlefund?schema=public
FRONTEND_ORIGIN=http://localhost:5173
STELLAR_NETWORK=testnet
STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
STELLAR_RPC_URL=<configured-testnet-rpc-url>
STELLAR_HORIZON_URL=<configured-testnet-horizon-url>
CIRCLEFUND_WASM_HASH=46366b6c9a74cb88f78d6152bc9dceef712d8e8a76dc02352f4bdaff0258deee
TESTNET_USDC_SAC=CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA
CONSENT_VERSION=1
SESSION_TTL_HOURS=24
```

Use the proper public Testnet RPC/Horizon endpoint for the selected provider. For production, do not reuse Testnet URLs, asset, contract ID, database, session secret, or deployer account. Use HTTPS, managed PostgreSQL backups, migrations as a release step, rate limits, origin allowlist, and monitoring before any production deployment.

## Acceptance criteria

- A verified wallet can create a circle setup, invite wallets, join, and activate with at least three members. The detail screen matches `get_config`, `get_status`, and member pages.
- A member can see the next due period and pay only the oldest outstanding period; UI state updates only after confirmed transaction and contract reads.
- Eligible members can propose/vote/finalize/execute an expense according to contract deadlines and thresholds; ineligible members see the contract reason/state.
- Removal and cancellation follow their contract thresholds and deadlines; removed members retain access to their payout claim.
- Cycle close, claim, and residual withdrawal states reconcile with `get_accounting_summary`, `get_payout_entitlement`, and `get_claim_status`.
- Activity feed can be rebuilt from chain events; duplicate polling does not create duplicate events or activity rows.
- No monetary amount, membership, vote, proposal, or claim is finalized solely by a database write. Every wallet action is signed by the wallet and reconciled against the chain.
- No contract secret, wallet secret, session signing secret, or database credential is committed to Git or sent to the browser.

## Known MVP limits and open choices

- The current deployed instance is uninitialized. Initialize only after approved circle-specific values and actual organizer/member wallets are supplied.
- The current contract supports one circle per contract instance. Circle creation therefore needs an instance deployment path; merely saving a circle row does not create an on-chain circle.
- Funding goals are not contract-backed while D-09 is deferred. UI must not present a goal as an on-chain invariant.
- Profile email, notifications, and invite links are off-chain app features. They cannot grant wallet or contract permissions.
- TTL refresh requires a live keeper or other active caller. Database retention does not preserve expired Soroban persistent storage.
- Backend development should continue from the implementation status above; do not treat the scaffold as a complete or deployed MVP.
