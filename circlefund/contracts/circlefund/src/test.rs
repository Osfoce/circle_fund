use soroban_sdk::{
    testutils::{Address as _, Ledger as _},
    token::StellarAssetClient,
    Address, Env, String,
};

use crate::{CircleConfig, CircleFund, CircleFundClient, VoteChoice};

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
    recipient: Address,
}

fn fixture(max_members: u32, contribution_amount: i128, max_expense_bps: u32) -> Fixture {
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
        organizer,
        asset: token_id.clone(),
        name: String::from_str(&env, "Test circle"),
        purpose: String::from_str(&env, "Test purpose"),
        contribution_amount,
        start_at: 100,
        end_at: 1_000,
        max_members,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: 100,
        max_expense_bps,
        consent_version: 7,
    });
    client.join(&member_a, &7);
    client.join(&member_b, &7);
    if max_members >= 3 {
        client.join(&member_c, &7);
    }
    Fixture {
        env,
        client_id,
        token_id,
        member_a,
        member_b,
        member_c,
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
        asset: token_id.clone(),
        name: String::from_str(&env, "Demo circle"),
        purpose: String::from_str(&env, "Shared goal"),
        contribution_amount: 300,
        start_at: 100,
        end_at: 1_000,
        max_members: 2,
        quorum_bps: 5_001,
        approval_bps: 6_667,
        vote_window_seconds: 100,
        max_expense_bps: 2_000,
        consent_version: 1,
    };
    client.initialize(&cfg);
    client.join(&member_a, &1);
    client.join(&member_b, &1);

    set_time(&env, 100);
    client.contribute(&member_a, &300, &1);
    client.contribute(&member_b, &300, &1);
    assert_eq!(client.get_total_pool(), 600);
    assert!(client.try_contribute(&member_a, &300, &1).is_err());

    let proposal_id = client.propose_expense(
        &member_a,
        &recipient,
        &100,
        &String::from_str(&env, "Approved shared expense"),
    );
    set_time(&env, 101);
    client.vote(&member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&env, 200);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&proposal_id);

    assert_eq!(token.balance(&recipient), 100);
    assert_eq!(client.get_total_pool(), 500);
    assert_eq!(client.get_member(&member_a).net_balance, 250);
    assert_eq!(client.get_member(&member_b).net_balance, 250);

    set_time(&env, 1_000);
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
        asset: token_id.clone(),
        name: String::from_str(&env, "Validation"),
        purpose: String::from_str(&env, "Validation"),
        contribution_amount: 10,
        start_at: 100,
        end_at: 1_000,
        max_members: 1,
        quorum_bps: 5_000,
        approval_bps: 6_667,
        vote_window_seconds: 100,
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
    cfg.max_members = 1;
    client.initialize(&cfg);
    assert!(client.try_initialize(&cfg).is_err());
    assert!(client.try_join(&a, &6).is_err());
    client.join(&a, &7);
    assert_eq!(client.get_member(&a).consent_version, 7);
    assert!(client.try_join(&a, &7).is_err());
    assert!(client.try_join(&b, &7).is_err());
    set_time(&env, 100);
    assert!(client.try_join(&b, &7).is_err());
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
        asset: token_id,
        name: String::from_str(&env, "Auth"),
        purpose: String::from_str(&env, "Auth"),
        contribution_amount: 10,
        start_at: 100,
        end_at: 1_000,
        max_members: 2,
        quorum_bps: 5_000,
        approval_bps: 6_667,
        vote_window_seconds: 100,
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
    set_time(&fixture.env, 100);
    assert!(client.try_contribute(&fixture.member_a, &299, &1).is_err());
    assert!(client.try_contribute(&fixture.member_c, &300, &1).is_err());

    token.burn(&fixture.member_b, &10_000);
    assert!(client.try_contribute(&fixture.member_b, &300, &1).is_err());
    assert_eq!(client.get_total_pool(), 0);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 0);

    client.contribute(&fixture.member_a, &300, &1);
    assert!(client.try_contribute(&fixture.member_a, &300, &1).is_err());
    client.contribute(&fixture.member_a, &300, &2);
    assert_eq!(client.get_total_pool(), 600);

    set_time(&fixture.env, 1_000);
    assert!(client.try_contribute(&fixture.member_a, &300, &3).is_err());
}

