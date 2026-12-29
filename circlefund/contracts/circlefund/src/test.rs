use soroban_sdk::{
    testutils::{Address as _, Ledger as _},
    token::StellarAssetClient,
    Address, Env, String,
};

use crate::{CircleConfig, CircleFund, CircleFundClient, ExpenseCategory, VoteChoice};

const START_AT: u64 = 1_798_761_600; // 2027-01-01 00:00:00 UTC
const END_AT: u64 = 1_830_000_000;
const JANUARY_2027: u32 = 202_701;
const VOTE_WINDOW: u64 = 172_800;

fn set_time(env: &Env, timestamp: u64) {
    env.ledger().with_mut(|ledger| ledger.timestamp = timestamp);
}

struct Fixture {
    env: Env,
    client_id: Address,
    token_id: Address,
    member_a: Address,
    member_b: Address,
    member_c: Address,
    organizer: Address,
    recipient: Address,
}

fn fixture(max_members: u32, contribution_amount: i128, _max_expense_bps: u32) -> Fixture {
    let env = Env::default();
    env.mock_all_auths();
    let organizer = Address::generate(&env);
    let member_a = Address::generate(&env);
    let member_b = Address::generate(&env);
    let member_c = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token_id = env
        .register_stellar_asset_contract_v2(organizer.clone())
        .address();
    let token = StellarAssetClient::new(&env, &token_id);
    token.mint(&member_a, &10_000);
    token.mint(&member_b, &10_000);
    token.mint(&member_c, &10_000);

    let client_id = env.register(CircleFund, ());
    let client = CircleFundClient::new(&env, &client_id);
    client.initialize(&CircleConfig {
        organizer: organizer.clone(),
        organizer_consent_version: 7,
        asset: token_id.clone(),
        name: String::from_str(&env, "Test circle"),
        purpose: String::from_str(&env, "Test purpose"),
        contribution_amount,
        start_at: START_AT,
        end_at: END_AT,
        max_members: max_members + 1,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: VOTE_WINDOW,
        max_expense_bps: 2_000,
        consent_version: 7,
    });
    client.join(&member_a, &7);
    client.join(&member_b, &7);
    if max_members >= 3 {
        client.join(&member_c, &7);
    }
    client.start_circle(&organizer);
    Fixture {
        env,
        client_id,
        token_id,
        member_a,
        member_b,
        member_c,
        organizer,
        recipient,
    }
}

