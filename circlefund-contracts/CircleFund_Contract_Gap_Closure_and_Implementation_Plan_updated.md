# CircleFund Contract Gap-Closure & Implementation Plan

**Document status:** Working implementation plan — decisions required before implementation  
**Product reference:** CircleFund Product Requirements Document (PRD), Version 1.0  
**Contract reviewed:** `circlefund.zip` (`circlefund/src/lib.rs`, `circlefund/src/test.rs`, `circlefund/Cargo.toml`)  
**Target network:** Stellar Testnet using the verified USDC token contract  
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

**Important:** This document does not assume decisions that the PRD leaves open. Items marked **DECISION REQUIRED** must be answered before the related contract behaviour is implemented. Suggested defaults are recommendations for discussion, not approved product rules.

The recommended sequence is:

- **First:** settle the financial and governance decisions.
- **Second:** implement the contract state and interface changes.
- **Third:** strengthen tests and verify the complete flow.
- **Then:** prepare and perform Testnet deployment.

Deployment is intentionally outside the implementation checklist until the unresolved decisions are settled.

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
| Tests | Seven snapshot-backed test cases in `src/test.rs` | Existing coverage; additional cases required |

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

These decisions are surfaced separately because the PRD identifies them as unresolved or does not specify enough detail to implement them safely.

Do not treat the suggested defaults below as final until the product owner confirms them.

### D-01. Contribution cadence and schedule

**Status: CONFIRMED**

**Approved decisions**

- Contribution cadence: **Monthly**.
- Contribution amount: **Fixed and equal for every member in a circle**.
- Period validity: A contribution period becomes valid **at the beginning of that period**.
- Early contributions: **Not allowed**.
- Multiple missed periods in one transaction: **Not allowed for the MVP**. Members must settle periods individually.

**Implementation consequence:** Define deterministic monthly periods and their payment deadlines. Validate that a payment is for a valid current period, reject early payments, reject arbitrary or out-of-range period IDs, and prevent one transaction from settling multiple periods. Record each contribution against its specific period.

---

### D-02. Missed-contribution handling

**Status: CONFIRMED**

**Approved decisions**

- A member who misses the payment deadline receives a **five-day grace period**.
- Voting rights are suspended **only after the five-day grace period expires** without full payment.
- Partial contributions: **Not allowed**; the full period amount must be paid.
- Voting rights: **Affected** by an overdue contribution; suspended until the outstanding contribution is fully paid.
- Payout entitlement: **Not affected** by a missed contribution.
- Organizer waiver: **Not allowed**.

**Operational sequence:** The monthly contribution period begins; the member's payment deadline applies; the member then has five additional days to pay. If the full amount remains unpaid at the end of the grace period, the member loses voting eligibility until caught up. A member must settle missed periods individually; bulk catch-up in one transaction is not supported in the MVP.

**Implementation consequence:** Store or deterministically derive period-level payment status and delinquency. Enforce voting eligibility on-chain. Do not reduce or confiscate an existing member balance because of a missed contribution.

---

### D-03. Minimum membership and activation

**Status: CONFIRMED**

**Approved decisions**

- Minimum membership: **3 members**, including the organizer.
- Maximum membership: **20 members**, including the organizer.
- Organizer membership: **Yes**; the organizer automatically counts as a member.
- Activation requires all of the following:
  1. The minimum member count has been reached.
  2. All admitted members have accepted the circle rules.
  3. The organizer explicitly starts the circle.
- Joining after activation: **Not allowed**.

**Implementation consequence:** Introduce a setup/pending lifecycle and an authorized activation function. The contract must verify the member count, each admitted member's consent to the current rules, and organizer authorization before activation. Lock membership once the circle is active.

---

### D-04. Member exit, cancellation and refunds

**Status: CONFIRMED, with implementation details to specify**

**Approved decisions**

**Member exit**
- Voluntary exit after activation: **Not allowed**.
- If a member exit/refund is permitted under an applicable approved process, the refund is made **after cycle closure**.
- Involuntary removal: **Allowed through a member-approved process**.
- The proposed removal threshold was accepted: **at least two-thirds approval by the other eligible members**. The contract specification must define the exact denominator and integer-rounding rule before implementation.

**Circle cancellation**
- A defined member threshold may request cancellation.
- Cancellation approval threshold: **more than 50%**.
- Cancellation of an active circle after contributions have started: **Not allowed**.
- The precise denominator for the cancellation threshold (all members, active members, or eligible voting members) remains to be specified before implementation.