#[test]
fn governance_enforces_limits_votes_deadlines_and_resolution_before_close() {
    let fixture = fixture(2, 300, 2_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    let token = StellarAssetClient::new(&fixture.env, &fixture.token_id);
    set_time(&fixture.env, 100);
    client.contribute(&fixture.member_a, &300, &1);
    client.contribute(&fixture.member_b, &300, &1);

    assert!(client
        .try_propose_expense(
            &fixture.member_a,
            &fixture.recipient,
            &121,
            &String::from_str(&fixture.env, "Over cap"),
        )
        .is_err());
    let rejected_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Will miss quorum"),
    );
    set_time(&fixture.env, 101);
    client.vote(&fixture.member_a, &rejected_id, &VoteChoice::Approve);
    assert!(client
        .try_vote(&fixture.member_a, &rejected_id, &VoteChoice::Reject)
        .is_err());
    assert!(client
        .try_vote(&fixture.member_c, &rejected_id, &VoteChoice::Approve)
        .is_err());
    set_time(&fixture.env, 200);
    assert!(client
        .try_vote(&fixture.member_b, &rejected_id, &VoteChoice::Approve)
        .is_err());
    assert!(!client.finalize_proposal(&rejected_id));
    assert!(client.try_execute_expense(&rejected_id).is_err());

    let insufficient_approval_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Quorum without approval"),
    );
    set_time(&fixture.env, 201);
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
    set_time(&fixture.env, 301);
    assert!(!client.finalize_proposal(&insufficient_approval_id));

    let approved_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Approved"),
    );
    let unresolved_id = client.propose_expense(
        &fixture.member_b,
        &fixture.recipient,
        &100,
        &String::from_str(&fixture.env, "Needs a final outcome"),
    );
    set_time(&fixture.env, 302);
    client.vote(&fixture.member_a, &approved_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &approved_id, &VoteChoice::Approve);
    set_time(&fixture.env, 402);
    assert!(client.finalize_proposal(&approved_id));
    client.execute_expense(&approved_id);
    assert!(client.try_execute_expense(&approved_id).is_err());
    assert_eq!(token.balance(&fixture.recipient), 100);

    set_time(&fixture.env, 1_000);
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
    set_time(&fixture.env, 100);
    client.contribute(&fixture.member_a, &3, &1);
    client.contribute(&fixture.member_b, &3, &1);
    client.contribute(&fixture.member_c, &3, &1);

    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &1,
        &String::from_str(&fixture.env, "One unit expense"),
    );
    set_time(&fixture.env, 101);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, 200);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&proposal_id);
    assert_eq!(client.get_member(&fixture.member_a).net_balance, 2);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 3);
    assert_eq!(client.get_member(&fixture.member_c).net_balance, 3);

    set_time(&fixture.env, 1_000);
    client.close_cycle();
    assert_eq!(client.claim_payout(&fixture.member_a), 2);
    assert_eq!(client.claim_payout(&fixture.member_b), 3);
    assert_eq!(client.claim_payout(&fixture.member_c), 3);
    assert_eq!(token.balance(&fixture.recipient), 1);
}

#[test]
fn spending_entire_pool_leaves_zero_claims_without_token_transfers() {
    let fixture = fixture(2, 10, 10_000);
    let client = CircleFundClient::new(&fixture.env, &fixture.client_id);
    set_time(&fixture.env, 100);
    client.contribute(&fixture.member_a, &10, &1);
    client.contribute(&fixture.member_b, &10, &1);
    let proposal_id = client.propose_expense(
        &fixture.member_a,
        &fixture.recipient,
        &20,
        &String::from_str(&fixture.env, "Spend all"),
    );
    set_time(&fixture.env, 101);
    client.vote(&fixture.member_a, &proposal_id, &VoteChoice::Approve);
    client.vote(&fixture.member_b, &proposal_id, &VoteChoice::Approve);
    set_time(&fixture.env, 200);
    assert!(client.finalize_proposal(&proposal_id));
    client.execute_expense(&proposal_id);
    assert_eq!(client.get_total_pool(), 0);
    assert_eq!(client.get_member(&fixture.member_a).net_balance, 0);
    assert_eq!(client.get_member(&fixture.member_b).net_balance, 0);

    set_time(&fixture.env, 1_000);
    client.close_cycle();
    assert_eq!(client.claim_payout(&fixture.member_a), 0);
    assert_eq!(client.claim_payout(&fixture.member_b), 0);
    assert_eq!(client.get_status(), crate::CircleStatus::Closed);
}

#[test]
fn arithmetic_helpers_handle_i128_max_without_intermediate_overflow() {
    let env = Env::default();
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