#[test]
fn full_contribute_vote_expense_and_claim_flow() {
    let env = Env::default();
    env.mock_all_auths();

    let organizer = Address::generate(&env);
    let member_a = Address::generate(&env);
    let member_b = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token_id = env
        .register_stellar_asset_contract_v2(organizer.clone())
        .address();
    let token = StellarAssetClient::new(&env, &token_id);
    token.mint(&member_a, &300);
    token.mint(&member_b, &300);

    let contract_id = env.register(CircleFund, ());
    let client = CircleFundClient::new(&env, &contract_id);
    let cfg = CircleConfig {
        organizer: organizer.clone(),
        organizer_consent_version: 1,
        asset: token_id.clone(),
        name: String::from_str(&env, "Demo circle"),
        purpose: String::from_str(&env, "Shared goal"),
        contribution_amount: 300,
        start_at: START_AT,
        end_at: END_AT,
        max_members: 3,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: VOTE_WINDOW,
        max_expense_bps: 2_000,
        consent_version: 1,
    };
    client.initialize(&cfg);
    client.join(&member_a, &1);
    client.join(&member_b, &1);
    client.start_circle(&organizer);

    set_time(&env, START_AT);
    client.contribute(&member_a, &300, &JANUARY_2027);
    client.contribute(&member_b, &300, &JANUARY_2027);
    assert_eq!(client.get_total_pool(), 600);
    assert!(client.try_contribute(&member_a, &300, &1).is_err());

    let proposal_id = client.propose_expense(
        &member_a,
        &recipient,
        &100,
        &String::from_str(&env, "Approved shared expense"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&env, START_AT + 1);
    client.vote(&member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&env, START_AT + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&member_a, &proposal_id);

    assert_eq!(token.balance(&recipient), 100);
    assert_eq!(client.get_total_pool(), 500);
    assert_eq!(client.get_member(&member_a).net_balance, 250);
    assert_eq!(client.get_member(&member_b).net_balance, 250);

    set_time(&env, END_AT);
    client.close_cycle();
    assert_eq!(client.claim_payout(&member_a), 250);
    assert_eq!(client.claim_payout(&member_b), 250);
    assert_eq!(client.get_status(), crate::CircleStatus::Closed);
    assert_eq!(token.balance(&member_a), 250);
    assert_eq!(token.balance(&member_b), 250);
}

#[test]
fn initialization_and_membership_reject_invalid_or_duplicate_actions() {
    let env = Env::default();
    env.mock_all_auths();
    let organizer = Address::generate(&env);
    let a = Address::generate(&env);
    let b = Address::generate(&env);
    let token_id = env
        .register_stellar_asset_contract_v2(organizer.clone())
        .address();
    let contract_id = env.register(CircleFund, ());
    let client = CircleFundClient::new(&env, &contract_id);
    let mut cfg = CircleConfig {
        organizer,
        organizer_consent_version: 7,
        asset: token_id.clone(),
        name: String::from_str(&env, "Validation"),
        purpose: String::from_str(&env, "Validation"),
        contribution_amount: 10,
        start_at: START_AT,
        end_at: END_AT,
        max_members: 3,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: VOTE_WINDOW,
        max_expense_bps: 2_000,
        consent_version: 7,
    };
    cfg.contribution_amount = 0;
    assert!(client.try_initialize(&cfg).is_err());
    cfg.contribution_amount = 10;
    cfg.start_at = 0;
    assert!(client.try_initialize(&cfg).is_err());
    cfg.start_at = 100;
    cfg.approval_bps = 10_001;
    assert!(client.try_initialize(&cfg).is_err());
    cfg.approval_bps = 6_667;
    cfg.asset = Address::generate(&env);
    assert!(client.try_initialize(&cfg).is_err());
    cfg.asset = token_id;
    cfg.max_members = 51;
    assert!(client.try_initialize(&cfg).is_err());
    cfg.max_members = 3;
    cfg.organizer_consent_version = 6;
    assert!(client.try_initialize(&cfg).is_err());
    cfg.organizer_consent_version = 7;
    client.initialize(&cfg);
    assert!(client.try_initialize(&cfg).is_err());
    assert!(client.try_start_circle(&cfg.organizer).is_err());
    assert!(client.try_join(&a, &6).is_err());
    client.join(&a, &7);
    assert_eq!(client.get_member(&a).consent_version, 7);
    assert!(client.try_join(&a, &7).is_err());
    client.join(&b, &7);
    assert_eq!(client.get_member_count(), 3);
    client.start_circle(&cfg.organizer);
    set_time(&env, START_AT);
    assert!(client.try_join(&Address::generate(&env), &7).is_err());
}

#[test]
fn initialization_requires_organizer_authorization() {
    let env = Env::default();
    let organizer = Address::generate(&env);
    let token_id = env
        .register_stellar_asset_contract_v2(organizer.clone())
        .address();
    let contract_id = env.register(CircleFund, ());
    let client = CircleFundClient::new(&env, &contract_id);
    let cfg = CircleConfig {
        organizer,
        organizer_consent_version: 1,
        asset: token_id,
        name: String::from_str(&env, "Auth"),
        purpose: String::from_str(&env, "Auth"),
        contribution_amount: 10,
        start_at: START_AT,
        end_at: END_AT,
        max_members: 3,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: VOTE_WINDOW,
        max_expense_bps: 2_000,
        consent_version: 1,
    };
    env.mock_auths(&[]);
    assert!(client.try_initialize(&cfg).is_err());

    env.mock_all_auths();
    client.initialize(&cfg);
    env.mock_auths(&[]);
    let member = Address::generate(&env);
    assert!(client.try_join(&member, &1).is_err());
}

#[test]
fn contribution_guards_keep_ledger_unchanged_when_transfer_fails() {
    let fixture = fixture(2, 300, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, START_AT);
    assert!(client
        .try_contribute(&fixture.member_a, &299, &JANUARY_2027)
        .is_err());
    assert!(client
        .try_contribute(&fixture.member_c, &300, &JANUARY_2027)
        .is_err());

    token.burn(&fixture.member_b, &10_000);
    assert!(client
        .try_contribute(&fixture.member_b, &300, &JANUARY_2027)
        .is_err());
    assert_eq!(client.get_total_pool(), 0);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 0);

    client.contribute(&fixture.member_a, &300, &JANUARY_2027);
    assert!(client
        .try_contribute(&fixture.member_a, &300, &JANUARY_2027)
        .is_err());
    set_time(&fixture.env, START_AT + 31 * 86_400);
    client.contribute(&fixture.member_a, &300, &202_702);
    assert_eq!(client.get_total_pool(), 600);

    set_time(&fixture.env, END_AT);
    assert!(client.try_contribute(&fixture.member_a, &300, &3).is_err());
}

