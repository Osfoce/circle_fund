# CircleFund Contract Gap-Closure & Implementation Plan

**Document status:** Working implementation plan — D-01 through D-08 decisions recorded; D-09 and D-10 remain open  
**Product reference:** CircleFund Product Requirements Document (PRD), Version 1.0  
**Contract reviewed:** `circlefund/contracts/circlefund/src/lib.rs`, `src/test.rs`, and the repository workspace manifest  
**Target network:** Stellar Testnet using the approved USDC asset configuration (verification remains a deployment gate)  
**Purpose:** Turn the contract review into an actionable implementation plan while separating confirmed requirements from product decisions that the PRD has not yet settled.

---

## 1. Executive summary

The current contract already implements the central CircleFund flow:

1. Initialize a circle.
2. Join and record member consent.
3. Accept contributions.
4. Propose and vote on expenses.
5. Execute approved expenses.
6. Close the cycle.
7. Allow members to claim proportional payouts.

The implementation is a useful foundation, but it is not yet a complete implementation of the PRD. The most important gaps concern contribution scheduling, missed contributions, membership lifecycle, activation conditions, complete read interfaces, and final-funds reconciliation.

**Important:** Approved product decisions are recorded in Section 3. D-09 and the remaining D-10 role permissions are deferred outside the MVP. Even for approved decisions, implementation and tests must be completed before production use; approval does not mean the contract already enforces the rule.

The recommended sequence is:

- **First:** settle the financial and governance decisions.
- **Second:** implement the contract state and interface changes.
- **Third:** strengthen tests and verify the complete flow.
- **Then:** prepare and perform Testnet deployment.

Deployment may proceed once MVP decisions are implemented and tested. D-09 and the remaining D-10 permissions are explicitly deferred outside the MVP.

---

## 2. Current implementation: what is already present

The reviewed contract contains the following capabilities:

| Capability | Current implementation | Assessment |
|---|---|---|
| Circle initialization | `initialize()` | Implemented |
| Member joining | `join()` | Implemented |
| Consent version recording | `consent_version` | Implemented |
| Maximum member count | `max_members` | Implemented |
| Token contributions | `contribute()` | Implemented with a configured SEP-41-compatible token |
| Per-member accounting | `Member.contributed`, `Member.net_balance` | Implemented |
| Duplicate period protection | `period_ids` | Implemented, but period validity is not fully checked |
| Expense proposals | `propose_expense()` | Implemented |
| Member voting | `vote()` | Implemented |
| Quorum and approval checks | `finalize_proposal()` | Implemented |
| Expense limit | `max_expense_bps` | Implemented |
| Approved expense transfer | `execute_expense()` | Implemented |
| Expense allocation | `allocate_expense()` | Implemented |
| Cycle closure | `close_cycle()` | Implemented |
| Payout claims | `claim_payout()` | Implemented |
| Duplicate claim prevention | `claimed` | Implemented |
| Events | Circle, membership, contribution, proposal, vote, expense, close and payout events | Implemented |
| Tests | Thirteen snapshot-backed test cases in `src/test.rs` | Local suite passes; Testnet lifecycle integration remains pending |

### 2.1 Important observations from the review

1. **Contribution periods are not fully validated.** The contract prevents reuse of a `period_id`, but it does not adequately prove that the submitted period is the currently valid period or that earlier periods were handled according to the schedule.
2. **The circle becomes active during initialization.** There is no distinct setup/ready stage that waits for required members or setup conditions.
3. **Member lifecycle is minimal.** The current status model only represents an active member; exit, suspension, default, refund and removal policies are not implemented.
4. **The contract accepts a configured token address; that does not prove it is genuine USDC.** The exact Testnet token contract must be verified independently and configured deliberately.
5. **The read interface is not yet sufficient for every dashboard and history view described in the PRD.**
6. **Pool accounting needs clearer read semantics after payout claims.** A lifetime/accounting pool total should not be presented as the current token balance held by the contract.
7. **The archive does not include a workspace-root `Cargo.toml`.** The included contract manifest inherits `soroban-sdk` from a workspace. Confirm that the root workspace manifest exists in the actual repository and include it in any source archive intended for a clean build.

