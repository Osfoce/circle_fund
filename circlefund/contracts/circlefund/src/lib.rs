#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token::TokenClient,
    Address, Env, Map, String, U256,
};

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum CircleFundError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidConfig = 3,
    InvalidState = 4,
    NotMember = 5,
    AlreadyMember = 6,
    CircleFull = 7,
    ConsentMismatch = 8,
    InvalidAmount = 9,
    DuplicateContribution = 10,
    InvalidProposal = 11,
    ProposalNotOpen = 12,
    VoteAlreadyCast = 13,
    VoteWindowClosed = 14,
    ProposalNotApproved = 15,
    InsufficientFunds = 16,
    AlreadyClaimed = 17,
    Arithmetic = 18,
    UnresolvedProposal = 19,
    InvalidRecipient = 20,
    VoteWindowNotEnded = 21,
}

// Keep active state for several months. Any later contract interaction refreshes
// entries whose remaining TTL has fallen below the low watermark.
const STORAGE_TTL_LOW_WATERMARK: u32 = 100_000;
const STORAGE_TTL_TARGET: u32 = 5_000_000;
const MAX_MEMBERS: u32 = 50;

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum CircleStatus {
    Active,
    Closing,
    Closed,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum MemberStatus {
    Active,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ProposalStatus {
    Open,
    Approved,
    Rejected,
    Executed,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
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
    pub consent_version: u32,
    pub contributed: i128,
    pub net_balance: i128,
    pub period_ids: Map<u32, bool>,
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

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Config,
    Status,
    Member(Address),
    MemberAt(u32),
    MemberCount,
    Proposal(u32),
    Vote(u32, Address),
    ProposalCount,
    UnresolvedProposalCount,
    TotalPool,
    TotalPaidOut,
    Entitlement(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CircleCreated {
    #[topic]
    pub organizer: Address,
    pub asset: Address,
    pub consent_version: u32,
    pub end_at: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MemberJoined {
    #[topic]
    pub member: Address,
    pub consent_version: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ContributionRecorded {
    #[topic]
    pub member: Address,
    pub period_id: u32,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ExpenseProposed {
    #[topic]
    pub proposal_id: u32,
    #[topic]
    pub proposer: Address,
    pub recipient: Address,
    pub amount: i128,
    pub deadline: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VoteCast {
    #[topic]
    pub proposal_id: u32,
    #[topic]
    pub voter: Address,
    pub choice: VoteChoice,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ProposalFinalized {
    #[topic]
    pub proposal_id: u32,
    pub approved: bool,
    pub yes_votes: u32,
    pub no_votes: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ExpenseExecuted {
    #[topic]
    pub proposal_id: u32,
    #[topic]
    pub recipient: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CycleClosed {
    pub distributable: i128,
    pub member_count: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PayoutClaimed {
    #[topic]
    pub member: Address,
    pub amount: i128,
}

fn extend_key_ttl(env: &Env, key: &DataKey) {
    let storage = env.storage().persistent();
    if storage.has(key) {
        storage.extend_ttl(key, STORAGE_TTL_LOW_WATERMARK, STORAGE_TTL_TARGET);
    }
}

fn config(env: &Env) -> Result<CircleConfig, CircleFundError> {
    extend_key_ttl(env, &DataKey::Config);
    for key in [
        DataKey::Status,
        DataKey::MemberCount,
        DataKey::ProposalCount,
        DataKey::UnresolvedProposalCount,
        DataKey::TotalPool,
        DataKey::TotalPaidOut,
    ] {
        extend_key_ttl(env, &key);
    }
    env.storage()
        .persistent()
        .get(&DataKey::Config)
        .ok_or(CircleFundError::NotInitialized)
}

fn status(env: &Env) -> Result<CircleStatus, CircleFundError> {
    extend_key_ttl(env, &DataKey::Status);
    env.storage()
        .persistent()
        .get(&DataKey::Status)
        .ok_or(CircleFundError::NotInitialized)
}

fn member(env: &Env, wallet: &Address) -> Result<Member, CircleFundError> {
    extend_key_ttl(env, &DataKey::Member(wallet.clone()));
    env.storage()
        .persistent()
        .get(&DataKey::Member(wallet.clone()))
        .ok_or(CircleFundError::NotMember)
}

fn require_active_member(env: &Env, wallet: &Address) -> Result<Member, CircleFundError> {
    let record = member(env, wallet)?;
    if record.status != MemberStatus::Active {
        return Err(CircleFundError::NotMember);
    }
    Ok(record)
}

fn total_pool(env: &Env) -> i128 {
    extend_key_ttl(env, &DataKey::TotalPool);
    env.storage()
        .persistent()
        .get(&DataKey::TotalPool)
        .unwrap_or(0)
}

fn within_cycle(env: &Env, cfg: &CircleConfig) -> bool {
    let now = env.ledger().timestamp();
    now >= cfg.start_at && now < cfg.end_at
}

fn bps_floor(total: i128, bps: u32) -> Result<i128, CircleFundError> {
    let rate = bps as i128;
    let whole = (total / 10_000)
        .checked_mul(rate)
        .ok_or(CircleFundError::Arithmetic)?;
    let fraction = (total % 10_000)
        .checked_mul(rate)
        .ok_or(CircleFundError::Arithmetic)?
        / 10_000;
    whole
        .checked_add(fraction)
        .ok_or(CircleFundError::Arithmetic)
}

fn proportional_share(
    env: &Env,
    expense: i128,
    balance: i128,
    total: i128,
) -> Result<i128, CircleFundError> {
    if expense < 0 || balance < 0 || total <= 0 || expense > total || balance > total {
        return Err(CircleFundError::Arithmetic);
    }
    let product = U256::from_u128(env, expense as u128).mul(&U256::from_u128(env, balance as u128));
    let share = product
        .div(&U256::from_u128(env, total as u128))
        .to_u128()
        .ok_or(CircleFundError::Arithmetic)?;
    i128::try_from(share).map_err(|_| CircleFundError::Arithmetic)
}

fn allocate_expense(env: &Env, amount: i128, pool: i128) -> Result<(), CircleFundError> {
    if amount == 0 {
        return Ok(());
    }
    if pool <= 0 || amount > pool {
        return Err(CircleFundError::InsufficientFunds);
    }
    let count: u32 = env
        .storage()
        .persistent()
        .get(&DataKey::MemberCount)
        .unwrap_or(0);
    let mut allocated = 0i128;
    let mut positive_members = 0u32;
    let mut i = 0;
    while i < count {
        extend_key_ttl(env, &DataKey::MemberAt(i));
        let wallet: Address = env
            .storage()
            .persistent()
            .get(&DataKey::MemberAt(i))
            .ok_or(CircleFundError::NotInitialized)?;
        let mut record = member(env, &wallet)?;
        if record.net_balance > 0 {
            let share = proportional_share(env, amount, record.net_balance, pool)?;
            record.net_balance = record
                .net_balance
                .checked_sub(share)
                .ok_or(CircleFundError::Arithmetic)?;
            allocated = allocated
                .checked_add(share)
                .ok_or(CircleFundError::Arithmetic)?;
            positive_members = positive_members
                .checked_add(1)
                .ok_or(CircleFundError::Arithmetic)?;
            env.storage()
                .persistent()
                .set(&DataKey::Member(wallet), &record);
        }
        i += 1;
    }
    let mut remainder = amount
        .checked_sub(allocated)
        .ok_or(CircleFundError::Arithmetic)?;
    if remainder > positive_members as i128 {
        return Err(CircleFundError::Arithmetic);
    }
    // Rounding dust is assigned in member join order, one base unit at a time.
    let mut j = 0;
    while remainder > 0 && j < count {
        extend_key_ttl(env, &DataKey::MemberAt(j));
        let wallet: Address = env
            .storage()
            .persistent()
            .get(&DataKey::MemberAt(j))
            .ok_or(CircleFundError::NotInitialized)?;
        let mut record = member(env, &wallet)?;
        // A member with remaining balance after the floor share can absorb one unit.
        if record.net_balance > 0 {
            record.net_balance = record
                .net_balance
                .checked_sub(1)
                .ok_or(CircleFundError::Arithmetic)?;
            remainder -= 1;
            env.storage()
                .persistent()
                .set(&DataKey::Member(wallet), &record);
            // The member helper extends existing entries before the update.
        }
        j += 1;
    }
    if remainder != 0 {
        return Err(CircleFundError::Arithmetic);
    }
    Ok(())
}

#[contract]
pub struct CircleFund;

#[contractimpl]
impl CircleFund {
    pub fn initialize(env: Env, cfg: CircleConfig) -> Result<(), CircleFundError> {
        if env.storage().persistent().has(&DataKey::Config) {
            return Err(CircleFundError::AlreadyInitialized);
        }
        cfg.organizer.require_auth();

        if cfg.contribution_amount <= 0
            || cfg.start_at <= env.ledger().timestamp()
            || cfg.start_at >= cfg.end_at
            || cfg.end_at <= env.ledger().timestamp()
            || cfg.max_members == 0
            || cfg.max_members > MAX_MEMBERS
            || cfg.quorum_bps == 0
            || cfg.quorum_bps > 10_000
            || cfg.approval_bps == 0
            || cfg.approval_bps > 10_000
            || cfg.vote_window_seconds == 0
            || cfg.max_expense_bps == 0
            || cfg.max_expense_bps > 10_000
        {
            return Err(CircleFundError::InvalidConfig);
        }

        // Verify that the configured address exposes the SEP-41 token interface.
        if TokenClient::new(&env, &cfg.asset)
            .try_balance(&cfg.organizer)
            .is_err()
        {
            return Err(CircleFundError::InvalidConfig);
        }

        // The asset must be verified as the intended token off-chain. Token calls
        // below enforce the standard token interface when funds move.
        CircleCreated {
            organizer: cfg.organizer.clone(),
            asset: cfg.asset.clone(),
            consent_version: cfg.consent_version,
            end_at: cfg.end_at,
        }
        .publish(&env);

        env.storage().persistent().set(&DataKey::Config, &cfg);
        extend_key_ttl(&env, &DataKey::Config);
        env.storage()
            .persistent()
            .set(&DataKey::Status, &CircleStatus::Active);
        extend_key_ttl(&env, &DataKey::Status);
        env.storage().persistent().set(&DataKey::MemberCount, &0u32);
        extend_key_ttl(&env, &DataKey::MemberCount);
        env.storage()
            .persistent()
            .set(&DataKey::ProposalCount, &0u32);
        extend_key_ttl(&env, &DataKey::ProposalCount);
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedProposalCount, &0u32);
        extend_key_ttl(&env, &DataKey::UnresolvedProposalCount);
        env.storage().persistent().set(&DataKey::TotalPool, &0i128);
        extend_key_ttl(&env, &DataKey::TotalPool);
        env.storage()
            .persistent()
            .set(&DataKey::TotalPaidOut, &0i128);
        extend_key_ttl(&env, &DataKey::TotalPaidOut);
        Ok(())
    }

    pub fn join(
        env: Env,
        wallet: Address,
        accepted_consent_version: u32,
    ) -> Result<(), CircleFundError> {
        wallet.require_auth();
        let cfg = config(&env)?;
        if status(&env)? != CircleStatus::Active || env.ledger().timestamp() >= cfg.start_at {
            return Err(CircleFundError::InvalidState);
        }
        if accepted_consent_version != cfg.consent_version {
            return Err(CircleFundError::ConsentMismatch);
        }
        let key = DataKey::Member(wallet.clone());
        extend_key_ttl(&env, &key);
        if env.storage().persistent().has(&key) {
            return Err(CircleFundError::AlreadyMember);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        if count >= cfg.max_members {
            return Err(CircleFundError::CircleFull);
        }
        let next = count.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
        let record = Member {
            wallet: wallet.clone(),
            consent_version: accepted_consent_version,
            contributed: 0,
            net_balance: 0,
            period_ids: Map::new(&env),
            claimed: false,
            status: MemberStatus::Active,
        };
        env.storage().persistent().set(&key, &record);
        extend_key_ttl(&env, &key);
        env.storage()
            .persistent()
            .set(&DataKey::MemberAt(count), &wallet);
        extend_key_ttl(&env, &DataKey::MemberAt(count));
        env.storage().persistent().set(&DataKey::MemberCount, &next);
        extend_key_ttl(&env, &DataKey::MemberCount);
        MemberJoined {
            member: record.wallet,
            consent_version: record.consent_version,
        }
        .publish(&env);
        Ok(())
    }

    pub fn contribute(
        env: Env,
        wallet: Address,
        amount: i128,
        period_id: u32,
    ) -> Result<(), CircleFundError> {
        wallet.require_auth();
        let cfg = config(&env)?;
        if status(&env)? != CircleStatus::Active || !within_cycle(&env, &cfg) {
            return Err(CircleFundError::InvalidState);
        }
        let mut record = require_active_member(&env, &wallet)?;
        if amount != cfg.contribution_amount {
            return Err(CircleFundError::InvalidAmount);
        }
        if record.period_ids.contains_key(period_id) {
            return Err(CircleFundError::DuplicateContribution);
        }
        let new_contributed = record
            .contributed
            .checked_add(amount)
            .ok_or(CircleFundError::Arithmetic)?;
        let new_balance = record
            .net_balance
            .checked_add(amount)
            .ok_or(CircleFundError::Arithmetic)?;
        let new_pool = total_pool(&env)
            .checked_add(amount)
            .ok_or(CircleFundError::Arithmetic)?;

        TokenClient::new(&env, &cfg.asset).transfer(
            &wallet,
            env.current_contract_address(),
            &amount,
        );
        record.contributed = new_contributed;
        record.net_balance = new_balance;
        record.period_ids.set(period_id, true);
        env.storage()
            .persistent()
            .set(&DataKey::Member(wallet.clone()), &record);
        env.storage()
            .persistent()
            .set(&DataKey::TotalPool, &new_pool);
        ContributionRecorded {
            member: wallet,
            period_id,
            amount,
        }
        .publish(&env);
        Ok(())
    }

    pub fn propose_expense(
        env: Env,
        proposer: Address,
        recipient: Address,
        amount: i128,
        description: String,
    ) -> Result<u32, CircleFundError> {
        proposer.require_auth();
        let cfg = config(&env)?;
        if status(&env)? != CircleStatus::Active || !within_cycle(&env, &cfg) {
            return Err(CircleFundError::InvalidState);
        }
        require_active_member(&env, &proposer)?;
        if recipient == env.current_contract_address() {
            return Err(CircleFundError::InvalidRecipient);
        }
        let pool = total_pool(&env);
        if amount <= 0 {
            return Err(CircleFundError::InvalidAmount);
        }
        let max_amount = bps_floor(pool, cfg.max_expense_bps)?;
        if amount > max_amount || amount > pool {
            return Err(CircleFundError::InsufficientFunds);
        }
        let deadline = env
            .ledger()
            .timestamp()
            .checked_add(cfg.vote_window_seconds)
            .ok_or(CircleFundError::Arithmetic)?;
        if deadline >= cfg.end_at {
            return Err(CircleFundError::InvalidProposal);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::ProposalCount)
            .unwrap_or(0);
        let proposal_id = count.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
        let proposal = ExpenseProposal {
            proposer: proposer.clone(),
            recipient: recipient.clone(),
            amount,
            description,
            deadline,
            yes_votes: 0,
            no_votes: 0,
            status: ProposalStatus::Open,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Proposal(proposal_id), &proposal);
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        env.storage()
            .persistent()
            .set(&DataKey::ProposalCount, &proposal_id);
        extend_key_ttl(&env, &DataKey::ProposalCount);
        let unresolved: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::UnresolvedProposalCount)
            .unwrap_or(0);
        let next_unresolved = unresolved
            .checked_add(1)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedProposalCount, &next_unresolved);
        extend_key_ttl(&env, &DataKey::UnresolvedProposalCount);
        ExpenseProposed {
            proposal_id,
            proposer,
            recipient,
            amount,
            deadline,
        }
        .publish(&env);
        Ok(proposal_id)
    }

    pub fn vote(
        env: Env,
        voter: Address,
        proposal_id: u32,
        choice: VoteChoice,
    ) -> Result<(), CircleFundError> {
        voter.require_auth();
        config(&env)?;
        require_active_member(&env, &voter)?;
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        let mut proposal: ExpenseProposal = env
            .storage()
            .persistent()
            .get(&DataKey::Proposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)?;
        if proposal.status != ProposalStatus::Open {
            return Err(CircleFundError::ProposalNotOpen);
        }
        if env.ledger().timestamp() >= proposal.deadline {
            return Err(CircleFundError::VoteWindowClosed);
        }
        let vote_key = DataKey::Vote(proposal_id, voter.clone());
        extend_key_ttl(&env, &vote_key);
        if env.storage().persistent().has(&vote_key) {
            return Err(CircleFundError::VoteAlreadyCast);
        }
        match choice {
            VoteChoice::Approve => {
                proposal.yes_votes = proposal
                    .yes_votes
                    .checked_add(1)
                    .ok_or(CircleFundError::Arithmetic)?;
            }
            VoteChoice::Reject => {
                proposal.no_votes = proposal
                    .no_votes
                    .checked_add(1)
                    .ok_or(CircleFundError::Arithmetic)?;
            }
        }
        env.storage()
            .persistent()
            .set(&DataKey::Proposal(proposal_id), &proposal);
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        env.storage().persistent().set(&vote_key, &choice);
        extend_key_ttl(&env, &vote_key);
        VoteCast {
            proposal_id,
            voter,
            choice,
        }
        .publish(&env);
        Ok(())
    }

    pub fn finalize_proposal(env: Env, proposal_id: u32) -> Result<bool, CircleFundError> {
        let cfg = config(&env)?;
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        let mut proposal: ExpenseProposal = env
            .storage()
            .persistent()
            .get(&DataKey::Proposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)?;
        if proposal.status != ProposalStatus::Open {
            return Err(CircleFundError::ProposalNotOpen);
        }
        if env.ledger().timestamp() < proposal.deadline {
            return Err(CircleFundError::VoteWindowNotEnded);
        }
        let members: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let cast = proposal
            .yes_votes
            .checked_add(proposal.no_votes)
            .ok_or(CircleFundError::Arithmetic)?;
        let quorum_met = (cast as u64) * 10_000 >= (members as u64) * cfg.quorum_bps as u64;
        let approval_met = cast > 0
            && (proposal.yes_votes as u64) * 10_000 >= (cast as u64) * cfg.approval_bps as u64;
        let approved = quorum_met && approval_met;
        proposal.status = if approved {
            ProposalStatus::Approved
        } else {
            ProposalStatus::Rejected
        };
        env.storage()
            .persistent()
            .set(&DataKey::Proposal(proposal_id), &proposal);
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        if !approved {
            let unresolved: u32 = env
                .storage()
                .persistent()
                .get(&DataKey::UnresolvedProposalCount)
                .unwrap_or(0);
            let next_unresolved = unresolved
                .checked_sub(1)
                .ok_or(CircleFundError::Arithmetic)?;
            env.storage()
                .persistent()
                .set(&DataKey::UnresolvedProposalCount, &next_unresolved);
            extend_key_ttl(&env, &DataKey::UnresolvedProposalCount);
        }
        ProposalFinalized {
            proposal_id,
            approved,
            yes_votes: proposal.yes_votes,
            no_votes: proposal.no_votes,
        }
        .publish(&env);
        Ok(approved)
    }

    pub fn execute_expense(env: Env, proposal_id: u32) -> Result<(), CircleFundError> {
        let cfg = config(&env)?;
        // An approved proposal may still execute after the cycle end, but close_cycle
        // remains blocked until it is executed, so no transfer can occur after closure.
        if status(&env)? != CircleStatus::Active {
            return Err(CircleFundError::InvalidState);
        }
        let mut proposal: ExpenseProposal = env
            .storage()
            .persistent()
            .get(&DataKey::Proposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)?;
        if proposal.status != ProposalStatus::Approved {
            return Err(CircleFundError::ProposalNotApproved);
        }
        let pool = total_pool(&env);
        if proposal.amount > pool {
            return Err(CircleFundError::InsufficientFunds);
        }
        allocate_expense(&env, proposal.amount, pool)?;
        TokenClient::new(&env, &cfg.asset).transfer(
            &env.current_contract_address(),
            &proposal.recipient,
            &proposal.amount,
        );
        let new_pool = pool
            .checked_sub(proposal.amount)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::TotalPool, &new_pool);
        extend_key_ttl(&env, &DataKey::TotalPool);
        proposal.status = ProposalStatus::Executed;
        env.storage()
            .persistent()
            .set(&DataKey::Proposal(proposal_id), &proposal);
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        let unresolved: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::UnresolvedProposalCount)
            .unwrap_or(0);
        let next_unresolved = unresolved
            .checked_sub(1)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedProposalCount, &next_unresolved);
        extend_key_ttl(&env, &DataKey::UnresolvedProposalCount);
        ExpenseExecuted {
            proposal_id,
            recipient: proposal.recipient,
            amount: proposal.amount,
        }
        .publish(&env);
        Ok(())
    }

    pub fn close_cycle(env: Env) -> Result<(), CircleFundError> {
        let cfg = config(&env)?;
        if env.ledger().timestamp() < cfg.end_at || status(&env)? != CircleStatus::Active {
            return Err(CircleFundError::InvalidState);
        }
        let unresolved: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::UnresolvedProposalCount)
            .unwrap_or(0);
        if unresolved > 0 {
            return Err(CircleFundError::UnresolvedProposal);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let mut i = 0;
        while i < count {
            extend_key_ttl(&env, &DataKey::MemberAt(i));
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(i))
                .ok_or(CircleFundError::NotInitialized)?;
            let record = member(&env, &wallet)?;
            env.storage()
                .persistent()
                .set(&DataKey::Entitlement(wallet.clone()), &record.net_balance);
            extend_key_ttl(&env, &DataKey::Entitlement(wallet));
            i += 1;
        }
        env.storage().persistent().set(
            &DataKey::Status,
            &if count == 0 {
                CircleStatus::Closed
            } else {
                CircleStatus::Closing
            },
        );
        extend_key_ttl(&env, &DataKey::Status);
        CycleClosed {
            distributable: total_pool(&env),
            member_count: count,
        }
        .publish(&env);
        Ok(())
    }

    pub fn claim_payout(env: Env, wallet: Address) -> Result<i128, CircleFundError> {
        wallet.require_auth();
        if status(&env)? != CircleStatus::Closing {
            return Err(CircleFundError::InvalidState);
        }
        let mut record = require_active_member(&env, &wallet)?;
        if record.claimed {
            return Err(CircleFundError::AlreadyClaimed);
        }
        extend_key_ttl(&env, &DataKey::Entitlement(wallet.clone()));
        let amount: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Entitlement(wallet.clone()))
            .ok_or(CircleFundError::NotMember)?;
        let cfg = config(&env)?;
        let new_paid = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::TotalPaidOut)
            .unwrap_or(0)
            .checked_add(amount)
            .ok_or(CircleFundError::Arithmetic)?;
        if new_paid > total_pool(&env) {
            return Err(CircleFundError::InsufficientFunds);
        }
        record.claimed = true;
        env.storage()
            .persistent()
            .set(&DataKey::Member(wallet.clone()), &record);
        extend_key_ttl(&env, &DataKey::Member(wallet.clone()));
        env.storage()
            .persistent()
            .set(&DataKey::TotalPaidOut, &new_paid);
        extend_key_ttl(&env, &DataKey::TotalPaidOut);
        if amount > 0 {
            TokenClient::new(&env, &cfg.asset).transfer(
                &env.current_contract_address(),
                &wallet,
                &amount,
            );
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let mut all_claimed = true;
        let mut i = 0;
        while i < count {
            extend_key_ttl(&env, &DataKey::MemberAt(i));
            let other: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(i))
                .ok_or(CircleFundError::NotInitialized)?;
            if !member(&env, &other)?.claimed {
                all_claimed = false;
                break;
            }
            i += 1;
        }
        if all_claimed {
            env.storage()
                .persistent()
                .set(&DataKey::Status, &CircleStatus::Closed);
            extend_key_ttl(&env, &DataKey::Status);
        }
        PayoutClaimed {
            member: wallet,
            amount,
        }
        .publish(&env);
        Ok(amount)
    }

    pub fn get_config(env: Env) -> Result<CircleConfig, CircleFundError> {
        config(&env)
    }

    pub fn get_member(env: Env, wallet: Address) -> Result<Member, CircleFundError> {
        member(&env, &wallet)
    }

    pub fn get_proposal(env: Env, proposal_id: u32) -> Result<ExpenseProposal, CircleFundError> {
        config(&env)?;
        extend_key_ttl(&env, &DataKey::Proposal(proposal_id));
        env.storage()
            .persistent()
            .get(&DataKey::Proposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)
    }

    pub fn get_status(env: Env) -> Result<CircleStatus, CircleFundError> {
        status(&env)
    }

    pub fn get_total_pool(env: Env) -> Result<i128, CircleFundError> {
        config(&env)?;
        Ok(total_pool(&env))
    }

    pub fn get_member_count(env: Env) -> Result<u32, CircleFundError> {
        config(&env)?;
        Ok(env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0))
    }

    pub fn get_total_paid_out(env: Env) -> Result<i128, CircleFundError> {
        config(&env)?;
        Ok(env
            .storage()
            .persistent()
            .get(&DataKey::TotalPaidOut)
            .unwrap_or(0))
    }
}

#[cfg(test)]
mod test;