#[test]
fn governance_enforces_limits_votes_deadlines_and_resolution_before_close() {
    let fixture = fixture(2, 300, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &300, &JANUARY_2027);
    client.contribute(&fixture.member_b, &300, &JANUARY_2027);

    assert!(client
        .try_propose_expense(
            &fixture.member_a,
            &fixture.recipient,
            &121,
            &String::from_str(&fixture.env, "Over cap"),
            &ExpenseCategory::Other,
            &None,
        )
        .is_err());
    let rejected_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Will miss quorum"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + 1);
    client.vote(&fixture.member_a, &rejected_id, &VoteChoice::Approve);
    assert!(client
        .try_vote(&fixture.member_a, &rejected_id, &VoteChoice::Reject)
        .is_err());
    assert!(client
        .try_vote(&fixture.member_c, &rejected_id, &VoteChoice::Approve)
        .is_err());
    set_time(&fixture.env, START_AT + VOTE_WINDOW);
    assert!(client
        .try_vote(&fixture.member_b, &rejected_id, &VoteChoice::Approve)
        .is_err());
    assert!(!client.finalize_proposal(&rejected_id));
    assert!(client
        .try_execute_expense(&fixture.member_a, &rejected_id)
        .is_err());

    let insufficient_approval_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Quorum without approval"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + VOTE_WINDOW + 1);
    client.vote(
        &fixture.member_a,
        &insufficient_approval_id,
        &VoteChoice::Approve,
    );
    client.vote(
        &fixture.member_b,
        &insufficient_approval_id,
        &VoteChoice::Reject,
    );
    set_time(&fixture.env, START_AT + 2 * VOTE_WINDOW);
    assert!(!client.finalize_proposal(&insufficient_approval_id));

    let approved_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Approved"),
        &ExpenseCategory::Other,
        &None,
    );
    let unresolved_id = client.propose_expense(
        &fixture.member_b,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Needs a final outcome"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + 2 * VOTE_WINDOW + 1);
    client.vote(&fixture.member_a, &approved_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &approved_id, &VoteChoice::Approve);
    set_time(&fixture.env, START_AT + 3 * VOTE_WINDOW);
    assert!(client.finalize_proposal(&approved_id));
    assert!(client
        .try_execute_expense(&fixture.member_c, &approved_id)
        .is_err());
    client.execute_expense(&fixture.member_a, &approved_id);
    assert!(client
        .try_execute_expense(&fixture.member_a, &approved_id)
        .is_err());
    assert_eq!(token.balance(&fixture.recipient), 100);

    set_time(&fixture.env, END_AT);
    assert!(client.try_close_cycle().is_err());
    assert!(!client.finalize_proposal(&unresolved_id));
    client.close_cycle();
    assert_eq!(client.claim_payout(&fixture.member_a), 250);
    assert!(client.try_claim_payout(&fixture.member_a).is_err());
    assert_eq!(client.claim_payout(&fixture.member_b), 250);
    assert_eq!(client.get_status(), crate::CircleStatus::Closed);
}

