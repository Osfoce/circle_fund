#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token::TokenClient,
    Address, Env, Map, String, Vec, U256,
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
    InvalidPage = 22,
    InvalidPeriod = 23,
    MemberSuspended = 24,
}

// Keep active state for several months. Any later contract interaction refreshes
// entries whose remaining TTL has fallen below the low watermark.
const STORAGE_TTL_LOW_WATERMARK: u32 = 100_000;
const STORAGE_TTL_TARGET: u32 = 5_000_000;
const MAX_MEMBERS: u32 = 20;
const MIN_MEMBERS: u32 = 3;
const MAX_PAGE_SIZE: u32 = 20;
const APPROVED_QUORUM_BPS: u32 = 5_001;
const APPROVED_APPROVAL_BPS: u32 = 6_667;
const APPROVED_VOTE_WINDOW_SECONDS: u64 = 172_800;
const APPROVED_MAX_EXPENSE_BPS: u32 = 2_000;
const TESTNET_USDC_SAC: &str = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum CircleStatus {
    Setup,
    Active,
    Cancelling,
    Closing,
    Closed,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum MemberStatus {
    Active,
    Removed,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ExpenseCategory {
    FoodAndGroceries,
    Utilities,
    Healthcare,
    Transportation,
    RentAndAccommodation,
    Emergency,
    Maintenance,
    Other,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum LifecycleKind {
    Removal,
    Cancellation,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum LifecycleProposalStatus {
    Open,
    Approved,
    Rejected,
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
    pub organizer_consent_version: u32,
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
    pub next_period_id: u32,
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
    pub category: ExpenseCategory,
    pub evidence: Option<String>,
    pub deadline: u64,
    pub yes_votes: u32,
    pub no_votes: u32,
    pub status: ProposalStatus,
}

#[contracttype]
#[derive(Clone)]
pub struct LifecycleProposal {
    pub proposer: Address,
    pub target: Option<Address>,
    pub reason: String,
    pub deadline: u64,
    pub kind: LifecycleKind,
    pub yes_votes: u32,
    pub no_votes: u32,
    pub status: LifecycleProposalStatus,
}

#[contracttype]
#[derive(Clone)]
pub struct AccountingSummary {
    pub total_contributed: i128,
    pub total_expenses: i128,
    pub distributable: i128,
    pub total_claimed: i128,
    pub outstanding_claims: i128,
    pub contract_balance: i128,
    pub residual: i128,
}

#[contracttype]
#[derive(Clone)]
pub struct MemberContributionSummary {
    pub paid_total: i128,
    pub periods_paid: u32,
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
    Distributable,
    TotalContributed,
    TotalExpenses,
    TotalPaidOut,
    Entitlement(Address),
    FirstPeriod,
    LifecycleProposalCount,
    UnresolvedLifecycleCount,
    LifecycleProposal(u32),
    LifecycleVote(u32, Address),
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
    pub description: String,
    pub category: ExpenseCategory,
    pub evidence: Option<String>,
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

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CircleActivated {
    #[topic]
    pub organizer: Address,
    pub member_count: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ResidualFundsWithdrawn {
    #[topic]
    pub organizer: Address,
    pub amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LifecycleProposalCreated {
    #[topic]
    pub proposal_id: u32,
    pub proposer: Address,
    pub kind: LifecycleKind,
    pub target: Option<Address>,
    pub deadline: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LifecycleVoteCast {
    #[topic]
    pub proposal_id: u32,
    #[topic]
    pub voter: Address,
    pub approve: bool,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MemberRemoved {
    #[topic]
    pub member: Address,
    pub proposal_id: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CircleCancelled {
    #[topic]
    pub proposal_id: u32,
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
        DataKey::Distributable,
        DataKey::TotalContributed,
        DataKey::TotalExpenses,
        DataKey::TotalPaidOut,
        DataKey::FirstPeriod,
        DataKey::LifecycleProposalCount,
        DataKey::UnresolvedLifecycleCount,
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

fn civil_from_days(days_since_epoch: u64) -> (u32, u32, u32) {
    let z = days_since_epoch + 719_468;
    let era = z / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let mut year = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    if month <= 2 {
        year += 1;
    }
    (year as u32, month as u32, day as u32)
}

fn period_id_at(timestamp: u64) -> u32 {
    let (year, month, _) = civil_from_days(timestamp / 86_400);
    year * 100 + month
}

fn period_start(period_id: u32) -> Result<u64, CircleFundError> {
    let year = period_id / 100;
    let month = period_id % 100;
    if year < 1970 || !(1..=12).contains(&month) {
        return Err(CircleFundError::InvalidPeriod);
    }
    let y = year as u64 - u64::from(month <= 2);
    let era = y / 400;
    let yoe = y - era * 400;
    let adjusted_month = if month > 2 {
        month as u64 - 3
    } else {
        month as u64 + 9
    };
    let doy = (153 * adjusted_month + 2) / 5;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146_097 + doe - 719_468;
    days.checked_mul(86_400).ok_or(CircleFundError::Arithmetic)
}

fn next_period(period_id: u32) -> Result<u32, CircleFundError> {
    let year = period_id / 100;
    let month = period_id % 100;
    if year < 1970 || !(1..=12).contains(&month) {
        return Err(CircleFundError::InvalidPeriod);
    }
    Ok(if month == 12 {
        (year + 1) * 100 + 1
    } else {
        year * 100 + month + 1
    })
}

fn first_contribution_period(start_at: u64) -> Result<u32, CircleFundError> {
    let current = period_id_at(start_at);
    let first_day = period_start(current)?;
    let deadline = first_day + 5 * 86_400;
    if start_at >= deadline {
        next_period(current)
    } else {
        Ok(current)
    }
}

fn voting_suspended(env: &Env, record: &Member) -> Result<bool, CircleFundError> {
    let unpaid_period = period_start(record.next_period_id)?;
    let suspension_at = unpaid_period
        .checked_add(10 * 86_400)
        .ok_or(CircleFundError::Arithmetic)?;
    Ok(env.ledger().timestamp() >= suspension_at)
}

fn eligible_voter_count(env: &Env, count: u32) -> Result<u32, CircleFundError> {
    let mut eligible = 0u32;
    let mut index = 0u32;
    while index < count {
        let wallet: Address = env
            .storage()
            .persistent()
            .get(&DataKey::MemberAt(index))
            .ok_or(CircleFundError::NotInitialized)?;
        let record = member(env, &wallet)?;
        if record.status == MemberStatus::Active && !voting_suspended(env, &record)? {
            eligible = eligible.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
        }
        index += 1;
    }
    Ok(eligible)
}

fn admitted_member_count(env: &Env, count: u32) -> Result<u32, CircleFundError> {
    let mut admitted = 0u32;
    let mut index = 0u32;
    while index < count {
        let wallet: Address = env
            .storage()
            .persistent()
            .get(&DataKey::MemberAt(index))
            .ok_or(CircleFundError::NotInitialized)?;
        if member(env, &wallet)?.status != MemberStatus::Removed {
            admitted = admitted.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
        }
        index += 1;
    }
    Ok(admitted)
}

fn eligible_removal_voters(
    env: &Env,
    count: u32,
    target: Option<&Address>,
) -> Result<u32, CircleFundError> {
    let mut eligible = 0u32;
    let mut index = 0u32;
    while index < count {
        let wallet: Address = env
            .storage()
            .persistent()
            .get(&DataKey::MemberAt(index))
            .ok_or(CircleFundError::NotInitialized)?;
        let record = member(env, &wallet)?;
        if record.status == MemberStatus::Active
            && target != Some(&wallet)
            && !voting_suspended(env, &record)?
        {
            eligible = eligible.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
        }
        index += 1;
    }
    Ok(eligible)
}

fn create_lifecycle_proposal(
    env: &Env,
    proposer: Address,
    target: Option<Address>,
    reason: String,
    kind: LifecycleKind,
) -> Result<u32, CircleFundError> {
    let deadline = env
        .ledger()
        .timestamp()
        .checked_add(APPROVED_VOTE_WINDOW_SECONDS)
        .ok_or(CircleFundError::Arithmetic)?;
    let count: u32 = env
        .storage()
        .persistent()
        .get(&DataKey::LifecycleProposalCount)
        .unwrap_or(0);
    let proposal_id = count.checked_add(1).ok_or(CircleFundError::Arithmetic)?;
    let proposal = LifecycleProposal {
        proposer: proposer.clone(),
        target: target.clone(),
        reason,
        deadline,
        kind,
        yes_votes: 0,
        no_votes: 0,
        status: LifecycleProposalStatus::Open,
    };
    env.storage()
        .persistent()
        .set(&DataKey::LifecycleProposal(proposal_id), &proposal);
    extend_key_ttl(env, &DataKey::LifecycleProposal(proposal_id));
    env.storage()
        .persistent()
        .set(&DataKey::LifecycleProposalCount, &proposal_id);
    extend_key_ttl(env, &DataKey::LifecycleProposalCount);
    let unresolved: u32 = env
        .storage()
        .persistent()
        .get(&DataKey::UnresolvedLifecycleCount)
        .unwrap_or(0);
    let unresolved = unresolved
        .checked_add(1)
        .ok_or(CircleFundError::Arithmetic)?;
    env.storage()
        .persistent()
        .set(&DataKey::UnresolvedLifecycleCount, &unresolved);
    extend_key_ttl(env, &DataKey::UnresolvedLifecycleCount);
    LifecycleProposalCreated {
        proposal_id,
        proposer,
        kind,
        target,
        deadline,
    }
    .publish(env);
    Ok(proposal_id)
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
            || cfg.organizer_consent_version != cfg.consent_version
            || cfg.start_at <= env.ledger().timestamp()
            || cfg.start_at >= cfg.end_at
            || cfg.end_at <= env.ledger().timestamp()
            || cfg.max_members < MIN_MEMBERS
            || cfg.max_members > MAX_MEMBERS
            || cfg.quorum_bps != APPROVED_QUORUM_BPS
            || cfg.approval_bps != APPROVED_APPROVAL_BPS
            || cfg.vote_window_seconds != APPROVED_VOTE_WINDOW_SECONDS
            || cfg.max_expense_bps != APPROVED_MAX_EXPENSE_BPS
        {
            return Err(CircleFundError::InvalidConfig);
        }

        if !cfg!(test)
            && cfg.asset != Address::from_string(&String::from_str(&env, TESTNET_USDC_SAC))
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
            consent_version: cfg.organizer_consent_version,
            end_at: cfg.end_at,
        }
        .publish(&env);

        env.storage().persistent().set(&DataKey::Config, &cfg);
        extend_key_ttl(&env, &DataKey::Config);
        env.storage()
            .persistent()
            .set(&DataKey::Status, &CircleStatus::Setup);
        extend_key_ttl(&env, &DataKey::Status);
        let first_period = first_contribution_period(cfg.start_at)?;
        env.storage()
            .persistent()
            .set(&DataKey::FirstPeriod, &first_period);
        extend_key_ttl(&env, &DataKey::FirstPeriod);
        let organizer_record = Member {
            wallet: cfg.organizer.clone(),
            consent_version: cfg.organizer_consent_version,
            contributed: 0,
            net_balance: 0,
            period_ids: Map::new(&env),
            next_period_id: first_period,
            claimed: false,
            status: MemberStatus::Active,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Member(cfg.organizer.clone()), &organizer_record);
        extend_key_ttl(&env, &DataKey::Member(cfg.organizer.clone()));
        env.storage()
            .persistent()
            .set(&DataKey::MemberAt(0), &cfg.organizer);
        extend_key_ttl(&env, &DataKey::MemberAt(0));
        env.storage().persistent().set(&DataKey::MemberCount, &1u32);
        extend_key_ttl(&env, &DataKey::MemberCount);
        env.storage()
            .persistent()
            .set(&DataKey::ProposalCount, &0u32);
        extend_key_ttl(&env, &DataKey::ProposalCount);
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedProposalCount, &0u32);
        extend_key_ttl(&env, &DataKey::UnresolvedProposalCount);
        env.storage()
            .persistent()
            .set(&DataKey::LifecycleProposalCount, &0u32);
        extend_key_ttl(&env, &DataKey::LifecycleProposalCount);
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedLifecycleCount, &0u32);
        extend_key_ttl(&env, &DataKey::UnresolvedLifecycleCount);
        env.storage().persistent().set(&DataKey::TotalPool, &0i128);
        extend_key_ttl(&env, &DataKey::TotalPool);
        env.storage()
            .persistent()
            .set(&DataKey::Distributable, &0i128);
        extend_key_ttl(&env, &DataKey::Distributable);
        env.storage()
            .persistent()
            .set(&DataKey::TotalContributed, &0i128);
        extend_key_ttl(&env, &DataKey::TotalContributed);
        env.storage()
            .persistent()
            .set(&DataKey::TotalExpenses, &0i128);
        extend_key_ttl(&env, &DataKey::TotalExpenses);
        env.storage()
            .persistent()
            .set(&DataKey::TotalPaidOut, &0i128);
        extend_key_ttl(&env, &DataKey::TotalPaidOut);
        MemberJoined {
            member: cfg.organizer,
            consent_version: cfg.organizer_consent_version,
        }
        .publish(&env);
        Ok(())
    }

    pub fn start_circle(env: Env, organizer: Address) -> Result<(), CircleFundError> {
        organizer.require_auth();
        let cfg = config(&env)?;
        if organizer != cfg.organizer || status(&env)? != CircleStatus::Setup {
            return Err(CircleFundError::InvalidState);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        if count < MIN_MEMBERS
            || count > cfg.max_members
            || env.ledger().timestamp() > cfg.start_at
            || env.ledger().timestamp() >= cfg.end_at
        {
            return Err(CircleFundError::InvalidState);
        }
        let mut index = 0;
        while index < count {
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(index))
                .ok_or(CircleFundError::NotInitialized)?;
            let record = member(&env, &wallet)?;
            if record.consent_version != cfg.consent_version {
                return Err(CircleFundError::ConsentMismatch);
            }
            index += 1;
        }
        env.storage()
            .persistent()
            .set(&DataKey::Status, &CircleStatus::Active);
        extend_key_ttl(&env, &DataKey::Status);
        CircleActivated {
            organizer,
            member_count: count,
        }
        .publish(&env);
        Ok(())
    }

    pub fn propose_member_removal(
        env: Env,
        proposer: Address,
        target: Address,
        reason: String,
    ) -> Result<u32, CircleFundError> {
        proposer.require_auth();
        config(&env)?;
        if status(&env)? != CircleStatus::Active
            || proposer == target
            || reason.len() == 0
            || env
                .storage()
                .persistent()
                .get::<_, u32>(&DataKey::UnresolvedProposalCount)
                .unwrap_or(0)
                != 0
            || env
                .storage()
                .persistent()
                .get::<_, u32>(&DataKey::UnresolvedLifecycleCount)
                .unwrap_or(0)
                != 0
        {
            return Err(CircleFundError::InvalidState);
        }
        require_active_member(&env, &proposer)?;
        require_active_member(&env, &target)?;
        create_lifecycle_proposal(&env, proposer, Some(target), reason, LifecycleKind::Removal)
    }

    pub fn propose_cancellation(
        env: Env,
        proposer: Address,
        reason: String,
    ) -> Result<u32, CircleFundError> {
        proposer.require_auth();
        config(&env)?;
        if status(&env)? != CircleStatus::Active
            || reason.len() == 0
            || env
                .storage()
                .persistent()
                .get::<_, i128>(&DataKey::TotalContributed)
                .unwrap_or(0)
                != 0
            || env
                .storage()
                .persistent()
                .get::<_, u32>(&DataKey::UnresolvedLifecycleCount)
                .unwrap_or(0)
                != 0
        {
            return Err(CircleFundError::InvalidState);
        }
        require_active_member(&env, &proposer)?;
        env.storage()
            .persistent()
            .set(&DataKey::Status, &CircleStatus::Cancelling);
        extend_key_ttl(&env, &DataKey::Status);
        create_lifecycle_proposal(&env, proposer, None, reason, LifecycleKind::Cancellation)
    }

    pub fn vote_lifecycle(
        env: Env,
        voter: Address,
        proposal_id: u32,
        approve: bool,
    ) -> Result<(), CircleFundError> {
        voter.require_auth();
        config(&env)?;
        let mut proposal: LifecycleProposal = env
            .storage()
            .persistent()
            .get(&DataKey::LifecycleProposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)?;
        if proposal.status != LifecycleProposalStatus::Open {
            return Err(CircleFundError::ProposalNotOpen);
        }
        if env.ledger().timestamp() >= proposal.deadline {
            return Err(CircleFundError::VoteWindowClosed);
        }
        if proposal.kind == LifecycleKind::Cancellation {
            if status(&env)? != CircleStatus::Cancelling {
                return Err(CircleFundError::InvalidState);
            }
            require_active_member(&env, &voter)?;
        } else {
            if status(&env)? != CircleStatus::Active || proposal.target.as_ref() == Some(&voter) {
                return Err(CircleFundError::InvalidState);
            }
            let record = require_active_member(&env, &voter)?;
            if voting_suspended(&env, &record)? {
                return Err(CircleFundError::MemberSuspended);
            }
        }
        let vote_key = DataKey::LifecycleVote(proposal_id, voter.clone());
        if env.storage().persistent().has(&vote_key) {
            return Err(CircleFundError::VoteAlreadyCast);
        }
        if approve {
            proposal.yes_votes = proposal
                .yes_votes
                .checked_add(1)
                .ok_or(CircleFundError::Arithmetic)?;
        } else {
            proposal.no_votes = proposal
                .no_votes
                .checked_add(1)
                .ok_or(CircleFundError::Arithmetic)?;
        }
        env.storage()
            .persistent()
            .set(&DataKey::LifecycleProposal(proposal_id), &proposal);
        extend_key_ttl(&env, &DataKey::LifecycleProposal(proposal_id));
        env.storage().persistent().set(&vote_key, &approve);
        extend_key_ttl(&env, &vote_key);
        LifecycleVoteCast {
            proposal_id,
            voter,
            approve,
        }
        .publish(&env);
        Ok(())
    }

    pub fn finalize_lifecycle_proposal(
        env: Env,
        proposal_id: u32,
    ) -> Result<bool, CircleFundError> {
        config(&env)?;
        let mut proposal: LifecycleProposal = env
            .storage()
            .persistent()
            .get(&DataKey::LifecycleProposal(proposal_id))
            .ok_or(CircleFundError::InvalidProposal)?;
        if proposal.status != LifecycleProposalStatus::Open {
            return Err(CircleFundError::ProposalNotOpen);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let electorate = if proposal.kind == LifecycleKind::Cancellation {
            admitted_member_count(&env, count)?
        } else {
            eligible_removal_voters(&env, count, proposal.target.as_ref())?
        };
        let required_yes = if proposal.kind == LifecycleKind::Cancellation {
            electorate / 2 + 1
        } else {
            (2 * electorate + 2) / 3
        };
        let cast = proposal
            .yes_votes
            .checked_add(proposal.no_votes)
            .ok_or(CircleFundError::Arithmetic)?;
        let approved = electorate > 0 && proposal.yes_votes >= required_yes;
        let rejected =
            (cast >= electorate || env.ledger().timestamp() >= proposal.deadline) && !approved;
        if !approved && !rejected {
            return Ok(false);
        }
        proposal.status = if approved {
            LifecycleProposalStatus::Approved
        } else {
            LifecycleProposalStatus::Rejected
        };
        env.storage()
            .persistent()
            .set(&DataKey::LifecycleProposal(proposal_id), &proposal);
        let unresolved: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::UnresolvedLifecycleCount)
            .unwrap_or(0);
        let unresolved = unresolved
            .checked_sub(1)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::UnresolvedLifecycleCount, &unresolved);
        if approved {
            if proposal.kind == LifecycleKind::Cancellation {
                env.storage()
                    .persistent()
                    .set(&DataKey::Status, &CircleStatus::Closed);
                CircleCancelled { proposal_id }.publish(&env);
            } else if let Some(target) = proposal.target {
                let mut record = member(&env, &target)?;
                record.status = MemberStatus::Removed;
                env.storage()
                    .persistent()
                    .set(&DataKey::Member(target.clone()), &record);
                MemberRemoved {
                    member: target,
                    proposal_id,
                }
                .publish(&env);
            }
        } else if proposal.kind == LifecycleKind::Cancellation {
            env.storage()
                .persistent()
                .set(&DataKey::Status, &CircleStatus::Active);
        }
        extend_key_ttl(&env, &DataKey::UnresolvedLifecycleCount);
        extend_key_ttl(&env, &DataKey::Status);
        Ok(approved)
    }

    pub fn join(
        env: Env,
        wallet: Address,
        accepted_consent_version: u32,
    ) -> Result<(), CircleFundError> {
        wallet.require_auth();
        let cfg = config(&env)?;
        if status(&env)? != CircleStatus::Setup || env.ledger().timestamp() >= cfg.start_at {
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
            next_period_id: env
                .storage()
                .persistent()
                .get(&DataKey::FirstPeriod)
                .ok_or(CircleFundError::NotInitialized)?,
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
        if env
            .storage()
            .persistent()
            .get::<_, u32>(&DataKey::UnresolvedLifecycleCount)
            .unwrap_or(0)
            > 0
        {
            return Err(CircleFundError::InvalidState);
        }
        let mut record = require_active_member(&env, &wallet)?;
        if amount != cfg.contribution_amount {
            return Err(CircleFundError::InvalidAmount);
        }
        let first_period: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::FirstPeriod)
            .ok_or(CircleFundError::NotInitialized)?;
        if period_id < first_period
            || period_id > period_id_at(env.ledger().timestamp())
            || period_start(period_id)? >= cfg.end_at
            || period_id != record.next_period_id
        {
            return Err(CircleFundError::InvalidPeriod);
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
        record.next_period_id = next_period(period_id)?;
        env.storage()
            .persistent()
            .set(&DataKey::Member(wallet.clone()), &record);
        env.storage()
            .persistent()
            .set(&DataKey::TotalPool, &new_pool);
        let contributed = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::TotalContributed)
            .unwrap_or(0)
            .checked_add(amount)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::TotalContributed, &contributed);
        extend_key_ttl(&env, &DataKey::TotalContributed);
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
        category: ExpenseCategory,
        evidence: Option<String>,
    ) -> Result<u32, CircleFundError> {
        proposer.require_auth();
        let cfg = config(&env)?;
        if status(&env)? != CircleStatus::Active || !within_cycle(&env, &cfg) {
            return Err(CircleFundError::InvalidState);
        }
        if env
            .storage()
            .persistent()
            .get::<_, u32>(&DataKey::UnresolvedLifecycleCount)
            .unwrap_or(0)
            > 0
        {
            return Err(CircleFundError::InvalidState);
        }
        require_active_member(&env, &proposer)?;
        if description.len() == 0 {
            return Err(CircleFundError::InvalidProposal);
        }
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
            description: description.clone(),
            category,
            evidence: evidence.clone(),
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
            description,
            category,
            evidence,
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
        let voter_record = require_active_member(&env, &voter)?;
        if voting_suspended(&env, &voter_record)? {
            return Err(CircleFundError::MemberSuspended);
        }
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
        config(&env)?;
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
        let members = eligible_voter_count(&env, members)?;
        let cast = proposal
            .yes_votes
            .checked_add(proposal.no_votes)
            .ok_or(CircleFundError::Arithmetic)?;
        let quorum_met = (cast as u64) * 2 > members as u64;
        let approval_met = cast > 0 && (proposal.yes_votes as u64) * 3 >= (cast as u64) * 2;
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

    pub fn execute_expense(
        env: Env,
        executor: Address,
        proposal_id: u32,
    ) -> Result<(), CircleFundError> {
        executor.require_auth();
        let cfg = config(&env)?;
        // An approved proposal may still execute after the cycle end, but close_cycle
        // remains blocked until it is executed, so no transfer can occur after closure.
        if status(&env)? != CircleStatus::Active {
            return Err(CircleFundError::InvalidState);
        }
        require_active_member(&env, &executor)?;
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
        let expenses = env
            .storage()
            .persistent()
            .get::<_, i128>(&DataKey::TotalExpenses)
            .unwrap_or(0)
            .checked_add(proposal.amount)
            .ok_or(CircleFundError::Arithmetic)?;
        env.storage()
            .persistent()
            .set(&DataKey::TotalExpenses, &expenses);
        extend_key_ttl(&env, &DataKey::TotalExpenses);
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
        let unresolved_lifecycle: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::UnresolvedLifecycleCount)
            .unwrap_or(0);
        if unresolved_lifecycle > 0 {
            return Err(CircleFundError::UnresolvedProposal);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let pool = total_pool(&env);
        let held = TokenClient::new(&env, &cfg.asset).balance(&env.current_contract_address());
        let distributable = pool.min(held);
        let mut allocated = 0i128;
        let mut positive_members = 0u32;
        let mut i = 0;
        while i < count {
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(i))
                .ok_or(CircleFundError::NotInitialized)?;
            let record = member(&env, &wallet)?;
            let entitlement = if pool > 0 {
                proportional_share(&env, distributable, record.net_balance, pool)?
            } else {
                0
            };
            allocated = allocated
                .checked_add(entitlement)
                .ok_or(CircleFundError::Arithmetic)?;
            if record.net_balance > 0 {
                positive_members += 1;
            }
            env.storage()
                .persistent()
                .set(&DataKey::Entitlement(wallet.clone()), &entitlement);
            extend_key_ttl(&env, &DataKey::Entitlement(wallet));
            i += 1;
        }
        let mut remainder = distributable
            .checked_sub(allocated)
            .ok_or(CircleFundError::Arithmetic)?;
        if remainder > positive_members as i128 {
            return Err(CircleFundError::Arithmetic);
        }
        let mut index = 0;
        while remainder > 0 && index < count {
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(index))
                .ok_or(CircleFundError::NotInitialized)?;
            let record = member(&env, &wallet)?;
            if record.net_balance > 0 {
                let key = DataKey::Entitlement(wallet);
                let value: i128 = env.storage().persistent().get(&key).unwrap_or(0);
                env.storage().persistent().set(&key, &(value + 1));
                remainder -= 1;
            }
            index += 1;
        }
        if remainder != 0 {
            return Err(CircleFundError::Arithmetic);
        }
        env.storage()
            .persistent()
            .set(&DataKey::Distributable, &distributable);
        extend_key_ttl(&env, &DataKey::Distributable);
        let mut all_claimed = true;
        let mut i = 0;
        while i < count {
            extend_key_ttl(&env, &DataKey::MemberAt(i));
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(i))
                .ok_or(CircleFundError::NotInitialized)?;
            let mut record = member(&env, &wallet)?;
            let entitlement: i128 = env
                .storage()
                .persistent()
                .get(&DataKey::Entitlement(wallet.clone()))
                .unwrap_or(0);
            if entitlement == 0 {
                record.claimed = true;
                env.storage()
                    .persistent()
                    .set(&DataKey::Member(wallet.clone()), &record);
                extend_key_ttl(&env, &DataKey::Member(wallet.clone()));
            } else {
                all_claimed = false;
            }
            i += 1;
        }
        env.storage().persistent().set(
            &DataKey::Status,
            &if all_claimed {
                CircleStatus::Closed
            } else {
                CircleStatus::Closing
            },
        );
        extend_key_ttl(&env, &DataKey::Status);
        CycleClosed {
            distributable,
            member_count: count,
        }
        .publish(&env);
        Ok(())
    }

    pub fn withdraw_residual(
        env: Env,
        organizer: Address,
        amount: i128,
    ) -> Result<(), CircleFundError> {
        organizer.require_auth();
        let cfg = config(&env)?;
        if organizer != cfg.organizer || status(&env)? != CircleStatus::Closed || amount <= 0 {
            return Err(CircleFundError::InvalidState);
        }
        let total_claimed: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::TotalPaidOut)
            .unwrap_or(0);
        let balance = TokenClient::new(&env, &cfg.asset).balance(&env.current_contract_address());
        let residual = balance
            .checked_sub(
                env.storage()
                    .persistent()
                    .get::<_, i128>(&DataKey::Distributable)
                    .unwrap_or(0)
                    .checked_sub(total_claimed)
                    .ok_or(CircleFundError::Arithmetic)?,
            )
            .ok_or(CircleFundError::Arithmetic)?;
        if amount > residual {
            return Err(CircleFundError::InsufficientFunds);
        }
        TokenClient::new(&env, &cfg.asset).transfer(
            &env.current_contract_address(),
            &organizer,
            &amount,
        );
        ResidualFundsWithdrawn { organizer, amount }.publish(&env);
        Ok(())
    }

    pub fn claim_payout(env: Env, wallet: Address) -> Result<i128, CircleFundError> {
        wallet.require_auth();
        if status(&env)? != CircleStatus::Closing {
            return Err(CircleFundError::InvalidState);
        }
        let mut record = member(&env, &wallet)?;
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
        let distributable: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Distributable)
            .unwrap_or(0);
        if new_paid > distributable {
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

    pub fn get_member_at(env: Env, index: u32) -> Result<Address, CircleFundError> {
        config(&env)?;
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        if index >= count {
            return Err(CircleFundError::NotMember);
        }
        extend_key_ttl(&env, &DataKey::MemberAt(index));
        env.storage()
            .persistent()
            .get(&DataKey::MemberAt(index))
            .ok_or(CircleFundError::NotMember)
    }

    pub fn get_members(env: Env, start: u32, limit: u32) -> Result<Vec<Address>, CircleFundError> {
        config(&env)?;
        if limit == 0 || limit > MAX_PAGE_SIZE {
            return Err(CircleFundError::InvalidPage);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let end = start.saturating_add(limit).min(count);
        let mut page = Vec::new(&env);
        let mut index = start.min(count);
        while index < end {
            extend_key_ttl(&env, &DataKey::MemberAt(index));
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&DataKey::MemberAt(index))
                .ok_or(CircleFundError::NotMember)?;
            page.push_back(wallet);
            index += 1;
        }
        Ok(page)
    }

    pub fn get_proposal_at(env: Env, index: u32) -> Result<u32, CircleFundError> {
        config(&env)?;
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::ProposalCount)
            .unwrap_or(0);
        if index >= count {
            return Err(CircleFundError::InvalidProposal);
        }
        index.checked_add(1).ok_or(CircleFundError::Arithmetic)
    }

    pub fn get_proposal_ids(env: Env, start: u32, limit: u32) -> Result<Vec<u32>, CircleFundError> {
        config(&env)?;
        if limit == 0 || limit > MAX_PAGE_SIZE {
            return Err(CircleFundError::InvalidPage);
        }
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::ProposalCount)
            .unwrap_or(0);
        let end = start.saturating_add(limit).min(count);
        let mut page = Vec::new(&env);
        let mut index = start.min(count);
        while index < end {
            page.push_back(index + 1);
            index += 1;
        }
        Ok(page)
    }

    pub fn get_vote(
        env: Env,
        proposal_id: u32,
        voter: Address,
    ) -> Result<VoteChoice, CircleFundError> {
        config(&env)?;
        let key = DataKey::Vote(proposal_id, voter);
        extend_key_ttl(&env, &key);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(CircleFundError::InvalidProposal)
    }

    pub fn get_contribution(
        env: Env,
        wallet: Address,
        period_id: u32,
    ) -> Result<Option<i128>, CircleFundError> {
        let cfg = config(&env)?;
        let record = member(&env, &wallet)?;
        Ok(if record.period_ids.get(period_id).unwrap_or(false) {
            Some(cfg.contribution_amount)
        } else {
            None
        })
    }

    pub fn get_member_contribution_summary(
        env: Env,
        wallet: Address,
    ) -> Result<MemberContributionSummary, CircleFundError> {
        let record = member(&env, &wallet)?;
        Ok(MemberContributionSummary {
            paid_total: record.contributed,
            periods_paid: record.period_ids.len(),
        })
    }

    pub fn get_voting_suspended(env: Env, wallet: Address) -> Result<bool, CircleFundError> {
        let record = require_active_member(&env, &wallet)?;
        voting_suspended(&env, &record)
    }

    pub fn get_lifecycle_proposal(
        env: Env,
        proposal_id: u32,
    ) -> Result<LifecycleProposal, CircleFundError> {
        config(&env)?;
        let key = DataKey::LifecycleProposal(proposal_id);
        extend_key_ttl(&env, &key);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(CircleFundError::InvalidProposal)
    }

    pub fn get_lifecycle_vote(
        env: Env,
        proposal_id: u32,
        voter: Address,
    ) -> Result<bool, CircleFundError> {
        config(&env)?;
        let key = DataKey::LifecycleVote(proposal_id, voter);
        extend_key_ttl(&env, &key);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(CircleFundError::InvalidProposal)
    }

    pub fn refresh_storage_ttl(env: Env) -> Result<u32, CircleFundError> {
        config(&env)?;
        let count: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::MemberCount)
            .unwrap_or(0);
        let mut refreshed = 0u32;
        let mut index = 0u32;
        while index < count {
            let at_key = DataKey::MemberAt(index);
            extend_key_ttl(&env, &at_key);
            let wallet: Address = env
                .storage()
                .persistent()
                .get(&at_key)
                .ok_or(CircleFundError::NotInitialized)?;
            extend_key_ttl(&env, &DataKey::Member(wallet.clone()));
            extend_key_ttl(&env, &DataKey::Entitlement(wallet));
            refreshed = refreshed
                .checked_add(1)
                .ok_or(CircleFundError::Arithmetic)?;
            index += 1;
        }
        Ok(refreshed)
    }

    pub fn get_claim_status(env: Env, wallet: Address) -> Result<bool, CircleFundError> {
        Ok(member(&env, &wallet)?.claimed)
    }

    pub fn get_payout_entitlement(env: Env, wallet: Address) -> Result<i128, CircleFundError> {
        config(&env)?;
        let key = DataKey::Entitlement(wallet);
        extend_key_ttl(&env, &key);
        env.storage()
            .persistent()
            .get(&key)
            .ok_or(CircleFundError::InvalidState)
    }

    pub fn get_accounting_summary(env: Env) -> Result<AccountingSummary, CircleFundError> {
        let cfg = config(&env)?;
        let distributable = match status(&env)? {
            CircleStatus::Closing | CircleStatus::Closed => env
                .storage()
                .persistent()
                .get(&DataKey::Distributable)
                .unwrap_or(0),
            _ => total_pool(&env),
        };
        let total_claimed: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::TotalPaidOut)
            .unwrap_or(0);
        let contract_balance =
            TokenClient::new(&env, &cfg.asset).balance(&env.current_contract_address());
        let outstanding_claims = distributable
            .checked_sub(total_claimed)
            .ok_or(CircleFundError::Arithmetic)?;
        Ok(AccountingSummary {
            total_contributed: env
                .storage()
                .persistent()
                .get(&DataKey::TotalContributed)
                .unwrap_or(0),
            total_expenses: env
                .storage()
                .persistent()
                .get(&DataKey::TotalExpenses)
                .unwrap_or(0),
            distributable,
            total_claimed,
            outstanding_claims,
            contract_balance,
            residual: contract_balance
                .checked_sub(outstanding_claims)
                .ok_or(CircleFundError::Arithmetic)?,
        })
    }
}

#[cfg(test)]
mod test;
