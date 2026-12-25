# CircleFund — Soroban Smart Contracts

<p align="center">
  **Transparent group savings, powered by Stellar and Soroban.**
</p>

![Stellar](https://img.shields.io/badge/Network-Stellar-7D00FF?logo=stellar&logoColor=white)
![Soroban](https://img.shields.io/badge/Smart_Contracts-Soroban-111827)
![Rust](https://img.shields.io/badge/Language-Rust-orange?logo=rust&logoColor=white)
![Status](https://img.shields.io/badge/Status-Under%20Development-yellow)
![Network](https://img.shields.io/badge/Environment-Testnet-blue)

> **Repository:** `circlefund-contracts`  
> **Scope:** Soroban smart contracts, contract tests, deployment scripts, and integration documentation.

---

## Table of Contents

1. Overview
2. The Problem
3. Product Principles and MVP Scope
4. How CircleFund Works
5. Architecture
6. Smart Contract Responsibilities
7. Financial Accounting Model
8. Technology Stack
9. Repository Structure
10. Prerequisites
11. Local Development Setup
12. Configuration and Environment
13. Build and Test
14. Stellar Testnet Deployment
15. Contract Interaction
16. Frontend Integration
17. Events and Off-chain Indexing
18. Security Considerations
19. Open Product Decisions
20. MVP Acceptance Checklist
21. Development Workflow
22. Roadmap
23. Contributing
24. Disclaimer
25. References

---

## 1. Overview

CircleFund is a group savings protocol designed to help friends, families, teams, and communities save toward shared goals with transparent rules and verifiable financial records.

A group creates a savings circle, agrees on contribution amounts and dates, invites members, and tracks contributions through a shared ledger. Members can propose and vote on eligible group expenses. At the end of the savings cycle, the remaining distributable balance is allocated according to each member's net contribution share.

CircleFund uses:

- **Stellar** for payment settlement and transaction visibility.
- **Soroban smart contracts** to enforce membership, contribution, expense-voting, and payout rules.
- **USDC** as the intended contribution asset for the MVP, using a verified asset configuration on the selected Stellar network.

### Core promise

**Save together. See every contribution. Decide together. Receive a transparent payout.**

### Project status

This repository is under active development. The initial target is a hackathon MVP deployed and demonstrated on Stellar Testnet. Testnet assets are not real money.

---

## 2. The Problem

Informal savings groups often coordinate through chat messages, spreadsheets, cash records, and manual reminders. This creates avoidable trust and accounting problems:

- Members may not have one reliable record of who has contributed.
- Organizers may carry the burden of tracking payments and resolving disputes.
- Group expenses may be difficult to verify or audit.
- Members may disagree about how final payouts were calculated.
- The group may lack a shared view of its progress and remaining balance.

CircleFund aims to make the group's rules, contributions, decisions, expenses, and payout calculations visible and verifiable.

---

## 3. Product Principles and MVP Scope

The first release is intentionally narrow.

### Included in the MVP

| Capability | Description |
|---|---|
| Circle creation | Create a circle with a name, goal, contribution amount, cadence, duration, and member limit. |
| Member onboarding | Invite members and record explicit acceptance of the circle rules. |
| USDC contributions | Accept the configured Testnet USDC asset and attribute confirmed contributions to members. |
| Member ledger | Track individual contributions, group balance, due dates, and contribution status. |
| Expense proposals | Allow eligible members to propose an expense with an amount, recipient, and reason. |
| Voting | Record member votes and enforce quorum, approval threshold, and voting deadline. |
| Expense execution | Transfer funds only for a valid, approved proposal. |
| Cycle close | Close the savings cycle according to the published rules. |
| Payouts | Calculate and let members claim their proportional share of the remaining distributable pool. |
| Transaction history | Emit and expose events for important state changes. |

### Explicitly excluded from the MVP

- Rotating savings or early release of the entire pool to one member.
- Lending, borrowing, or credit scoring.
- DeFi yield strategies.
- Guaranteed fiat cash-out or bank payouts.
- A public social network, chat application, or complex DAO governance system.
- Claims of banking, deposit-insurance, or licensed savings-institution status.

> **Important:** CircleFund's MVP is a non-rotating savings cycle. Members do not receive the entire group pot early in a rotating order.

---

## 4. How CircleFund Works

A savings circle follows this lifecycle:

```mermaid
flowchart TD
    A[Organizer connects Stellar wallet] --> B[Create circle and define rules]
    B --> C[Invite members]
    C --> D[Members review and accept rules]
    D --> E[Circle becomes active]
    E --> F[Members contribute USDC]
    F --> G[Contract updates member ledger]
    G --> H{Shared expense needed?}
    H -- No --> K[Continue contribution cycle]
    H -- Yes --> I[Member submits expense proposal]
    I --> J[Members vote]
    J --> L{Quorum and approval reached?}
    L -- No --> M[Proposal rejected or expires]
    L -- Yes --> N[Authorized expense execution]
    N --> K
    M --> K
    K --> O[Cycle reaches end date]
    O --> P[Close cycle and calculate entitlements]
    P --> Q[Members claim payouts]
    Q --> R[Circle reaches completed state]
```

### Main user roles

| Role | Responsibility |
|---|---|
| Circle organizer | Creates the circle, configures its rules, and invites members. |
| Member / contributor | Accepts the rules, contributes funds, reviews activity, and votes on expenses. |
| Optional treasurer | Coordinates expense requests and may provide supporting descriptions or references. |
| Expense recipient | Receives funds after the relevant proposal satisfies the circle's approval rules. |

The contract, not the frontend, must enforce permissions and financial conditions.

---

## 5. Architecture

CircleFund is designed as a set of separately maintained components. This repository is responsible for the on-chain rules and accounting.

```mermaid
flowchart TB
    U[Members and Organizers]
    FE[CircleFund Frontend<br/>React + TypeScript]
    WALLET[Stellar-compatible Wallet]
    CONTRACT[Soroban CircleFund Contract]
    TOKEN[Configured USDC Token Contract]
    STELLAR[Stellar Network]
    INDEXER[Optional Backend / Event Indexer<br/>Node.js + TypeScript]
    DB[(Off-chain Database)]

    U --> FE
    FE <--> WALLET
    WALLET -->|Signed transactions| STELLAR
    STELLAR --> CONTRACT
    CONTRACT <--> TOKEN
    CONTRACT -->|Events and state changes| STELLAR
    STELLAR -->|Read / index events| INDEXER
    INDEXER --> DB
    FE -->|Read supplemental data| INDEXER
    FE -->|Read contract state| STELLAR
```

### Component responsibilities

**Soroban contract**

- Stores authoritative circle rules and on-chain financial state.
- Enforces membership, contribution, voting, expense, and payout conditions.
- Controls transfers from the circle's contract-held balance.
- Emits events for important state transitions.

**Frontend**

- Connects a supported Stellar wallet.
- Displays circle details, contribution schedules, ledger data, proposals, votes, and payout information.
- Requests wallet signatures for transactions.
- Shows transaction status and relevant explorer links.
- Must not independently determine authoritative balances or payout entitlements.

**Optional backend / indexer**

- May index contract events for faster queries.
- May store profiles, invitation metadata, and notification preferences.
- May deliver reminders and invitation links.
- Must not bypass contract authorization or become the source of truth for funds, contribution balances, or payout eligibility.

### On-chain source of truth

Contract state and confirmed Stellar transactions/events are authoritative for financial records. Pending or failed transactions must not be counted as completed contributions.

---

## 6. Smart Contract Responsibilities

The contract implementation may use a single circle contract or a factory-plus-circle-instance pattern. The final pattern should be documented once selected.

At a minimum, the on-chain logic is expected to cover the following operations:

| Operation | Purpose | Important checks |
|---|---|---|
| Initialize / create circle | Set up a circle and its rules. | Valid configuration, authorized organizer, valid asset and amounts. |
| Join circle | Add a member. | Circle state, member cap, eligibility, no duplicate membership. |
| Accept rules | Record explicit consent to the applicable rules. | Member authorization and correct rules/version. |
| Contribute | Transfer the configured token and credit the member ledger. | Member authorization, correct asset, amount and contribution period. |
| Propose expense | Create an expense request. | Eligible member, valid amount and recipient, proposal limits. |
| Vote | Record a member's decision. | Member authorization, open voting window, one vote per member. |
| Execute expense | Transfer funds for an approved proposal. | Approval, quorum, deadline, fixed recipient/amount, sufficient balance, not previously executed. |
| Close cycle | Stop or transition contributions and prepare payouts. | End condition and valid circle state. |
| Claim payout | Pay a member's entitlement. | Correct entitlement, sufficient funds, not previously claimed. |

### Contract invariants

The implementation and tests should protect at least these invariants:

1. Only authorized accounts can perform member-specific actions.
2. A wallet cannot join the same circle more than once.
3. Only confirmed token transfers are credited as contributions.
4. A member cannot cast more than one vote per proposal, unless the final rules explicitly permit vote changes.
5. A proposal cannot execute unless it satisfies the configured approval rules.
6. An executed proposal cannot execute again.
7. The recipient and amount executed must match the approved proposal.
8. A member cannot claim more than their entitlement.
9. A payout cannot be claimed twice.
10. Total approved expenses and payouts cannot exceed the funds available to the contract.
11. Token amounts use integer arithmetic and the token's supported precision; floating-point arithmetic must not be used.
12. Backend services cannot bypass contract authorization or alter financial rules.

> The function names above describe responsibilities, not a finalized ABI. The exact public interface, parameter types, return values, and error codes must be documented from the implemented contract before frontend integration.

---

## 7. Financial Accounting Model

Financial accounting must be deterministic, testable, and understandable to members before they contribute.

### Contribution accounting

Every confirmed contribution is attributed to the contributing member. The contract should maintain the member-level accounting record and the total circle pool.

Pending and failed transactions do not count as completed contributions.

### Approved shared expenses

Where an approved expense is treated as a common group cost, it reduces member balances proportionally to each member's net contribution balance immediately before the expense.

### Final payout formula

For the MVP:

\[
\text{Member Payout} =
\frac{\text{Member Net Balance}}
{\text{Total Member Net Balances}}
\times
\text{Remaining Distributable Pool}
\]

This means members should not expect to receive their full deposits if the group has approved and paid shared expenses.

### Precision and rounding

Token amounts must be represented using integer units. The contract must implement a deterministic rule for any residual amount caused by token precision (sometimes called rounding dust). The exact residual-allocation rule is a product/engineering decision that must be finalized and tested before deployment.

### Accounting test cases

At minimum, tests should cover:

- One member contributes once.
- Multiple members contribute different amounts.
- A contribution fails and is not credited.
- An approved expense reduces member balances according to the agreed rule.
- Payout shares sum to no more than the distributable pool.
- Rounding residuals are handled deterministically.
- A member cannot claim twice.
- Total withdrawals never exceed the contract's available token balance.

---

## 8. Technology Stack

| Layer | Technology |
|---|---|
| Smart-contract language | Rust |
| Smart-contract platform | Soroban |
| Blockchain network | Stellar |
| Contract asset for MVP | USDC on the selected Stellar Testnet configuration |
| Contract SDK | `soroban-sdk` (version to be pinned in `Cargo.toml`) |
| Build target | `wasm32v1-none` |
| CLI | Stellar CLI |
| Testing | Rust unit tests and Soroban test utilities |
| Frontend (separate repository) | React + TypeScript, as proposed in the PRD |
| Optional backend/indexer | Node.js + TypeScript |

The SDK version, CLI compatibility, and target network protocol must be checked together and pinned for reproducible builds. Do not copy a dependency version from an old tutorial without verifying compatibility.

---

## 9. Repository Structure

The exact structure will evolve as implementation progresses. A suggested starting layout is:

```text
circlefund-contracts/
├── contracts/
│   └── circlefund/
│       ├── Cargo.toml
│       ├── src/
│       │   ├── lib.rs
│       │   ├── contract.rs
│       │   ├── storage.rs
│       │   ├── types.rs
│       │   ├── errors.rs
│       │   └── test.rs
│       └── README.md
├── docs/
│   ├── architecture.md
│   ├── contract-interface.md
│   ├── accounting-model.md
│   └── deployment.md
├── scripts/
│   └── (deployment and helper scripts)
├── .gitignore
├── Cargo.toml
└── README.md
```

This is a proposed organization, not a claim that all these files already exist. Keep the actual repository tree and this documentation synchronized.

---

## 10. Prerequisites

Install the following tools before building the contracts:

- Rust toolchain (`rustc`, `cargo`, and `rustup`).
- `wasm32v1-none` Rust target.
- Stellar CLI.
- Git.
- A Stellar-compatible wallet for Testnet interaction.
- A Testnet account funded with test XLM for transaction fees.
- The verified USDC Testnet asset configuration selected by the project.

### Verify the local installation

```bash
rustc --version
cargo --version
rustup --version
rustup target list --installed
stellar --version
```

The Soroban WebAssembly target must appear in the installed targets list:

```text
wasm32v1-none
```

The exact version numbers may differ between contributors. Use the project's pinned dependencies and documented toolchain requirements when they are established.

---

## 11. Local Development Setup

### 11.1 Clone the repository

```bash
git clone <CIRCLEFUND_CONTRACTS_REPOSITORY_URL>
cd circlefund-contracts
```

Replace the placeholder with the actual Git repository URL.

### 11.2 Initialize the Soroban contract project

If the contract project has not yet been created, use the Stellar CLI:

```bash
stellar contract init circlefund
```

Follow the CLI prompts and inspect the generated files before making changes.

If the repository already contains the generated contract project, do not initialize a second nested project.

### 11.3 Inspect the project

```bash
find . -maxdepth 3 -type f | sort
```

Review the generated `Cargo.toml`, source files, and test setup.

### 11.4 Build the contract

From the directory containing the contract workspace or project:

```bash
stellar contract build
```

The command should produce a WebAssembly contract artifact. Use the actual artifact path printed by the CLI in later deployment commands.

---

## 12. Configuration and Environment

Do not hardcode environment-specific addresses into business logic.

The project must maintain a clearly documented configuration for:

| Configuration | Description | Status |
|---|---|---|
| Stellar network | Testnet for MVP development and demo. | Planned |
| USDC asset / token contract | Exact verified token identifier for the selected network. | **To be confirmed** |
| Contract ID | Deployed CircleFund contract identifier. | **Not yet deployed** |
| Admin / deployer identity | Account used for deployment or administrative setup, if applicable. | **To be documented** |
| Wallet support | Wallets supported by the frontend. | **To be confirmed** |

Use Stellar CLI identities and network aliases rather than placing secret keys in source files.

Example network inspection:

```bash
stellar network ls
stellar keys ls
```

Create or configure a Testnet identity using the Stellar CLI's supported key-management commands. Never commit secret seeds, private keys, wallet recovery phrases, or populated `.env` files.

### Environment file policy

If environment files are used:

- Commit an `.env.example` containing variable names and safe placeholders only.
- Add actual `.env` files to `.gitignore`.
- Never place private keys or secret seeds in frontend-exposed variables.
- Document which values are public identifiers and which are secrets.

---

## 13. Build and Test

### Build

```bash
stellar contract build
```

### Run Rust tests

From the relevant Cargo workspace or contract directory:

```bash
cargo test
```

Use the test commands and features defined by the actual generated project. If the workspace has multiple packages, run tests from the workspace root or target the relevant package explicitly.

### Recommended test categories

**Initialization**
- Valid configuration initializes successfully.
- Invalid amounts, dates, limits, or thresholds are rejected.
- Unauthorized initialization or reinitialization is rejected where applicable.

**Membership and consent**
- Eligible members can join.
- Duplicate membership is rejected.
- Member-cap restrictions are enforced.
- Rule acceptance is recorded for the correct member and rules version.

**Contributions**
- Correct token and amount are accepted.
- Wrong asset, wrong amount, unauthorized caller, and invalid period are rejected.
- Failed transfers do not increase contribution balances.
- Group and member totals remain consistent.

**Expense governance**
- Only eligible members can propose.
- Votes are authorized and counted once.
- Quorum and approval thresholds are enforced.
- Expired, rejected, or under-quorum proposals cannot execute.
- Changed recipient or amount cannot bypass the vote.

**Expense execution**
- Approved expense transfers the exact approved amount to the approved recipient.
- Over-limit and insufficient-balance expenses fail.
- Duplicate execution fails.

**Cycle close and payouts**
- The cycle cannot close prematurely.
- Payout calculations follow the published formula.
- Payout claims are limited to the caller's entitlement.
- Duplicate claims and over-withdrawals fail.
- The total distributed amount cannot exceed the distributable pool.

### Testing principle

Test both successful and adversarial paths. A frontend restriction is not a security control; the contract must reject invalid transactions independently.

---

## 14. Stellar Testnet Deployment

> Deployment instructions below are a workflow outline. The exact artifact path, constructor/initialization interface, asset identifier, and CLI arguments must be taken from the built project and current Stellar CLI help.

### 14.1 Confirm network configuration

```bash
stellar network ls
```

Confirm that the selected network is Stellar Testnet before deploying.

### 14.2 Confirm deployer identity

```bash
stellar keys ls
```

Use a dedicated Testnet identity. Do not use or expose a production wallet seed.

### 14.3 Build

```bash
stellar contract build
```

Record the generated WASM artifact path.

### 14.4 Deploy

Use the Stellar CLI deployment command supported by your installed version. Check its exact arguments first:

```bash
stellar contract deploy --help
```

After deployment, record:

- Network.
- Contract ID.
- WASM hash or artifact version, where available.
- Deployer identity (public address only).
- Deployment transaction hash.
- Deployment date.
- Relevant USDC token contract/asset identifier.

### 14.5 Verify deployment

Use Stellar CLI contract inspection and invocation help to verify the deployed contract and its exposed interface:

```bash
stellar contract --help
stellar contract invoke --help
```

Do not publish a contract ID or claim deployment success until the deployment has actually completed and been verified.

### Deployment record

Keep a record in `docs/deployment.md` or the project's deployment registry:

| Field | Value |
|---|---|
| Network | Stellar Testnet |
| Contract ID | `TO_BE_ADDED` |
| WASM hash | `TO_BE_ADDED` |
| USDC token contract / asset | `TO_BE_CONFIRMED` |
| Deployer public address | `TO_BE_ADDED` |
| Deployment transaction | `TO_BE_ADDED` |
| Deployment date | `TO_BE_ADDED` |

---

## 15. Contract Interaction

The frontend and scripts will interact with the deployed Soroban contract through Stellar-compatible transaction tooling.

The final interface must be documented in `docs/contract-interface.md` once implemented.

For every public method, document:

| Field | What to document |
|---|---|
| Method name | Exact exported contract function name. |
| Parameters | Exact names and Soroban/Rust types. |
| Authorization | Which account must authorize the invocation. |
| Return value | Exact return type and meaning. |
| Errors | Error codes and user-readable explanations. |
| State changes | Storage entries and balances affected. |
| Events | Events emitted and their payloads. |

### Example interaction lifecycle

```mermaid
sequenceDiagram
    participant Member
    participant UI as Frontend
    participant Wallet
    participant SC as Soroban Contract
    participant USDC as USDC Token

    Member->>UI: Select contribution
    UI->>Wallet: Request transaction signature
    Wallet->>Member: Display transaction for approval
    Member->>Wallet: Approve
    Wallet->>SC: Submit authorized invocation
    SC->>USDC: Transfer tokens
    USDC-->>SC: Transfer result
    SC->>SC: Update member accounting
    SC-->>UI: Transaction result / event
    UI-->>Member: Show confirmed contribution
```

The actual call sequence depends on the implemented token-transfer and authorization design. The diagram is conceptual, not a substitute for the final contract interface.

---

## 16. Frontend Integration

The frontend is maintained in a separate repository.

The smart-contract team should provide the frontend developer with:

1. Network name and passphrase.
2. Deployed contract ID for the relevant environment.
3. Verified USDC token contract/asset identifier.
4. Contract interface documentation.
5. Function parameter and return types.
6. Error codes and readable error meanings.
7. Event names and payload schemas.
8. Build/deployment instructions.
9. A known-good Testnet transaction flow.
10. Example test data and demo accounts, where appropriate.

### Integration boundaries

- The frontend requests wallet signatures; it must never request a user's secret seed.
- The frontend displays the exact network and asset being used.
- The frontend may show estimated values, but contract state determines authoritative balances and entitlements.
- Pending, successful, and failed transaction states must be distinguishable.
- A transaction is not a completed contribution merely because the user clicked a button.
- The frontend must not be able to alter approved proposal details after voting begins.
- Any generated client bindings should be regenerated when the contract interface changes.

### Separate repositories

```text
CircleFund
├── circlefund-contracts/   # Soroban contracts, tests, deployment docs
├── circlefund-frontend/    # React + TypeScript application
└── circlefund-backend/     # Optional indexer / notifications service
```

The backend repository is optional and should only be introduced if the team needs off-chain indexing, invitations, or notifications.

---

## 17. Events and Off-chain Indexing

The contract should emit events for important state transitions so that the frontend or an optional indexer can present a reliable activity history.

Expected event categories include:

- Circle created.
- Member joined.
- Member accepted rules.
- Contribution recorded.
- Expense proposed.
- Vote recorded.
- Expense approved or rejected.
- Expense executed.
- Cycle closed.
- Payout claimed.

The final event schema must be documented from the implementation. Include enough identifiers to associate an event with a circle, member, proposal, or payout without exposing unnecessary personal information.

An indexer may improve query performance, but it must reconcile indexed information with the chain. It must not become the authority for balances or payout calculations.

---

## 18. Security Considerations

CircleFund interacts with pooled user funds. Security is a core product requirement, not a later enhancement.

### Smart-contract security

- Enforce all authorization checks on-chain.
- Validate all amounts, addresses, states, deadlines, and thresholds.
- Prevent duplicate membership, voting, execution, and payout claims.
- Use safe integer arithmetic and explicit token precision.
- Restrict expense execution to the exact approved proposal.
- Ensure transfers cannot exceed available contract funds.
- Consider reentrancy and cross-contract interaction risks in the chosen design.
- Keep configuration changes restricted and transparent.
- Test edge cases, boundary conditions, and malicious call sequences.
- Review storage lifecycle and upgrade/admin powers before production.

### Wallet and key safety

- Never ask users to provide seed phrases or private keys.
- Never commit secrets to Git.
- Use dedicated Testnet accounts for demos and testing.
- Clearly identify the network before users sign transactions.

### User trust and privacy

- Keep member financial information private to authorized circle members.
- Do not publish private contribution details publicly.
- Explain network fees and the irreversibility of confirmed transactions.
- Explain that loss of wallet access may affect a member's ability to claim funds.
- Display the verified token identifier, not just the token ticker.

### Audit status

No independent security audit is claimed by this README. Before handling real funds, the contract requires thorough testing, independent security review, and appropriate legal and operational review.

---

## 19. Known Product Decisions and Open Questions

The PRD intentionally leaves several decisions for the team to confirm. These must be resolved before the corresponding functionality is considered production-ready.

| Decision | Why it matters | Status |
|---|---|---|
| Contribution cadence and demo cycle length | Determines due dates and contribution-period validation. | To confirm |
| Fixed member count vs. late joining | Defines membership cutoff and pool expectations. | To confirm |
| Missed contribution handling | Determines whether members can catch up, are paused, or remain payout-eligible. | To confirm |
| Member exit and refund policy | Defines how funds and entitlements are handled when someone leaves. | To confirm |
| Early cancellation | Defines who can cancel and how remaining funds are returned. | To confirm |
| Voting quorum and approval threshold | Must be identical in contract and UI. | Proposed defaults in PRD |
| Voting window | Determines proposal expiry. | Proposed 48 hours |
| Maximum expense size | Limits the amount a proposal can consume. | Proposed 20% of current pool |
| Expense allocation | Determines how shared expenses affect member net balances. | Proportional allocation described in PRD |
| Rounding residuals | Ensures deterministic final accounting. | To define |
| USDC Testnet configuration | Prevents interaction with an incorrect or counterfeit asset. | To verify |
| Wallet support | Determines the frontend signing and connection flow. | To confirm |

### Suggested governance defaults in the PRD

These are proposed hackathon defaults, not universal standards:

- Quorum: more than 50% of active members vote.
- Approval: at least two-thirds of votes cast approve.
- Voting window: 48 hours.
- Spend cap: maximum 20% of the current pool per proposal.
- Rule changes: locked once the cycle is active, except for explicitly permitted and approved changes.

The final values must be visible to members before they join and enforced by the contract.

---

## 20. MVP Acceptance Checklist

The MVP should not be considered demo-ready until the team can demonstrate the following end-to-end flow:

- [ ] Organizer connects a Stellar Testnet wallet.
- [ ] Organizer creates a circle with visible rules.
- [ ] At least two additional wallets join and explicitly accept the rules.
- [ ] Members make Testnet USDC contributions.
- [ ] Contract state records contributions against the correct members.
- [ ] Dashboard totals reconcile with contract state and confirmed events.
- [ ] A member proposes an expense with recipient, amount, and reason.
- [ ] Members vote on the proposal.
- [ ] Soroban enforces quorum and approval rules.
- [ ] An unapproved, expired, or over-limit expense cannot execute.
- [ ] An approved expense transfers only the authorized amount to the approved recipient.
- [ ] The cycle closes according to its configured rules.
- [ ] Payout entitlements follow the disclosed proportional formula.
- [ ] Members can claim their payout only once.
- [ ] Transaction references are visible and verifiable.
- [ ] README and supporting docs explain setup, testing, deployment, and demo steps.

---

## 21. Development Workflow

### Branching suggestion

Use feature branches and pull requests:

```text
main
 ├── feature/initial-contract
 ├── feature/circle-membership
 ├── feature/contributions
 ├── feature/expense-governance
 ├── feature/payouts
 └── docs/contract-documentation
```

### Suggested contribution workflow

1. Pull the latest `main`.
2. Create a focused feature branch.
3. Implement the contract change.
4. Add or update tests.
5. Run formatting, tests, and contract build.
6. Update interface documentation if public methods, events, or errors changed.
7. Open a pull request with a clear description and test evidence.
8. Review and merge only after checks pass.

### Useful commands

```bash
# Format Rust code
cargo fmt

# Check formatting without modifying files
cargo fmt -- --check

# Run tests
cargo test

# Build the Soroban contract
stellar contract build

# Inspect Stellar CLI commands
stellar --help
stellar contract --help
```

Add linting and CI checks as the repository matures.

---

## 22. Roadmap

### Phase 1 — Foundation
- [ ] Initialize the Soroban project.
- [ ] Pin compatible Rust/Soroban dependencies.
- [ ] Establish contract types, storage, and error definitions.
- [ ] Confirm the contract deployment pattern.
- [ ] Finalize unresolved MVP rules.

### Phase 2 — Core savings logic
- [ ] Circle initialization.
- [ ] Member joining and explicit consent.
- [ ] USDC contribution flow.
- [ ] Member-level accounting and group totals.

### Phase 3 — Governance and expenses
- [ ] Expense proposal creation.
- [ ] Member voting.
- [ ] Quorum and approval enforcement.
- [ ] Safe expense execution.

### Phase 4 — Cycle close and payouts
- [ ] Cycle closing conditions.
- [ ] Proportional payout calculation.
- [ ] Deterministic rounding treatment.
- [ ] Single-claim payout protection.

### Phase 5 — Integration and demo
- [ ] Publish contract interface documentation.
- [ ] Deploy to Stellar Testnet.
- [ ] Integrate the separate frontend repository.
- [ ] Reconcile UI data with on-chain state and events.
- [ ] Complete end-to-end acceptance tests.
- [ ] Prepare a repeatable demo flow.

---

## 23. Contributing

Contributions, reviews, and suggestions are welcome.

Before submitting a change:

- Keep contract behavior aligned with the agreed product rules.
- Add tests for new behavior and failure conditions.
- Document changes to public methods, events, errors, and storage.
- Avoid introducing MVP-excluded features without an explicit scope decision.
- Never commit private keys, seed phrases, or secrets.

For substantial changes, open an issue or discussion first so the team can agree on the intended behavior and interface.

---

## 24. Disclaimer

CircleFund is an experimental hackathon project. The MVP is intended for Stellar Testnet demonstrations using test assets.

This software is not a bank, deposit account, licensed savings institution, insured product, or investment service. It does not promise capital protection, guaranteed returns, or guaranteed liquidity. Confirmed blockchain transactions may be irreversible, and smart contracts can contain bugs or vulnerabilities.

Before any production use or acceptance of real funds, the team must obtain jurisdiction-specific legal advice and conduct appropriate technical, security, custody, consumer-protection, privacy, and operational reviews.

---

## 25. References

- [Stellar Documentation](https://developers.stellar.org/)
- [Soroban Documentation](https://developers.stellar.org/docs/build/smart-contracts/overview)
- [Soroban Rust SDK](https://docs.rs/soroban-sdk/latest/soroban_sdk/)
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli/stellar-cli)
- [Rust Documentation](https://www.rust-lang.org/learn)
- [Stellar Laboratory](https://laboratory.stellar.org/)
- [Stellar Expert Testnet Explorer](https://stellar.expert/explorer/testnet)

---

<p align="center">
  **CircleFund**  
  Save together. Decide together. Grow together.
</p>
