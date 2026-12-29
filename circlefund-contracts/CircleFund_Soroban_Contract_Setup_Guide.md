# CircleFund — Soroban Smart Contract Setup & Implementation Guide

> **Audience:** Solidity developer moving to Stellar Soroban  
> **Project:** CircleFund — Transparent Group Savings and Collective Goals  
> **Target network:** Stellar Testnet  
> **Primary asset:** Verified USDC contract on the selected Stellar network  
> **Status:** Engineering implementation guide for the hackathon MVP, not an audited production design.

---

## 1. Purpose and scope

This guide explains how to set up a Soroban Rust contract project and implement the CircleFund on-chain logic.

The CircleFund PRD describes a non-rotating group savings cycle:

1. An organizer creates a circle and fixes its rules.
2. Members join and explicitly accept the rules.
3. Members contribute USDC.
4. Members can propose and vote on eligible shared expenses.
5. Only approved expenses can transfer funds to the proposal's fixed recipient.
6. At cycle end, members claim their proportional remaining balances.
7. Contract state and events are the source of truth for funds and accounting.

### In scope for the MVP

- Circle creation and configuration
- Member join and consent
- USDC deposits and member accounting
- Expense proposals, voting, approval and execution
- Cycle closure and individual payout claims
- Events, tests and Testnet deployment

### Explicitly out of scope

- Rotating payouts / early full-pot payouts
- Lending, borrowing or credit scoring
- DeFi yield
- Fiat or bank payouts
- General-purpose DAO governance

The PRD also flags important decisions that must be confirmed before implementation: contribution cadence, member limits, missed contributions, member exits, cancellation/refunds, voting parameters, expense allocation and the exact Testnet USDC asset. Do not silently treat these as settled product decisions.

---

## 2. Solidity-to-Soroban mental model

Soroban contracts are written in Rust and compiled to WebAssembly. You will still use familiar smart-contract concepts, but the APIs and execution model differ.

| EVM / Solidity | Soroban / Rust |
|---|---|
| Solidity | Rust |
| EVM bytecode | WASM contract |
| `msg.sender` | Explicit `Address` argument, authenticated with `require_auth()` |
| `mapping` / contract storage | `env.storage().persistent()` / `temporary()` / `instance()` |
| `IERC20` interface | `soroban_sdk::token::TokenClient` |
| `require(condition, "...")` | `assert!`, `panic_with_error!`, or typed contract errors |
| Events | `#[contractevent]` event types |
| Hardhat / Foundry tests | Rust tests using `Env` and generated contract clients |
| `forge build` / `hardhat compile` | `stellar contract build` |
| EVM deployment | Upload WASM, then deploy a contract instance with Stellar CLI |

### Important differences

- There is no implicit `msg.sender`. Pass the acting wallet as an `Address` and call `address.require_auth()` before accepting an action from it.
- Soroban storage has different durability classes. Use persistent storage for long-lived circle/member/proposal records; instance storage for small contract-wide configuration where appropriate. Understand TTL and ledger-entry expiration before production.
- Use `i128` integer token amounts. Never use floating-point arithmetic for money.
- A token transfer is a contract-to-contract call. Use the standard token client and make the user authorize the transfer.
- Soroban does not wake up at a future timestamp. A user, organizer or keeper must submit a transaction; the contract validates whether the action is now eligible.
- A successful local unit test is not proof of correct network behavior. Test on Testnet and account for resource limits, authorization and storage TTL.

---

## 3. Development environment

### 3.1 Required tools

Install:

- Rust toolchain (`rustup`, `rustc`, `cargo`)
- Soroban WASM target: `wasm32v1-none`
- Stellar CLI
- Git
- VS Code or another Rust-capable editor
- Rust Analyzer extension (recommended)

Soroban's supported Rust WASM target is `wasm32v1-none`. Use `stellar contract build` for contract builds; do not substitute a generic `cargo build --target wasm32-unknown-unknown`.

### 3.2 Install Rust

On Linux, macOS or WSL:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Follow the installer prompts, then load the environment in the current shell:

```bash
source "$HOME/.cargo/env"
```

Verify:

```bash
rustc --version
cargo --version
rustup --version
```