**Refunds**
- Initial answer to whether refunds should be proportional to net balances: No. The later clarification establishes the actual entitlement formula: **each member's refund entitlement is based on their net balance after allocation of approved shared expenses**.
- Already-executed and approved shared expenses are **non-refundable**.
- If available funds are insufficient to cover all refund entitlements, distribute the available amount **proportionally to each member's net-balance entitlement**.
- Refunds are processed after cycle closure.

**Implementation consequence:** Keep voluntary exit disabled after activation. Implement removal and any refund/cancellation paths only with the approved member authorization, deterministic entitlement calculation, solvency checks, and protection against duplicate claims. Do not refund already-executed shared expenses or allow refunds to exceed available funds.

---

### D-05. Expense governance parameters

**Status: CONFIRMED**

**Approved decisions**

| Parameter | Approved value |
|---|---|
| Quorum | More than 50% of active members |
| Approval threshold | At least two-thirds of votes cast |
| Voting window | 48 hours |
| Maximum spend per proposal | 20% of the current pool |
| Can proposer vote? | Yes |
| Can a vote be changed before deadline? | No; one immutable vote per eligible member |
| Tie | Proposal is rejected |
| Quorum not reached | Proposal is rejected |
| Who can execute an approved proposal? | Any active member |
| Expense categories | Required; use the approved list below |

**Approved MVP expense categories**
1. Food and groceries
2. Utilities
3. Healthcare
4. Transportation
5. Rent and accommodation
6. Emergency
7. Maintenance
8. Other

**Implementation consequence:** Enforce the quorum, approval threshold, voting window, spend cap, voter eligibility and immutable-vote rules on-chain. A proposal must be finalized as approved before any active member can execute it. The contract and frontend must use the same category identifiers and labels.

---

### D-06. Exact Stellar Testnet USDC asset

**Why a decision is needed:** A token interface check does not prove that a token is genuine USDC. The PRD requires the exact token contract/asset identifier.

**DECISION REQUIRED**

- Verified USDC Testnet contract address: ____________________
- Source used to verify the address: ____________________
- Expected token decimals: ____________________
- Network: Stellar Testnet
- Wallet(s) intended for the demo: ____________________

**Suggested default:** Use only the official USDC Testnet token contract confirmed from an authoritative Stellar/Circle source at implementation time. Store the exact contract address in deployment configuration and tests. Never identify the asset by ticker or name alone.

**Implementation consequence:** Add a deployment/configuration checklist and integration test against the exact token contract. Do not hardcode an unverified address into source code.

### D-07. Expense categories and evidence

**Why a decision is needed:** The PRD mentions expense categories and supporting descriptions or references, but does not define the permitted categories or whether evidence is mandatory.

**DECISION REQUIRED**

- Are expense categories required for MVP? [ ] Yes [ ] No
- If yes, allowed categories: ____________________
- Is a supporting URL/reference required? [ ] Always [ ] Optional [ ] Never
- Can a proposal be edited after voting starts? [ ] No [ ] Yes, with a new vote

**Suggested MVP default:** Require a non-empty description and fixed recipient/amount before voting begins. Store a compact category identifier and optional evidence reference if the frontend needs them. Any change to recipient or amount after voting begins must invalidate the vote and require a new proposal.

### D-08. Rounding residuals and unclaimed payouts

**Why a decision is needed:** The contract assigns rounding remainder deterministically in join order, but the PRD requires a documented residual-funds rule and a defined terminal state.

**DECISION REQUIRED**

- Is join-order remainder allocation acceptable? [ ] Yes [ ] No
- What happens to tokens that remain after all calculated claims?
  - [ ] Assign deterministically to eligible members
  - [ ] Keep in a documented residual state pending a recovery process
  - [ ] Other: ____________________
- What happens to unclaimed payouts after a deadline?
  - [ ] Remain claimable indefinitely
  - [ ] Become recoverable through a member-approved process
  - [ ] Other: ____________________
- Can the organizer ever recover residual funds? [ ] No [ ] Yes, under: ____________________

**Suggested MVP default:** Keep the existing deterministic rounding rule if tests prove that total entitlements reconcile exactly to the distributable pool. Keep unclaimed payouts reserved for their owners; do not let the organizer sweep them. Add an explicit residual amount/status and a reconciliation view.

**Implementation consequence:** Track total distributable, total claimed, total outstanding and residual amounts separately. Ensure the contract cannot distribute more than it holds.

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

