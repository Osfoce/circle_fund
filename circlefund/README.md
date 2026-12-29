# CircleFund Soroban contract

Starter workspace for the CircleFund Stellar Soroban contract.

The frontend, backend, database, and contract integration blueprint is in [MVP_FRONTEND_BACKEND_CONTRACT_INTEGRATION.md](MVP_FRONTEND_BACKEND_CONTRACT_INTEGRATION.md).

## Prerequisites

- Rust via rustup
- `wasm32v1-none` Rust target
- Stellar CLI

## Build and test

From this directory:

```sh
cargo test
stellar contract build
```

The workspace pins `soroban-sdk` to `30.1.0`. `Cargo.lock` is committed for reproducible dependency resolution.

## Testnet deployment steps

The Stellar CLI has a `testnet` network configured in its default setup. Keep the deployer secret in the CLI key store and out of this repository.

```sh
stellar keys address circlefund-deployer
stellar contract upload --wasm target/wasm32v1-none/release/circlefund.wasm --source-account circlefund-deployer --network testnet
stellar contract deploy --wasm-hash <hash-from-upload> --source-account circlefund-deployer --network testnet
```

The deployed contract must still be initialized before a circle can use it. Initialization requires a future `start_at`, 3–20 members including the organizer, fixed approved governance settings, an explicit matching organizer consent version, and the exact Testnet USDC SAC. The release WASM rejects any other asset address.

### Current Testnet deployment

- Contract ID: `CCEDL7QXFYQ4DOGAI2AIGNZA3GR2Y7RRJMDJKPPRHWIWBRTQH4GLRMLC`
- WASM hash: `46366b6c9a74cb88f78d6152bc9dceef712d8e8a76dc02352f4bdaff0258deee`
- Upload transaction: `fe630f426b4f2add710cd7bca72adcc1a270d3a710b985c0b8bb6bb90226d98c`
- Deploy transaction: `a609a215bd917400b742df5d6734ac15ca1ad5e0eb759238078bfbe061a92fb7`
- Status: deployed, not initialized.
- Explorer: https://lab.stellar.org/r/testnet/contract/CCEDL7QXFYQ4DOGAI2AIGNZA3GR2Y7RRJMDJKPPRHWIWBRTQH4GLRMLC

## Implemented MVP rules

- Initialization records the organizer as member one and records the organizer's explicit accepted consent version. A circle allows 3–20 members including the organizer. The organizer starts it explicitly after every member joins and accepts the current consent version. Joining closes at activation.
- Contribution periods are UTC calendar months keyed as `YYYYMM`. The first period is the first month whose contribution deadline has not passed when the configured cycle starts. The full fixed amount is due by 23:59:59 UTC on the 5th. Members cannot pay future periods, skip an unpaid earlier period, or combine periods into one transaction. Late catch-up is allowed one period per transaction until cycle end.
- An unpaid period suspends the member's voting rights at 00:00 UTC on the 11th. Paying the full oldest unpaid period restores voting eligibility if no other period is overdue. Missed payments do not reduce payout entitlement; the organizer cannot waive them.
- Expense governance is fixed to a strict majority quorum of eligible active members, at least two-thirds approval of votes cast, a 48-hour voting window, and a 20% current-pool cap per proposal. Votes are immutable. Any active, eligible member may execute an approved proposal. Expense categories are required; supporting evidence is optional.
- Member removal requires `ceil(2N/3)` approvals from other eligible active members. Removed members lose participation rights but keep their net-balance payout claim. Any active member may request cancellation before the first contribution; cancellation needs `floor(N/2)+1` approvals from admitted members.
- Shared expenses reduce member net balances proportionally. Integer remainder units go to members in join order. At cycle close, net balances become payout entitlements; removed members can claim too. Unclaimed claims stay reserved. After all claims are paid, the organizer can withdraw only token balance above outstanding claims as residual.
- An unresolved-proposal counter makes closure checks constant time, regardless of historical proposal count.

## Read API

The contract exposes the following read methods for clients and indexers:

| Method | Result / behavior |
|---|---|
| `get_config`, `get_status`, `get_member_count` | Current configuration, lifecycle status and member count. |
| `get_member(wallet)`, `get_member_at(index)`, `get_members(start, limit)` | Member accounting/status by address, a wallet at a zero-based index, or a bounded page of wallets. Page size is 1–20. |
| `get_contribution(wallet, period_id)`, `get_member_contribution_summary(wallet)`, `get_voting_suspended(wallet)` | Configured amount for a recorded `YYYYMM` period (or `None`), paid total and number of periods, and current voting eligibility. |
| `get_proposal(id)`, `get_proposal_at(index)`, `get_proposal_ids(start, limit)`, `get_vote(id, voter)` | Proposal details, proposal ID at a zero-based index, bounded page of IDs, and an individual recorded vote. Proposal IDs start at 1; page size is 1–20. |
| `get_payout_entitlement(wallet)`, `get_claim_status(wallet)` | Frozen entitlement after cycle close and whether the member has claimed. |
| `get_lifecycle_proposal(id)`, `get_lifecycle_vote(id, voter)` | Removal/cancellation proposal details and a member's recorded lifecycle vote. |
| `get_total_pool`, `get_total_paid_out`, `get_accounting_summary` | Remaining distributable pool, historical claims paid, and reconciled accounting totals. |
| `refresh_storage_ttl()` | Permissionless renewal of member and payout storage TTLs; call it regularly to keep indefinite unclaimed payouts available. |

`AccountingSummary` distinguishes lifetime contributions, executed expenses, the remaining distributable pool, claims paid, outstanding claims, and the token contract's live balance. `residual` is live contract balance minus outstanding claims; a negative value indicates a balance shortfall. These reads expose on-chain financial state only. Member/proposal list calls are bounded to 20 entries; callers can use `start` and `limit` to fetch successive pages.

### Events

The contract publishes `CircleCreated`, `CircleActivated`, `MemberJoined`, `ContributionRecorded`, `ExpenseProposed`, `VoteCast`, `ProposalFinalized`, `ExpenseExecuted`, `LifecycleProposalCreated`, `LifecycleVoteCast`, `MemberRemoved`, `CircleCancelled`, `CycleClosed`, `PayoutClaimed`, and `ResidualFundsWithdrawn`. Use read methods as the current state source; events provide the activity timeline.

## Deliberate limitations

- Testnet asset config is USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`, 7 decimals. Verify it against the current [Stellar supported asset reference](https://developers.stellar.org/docs/build/agentic-payments/x402) before deployment.
- `refresh_storage_ttl()` does not run by itself. A keeper or active client must call it before entries approach expiration; indefinite payout availability depends on that operational maintenance.
- D-09 target-amount behavior and non-execution organizer/treasurer permissions remain deferred. This contract is for Testnet MVP work, not production funds.