#[test]
fn rounding_remainder_is_assigned_in_join_order_and_payouts_reconcile() {
    let fixture = fixture(3, 3, 10_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &3, &JANUARY_2027);
    client.contribute(&fixture.member_b, &3, &JANUARY_2027);
    client.contribute(&fixture.member_c, &3, &JANUARY_2027);

    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &1,
        &String::from_str(&fixture.env, "One unit expense"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + 1);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.organizer, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, START_AT + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&fixture.member_a, &proposal_id);
    assert_eq!(client.get_member(&fixture.member_a).net_balance, 2);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 3);
    assert_eq!(client.get_member(&fixture.member_c).net_balance, 3);

    set_time(&fixture.env, END_AT);
    client.close_cycle();
    assert_eq!(client.claim_payout(&fixture.member_a), 2);
    assert_eq!(client.claim_payout(&fixture.member_b), 3);
    assert_eq!(client.claim_payout(&fixture.member_c), 3);
    assert_eq!(token.balance(&fixture.recipient), 1);
}

#[test]
fn expense_spend_cap_is_enforced_and_payouts_reconcile() {
    let fixture = fixture(2, 10, 10_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &10, &JANUARY_2027);
    client.contribute(&fixture.member_b, &10, &JANUARY_2027);
    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &4,
        &String::from_str(&fixture.env, "Spend all"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + 1);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, START_AT + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&fixture.member_a, &proposal_id);
    assert_eq!(client.get_total_pool(), 16);
    assert_eq!(client.get_member(&fixture.member_a).net_balance, 8);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 8);

    set_time(&fixture.env, END_AT);
    client.close_cycle();
    assert_eq!(client.claim_payout(&fixture.member_a), 8);
    assert_eq!(client.claim_payout(&fixture.member_b), 8);
    assert_eq!(client.get_status(), crate::CircleStatus::Closed);
}

#[test]
fn arithmetic_helpers_handle_i128_max_without_intermediate_overflow() {
    let env = Env::default();
    assert_eq!(crate::first_contribution_period(START_AT), Ok(JANUARY_2027));
    assert_eq!(
        crate::first_contribution_period(START_AT + 5 * 86_400),
        Ok(202_702)
    );
    assert_eq!(crate::bps_floor(i128::MAX, 10_000), Ok(i128::MAX));
    assert_eq!(
        crate::proportional_share(&env, i128::MAX, i128::MAX, i128::MAX),
        Ok(i128::MAX)
    );
    assert_eq!(
        crate::proportional_share(&env, i128::MAX, i128::MAX / 2, i128::MAX),
        Ok(i128::MAX / 2)
    );
}