### 3.3 Add the Soroban WASM target

```bash
rustup target add wasm32v1-none
rustup target list --installed
```

You should see `wasm32v1-none` in the installed targets.

### 3.4 Install Stellar CLI

Recommended installation using the official installer:

```bash
curl -fsSL https://github.com/stellar/stellar-cli/raw/main/install.sh | sh
```

Alternatively, install through Cargo:

```bash
cargo install --locked stellar-cli
```

Verify:

```bash
stellar --version
stellar contract --help
```

Keep the Stellar CLI major version at least as high as the Soroban SDK major version used by the contract. Check the current SDK release and the target network's protocol compatibility before pinning versions.

### 3.5 Useful Rust development tools

Optional but useful:

```bash
rustup component add rustfmt
rustup component add clippy
```

Run formatting and lint checks with:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
```

---

## 4. Create the CircleFund Soroban project

Create a project using Stellar CLI:

```bash
stellar contract init circlefund
cd circlefund
```

The CLI scaffolds a Cargo workspace. A typical structure is:

```text
circlefund/
├── Cargo.toml
├── Cargo.lock
├── README.md
└── contracts/
    └── circlefund/
        ├── Cargo.toml
        ├── Makefile
        └── src/
            ├── lib.rs
            └── test.rs
```

The exact generated files can vary by CLI release. Treat the generated scaffold as the starting point and inspect its manifests before editing.

### Suggested project structure as the contract grows

```text
circlefund/
├── Cargo.toml
├── Cargo.lock
└── contracts/
    └── circlefund/
        ├── Cargo.toml
        └── src/
            ├── lib.rs          # Contract entry points / public API
            ├── types.rs        # Circle, Member, Proposal, enums
            ├── storage.rs      # Storage keys and read/write helpers
            ├── errors.rs       # Contract error codes
            ├── events.rs       # Contract event definitions
            ├── accounting.rs   # Expense allocation and payout math
            └── test.rs         # Unit and integration-style contract tests
```

For a small hackathon contract, these modules may initially live in one or two files. Split them when the code becomes difficult to reason about.

---

## 5. Dependencies

### 5.1 Core dependency

The primary dependency is `soroban-sdk`. It provides:

- Soroban contract macros and types
- `Env`, `Address`, `Symbol`, `Map`, `Vec` and storage APIs
- Token client interfaces
- Contract event support
- Test utilities (as a development dependency)

Open `contracts/circlefund/Cargo.toml`. The scaffold should already contain the SDK dependency. Keep the normal dependency and test dependency on the same SDK version.

Example manifest shape (use the current compatible SDK major version; this example uses `30` as a version line, not a guarantee that it is compatible with every network protocol):

```toml
[package]
name = "circlefund"
version = "0.1.0"
edition = "2021"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
soroban-sdk = "30"

[dev-dependencies]
soroban-sdk = { version = "30", features = ["testutils"] }
```

If the generated project uses workspace dependencies, preserve that pattern instead of duplicating versions. For example, the contract manifest may use:

```toml
[dependencies]
soroban-sdk = { workspace = true }