---

## 3. Decision register — product rules to confirm

These decisions are surfaced separately because the PRD identifies them as unresolved or does not specify enough detail to implement them safely. Confirmed choices are recorded below. Suggested defaults remain recommendations only where a decision is still open.

### D-01. Contribution cadence and schedule

**Why a decision is needed:** The PRD requires a contribution amount and cadence, period deadlines, and upcoming/completed/late/missed contribution states. The current contract accepts a period identifier but does not fully validate it against a defined schedule.

**Status: Confirmed.**

- Cadence: monthly, based on calendar months.
- Contribution amount: the same fixed amount for every member in each period.
- Period begins: the 1st day of each calendar month.
- Period identifier: `YYYYMM` (for example, `202701`).
- Payment deadline: 23:59:59 UTC on the 5th of the month.
- Periods are UTC calendar months. The first contribution period is the first month whose deadline has not passed at the configured `start_at`; if `start_at` is on or after 00:00 UTC on the 6th, the first period is the next month.
- Early contributions: not allowed.
- Multiple missed periods cannot be settled in one transaction; each period is settled individually.

**Implementation consequence:** Store or deterministically derive period start/end/deadline timestamps. Validate the period ID, period window, amount, membership and duplicate status on-chain. Emit a contribution event containing the period ID and confirmed amount.

**Implemented boundary rule:** A circle starting after the monthly deadline begins with the next month's period. This avoids creating a contribution already due before the configured circle start.

### D-02. Missed-contribution handling

**Why a decision is needed:** The PRD says missed contributions must be visible but does not define whether missing a payment changes a member's rights or payout eligibility.

**Status: Confirmed.**

- A member has a five-calendar-day grace period after the payment deadline (the 6th through the 10th).
- If the contribution remains unpaid at the end of the 10th, voting rights are suspended from the 11th.
- Voting rights remain suspended until the member is fully caught up.
- Partial contributions are not allowed.
- A missed contribution does not remove or reduce payout entitlement.
- The organizer cannot waive a missed contribution.
- Catch-up is performed one period at a time; bulk settlement of multiple missed periods is not allowed.

**Implementation consequence:** Add period-level status and member-level delinquency information. Ensure any eligibility effect is checked by the contract, not only hidden or displayed by the frontend.

### D-03. Minimum membership and activation

**Why a decision is needed:** The PRD includes minimum and maximum member count as possible configuration and says a circle becomes active only after required setup conditions are met. The current implementation sets the circle active during initialization.

**Status: Confirmed.**

- Minimum membership: 3 members, including the organizer.
- Maximum membership: 20 members, including the organizer.
- The organizer is automatically included as a member.
- Activation requires the minimum member count, acceptance of the current rules by every admitted member, and an explicit organizer start action.
- No members may join after activation.
- The organizer must explicitly record acceptance of the current rules during initialization. Automatic membership does not imply consent.

**Implementation consequence:** Introduce a lifecycle such as `Setup`/`Pending`, `Active`, `Closing`, `Closed`, and (if approved) `Cancelled`. Add an authorized start/activation function with checks for the selected conditions.

### D-04. Member exit, cancellation and refunds

**Why a decision is needed:** The PRD explicitly lists member exit, cancellation and refund policy as decisions to confirm. The current contract has no complete lifecycle for these cases.

**Status: Confirmed.**

**Member exit and removal**
- Voluntary exit after activation is not allowed.
- Involuntary removal is allowed only through a member-approved process.
- The member facing removal is excluded from the removal vote.
- Removal requires approval from at least two-thirds of the other eligible active members. For `N` eligible voters, the required affirmative votes are `ceil(2N/3)`.
- MVP removal and cancellation votes use the 48-hour window from D-05. A removal proposal locks contributions and new expense proposals while open; it expires as rejected if the threshold is not reached. This prevents an unresolved lifecycle proposal from freezing the circle indefinitely.
- Removal ends the person's membership and participation rights, but does not forfeit their accrued financial entitlement.