- [x] Add contribution cadence and schedule validation — monthly, fixed equal amount, no early payment, no bulk catch-up.
- [x] Define missed-contribution handling — five-day grace period, then voting suspension until fully caught up; no partial payment or organizer waiver.
- [x] Define minimum membership and activation rules — 3–20 members including organizer; consent and explicit organizer start required.
- [x] Define member exit, cancellation and refund policies — voluntary exit prohibited after activation; approved removal and proportional net-balance refund rules recorded. Exact voting denominators/rounding remain to be specified.
- [x] Confirm the final expense governance parameters — quorum, approval, window, spend cap, voting and execution rules recorded.
- [ ] Confirm the exact USDC Testnet asset.
- [ ] Confirm expense categories and evidence requirements.
- [ ] Confirm rounding residual and unclaimed payout treatment.
- [ ] Confirm target amount behaviour.
- [ ] Confirm organizer/treasurer permissions.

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

- [ ] Add the missing circle configuration fields.
- [ ] Add member and proposal list accessors.
- [ ] Add contribution-history accessors.
- [ ] Add payout-entitlement and remaining-funds accessors.
- [ ] Clarify pool accounting after payout claims.
- [ ] Document residual-funds handling.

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
| Residuals | All claims reconcile, unclaimed amount remains reserved, residual state is deterministic |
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

Local contract tests currently cover configuration and membership validation, authorization, contribution and duplicate-period guards, governance deadlines/quorum/approval, proposal resolution before close, rounding reconciliation, full-pool spending, arithmetic boundaries, the complete contribution-to-payout flow, the Phase 2 read API and accounting summary, and expense-transfer rollback. The current result is **10 passed, 0 failed** from `cargo test --workspace` in `circlefund/`.

Still pending: the exact-asset Testnet integration (blocked until D-06 is confirmed), policy-dependent tests for cadence, missed payments, activation, exit/refunds, and any remaining invariant/scale cases. A successful local test run does not satisfy the Testnet deployment gate.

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
| Phase 1 — Financial rules | Partially confirmed | D-01 through D-05 confirmed. D-04 still needs exact voting denominators/rounding for cancellation and removal. D-06 through D-10 remain open. |
| Phase 2 — Contract interface | Complete for currently implemented state | Added bounded member/proposal pages, individual indexed lookups, vote and contribution reads, member contribution totals, payout entitlement/claim reads, and accounting summary. Lifetime contributed and executed-expense totals are tracked separately from the remaining pool. Schedule-derived overdue/outstanding statuses remain dependent on D-01/D-02. |
| Phase 3 — Testing | Local suite expanded; deployment gate remains open | Added read API and accounting reconciliation coverage plus failed expense-transfer rollback coverage. `cargo test --workspace` passes 10 unit tests. Testnet integration and schedule/lifecycle cases dependent on unresolved decisions remain pending. |
| Testnet preparation | Blocked | Exact Testnet USDC address is not confirmed. |

The Phase 2 accounting summary reports historical contributions and expenses, the remaining distributable pool, claims paid, outstanding claims, the live token balance, and the difference between the live balance and outstanding claims. List reads support bounded pages of up to 20 entries, as well as individual index lookups. Contribution-period reads report the configured amount only when that opaque period ID was recorded; they do not infer due dates or missed payments.

Use this table to record final choices. The status should remain `Open` until the product owner confirms the decision.

| ID | Decision | Status | Approved value / notes |
|---|---|---|---|
| D-01 | Contribution cadence and schedule | Confirmed | Monthly; fixed equal amount; valid from period start; no early payment; no multi-period catch-up transaction. |
| D-02 | Missed-contribution handling | Confirmed | Five-day grace period; suspend voting only after grace expires until fully caught up; no partial payments; no payout penalty; no organizer waiver. |
| D-03 | Minimum membership and activation | Confirmed | Minimum 3 and maximum 20 including organizer; organizer is a member; all members consent; organizer explicitly starts; no joining after activation. |
| D-04 | Member exit, cancellation and refunds | Confirmed; details to specify | No voluntary exit after activation; member-approved removal (two-thirds of other eligible members); cancellation approval more than 50%, but denominator to specify; no cancellation after contributions begin; refund after close based on net balances; executed expenses non-refundable; shortfall distributed proportionally. |
| D-05 | Expense governance parameters | Confirmed | Quorum >50% of active members; approval >=2/3 of votes cast; 48-hour window; 20% pool cap; proposer may vote; immutable votes; tie/no quorum rejected; any active member may execute; predefined categories approved. |
| D-06 | Exact Testnet USDC asset | Open | |
| D-07 | Expense categories and evidence | Open | |
| D-08 | Rounding residuals and unclaimed payouts | Open | |
| D-09 | Goal and target amount behaviour | Open | |
| D-10 | Organizer and treasurer permissions | Open | |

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

**The first action is to resolve the decision register in Section 3.** Once those decisions are confirmed, implementation can proceed in the phase order above without embedding assumptions into the contract.

Deployment planning should begin only after the implementation and testing gates in Sections 4–8 have been satisfied.