[dev-dependencies]
soroban-sdk = { workspace = true, features = ["testutils"] }
```

and the root workspace manifest defines the shared SDK version.

**Version rule:** Before coding against a version, check the [Soroban SDK release](https://crates.io/crates/soroban-sdk), the [SDK documentation](https://docs.rs/soroban-sdk/latest/soroban_sdk/) and the target network's protocol version. Pin the version that the project actually tests with; do not blindly copy a version from an old tutorial.

### 5.2 Do we need OpenZeppelin?

Not necessarily. The PRD does not require OpenZeppelin, and Soroban's SDK includes the standard token client needed to call a Stellar Asset Contract (SAC) or another standard Soroban token contract.

Avoid adding libraries just because you used them in Solidity. Add a dependency only when it solves a concrete requirement and its compatibility and maintenance status have been checked.

### 5.3 Build the scaffold before writing business logic

From the project root:

```bash
cargo test
stellar contract build
```

Do this immediately after scaffolding. It confirms that Rust, the CLI, target and generated project are working before you introduce CircleFund-specific errors.

---

## 6. Contract architecture

### 6.1 Recommended MVP architecture

For the hackathon MVP, start with **one CircleFund contract instance per savings circle**. Each instance stores that circle's rules, members, contribution ledger, proposals, expenses and payout claims.

This keeps authorization and accounting local to one circle and avoids introducing a factory unless the product needs a single registry or one-click creation flow.

A later architecture can use a factory/registry contract to deploy or register individual circle instances.

### 6.2 Contract state

The contract needs to represent at least these conceptual entities from the PRD:

| Entity | Important fields |
|---|---|
| Circle | Organizer, name, purpose, asset address, contribution amount, cadence, start/end, status and governance rules |
| Member | Wallet address, join time, consent version, status, contributed amount, net balance and claim state |
| Contribution | Member, amount, period identifier and confirmation/recording details |
| Expense proposal | Proposer, recipient, amount, description, deadline and status |
| Vote | Proposal, voter, choice and timestamp |
| Expense | Proposal, amount, recipient and execution time |
| Payout | Member, entitlement, claimed amount and claim status |

On-chain transaction hashes and timestamps can also be indexed by the backend. Do not treat an off-chain database as authoritative for balances or payout eligibility.

### 6.3 Suggested Rust types

The following is a design starting point, not a complete production implementation:

```rust
use soroban_sdk::{contracttype, Address, String};

#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum CircleStatus {
    Setup,
    Active,
    Closing,
    Closed,
    Cancelled,
}

#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum MemberStatus {
    Active,
    Exited,
}

#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum ProposalStatus {
    Open,
    Approved,
    Rejected,
    Executed,
    Expired,
}

#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum VoteChoice {
    Approve,
    Reject,
}

#[contracttype]
#[derive(Clone)]
pub struct CircleConfig {
    pub organizer: Address,
    pub asset: Address,
    pub name: String,
    pub purpose: String,
    pub contribution_amount: i128,
    pub start_at: u64,
    pub end_at: u64,
    pub max_members: u32,
    pub quorum_bps: u32,
    pub approval_bps: u32,
    pub vote_window_seconds: u64,
    pub max_expense_bps: u32,
    pub consent_version: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct Member {
    pub wallet: Address,
    pub contributed: i128,
    pub net_balance: i128,
    pub claimed: bool,
    pub status: MemberStatus,
}

#[contracttype]
#[derive(Clone)]
pub struct ExpenseProposal {
    pub proposer: Address,
    pub recipient: Address,
    pub amount: i128,
    pub description: String,
    pub deadline: u64,
    pub yes_votes: u32,
    pub no_votes: u32,
    pub status: ProposalStatus,
}
```

For the final implementation, add explicit period tracking and contribution idempotency. The PRD requires fixed contribution amounts per period/cadence, but it does not fully specify how a period identifier is derived or whether catch-up payments are permitted. Decide and document that before implementing contribution validation.

### 6.4 Storage keys

Use typed storage keys rather than ad-hoc strings:

```rust
use soroban_sdk::{contracttype, Address};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Config,
    Status,
    Member(Address),
    MemberCount,
    Proposal(u32),
    Vote(u32, Address),
    ProposalCount,
    TotalPool,
    TotalPaidOut,
}
```

Example storage access:

```rust
env.storage().persistent().set(&DataKey::Config, &config);

let config: CircleConfig = env
    .storage()
    .persistent()
    .get(&DataKey::Config)
    .unwrap();