**Circle cancellation**
- Any active member may initiate a cancellation request; multiple-member sponsorship is not required.
- The request must include a non-empty reason. All admitted, non-removed members may vote on cancellation, including members whose regular voting rights are suspended for missed contributions.
- The request must include a reason.
- All admitted members are eligible to vote on the request.
- Cancellation approval requires strictly more than 50% of all admitted members: `floor(N/2) + 1` affirmative votes for `N` admitted members.
- An active circle cannot be cancelled after contributions have begun.

**Refunds and distribution**
- A removed member retains entitlement to their net balance, subject to the same refund accounting rules as other permitted exits/cancellations.
- Refund entitlement is based on each member's net balance after allocating their share of approved shared expenses.
- Approved and executed shared expenses are non-refundable.
- A removed member's refund is processed after the current cycle closes, not immediately upon removal.
- If available funds are insufficient to cover all refund entitlements, available funds are distributed proportionally to each member's net-balance entitlement.
- Proportional shortfall rounding uses member join order, one base unit per positive entitlement until the held distributable amount reconciles.
- Removal alone cannot confiscate or forfeit a member's financial entitlement.

**Implementation consequence:** Add explicit status transitions and refund accounting only after this policy is approved. These functions require dedicated authorization, solvency and double-claim tests.

### D-05. Expense governance parameters

**Why a decision is needed:** The contract supports configurable governance values. The PRD proposes defaults, but describes them as recommendations rather than final decisions.

**Status: Confirmed.**

| Parameter | Approved value |
|---|---|
| Quorum | More than 50% of active members |
| Approval threshold | At least 2/3 of votes cast |
| Voting window | 48 hours |
| Maximum spend per proposal | 20% of the current pool |
| Can proposer vote? | Yes |
| Can a vote be changed? | No; one immutable vote per eligible member |
| Tie | Rejected |
| Quorum not reached | Rejected |
| Who can execute an approved expense? | Any active member |

The contract must enforce that the caller executing an approved expense is a registered active member. The current implementation permits any caller to invoke `execute_expense`; this is an authorization gap that must be fixed and tested.

**Implementation consequence:** Validate governance parameters at initialization, store them as immutable or tightly controlled circle rules, and use the same values in contract checks and frontend display.

### D-06. Exact Stellar Testnet USDC asset

**Why a decision is needed:** A token interface check does not prove that a token is genuine USDC. The PRD requires the exact token contract/asset identifier.

**Status: Approved configuration; Testnet RPC verification completed.**