#[test]
fn read_api_pages_and_accounting_reconcile_through_payouts() {
    let fixture = fixture(2, 300, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    assert_eq!(client.refresh_storage_ttl(), 3);

    assert_eq!(client.get_members(&0, &1).len(), 1);
    assert_eq!(
        client.get_members(&1, &1).get(0),
        Some(fixture.member_a.clone())
    );
    assert_eq!(client.get_members(&3, &1).len(), 0);
    assert!(client.try_get_members(&0, &0).is_err());
    assert!(client.try_get_members(&0, &21).is_err());
    assert_eq!(client.get_proposal_ids(&0, &5).len(), 0);

    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &300, &JANUARY_2027);
    client.contribute(&fixture.member_b, &300, &JANUARY_2027);
    assert_eq!(
        client.get_contribution(&fixture.member_a, &JANUARY_2027),
        Some(300)
    );
    assert_eq!(client.get_contribution(&fixture.member_a, &202_702), None);
    let member_summary = client.get_member_contribution_summary(&fixture.member_a);
    assert_eq!(member_summary.paid_total, 300);
    assert_eq!(member_summary.periods_paid, 1);

    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Accounting read test"),
        &ExpenseCategory::Other,
        &None,
    );
    let stored_proposal = client.get_proposal(&proposal_id);
    assert_eq!(stored_proposal.category, ExpenseCategory::Other);
    assert_eq!(stored_proposal.evidence, None);
    assert_eq!(client.get_proposal_ids(&0, &5).get(0), Some(proposal_id));
    set_time(&fixture.env, START_AT + 1);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    assert_eq!(
        client.get_vote(&proposal_id, &fixture.member_a),
        VoteChoice::Approve
    );
    set_time(&fixture.env, START_AT + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&fixture.member_a, &proposal_id);

    let after_expense = client.get_accounting_summary();
    assert_eq!(after_expense.total_contributed, 600);
    assert_eq!(after_expense.total_expenses, 100);
    assert_eq!(after_expense.distributable, 500);
    assert_eq!(after_expense.total_claimed, 0);
    assert_eq!(after_expense.outstanding_claims, 500);
    assert_eq!(after_expense.contract_balance, 500);
    assert_eq!(after_expense.residual, 0);

    set_time(&fixture.env, END_AT);
    client.close_cycle();
    assert_eq!(client.get_payout_entitlement(&fixture.member_a), 250);
    assert!(!client.get_claim_status(&fixture.member_a));
    fixture.env.mock_auths(&[]);
    assert!(client.try_claim_payout(&fixture.member_a).is_err());
    assert!(!client.get_claim_status(&fixture.member_a));
    fixture.env.mock_all_auths();
    assert_eq!(client.claim_payout(&fixture.member_a), 250);
    assert!(client.get_claim_status(&fixture.member_a));
    let after_first_claim = client.get_accounting_summary();
    assert_eq!(after_first_claim.total_claimed, 250);
    assert_eq!(after_first_claim.outstanding_claims, 250);
    assert_eq!(after_first_claim.contract_balance, 250);
    assert_eq!(after_first_claim.residual, 0);
    token.mint(&fixture.client_id, &7);
    assert!(client
        .try_withdraw_residual(&fixture.organizer, &1)
        .is_err());

    assert_eq!(client.claim_payout(&fixture.member_b), 250);
    let after_all_claims = client.get_accounting_summary();
    assert_eq!(after_all_claims.outstanding_claims, 0);
    assert_eq!(after_all_claims.contract_balance, 7);
    assert_eq!(after_all_claims.residual, 7);
    assert!(client
        .try_withdraw_residual(&fixture.organizer, &8)
        .is_err());
    client.withdraw_residual(&fixture.organizer, &7);
    assert_eq!(client.get_accounting_summary().residual, 0);
    assert_eq!(token.balance(&fixture.client_id), 0);
    assert_eq!(token.balance(&fixture.recipient), 100);
}

#[test]
fn failed_expense_transfer_rolls_back_accounting_and_proposal_state() {
    let fixture = fixture(2, 300, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &300, &JANUARY_2027);
    client.contribute(&fixture.member_b, &300, &JANUARY_2027);

    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Transfer failure"),
        &ExpenseCategory::Other,
        &None,
    );
    set_time(&fixture.env, START_AT + 1);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, START_AT + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));

    token.burn(&fixture.client_id, &600);
    assert!(client
        .try_execute_expense(&fixture.member_a, &proposal_id)
        .is_err());
    assert_eq!(
        client.get_proposal(&proposal_id).status,
        crate::ProposalStatus::Approved
    );
    assert_eq!(client.get_total_pool(), 600);
    assert_eq!(client.get_member(&fixture.member_a).net_balance, 300);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 300);
    assert_eq!(client.get_accounting_summary().total_expenses, 0);
}

#[test]
fn monthly_periods_and_grace_period_control_contributions_and_voting() {
    let fixture = fixture(2, 10, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);

    set_time(&fixture.env, START_AT - 1);
    assert!(client
        .try_contribute(&fixture.member_a, &10, &JANUARY_2027)
        .is_err());
    set_time(&fixture.env, START_AT);
    assert!(client
        .try_contribute(&fixture.member_a, &10, &202_702)
        .is_err());
    assert!(client
        .try_contribute(&fixture.member_a, &10, &202_713)
        .is_err());

    client.contribute(&fixture.member_a, &10, &JANUARY_2027);
    set_time(&fixture.env, START_AT + 10 * 86_400);
    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &1,
        &String::from_str(&fixture.env, "Grace period test"),
        &ExpenseCategory::Other,
        &None,
    );
    assert!(client
        .try_vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve)
        .is_err());
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.contribute(&fixture.member_b, &10, &JANUARY_2027);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, START_AT + 10 * 86_400 + VOTE_WINDOW);
    assert!(client.finalize_proposal(&proposal_id));
}