```

Use `has()` or an `Option`-returning helper where a key may not exist. Do not use `unwrap()` for user-controlled or expected-missing state in production entry points; return a meaningful contract error instead.

**Storage TTL:** Persistent entries need their TTL managed. A production implementation must decide how and when to extend TTLs for active circles and their member/proposal records. Do not assume persistent storage lasts forever.

---

## 7. Contract entry points and implementation order

Implement in small increments. Compile and test after each feature.

### Phase 1 — Initialize a circle

Suggested public function:

```rust
pub fn initialize(env: Env, config: CircleConfig)
```

Rules to enforce:

- The organizer authorizes the initialization (`config.organizer.require_auth()`).
- The circle can only be initialized once.
- Asset address must be a real configured token contract address; never identify an asset by ticker alone.
- Contribution amount must be greater than zero.
- Start time must be before end time.
- Member cap and governance values must be within valid bounds.
- Quorum, approval threshold, vote window and spend cap are fixed before the circle becomes active.
- Store the exact rules and consent version.
- Emit a circle-created event.

The PRD says circle configuration is locked once the contribution cycle starts, except for explicitly permitted changes. For the MVP, the safest implementation is to make core financial/governance settings immutable after initialization or activation.

### Phase 2 — Join and consent

Suggested public function:

```rust
pub fn join(env: Env, member: Address, accepted_consent_version: u32)
```

Rules:

- `member.require_auth()`.
- Circle must still accept members.
- Member must not already be registered.
- Member count must remain below the configured cap.
- The supplied consent version must equal the stored current version.
- Store the member and increment member count.
- Emit a member-joined event.

The PRD expects explicit acceptance of the exact rules before joining. If rules can ever change, use a new consent version and require the required members to re-consent; do not silently overwrite the version they accepted.

### Phase 3 — USDC contributions

Suggested public function:

```rust
pub fn contribute(
    env: Env,
    member: Address,
    amount: i128,
    period_id: u32,
)
```

Use the Soroban token client:

```rust
use soroban_sdk::{
    token::TokenClient,
    Address,
    Env,
};

let token = TokenClient::new(&env, &config.asset);
token.transfer(
    &member,
    &env.current_contract_address(),
    &amount,
);
```

Before the transfer:

- Require the member's authorization.
- Confirm the circle is active and the contribution window is open.
- Confirm the caller is an active member.
- Confirm `amount` is valid and matches the agreed contribution rule.
- Confirm the period is valid and the member has not already made the permitted contribution for that period.
- Use checked arithmetic when updating totals and balances.

After a successful transfer:

- Increase the member's recorded contribution and net balance.
- Increase the total pool.
- Record the period/contribution identity to prevent duplicate accounting.
- Emit a contribution event.

The token transfer and ledger update must happen in the same Soroban invocation so a failed transfer or failed state update reverts the whole invocation. Do not separately credit a member based on a frontend callback or a pending transaction.

**Token precision:** USDC is commonly represented with six decimal places, but the contract must not assume this from the ticker. Confirm the exact selected token contract and its decimals. Store and transfer integer base units (`i128`), not decimal floating-point values.

### Phase 4 — Expense proposal

Suggested public function:

```rust
pub fn propose_expense(
    env: Env,
    proposer: Address,
    recipient: Address,
    amount: i128,
    description: String,
)
```

Rules:

- Proposer must authorize the call and be an active member.
- Circle must be active and within the expense-proposal window.
- Recipient must be valid.
- Amount must be positive.
- Amount must not exceed the configured percentage of the current pool.
- The contract must have enough available funds.
- Store recipient, amount and description before voting begins.
- Set the deadline using the configured voting window.
- Emit a proposal-created event.

Lock the recipient and amount once voting begins. A change to either should require a new proposal and vote.

### Phase 5 — Vote and enforce governance

Suggested public function:

```rust
pub fn vote(
    env: Env,
    voter: Address,
    proposal_id: u32,
    choice: VoteChoice,
)
```

Rules:

- Voter must authorize the call and be an active member.
- Proposal must exist and still be open.
- Current ledger timestamp must be within the voting window.
- Each member can vote only once per proposal unless the product explicitly adopts vote changes.
- Increment the appropriate vote count.
- Emit a vote event.

Suggested PRD demo defaults:

- **Quorum:** more than 50% of active members participate.
- **Approval:** at least two-thirds of votes cast approve.
- **Vote window:** 48 hours.
- **Spend cap:** maximum 20% of the current pool per proposal.

These are suggested defaults in the PRD, not universal governance standards. Make them configurable at circle creation and enforce exactly the same values shown in the interface.

A proposal should pass only when both quorum and approval conditions are satisfied. Be precise about when its status becomes `Approved` or `Rejected`: it may be finalized by an explicit finalize call after the deadline, or evaluated at execution time after the deadline. Do not allow execution before the voting window ends if the product rule requires a complete voting window.

### Phase 6 — Execute an approved expense

Suggested public function:

```rust
pub fn execute_expense(env: Env, proposal_id: u32)
```

Rules:

- Proposal must be approved and not already executed.
- Voting deadline must have passed if the selected governance design requires it.
- Recheck quorum and approval threshold from stored votes.
- Recheck available contract token balance.
- Transfer only the stored amount to the stored recipient.
- Mark the proposal executed so it cannot run twice.
- Update the accounting ledger consistently.
- Emit an expense-executed event.

Do not accept a new recipient or amount in the execution call. The transfer must use the values members voted on.

### Phase 7 — Expense allocation and member net balances

The PRD says approved shared expenses reduce member balances proportionally to each member's balance immediately before the expense.

For an expense amount `E`, member balance `Bᵢ`, and total member net balance `T` immediately before the expense:

```text
member_shareᵢ = floor(E * Bᵢ / T)
```

Use checked integer arithmetic. The sum of rounded shares may be less than `E`; the remainder must be assigned deterministically (for example, to a documented eligible member or through a documented residual accounting bucket). Do not let rounding silently create or destroy value.

The PRD also requires a deterministic rule for token-precision dust. Choose one policy, document it, and test it.

**Important product decision:** the PRD's payout formula is:

```text
member payout =
    member net balance / total member net balances
    * remaining distributable pool