- Network: Stellar Testnet.
- Asset code: `USDC`.
- Issuer account (G-address): `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`.
- Stellar Asset Contract (SAC, C-address): `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`.
- Decimals: `7`.
- The issuer G-address identifies the issuing Stellar account; the SAC C-address is the Soroban token contract the application interacts with.
- The product owner approved this Testnet asset configuration on 2026-12-28.
- Stellar Testnet `decimals` invocation returned `7` on 2026-12-28.
- Reference used during review: [Stellar Developer Documentation — Supported Assets](https://developers.stellar.org/docs/build/agentic-payments/x402).

**Implementation consequence:** The release contract enforces this approved SAC address. Verify the address and decimals again before future deployments; unit tests use a local token contract.

### D-07. Expense categories and evidence

**Why a decision is needed:** The PRD mentions expense categories and supporting descriptions or references, but does not define the permitted categories or whether evidence is mandatory.

**Status: Confirmed.**

- Expense categories are required for MVP. The allowed categories are:
  1. Food and groceries
  2. Utilities
  3. Healthcare
  4. Transportation
  5. Rent and accommodation
  6. Emergency
  7. Maintenance
  8. Other
- A supporting URL/reference is optional.
- Once voting starts, material proposal details (recipient, amount, or expense category) cannot be edited.
- If a material detail must change after voting starts, the proposer must create a new proposal and restart voting.
- A non-empty expense description and fixed recipient/amount must be present before voting begins.

**Implementation consequence:** Store a compact category identifier and optional evidence reference. Enforce proposal immutability after voting starts and require a new proposal for material changes.

### D-08. Rounding residuals and unclaimed payouts

**Why a decision is needed:** The contract assigns rounding remainder deterministically in join order, but the PRD requires a documented residual-funds rule and a defined terminal state.

**Status: Confirmed.**

- Rounding remainders are allocated deterministically in member join order, provided tests prove that the sum of member entitlements reconciles exactly to the distributable pool.
- Unclaimed member payouts remain claimable indefinitely. They do not expire or become forfeited.
- Unclaimed payouts remain reserved for the entitled members and cannot be withdrawn by the organizer.
- True residual funds may be withdrawn by the organizer; they are not redistributed among members.
- A withdrawable residual is only an amount verified to be surplus after all member entitlements and outstanding claims have been accounted for. The organizer must never withdraw funds backing an unclaimed member payout.
- The contract must track and expose total distributable, total claimed, outstanding claims, residual amount and actual token balance separately.
- A permissionless `refresh_storage_ttl()` call renews member and entitlement entries. Indefinite availability of unclaimed payouts requires a keeper or active client to call it before the entries approach expiry; the contract cannot wake itself to renew storage.

**Implementation consequence:** Add explicit accounting and authorization checks for organizer residual withdrawal. Test that withdrawal is limited to verified residual funds and that outstanding/unclaimed claims remain fully backed and claimable indefinitely.

### D-09. Circle goal and target amount

**Why a decision is needed:** The PRD's goals and circle configuration include a goal and target amount, but the current configuration does not clearly store both.

**DECISION REQUIRED**

- Is a target amount mandatory? [ ] Yes [ ] No
- Can a circle accept contributions after reaching its target? [ ] Yes [ ] No
- Does reaching the target automatically close contributions? [ ] Yes [ ] No

**Suggested MVP default:** Store a target amount as descriptive/progress information, but do not automatically stop contributions unless that behaviour is explicitly selected and tested. The end date and contribution schedule should remain the authoritative cycle controls.

### D-10. Organizer and treasurer permissions

**Why a decision is needed:** The PRD identifies an organizer and an optional treasurer role, but the current role and permission model is limited.

**DECISION REQUIRED**

- Is a separate treasurer role required for MVP? [ ] Yes [ ] No
- If yes, who appoints the treasurer? ____________________
- Can the organizer transfer their role? [ ] Yes [ ] No
- Which actions require organizer authorization? ____________________
- Which actions can any active member perform? ____________________

**Suggested MVP default:** Keep the organizer role minimal. Do not give the organizer unilateral access to pooled funds. Any role that can propose or execute an expense must still be constrained by the contract's approval and amount checks.

---

## 4. Phase 1 — Complete the financial rules

**Gate: do before implementation of affected financial logic and before deployment.**

The following checklist is the work plan. Items dependent on product choices must remain blocked until the decision register is completed.

- [x] Add contribution cadence and schedule validation — monthly calendar periods; `YYYYMM`; due by the 5th; no early or bulk catch-up payments.
- [x] Define missed-contribution handling — five-day grace period; voting suspension from the 11th until fully caught up; no partial payments or organizer waiver; payout entitlement unaffected.
- [x] Define minimum membership and activation rules — 3–20 members; organizer included; all consent; explicit organizer start; no joining after activation.
- [x] Define member exit, cancellation and refund policies — any active member may request cancellation with reasons; cancellation requires the approved member vote; removed members retain net-balance entitlement and are paid after cycle closure.
- [x] Confirm the final expense governance parameters and active-member execution authorization.
- [x] Approve the Stellar Testnet USDC asset configuration (deployment verification remains required).
- [x] Confirm expense categories, optional evidence and proposal immutability after voting starts.
- [x] Confirm rounding, indefinite unclaimed claims and organizer withdrawal of verified residual funds.
- [ ] Confirm target amount behaviour (D-09).
- [ ] Confirm organizer/treasurer permissions beyond the expense-execution rule (D-10).

### 4.1 Proposed contract changes

Subject to the decisions above:

- Extend `CircleConfig` with cadence, minimum membership, target amount and any approved policy fields.
- Define a deterministic representation for contribution periods.
- Add a setup/activation lifecycle rather than setting every circle active immediately.
- Define member states only for the approved lifecycle (for example: active, late, suspended, exited).
- Add cancellation/refund state only if the MVP policy permits it.
- Lock financial configuration after activation, except for explicitly approved changes.
- Ensure all time-based actions are checked using ledger timestamps supplied by Soroban.

### 4.2 Phase 1 acceptance criteria

- The same configuration shown to members is the configuration enforced by the contract.
- A contribution cannot be recorded for an invalid period.
- A member cannot bypass the missed-payment policy by selecting an arbitrary period ID.
- A circle cannot activate unless all selected activation conditions are satisfied.
- Exit, cancellation and refund behaviour is deterministic and cannot overdraw the contract.
- Governance thresholds and spend limits are validated and enforced.
- The configured asset is the verified Testnet USDC contract.

---

## 5. Phase 2 — Complete the contract interface

**Gate: complete before frontend integration is considered stable.**

- [x] Add approved organizer-consent configuration; D-09 target fields are deferred outside the MVP.
- [x] Add member and proposal list accessors.
- [x] Add contribution-history accessors.
- [x] Add payout-entitlement and remaining-funds accessors.
- [x] Clarify pool accounting after payout claims.
- [x] Document residual-funds handling, including organizer withdrawal restricted to verified surplus not backing outstanding claims.

### 5.1 Suggested read interface

Names are illustrative; adapt them to the existing public API and Soroban storage design.

| Suggested accessor | Purpose |
|---|---|
| `get_config()` | Return the full circle configuration |
| `get_status()` | Return lifecycle status |
| `get_member_count()` | Return current admitted member count |
| `get_member(address)` | Return a member's status, consent and accounting totals |
| `get_member_at(index)` | Return a member address for paginated member listing |
| `get_contribution(member, period_id)` | Return the contribution record for a member and period |
| `get_member_contribution_summary(member)` | Return the paid total and number of recorded periods; overdue/outstanding schedule totals require D-01/D-02 |
| `get_proposal(proposal_id)` | Return proposal details and resolution state |
| `get_proposal_at(index)` | Return proposal ID for paginated proposal listing |
| `get_vote(proposal_id, voter)` | Return the voter's recorded choice |
| `get_payout_entitlement(member)` | Return the member's final entitlement after close |
| `get_claim_status(member)` | Return claimed amount/status |
| `get_accounting_summary()` | Return held, contributed, spent, distributable, claimed, outstanding and residual totals |

### 5.2 Accounting terminology

Avoid using one ambiguous `total_pool` value for every financial display. Distinguish at least:

- **Total contributed:** Sum of confirmed member deposits over the cycle.
- **Total expenses executed:** Sum of approved expense transfers.
- **Net member balances:** Member-level balances after allocated shared expenses.
- **Distributable pool:** Amount available for final member payouts after expenses and any approved adjustments.
- **Total claimed:** Amount already paid to members.
- **Outstanding claims:** Amount allocated but not yet claimed.
- **Contract token balance:** Actual token balance held by the contract.
- **Residual amount:** Any amount not allocated to a member claim under the documented rounding policy.

The frontend should not infer the contract's current token balance from historical contributions alone.

### 5.3 Events

Retain existing events and add events only where they support a real state transition, for example:

- `CircleActivated`
- `ContributionPeriodOpened` (if periods are explicitly opened)
- `ContributionMarkedOverdue` (if overdue state is stored on-chain)
- `MemberExited` or `MemberSuspended` (only if those policies are approved)
- `CircleCancelled` and `RefundClaimed` (only if cancellation/refunds are approved)
- `ResidualFundsRecorded`
- `ResidualFundsWithdrawn` (only when a verified residual withdrawal is completed)

Events should include stable identifiers and enough information for an indexer to reconstruct the activity timeline without treating the indexer as the financial source of truth.

### 5.4 Phase 2 acceptance criteria

- The frontend can retrieve all information required for circle, member, contribution, proposal, vote and payout views.
- Member and proposal listing supports bounded/paginated access rather than requiring unbounded storage iteration.
- The accounting summary clearly separates historical totals from the current contract token balance.
- Every important financial state transition emits an event.
- Read functions do not expose private off-chain profile data.

---

## 6. Phase 3 — Strengthen testing

**Gate: complete before Testnet deployment.**

- [ ] Add tests for the missing financial rules.
- [ ] Add edge-case and authorization tests.
- [ ] Test actual token integration on Stellar Testnet.
- [ ] Verify the complete contribution-to-payout lifecycle.
- [ ] Confirm the workspace builds from a clean checkout.

### 6.1 Required test matrix

| Area | Test cases |
|---|---|
| Configuration | Invalid cadence, zero amounts, invalid dates, invalid thresholds, invalid member bounds |
| Activation | Too few members, missing consent, unauthorized start, valid activation |
| Membership | Duplicate join, join after cutoff, full circle, exit/suspension rules |
| Contributions | Valid period, invalid period, duplicate period, early payment, late payment, missed period, catch-up, wrong amount |
| Token transfers | Transfer failure leaves ledger unchanged; wrong token rejected |
| Governance | Unauthorized proposal, duplicate vote, vote after deadline, no quorum, tie, threshold boundary |
| Proposal integrity | Recipient/amount cannot change after voting starts without re-approval |
| Expense execution | Rejected/expired proposal cannot execute; over-limit proposal cannot execute; insufficient funds cannot execute |
| Accounting | Multiple expenses, proportional allocation, integer rounding, zero balance, total reconciliation |
| Payouts | Correct entitlement, duplicate claim blocked, unauthorized claim blocked, partial/failed transfer does not corrupt state |
| Residuals | Join-order rounding reconciles; unclaimed claims remain claimable indefinitely; organizer can withdraw only verified residual surplus and cannot touch outstanding claims |
| Lifecycle | Close too early rejected, close with unresolved proposal rejected, repeat close rejected |
| Storage | TTL renewal for persistent state and behaviour near storage expiry |
| Scale | Maximum configured members and worst-case proposal/member loops remain within resource limits |
| Clean build | Clone/extract repository and build/test without relying on local untracked files |

### 6.2 Test invariants

The following invariants should hold across every relevant test:

1. The contract never transfers more tokens than it holds.
2. A contribution is recorded only after a successful token transfer.
3. A member cannot contribute twice for the same period.
4. A member cannot vote more than once per proposal unless the approved policy explicitly permits vote changes.
5. An expense cannot execute unless its proposal is approved and executable.
6. A proposal's recipient and amount cannot silently change after voting.
7. Payout claims cannot be duplicated.
8. The sum of member entitlements cannot exceed the distributable pool.
9. Total paid claims cannot exceed total entitlements.
10. Historical contribution totals, expense totals, member net balances and payout totals reconcile under the chosen accounting model.
11. A failed token transfer must not leave accounting state partially updated.
12. Only authorized actors can perform privileged lifecycle actions.

### 6.3 Testnet integration

Before deployment, prepare an integration test using the exact verified Testnet USDC contract:

- Confirm the token contract address and decimals.
- Fund separate test wallets.
- Initialize a circle using the verified token.
- Join with multiple wallets and record consent.
- Complete valid contribution periods.
- Propose, vote on and execute an approved expense.
- Attempt invalid and unauthorized actions.
- Close the cycle and claim payouts.
- Compare contract state, token balances, events and explorer transactions.
- Record the contract ID, WASM hash, source revision and test results.

Testnet testing is not a substitute for an independent security audit before production use.

### 6.4 Current Phase 3 progress

Local contract tests currently cover configuration and membership validation, authorization, monthly periods and grace-period suspension, sequential catch-up, governance thresholds and deadlines, active-member expense execution, proposal category/evidence storage, removal/cancellation votes, shortfall reconciliation, residual withdrawal, the complete contribution-to-payout flow, read API and accounting, and failed-transfer rollback. The current result is **13 passed, 0 failed** from `cargo test --workspace` in `circlefund/`.

The approved asset address and 7 decimals were verified against the Stellar Testnet reference and a Testnet RPC call. The contract WASM has been uploaded and deployed as an uninitialized Testnet instance. Initialization and a multi-wallet Testnet flow remain pending because the circle's name, purpose, contribution amount, cycle dates and consent version have not been provided. D-09 and D-10 remain deferred outside the MVP. A successful local test run does not satisfy the Testnet integration gate.

---

## 7. Suggested implementation order in the repository

Keep the implementation changes small and testable. Do not combine every change into one large rewrite.

| Step | Area | Work |
|---|---|---|
| 1 | Product decisions | Complete Section 3 and record approved values |
| 2 | Types/configuration | Update `CircleConfig`, lifecycle enums and policy types |
| 3 | Initialization | Validate configuration and create the setup state |
| 4 | Membership | Implement minimum membership, consent and activation checks |
| 5 | Contribution schedule | Add period calculation/validation and missed-payment handling |
| 6 | Governance | Apply confirmed voting and expense policies |
| 7 | Accounting | Reconcile member net balances, expenses and payout entitlements |
| 8 | Payout lifecycle | Track claims, outstanding amounts and residuals |
| 9 | Read API/events | Add bounded accessors and complete event coverage |
| 10 | Tests | Add unit, invariant, authorization and integration tests |
| 11 | Documentation | Update README, configuration examples and frontend ABI/interface notes |
| 12 | Deployment preparation | Build reproducibly and prepare Testnet deployment configuration |

### 7.1 Suggested source organization

The current project can remain small, but as the contract grows consider separating concerns:

```text
circlefund/
├── Cargo.toml
├── src/
│   ├── lib.rs              # Contract entry points and orchestration
│   ├── types.rs            # Config, member, proposal and lifecycle types
│   ├── storage.rs          # Storage keys and read/write helpers
│   ├── membership.rs       # Join, consent, activation and approved exit rules
│   ├── contributions.rs    # Period validation and contribution accounting
│   ├── governance.rs       # Proposal, voting and finalization
│   ├── expenses.rs         # Approved expense execution and allocation
│   ├── payouts.rs          # Closing, entitlement and claim accounting
│   ├── events.rs           # Event definitions and publication helpers
│   └── test.rs             # Or split tests into a tests/ module
└── test_snapshots/
```

This is a suggested organization, not a requirement to split files immediately. Preserve the existing contract API where possible or document breaking interface changes for the frontend developer.

---

## 8. Definition of ready for Testnet deployment

Do not consider the contract ready for deployment until all of the following are true:

- [ ] All **DECISION REQUIRED** items affecting MVP behaviour have approved answers or are explicitly excluded from MVP.
- [ ] Contract logic matches the approved decisions.
- [ ] All tests pass locally.
- [ ] Clean checkout builds and tests successfully.
- [ ] The exact Testnet USDC token contract is verified.
- [ ] Testnet integration tests pass.
- [ ] Accounting invariants reconcile across contributions, expenses and payouts.
- [ ] Authorization and failure-path tests pass.
- [ ] Storage TTL strategy is reviewed.
- [ ] Contract configuration and deployment values are documented.
- [ ] Frontend integration interface and event schema are documented.
- [ ] The team understands that Testnet tokens are test assets and that deployment is not a production security audit.

---

## 9. Decisions and implementation tracking

### Implementation progress

| Milestone | Status | Notes |
|---|---|---|
| Phase 1 — Financial rules | D-01–D-08 implemented for MVP | UTC monthly schedule, grace-period voting suspension, setup/activation, removal/cancellation, approved expense governance/categories, exact Testnet asset enforcement, proportional payout shortfall and residual withdrawal are implemented. D-09 and broader D-10 permissions are deferred outside the MVP. |
| Phase 2 — Contract interface | Implemented for MVP state | Added bounded lists, contribution and voting eligibility reads, lifecycle proposal reads, payout/accounting reads, TTL refresh, and the approved event schema. |
| Phase 3 — Local testing | 13 passed, 0 failed | `cargo test --workspace` passes. Testnet asset decimals returned 7. Full initialized multi-wallet Testnet integration remains pending. |
| Testnet deployment | Deployed, not initialized | Contract ID `CCEDL7QXFYQ4DOGAI2AIGNZA3GR2Y7RRJMDJKPPRHWIWBRTQH4GLRMLC`; WASM hash `46366b6c9a74cb88f78d6152bc9dceef712d8e8a76dc02352f4bdaff0258deee`. |

The Phase 2 accounting summary reports historical contributions and expenses, the remaining distributable pool, claims paid, outstanding claims, the live token balance, and the difference between the live balance and outstanding claims. List reads support bounded pages of up to 20 entries, as well as individual index lookups. Contribution-period reads report the configured amount only when that opaque period ID was recorded; they do not infer due dates or missed payments.

Use this table to record final choices. D-09 and D-10 remain deferred outside the MVP.

| ID | Decision | Status | Approved value / notes |
|---|---|---|---|
| D-01 | Contribution cadence and schedule | Confirmed | Monthly; period starts on 1st; `YYYYMM`; fixed amount; due by end of 5th; no early payment or multi-period catch-up. |
| D-02 | Missed-contribution handling | Confirmed | Grace period 6th–10th; voting suspended from 11th until fully caught up; no partial payment or organizer waiver; payout entitlement unaffected. |
| D-03 | Minimum membership and activation | Confirmed | 3–20 members including organizer; all accept current rules; organizer explicitly starts; organizer consent recorded during initialization; no joining after activation. |
| D-04 | Member exit, cancellation and refunds | Confirmed | No voluntary exit after activation; removal at `ceil(2N/3)` of other eligible active members; cancellation approval `floor(N/2)+1` of all admitted members; no cancellation after contributions begin; net-balance refunds after cycle close; executed shared expenses non-refundable; shortfall distributed proportionally. |
| D-05 | Expense governance parameters | Confirmed | Quorum >50% active members; approval ≥2/3 votes cast; 48-hour window; 20% current-pool cap; proposer may vote; immutable vote; tie/no quorum rejected; any active member may execute. |
| D-06 | Exact Testnet USDC asset | Approved configuration | USDC Testnet; issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`; SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`; 7 decimals. Verify before deployment. |
| D-07 | Expense categories and evidence | Confirmed | Eight approved categories; evidence URL/reference optional; recipient, amount and category immutable after voting starts; material changes require a new proposal and vote. |
| D-08 | Rounding residuals and unclaimed payouts | Confirmed | Join-order remainder allocation; unclaimed payouts claimable indefinitely and reserved; organizer may withdraw only verified residual surplus not backing outstanding claims; no redistribution. |
| D-09 | Goal and target amount behaviour | Deferred outside MVP | No on-chain target amount or target-triggered contribution behavior. |
| D-10 | Organizer and treasurer permissions | Deferred outside MVP | No separate treasurer or organizer-transfer role. MVP exceptions: organizer starts circle and withdraws verified residual; expense execution requires an active member. |

### Change-control rule

When a decision is approved:

1. Record the exact rule in this document.
2. Update the relevant contract types and functions.
3. Add tests for both permitted and rejected behaviour.
4. Update the frontend integration notes.
5. Update the README and demo instructions.

Do not let the frontend silently invent a rule that the contract does not enforce.

---

## 10. Final recommendation

The existing CircleFund contract already contains the central contribution, governance, expense and payout mechanisms. The next task is not deployment; it is completing the financial rules that determine how those mechanisms behave in real situations.

The MVP decisions D-01 through D-08 are implemented and the contract has been deployed to Testnet. The next deployment step is to initialize the instance after the product owner supplies the circle-specific values: name, purpose, contribution amount, start/end timestamps, organizer consent version, and initial member wallets. D-09 and non-MVP D-10 permissions can be addressed later.

The deployed instance is not initialized and has not completed the multi-wallet Testnet integration flow.