#[test]
fn removal_preserves_entitlement_and_cancellation_requires_member_approval() {
    let remove_fixture = fixture(2, 10, 2_000);
    let client = CircleFundClient::new(&remove_fixture.env, &remove_fixture.client_id);
    set_time(&remove_fixture.env, START_AT);
    client.contribute(&remove_fixture.member_a, &10, &JANUARY_2027);
    client.contribute(&remove_fixture.member_b, &10, &JANUARY_2027);
    let removal_id = client.propose_member_removal(
        &remove_fixture.member_b,
        &remove_fixture.member_a,
        &String::from_str(&remove_fixture.env, "Approved removal test"),
    );
    client.vote_lifecycle(&remove_fixture.member_b, &removal_id, &true);
    client.vote_lifecycle(&remove_fixture.organizer, &removal_id, &true);
    assert!(client.finalize_lifecycle_proposal(&removal_id));
    assert_eq!(
        client.get_member(&remove_fixture.member_a).status,
        crate::MemberStatus::Removed
    );
    assert_eq!(client.get_member(&remove_fixture.member_a).net_balance, 10);
    assert!(client
        .try_vote(&remove_fixture.member_a, &1, &VoteChoice::Approve)
        .is_err());

    set_time(&remove_fixture.env, END_AT);
    client.close_cycle();
    assert_eq!(client.claim_payout(&remove_fixture.member_a), 10);
    assert_eq!(client.claim_payout(&remove_fixture.member_b), 10);
    assert_eq!(client.get_status(), crate::CircleStatus::Closed);

    let cancel_fixture = fixture(2, 10, 2_000);
    let cancel_client = CircleFundClient::new(&cancel_fixture.env, &cancel_fixture.client_id);
    let cancellation_id = cancel_client.propose_cancellation(
        &cancel_fixture.member_a,
        &String::from_str(&cancel_fixture.env, "Approved cancellation test"),
    );
    assert_eq!(cancel_client.get_status(), crate::CircleStatus::Cancelling);
    assert!(cancel_client
        .try_contribute(&cancel_fixture.member_a, &10, &JANUARY_2027)
        .is_err());
    cancel_client.vote_lifecycle(&cancel_fixture.member_a, &cancellation_id, &true);
    cancel_client.vote_lifecycle(&cancel_fixture.member_b, &cancellation_id, &true);
    assert!(cancel_client.finalize_lifecycle_proposal(&cancellation_id));
    assert_eq!(cancel_client.get_status(), crate::CircleStatus::Closed);

    let expiry_fixture = fixture(2, 10, 2_000);
    let expiry_client = CircleFundClient::new(&expiry_fixture.env, &expiry_fixture.client_id);
    let expired_removal = expiry_client.propose_member_removal(
        &expiry_fixture.member_a,
        &expiry_fixture.member_b,
        &String::from_str(&expiry_fixture.env, "No votes"),
    );
    set_time(&expiry_fixture.env, START_AT + VOTE_WINDOW);
    assert!(!expiry_client.finalize_lifecycle_proposal(&expired_removal));
    assert_eq!(expiry_client.get_status(), crate::CircleStatus::Active);
    expiry_client.contribute(&expiry_fixture.member_a, &10, &JANUARY_2027);
}

#[test]
fn payout_shortfall_is_allocated_proportionally_and_reconciles() {
    let fixture = fixture(2, 10, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, START_AT);
    client.contribute(&fixture.member_a, &10, &JANUARY_2027);
    client.contribute(&fixture.member_b, &10, &JANUARY_2027);
    token.burn(&fixture.client_id, &5);

    set_time(&fixture.env, END_AT);
    client.close_cycle();
    assert_eq!(client.get_payout_entitlement(&fixture.member_a), 8);
    assert_eq!(client.get_payout_entitlement(&fixture.member_b), 7);
    assert_eq!(client.get_payout_entitlement(&fixture.organizer), 0);
    assert_eq!(client.get_accounting_summary().distributable, 15);
    assert_eq!(client.claim_payout(&fixture.member_a), 8);
    assert_eq!(client.claim_payout(&fixture.member_b), 7);
    let summary = client.get_accounting_summary();
    assert_eq!(summary.total_claimed, 15);
    assert_eq!(summary.outstanding_claims, 0);
    assert_eq!(summary.contract_balance, 0);
    assert_eq!(summary.residual, 0);
}