```

If member net balances have already been reduced by every approved shared expense and their sum equals the remaining distributable pool, the payout is mathematically each member's net balance (subject to rounding). Confirm with the product team whether this is the intended accounting model, and avoid subtracting expenses twice.

### Phase 8 — Close the cycle

Suggested public function:

```rust
pub fn close_cycle(env: Env)
```

Rules:

- Current ledger timestamp must be at or after the configured end time.
- Circle must be active (or in an explicitly permitted closing state).
- Stop new contributions and new proposals.
- Ensure no proposal can still execute after closure unless the rules explicitly allow it.
- Calculate or freeze final payout entitlements.
- Record the total distributable balance.
- Transition to `Closing` or `Closed` according to the claim model.
- Emit a cycle-closed event.

Soroban does not automatically call this function when the end timestamp arrives. A member, organizer or keeper must submit the transaction; the contract checks the timestamp.

### Phase 9 — Claim payout

Suggested public function:

```rust
pub fn claim_payout(env: Env, member: Address)
```

Rules:

- Member authorizes the claim.
- Circle is in the payout/closing state.
- Member is eligible for a payout.
- Entitlement is calculated from the frozen final accounting state.
- Member has not already claimed.
- Contract has enough token balance.
- Mark the claim before or atomically with the transfer so re-entrancy/double-claim paths cannot pay twice.
- Transfer only the member's due amount.
- Update total paid out and emit a payout event.

Use a pull-payment model (each member claims their own payout) for the MVP. It avoids one transaction attempting to pay every member and makes failed individual claims easier to retry.

Close the circle only after all claims are complete or a clearly documented residual-funds state has been recorded.

---

## 8. Authorization and security checklist

Soroban has an authorization framework. Use it consistently.

- Call `require_auth()` on the address whose action is being performed.
- Never trust an address merely because the frontend passed it as an argument.
- Do not store or request wallet seed phrases or private keys.
- Do not let the organizer withdraw pooled funds at will.
- Do not let the backend change balances or payout entitlements.
- Enforce member eligibility and one-vote-per-member on-chain.
- Prevent duplicate contribution-period records.
- Prevent duplicate expense execution.
- Prevent duplicate payout claims.
- Lock the voted expense recipient and amount.
- Use checked arithmetic for all token and share calculations.
- Ensure approved expenses plus payouts cannot exceed funds held.
- Verify the exact USDC token contract address for the selected network.
- Test unauthorized calls, expired proposals, rejected proposals, insufficient balance and repeated calls.
- Plan for storage TTL and contract upgrade governance.
- Treat a contract upgrade as a security-critical operation; define who can authorize it, or make the contract immutable if that is the intended MVP posture.

A contract should use typed errors rather than relying on generic panics for expected failures. Define an error enum and return clear error codes for invalid state, unauthorized actions, invalid amount, duplicate action, expired deadline and insufficient funds.

---

## 9. Events and indexing

The PRD expects the frontend/backend to show transaction history and reconcile the member ledger with contract state.

Emit events for at least:

- Circle created
- Member joined
- Contribution recorded
- Expense proposed
- Vote cast
- Expense approved/rejected
- Expense executed
- Cycle closed
- Payout claimed

Use Soroban contract event definitions (`#[contractevent]`) in the current SDK. Keep event payloads useful for indexing, but do not publish private profile data or information that should only be visible to circle members.

The Node.js/TypeScript backend may index events, deliver invitations and send reminders. It must not independently decide contribution balances, voting outcomes or payout entitlements.

---

## 10. Testing strategy

Write tests alongside each feature rather than waiting until the contract is complete.

### 10.1 Run the generated tests

```bash
cargo test
```

### 10.2 Soroban test environment

Soroban Rust contract tests use `Env` and a generated client for the contract. A typical test setup looks like:

```rust
use soroban_sdk::Env;

use crate::{CircleFund, CircleFundClient};

#[test]
fn test_example() {
    let env = Env::default();

    let contract_id = env.register(CircleFund, ());
    let client = CircleFundClient::new(&env, &contract_id);

    // Call contract methods through `client`.
}
```

For authorization tests, use the test environment's authorization helpers (such as `env.mock_all_auths()` for broad test setup) deliberately. Also write negative tests that prove unauthorized calls fail; do not make every test silently authorize every address.

Use the SDK's token test utilities or register a test token contract to test actual transfer behavior. Test the contract's interaction with a token contract, not just a mocked increase to a balance variable.

### 10.3 Required test cases

| Area | Test |
|---|---|
| Initialization | Valid configuration succeeds |
| Initialization | Zero contribution, invalid dates, invalid thresholds and invalid member cap fail |
| Initialization | Second initialization fails |
| Joining | Member joins and consent version is recorded |
| Joining | Wrong consent version, duplicate member and full circle fail |
| Contribution | Correct member contribution transfers tokens and updates ledger |
| Contribution | Non-member, wrong amount, wrong period and duplicate period contribution fail |
| Contribution | Failed token transfer does not credit the ledger |
| Expense | Eligible member can propose a valid expense |
| Expense | Over-limit and underfunded proposals fail |
| Voting | One vote per member is enforced |
| Voting | Non-member, late and duplicate votes fail |
| Governance | Quorum and approval threshold are both enforced |
| Execution | Rejected, expired or unapproved expense cannot execute |
| Execution | Executed expense cannot execute twice |
| Accounting | Expense shares and rounding reconcile exactly |
| Closing | Cycle cannot close before end time |
| Payout | Entitlements match the documented formula |
| Payout | A member can claim only once |
| Payout | Total payouts cannot exceed distributable funds |
| Authorization | Organizer-only and member-only actions reject other callers |

### 10.4 Test arithmetic carefully

Use small examples where the expected result is easy to calculate, then add edge cases:

- Three members with equal balances and an expense that divides evenly.
- Unequal balances and an expense that produces fractional shares.
- A member with a zero net balance.
- A pool that reaches zero after expenses.
- A payout distribution with a one-unit remainder.
- Maximum supported token amount and checked-arithmetic overflow boundaries.

### 10.5 Build the WASM artifact

```bash
stellar contract build
```

Use the Stellar CLI build command for the contract artifact. Keep the `Cargo.lock` committed so the team can reproduce the dependency resolution.

---

## 11. Configure Stellar Testnet

### 11.1 Create a Testnet identity

```bash
stellar keys generate circlefund-admin --network testnet
```

Inspect the public address:

```bash
stellar keys address circlefund-admin
```

Keep any generated secret material secure. Never commit it to Git or share it with the frontend/backend team.

### 11.2 Fund the identity

Use the Stellar Testnet Friendbot or the CLI's supported account funding flow for Testnet. Testnet funds are simulated and have no real-world value.

### 11.3 Configure the network

Stellar CLI supports named network configuration. Check the current CLI help for the exact flags available in your installed version:

```bash
stellar network --help
stellar network add --help
```

Use the official Stellar Testnet network configuration and RPC endpoint from Stellar's current documentation. Do not copy an old endpoint from a tutorial without verifying it.

### 11.4 Confirm the USDC Testnet asset

This is a required pre-deployment validation step.

- Confirm which Testnet USDC asset the project will use.
- Obtain its exact contract address / asset identifier from a trusted Stellar source.
- Confirm that it is the intended USDC issuer/asset and not a token using the same ticker.
- Confirm its decimals and token interface.
- Use the same exact address in contract initialization and frontend network configuration.

The PRD intentionally does not specify a concrete USDC Testnet contract address. Do not hardcode an unverified address into the contract or this guide.

---

## 12. Build, deploy and invoke

### 12.1 Build

From the project root:

```bash
stellar contract build
```

Inspect the generated WASM path from the build output. It is commonly under the contract's `target/wasm32v1-none/release/` directory, but use the exact artifact path printed by your installed CLI/build.

### 12.2 Deploy the WASM contract

The current CLI workflow separates uploading contract WASM from deploying a contract instance. Consult the installed CLI help because flags can evolve:

```bash
stellar contract upload --help
stellar contract deploy --help
```

Typical workflow:

1. Upload the built WASM to Testnet.
2. Deploy a contract instance from the uploaded WASM using the Testnet identity.
3. Save the resulting contract ID.
4. Initialize the circle with the verified USDC contract address and agreed configuration.
5. Verify the contract ID and transaction on a Stellar explorer.

### 12.3 Invoke methods

Use CLI invocation for simple methods and debugging. Check the current argument format with:

```bash
stellar contract invoke --help
```

For application integration, use the current JavaScript Stellar SDK and wallet signing flow. The frontend must show the network, token, amount, destination and transaction status before/after signing.

### 12.4 Keep deployment values out of source code

Use environment-specific configuration for:

- Network (local/Testnet/Mainnet)
- RPC endpoint
- Contract ID
- USDC token contract address
- Admin/deployer identity name (never its secret)
- Explorer base URL

Do not commit private keys, seed phrases or secret environment files.

---

## 13. Frontend and backend integration boundary

The PRD proposes React + TypeScript for the frontend and Node.js + TypeScript for backend/indexing.

### Frontend responsibilities

- Connect a Stellar-compatible wallet.
- Display account and network.
- Read circle configuration and member state.
- Submit signed contract invocations.
- Display pending, successful and failed transaction states.
- Display each member's contributions, total pool, active proposals and payout status.
- Link to the relevant Stellar explorer transaction.

### Backend/indexer responsibilities

- Index Soroban/Stellar events.
- Deliver invitations and reminders.
- Store profile and notification metadata.
- Build read-optimized activity views.
- Reconcile indexed data against contract state.

### Contract responsibilities

- Enforce all permissions and financial rules.
- Own authoritative contribution/member balances.
- Own proposal and vote state.
- Enforce expense limits and execution.
- Freeze payout entitlements and prevent duplicate claims.

Never let an API endpoint or database update substitute for an on-chain contribution, vote or payout.

---

## 14. Recommended implementation milestones

A sensible build sequence is:

1. **Environment:** install Rust, WASM target and Stellar CLI; scaffold and build the empty contract.
2. **Data model:** define errors, storage keys, circle config, members and events.
3. **Circle lifecycle:** initialize, join and consent.
4. **Token integration:** deposit USDC and maintain period/member accounting.
5. **Governance:** propose expenses, vote, finalize proposal and enforce quorum/threshold.
6. **Expense execution:** transfer approved amounts and allocate expenses to member net balances.
7. **Payout:** close cycle, freeze entitlements and implement one-time claims.
8. **Security tests:** authorization, duplicate actions, arithmetic, token failures and boundary timestamps.
9. **Testnet:** deploy, initialize with verified USDC, and exercise the complete flow with multiple wallets.
10. **Integration/demo:** connect frontend, index events and verify the acceptance checklist.

Do not start by implementing every feature in one large contract method. Build a small vertical slice, test it, then add the next state transition.

---

## 15. PRD decisions to resolve before finalizing contract behavior

The following items are not fully specified in the PRD and must be decided with the product team:

1. **Contribution cadence and periods:** how is `period_id` derived, and can a member make a late/catch-up payment?
2. **Circle activation:** does the circle start immediately after initialization, or only after a minimum number of members join?
3. **Member cap:** is the maximum fixed at creation, and is there a minimum?
4. **Missed contributions:** does a member remain eligible for proportional payout, become paused, or get another status?
5. **Member exit:** can members leave after contributing, and how are refunds calculated?
6. **Cancellation:** who can cancel, under what conditions, and how are funds refunded?
7. **Voting denominator:** does quorum use all active members at proposal creation, or active members at vote finalization?
8. **Proposal finalization:** is a separate finalize call required after the deadline?
9. **Expense accounting:** confirm the exact proportional deduction and rounding/residual policy.
10. **Payout formula:** confirm whether each member's net balance already represents their final entitlement.
11. **Residual funds:** who can handle token dust or unclaimed funds, and after what time?
12. **USDC Testnet address:** confirm the exact token contract and decimals.

These are not minor implementation details: they affect members' rights and the movement of pooled funds.

---

## 16. Definition of done

The contract is ready for the hackathon demo when:

- A judge can create a circle on Stellar Testnet.
- At least two additional wallets can join and accept the rules.
- Members can make Testnet USDC contributions.
- Contract state correctly records each member's contribution and the group pool.
- A member can submit an expense proposal.
- Members can vote and the contract enforces quorum and approval rules.
- An unapproved, expired or over-limit expense cannot transfer funds.
- A valid approved expense transfers only the authorized amount to the fixed recipient.
- The cycle can be closed after its end time.
- Payout entitlements follow the confirmed formula.
- Each member can claim only once.
- Events and transactions can be inspected on Stellar.
- Tests cover positive, negative, authorization and accounting cases.
- README instructions reproduce setup, tests, deployment and demo steps.

**Production warning:** CircleFund pools funds and authorizes transfers. The PRD itself identifies custody, consumer-protection, legal and regulatory questions. Keep the hackathon demo on Testnet with simulated funds. Do not accept real funds until the contract has been independently audited and the legal, custody, operational and recovery model has been reviewed for the relevant jurisdictions.

---

## 17. Official references

Use current official documentation as the source of truth when CLI flags, SDK versions or protocol requirements change.

- [Stellar Soroban documentation](https://developers.stellar.org/docs)
- [Stellar CLI manual](https://developers.stellar.org/docs/tools/cli/stellar-cli)
- [Soroban SDK on crates.io](https://crates.io/crates/soroban-sdk)
- [Soroban SDK API documentation](https://docs.rs/soroban-sdk/latest/soroban_sdk/)
- [Soroban authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization)
- [Soroban contract tests](https://developers.stellar.org/docs/learn/fundamentals/contract-development/contract-interactions/tests)
- [Official Soroban examples](https://github.com/stellar/soroban-examples)

---

## Appendix A — First commands to run

```bash
# 1. Install Rust (if not installed)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"

# 2. Add the Soroban target
rustup target add wasm32v1-none

# 3. Install Stellar CLI
curl -fsSL https://github.com/stellar/stellar-cli/raw/main/install.sh | sh

# 4. Create the project
stellar contract init circlefund
cd circlefund

# 5. Run the scaffold tests
cargo test

# 6. Build the contract WASM
stellar contract build

# 7. Inspect CLI deployment commands
stellar contract upload --help
stellar contract deploy --help
```

## Appendix B — Suggested first coding task

Before implementing the full savings protocol, build and test one minimal token deposit flow:

1. Initialize the contract with an admin/organizer and a token contract address.
2. Add a `deposit` entry point that takes an explicit user address and integer amount.
3. Require the user to authorize the call.
4. Transfer tokens from the user to the contract using `TokenClient`.
5. Update a per-user balance and total pool only after the transfer call succeeds.
6. Test a valid deposit, unauthorized deposit, zero/negative amount, insufficient token balance and repeated invocation behavior.

Once this works on the local Soroban test environment and Testnet, extend the same pattern into CircleFund's membership, period and expense rules.
