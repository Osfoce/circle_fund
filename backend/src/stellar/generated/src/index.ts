import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}





export interface Member {
  claimed: boolean;
  consent_version: u32;
  contributed: i128;
  net_balance: i128;
  next_period_id: u32;
  period_ids: Map<u32, boolean>;
  status: MemberStatus;
  wallet: string;
}


export type VoteChoice = {tag: "Approve", values: void} | {tag: "Reject", values: void};



export interface CircleConfig {
  approval_bps: u32;
  asset: string;
  consent_version: u32;
  contribution_amount: i128;
  end_at: u64;
  max_expense_bps: u32;
  max_members: u32;
  name: string;
  organizer: string;
  organizer_consent_version: u32;
  purpose: string;
  quorum_bps: u32;
  start_at: u64;
  vote_window_seconds: u64;
}

export type CircleStatus = {tag: "Setup", values: void} | {tag: "Active", values: void} | {tag: "Cancelling", values: void} | {tag: "Closing", values: void} | {tag: "Closed", values: void};

export type MemberStatus = {tag: "Active", values: void} | {tag: "Removed", values: void};


export type LifecycleKind = {tag: "Removal", values: void} | {tag: "Cancellation", values: void};




export type ProposalStatus = {tag: "Open", values: void} | {tag: "Approved", values: void} | {tag: "Rejected", values: void} | {tag: "Executed", values: void};

export const CircleFundError = {
  1: {message:"AlreadyInitialized"},
  2: {message:"NotInitialized"},
  3: {message:"InvalidConfig"},
  4: {message:"InvalidState"},
  5: {message:"NotMember"},
  6: {message:"AlreadyMember"},
  7: {message:"CircleFull"},
  8: {message:"ConsentMismatch"},
  9: {message:"InvalidAmount"},
  10: {message:"DuplicateContribution"},
  11: {message:"InvalidProposal"},
  12: {message:"ProposalNotOpen"},
  13: {message:"VoteAlreadyCast"},
  14: {message:"VoteWindowClosed"},
  15: {message:"ProposalNotApproved"},
  16: {message:"InsufficientFunds"},
  17: {message:"AlreadyClaimed"},
  18: {message:"Arithmetic"},
  19: {message:"UnresolvedProposal"},
  20: {message:"InvalidRecipient"},
  21: {message:"VoteWindowNotEnded"},
  22: {message:"InvalidPage"},
  23: {message:"InvalidPeriod"},
  24: {message:"MemberSuspended"}
}

export type ExpenseCategory = {tag: "FoodAndGroceries", values: void} | {tag: "Utilities", values: void} | {tag: "Healthcare", values: void} | {tag: "Transportation", values: void} | {tag: "RentAndAccommodation", values: void} | {tag: "Emergency", values: void} | {tag: "Maintenance", values: void} | {tag: "Other", values: void};


export interface ExpenseProposal {
  amount: i128;
  category: ExpenseCategory;
  deadline: u64;
  description: string;
  evidence: Option<string>;
  no_votes: u32;
  proposer: string;
  recipient: string;
  status: ProposalStatus;
  yes_votes: u32;
}






export interface AccountingSummary {
  contract_balance: i128;
  distributable: i128;
  outstanding_claims: i128;
  residual: i128;
  total_claimed: i128;
  total_contributed: i128;
  total_expenses: i128;
}


export interface LifecycleProposal {
  deadline: u64;
  kind: LifecycleKind;
  no_votes: u32;
  proposer: string;
  reason: string;
  status: LifecycleProposalStatus;
  target: Option<string>;
  yes_votes: u32;
}





export type LifecycleProposalStatus = {tag: "Open", values: void} | {tag: "Approved", values: void} | {tag: "Rejected", values: void};



export interface MemberContributionSummary {
  paid_total: i128;
  periods_paid: u32;
}

export interface Client {
  /**
   * Construct and simulate a join transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  join: ({wallet, accepted_consent_version}: {wallet: string, accepted_consent_version: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a vote transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  vote: ({voter, proposal_id, choice}: {voter: string, proposal_id: u32, choice: VoteChoice}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_vote transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_vote: ({proposal_id, voter}: {proposal_id: u32, voter: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<VoteChoice>>>

  /**
   * Construct and simulate a contribute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  contribute: ({wallet, amount, period_id}: {wallet: string, amount: i128, period_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_config transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_config: (options?: MethodOptions) => Promise<AssembledTransaction<Result<CircleConfig>>>

  /**
   * Construct and simulate a get_member transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_member: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Member>>>

  /**
   * Construct and simulate a get_status transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_status: (options?: MethodOptions) => Promise<AssembledTransaction<Result<CircleStatus>>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  initialize: ({cfg}: {cfg: CircleConfig}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a close_cycle transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  close_cycle: (options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_members transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_members: ({start, limit}: {start: u32, limit: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<string>>>>

  /**
   * Construct and simulate a claim_payout transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  claim_payout: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a get_proposal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_proposal: ({proposal_id}: {proposal_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<ExpenseProposal>>>

  /**
   * Construct and simulate a start_circle transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  start_circle: ({organizer}: {organizer: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_member_at transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_member_at: ({index}: {index: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<string>>>

  /**
   * Construct and simulate a get_total_pool transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_total_pool: (options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a vote_lifecycle transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  vote_lifecycle: ({voter, proposal_id, approve}: {voter: string, proposal_id: u32, approve: boolean}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a execute_expense transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  execute_expense: ({executor, proposal_id}: {executor: string, proposal_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_proposal_at transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_proposal_at: ({index}: {index: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a propose_expense transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  propose_expense: ({proposer, recipient, amount, description, category, evidence}: {proposer: string, recipient: string, amount: i128, description: string, category: ExpenseCategory, evidence: Option<string>}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a get_claim_status transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_claim_status: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<boolean>>>

  /**
   * Construct and simulate a get_contribution transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_contribution: ({wallet, period_id}: {wallet: string, period_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Option<i128>>>>

  /**
   * Construct and simulate a get_member_count transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_member_count: (options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a get_proposal_ids transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_proposal_ids: ({start, limit}: {start: u32, limit: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Array<u32>>>>

  /**
   * Construct and simulate a finalize_proposal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  finalize_proposal: ({proposal_id}: {proposal_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<boolean>>>

  /**
   * Construct and simulate a withdraw_residual transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  withdraw_residual: ({organizer, amount}: {organizer: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_lifecycle_vote transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_lifecycle_vote: ({proposal_id, voter}: {proposal_id: u32, voter: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<boolean>>>

  /**
   * Construct and simulate a get_total_paid_out transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_total_paid_out: (options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a refresh_storage_ttl transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  refresh_storage_ttl: (options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a get_voting_suspended transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_voting_suspended: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<boolean>>>

  /**
   * Construct and simulate a propose_cancellation transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  propose_cancellation: ({proposer, reason}: {proposer: string, reason: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a get_accounting_summary transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_accounting_summary: (options?: MethodOptions) => Promise<AssembledTransaction<Result<AccountingSummary>>>

  /**
   * Construct and simulate a get_lifecycle_proposal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_lifecycle_proposal: ({proposal_id}: {proposal_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<LifecycleProposal>>>

  /**
   * Construct and simulate a get_payout_entitlement transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_payout_entitlement: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<i128>>>

  /**
   * Construct and simulate a propose_member_removal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  propose_member_removal: ({proposer, target, reason}: {proposer: string, target: string, reason: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u32>>>

  /**
   * Construct and simulate a finalize_lifecycle_proposal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  finalize_lifecycle_proposal: ({proposal_id}: {proposal_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Result<boolean>>>

  /**
   * Construct and simulate a get_member_contribution_summary transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_member_contribution_summary: ({wallet}: {wallet: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<MemberContributionSummary>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAABk1lbWJlcgAAAAAACAAAAAAAAAAHY2xhaW1lZAAAAAABAAAAAAAAAA9jb25zZW50X3ZlcnNpb24AAAAABAAAAAAAAAALY29udHJpYnV0ZWQAAAAACwAAAAAAAAALbmV0X2JhbGFuY2UAAAAACwAAAAAAAAAObmV4dF9wZXJpb2RfaWQAAAAAAAQAAAAAAAAACnBlcmlvZF9pZHMAAAAAA+wAAAAEAAAAAQAAAAAAAAAGc3RhdHVzAAAAAAfQAAAADE1lbWJlclN0YXR1cwAAAAAAAAAGd2FsbGV0AAAAAAAT",
        "AAAABQAAAAAAAAAAAAAACFZvdGVDYXN0AAAAAQAAAAl2b3RlX2Nhc3QAAAAAAAADAAAAAAAAAAtwcm9wb3NhbF9pZAAAAAAEAAAAAQAAAAAAAAAFdm90ZXIAAAAAAAATAAAAAQAAAAAAAAAGY2hvaWNlAAAAAAfQAAAAClZvdGVDaG9pY2UAAAAAAAAAAAAC",
        "AAAAAgAAAAAAAAAAAAAAClZvdGVDaG9pY2UAAAAAAAIAAAAAAAAAAAAAAAdBcHByb3ZlAAAAAAAAAAAAAAAABlJlamVjdAAA",
        "AAAABQAAAAAAAAAAAAAAC0N5Y2xlQ2xvc2VkAAAAAAEAAAAMY3ljbGVfY2xvc2VkAAAAAgAAAAAAAAANZGlzdHJpYnV0YWJsZQAAAAAAAAsAAAAAAAAAAAAAAAxtZW1iZXJfY291bnQAAAAEAAAAAAAAAAI=",
        "AAAAAQAAAAAAAAAAAAAADENpcmNsZUNvbmZpZwAAAA4AAAAAAAAADGFwcHJvdmFsX2JwcwAAAAQAAAAAAAAABWFzc2V0AAAAAAAAEwAAAAAAAAAPY29uc2VudF92ZXJzaW9uAAAAAAQAAAAAAAAAE2NvbnRyaWJ1dGlvbl9hbW91bnQAAAAACwAAAAAAAAAGZW5kX2F0AAAAAAAGAAAAAAAAAA9tYXhfZXhwZW5zZV9icHMAAAAABAAAAAAAAAALbWF4X21lbWJlcnMAAAAABAAAAAAAAAAEbmFtZQAAABAAAAAAAAAACW9yZ2FuaXplcgAAAAAAABMAAAAAAAAAGW9yZ2FuaXplcl9jb25zZW50X3ZlcnNpb24AAAAAAAAEAAAAAAAAAAdwdXJwb3NlAAAAABAAAAAAAAAACnF1b3J1bV9icHMAAAAAAAQAAAAAAAAACHN0YXJ0X2F0AAAABgAAAAAAAAATdm90ZV93aW5kb3dfc2Vjb25kcwAAAAAG",
        "AAAAAgAAAAAAAAAAAAAADENpcmNsZVN0YXR1cwAAAAUAAAAAAAAAAAAAAAVTZXR1cAAAAAAAAAAAAAAAAAAABkFjdGl2ZQAAAAAAAAAAAAAAAAAKQ2FuY2VsbGluZwAAAAAAAAAAAAAAAAAHQ2xvc2luZwAAAAAAAAAAAAAAAAZDbG9zZWQAAA==",
        "AAAAAgAAAAAAAAAAAAAADE1lbWJlclN0YXR1cwAAAAIAAAAAAAAAAAAAAAZBY3RpdmUAAAAAAAAAAAAAAAAAB1JlbW92ZWQA",
        "AAAABQAAAAAAAAAAAAAADE1lbWJlckpvaW5lZAAAAAEAAAANbWVtYmVyX2pvaW5lZAAAAAAAAAIAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAEAAAAAAAAAD2NvbnNlbnRfdmVyc2lvbgAAAAAEAAAAAAAAAAI=",
        "AAAAAgAAAAAAAAAAAAAADUxpZmVjeWNsZUtpbmQAAAAAAAACAAAAAAAAAAAAAAAHUmVtb3ZhbAAAAAAAAAAAAAAAAAxDYW5jZWxsYXRpb24=",
        "AAAABQAAAAAAAAAAAAAADUNpcmNsZUNyZWF0ZWQAAAAAAAABAAAADmNpcmNsZV9jcmVhdGVkAAAAAAAEAAAAAAAAAAlvcmdhbml6ZXIAAAAAAAATAAAAAQAAAAAAAAAFYXNzZXQAAAAAAAATAAAAAAAAAAAAAAAPY29uc2VudF92ZXJzaW9uAAAAAAQAAAAAAAAAAAAAAAZlbmRfYXQAAAAAAAYAAAAAAAAAAg==",
        "AAAABQAAAAAAAAAAAAAADU1lbWJlclJlbW92ZWQAAAAAAAABAAAADm1lbWJlcl9yZW1vdmVkAAAAAAACAAAAAAAAAAZtZW1iZXIAAAAAABMAAAABAAAAAAAAAAtwcm9wb3NhbF9pZAAAAAAEAAAAAAAAAAI=",
        "AAAABQAAAAAAAAAAAAAADVBheW91dENsYWltZWQAAAAAAAABAAAADnBheW91dF9jbGFpbWVkAAAAAAACAAAAAAAAAAZtZW1iZXIAAAAAABMAAAABAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAg==",
        "AAAAAgAAAAAAAAAAAAAADlByb3Bvc2FsU3RhdHVzAAAAAAAEAAAAAAAAAAAAAAAET3BlbgAAAAAAAAAAAAAACEFwcHJvdmVkAAAAAAAAAAAAAAAIUmVqZWN0ZWQAAAAAAAAAAAAAAAhFeGVjdXRlZA==",
        "AAAABAAAAAAAAAAAAAAAD0NpcmNsZUZ1bmRFcnJvcgAAAAAYAAAAAAAAABJBbHJlYWR5SW5pdGlhbGl6ZWQAAAAAAAEAAAAAAAAADk5vdEluaXRpYWxpemVkAAAAAAACAAAAAAAAAA1JbnZhbGlkQ29uZmlnAAAAAAAAAwAAAAAAAAAMSW52YWxpZFN0YXRlAAAABAAAAAAAAAAJTm90TWVtYmVyAAAAAAAABQAAAAAAAAANQWxyZWFkeU1lbWJlcgAAAAAAAAYAAAAAAAAACkNpcmNsZUZ1bGwAAAAAAAcAAAAAAAAAD0NvbnNlbnRNaXNtYXRjaAAAAAAIAAAAAAAAAA1JbnZhbGlkQW1vdW50AAAAAAAACQAAAAAAAAAVRHVwbGljYXRlQ29udHJpYnV0aW9uAAAAAAAACgAAAAAAAAAPSW52YWxpZFByb3Bvc2FsAAAAAAsAAAAAAAAAD1Byb3Bvc2FsTm90T3BlbgAAAAAMAAAAAAAAAA9Wb3RlQWxyZWFkeUNhc3QAAAAADQAAAAAAAAAQVm90ZVdpbmRvd0Nsb3NlZAAAAA4AAAAAAAAAE1Byb3Bvc2FsTm90QXBwcm92ZWQAAAAADwAAAAAAAAARSW5zdWZmaWNpZW50RnVuZHMAAAAAAAAQAAAAAAAAAA5BbHJlYWR5Q2xhaW1lZAAAAAAAEQAAAAAAAAAKQXJpdGhtZXRpYwAAAAAAEgAAAAAAAAASVW5yZXNvbHZlZFByb3Bvc2FsAAAAAAATAAAAAAAAABBJbnZhbGlkUmVjaXBpZW50AAAAFAAAAAAAAAASVm90ZVdpbmRvd05vdEVuZGVkAAAAAAAVAAAAAAAAAAtJbnZhbGlkUGFnZQAAAAAWAAAAAAAAAA1JbnZhbGlkUGVyaW9kAAAAAAAAFwAAAAAAAAAPTWVtYmVyU3VzcGVuZGVkAAAAABg=",
        "AAAAAgAAAAAAAAAAAAAAD0V4cGVuc2VDYXRlZ29yeQAAAAAIAAAAAAAAAAAAAAAQRm9vZEFuZEdyb2NlcmllcwAAAAAAAAAAAAAACVV0aWxpdGllcwAAAAAAAAAAAAAAAAAACkhlYWx0aGNhcmUAAAAAAAAAAAAAAAAADlRyYW5zcG9ydGF0aW9uAAAAAAAAAAAAAAAAABRSZW50QW5kQWNjb21tb2RhdGlvbgAAAAAAAAAAAAAACUVtZXJnZW5jeQAAAAAAAAAAAAAAAAAAC01haW50ZW5hbmNlAAAAAAAAAAAAAAAABU90aGVyAAAA",
        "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",
        "AAAABQAAAAAAAAAAAAAAFlJlc2lkdWFsRnVuZHNXaXRoZHJhd24AAAAAAAEAAAAYcmVzaWR1YWxfZnVuZHNfd2l0aGRyYXduAAAAAgAAAAAAAAAJb3JnYW5pemVyAAAAAAAAEwAAAAEAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAC",
        "AAAAAgAAAAAAAAAAAAAAF0xpZmVjeWNsZVByb3Bvc2FsU3RhdHVzAAAAAAMAAAAAAAAAAAAAAARPcGVuAAAAAAAAAAAAAAAIQXBwcm92ZWQAAAAAAAAAAAAAAAhSZWplY3RlZA==",
        "AAAABQAAAAAAAAAAAAAAGExpZmVjeWNsZVByb3Bvc2FsQ3JlYXRlZAAAAAEAAAAabGlmZWN5Y2xlX3Byb3Bvc2FsX2NyZWF0ZWQAAAAAAAUAAAAAAAAAC3Byb3Bvc2FsX2lkAAAAAAQAAAABAAAAAAAAAAhwcm9wb3NlcgAAABMAAAAAAAAAAAAAAARraW5kAAAH0AAAAA1MaWZlY3ljbGVLaW5kAAAAAAAAAAAAAAAAAAAGdGFyZ2V0AAAAAAPoAAAAEwAAAAAAAAAAAAAACGRlYWRsaW5lAAAABgAAAAAAAAAC",
        "AAAAAQAAAAAAAAAAAAAAGU1lbWJlckNvbnRyaWJ1dGlvblN1bW1hcnkAAAAAAAACAAAAAAAAAApwYWlkX3RvdGFsAAAAAAALAAAAAAAAAAxwZXJpb2RzX3BhaWQAAAAE",
        "AAAAAAAAAAAAAAAEam9pbgAAAAIAAAAAAAAABndhbGxldAAAAAAAEwAAAAAAAAAYYWNjZXB0ZWRfY29uc2VudF92ZXJzaW9uAAAABAAAAAEAAAPpAAAAAgAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAEdm90ZQAAAAMAAAAAAAAABXZvdGVyAAAAAAAAEwAAAAAAAAALcHJvcG9zYWxfaWQAAAAABAAAAAAAAAAGY2hvaWNlAAAAAAfQAAAAClZvdGVDaG9pY2UAAAAAAAEAAAPpAAAAAgAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAIZ2V0X3ZvdGUAAAACAAAAAAAAAAtwcm9wb3NhbF9pZAAAAAAEAAAAAAAAAAV2b3RlcgAAAAAAABMAAAABAAAD6QAAB9AAAAAKVm90ZUNob2ljZQAAAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAKY29udHJpYnV0ZQAAAAAAAwAAAAAAAAAGd2FsbGV0AAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAACXBlcmlvZF9pZAAAAAAAAAQAAAABAAAD6QAAAAIAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAKZ2V0X2NvbmZpZwAAAAAAAAAAAAEAAAPpAAAH0AAAAAxDaXJjbGVDb25maWcAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAKZ2V0X21lbWJlcgAAAAAAAQAAAAAAAAAGd2FsbGV0AAAAAAATAAAAAQAAA+kAAAfQAAAABk1lbWJlcgAAAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAKZ2V0X3N0YXR1cwAAAAAAAAAAAAEAAAPpAAAH0AAAAAxDaXJjbGVTdGF0dXMAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAAAQAAAAAAAAADY2ZnAAAAB9AAAAAMQ2lyY2xlQ29uZmlnAAAAAQAAA+kAAAACAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAALY2xvc2VfY3ljbGUAAAAAAAAAAAEAAAPpAAAAAgAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAALZ2V0X21lbWJlcnMAAAAAAgAAAAAAAAAFc3RhcnQAAAAAAAAEAAAAAAAAAAVsaW1pdAAAAAAAAAQAAAABAAAD6QAAA+oAAAATAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAMY2xhaW1fcGF5b3V0AAAAAQAAAAAAAAAGd2FsbGV0AAAAAAATAAAAAQAAA+kAAAALAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAMZ2V0X3Byb3Bvc2FsAAAAAQAAAAAAAAALcHJvcG9zYWxfaWQAAAAABAAAAAEAAAPpAAAH0AAAAA9FeHBlbnNlUHJvcG9zYWwAAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAMc3RhcnRfY2lyY2xlAAAAAQAAAAAAAAAJb3JnYW5pemVyAAAAAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAANZ2V0X21lbWJlcl9hdAAAAAAAAAEAAAAAAAAABWluZGV4AAAAAAAABAAAAAEAAAPpAAAAEwAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAOZ2V0X3RvdGFsX3Bvb2wAAAAAAAAAAAABAAAD6QAAAAsAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAOdm90ZV9saWZlY3ljbGUAAAAAAAMAAAAAAAAABXZvdGVyAAAAAAAAEwAAAAAAAAALcHJvcG9zYWxfaWQAAAAABAAAAAAAAAAHYXBwcm92ZQAAAAABAAAAAQAAA+kAAAACAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAPZXhlY3V0ZV9leHBlbnNlAAAAAAIAAAAAAAAACGV4ZWN1dG9yAAAAEwAAAAAAAAALcHJvcG9zYWxfaWQAAAAABAAAAAEAAAPpAAAAAgAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAPZ2V0X3Byb3Bvc2FsX2F0AAAAAAEAAAAAAAAABWluZGV4AAAAAAAABAAAAAEAAAPpAAAABAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAPcHJvcG9zZV9leHBlbnNlAAAAAAYAAAAAAAAACHByb3Bvc2VyAAAAEwAAAAAAAAAJcmVjaXBpZW50AAAAAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAtkZXNjcmlwdGlvbgAAAAAQAAAAAAAAAAhjYXRlZ29yeQAAB9AAAAAPRXhwZW5zZUNhdGVnb3J5AAAAAAAAAAAIZXZpZGVuY2UAAAPoAAAAEAAAAAEAAAPpAAAABAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAQZ2V0X2NsYWltX3N0YXR1cwAAAAEAAAAAAAAABndhbGxldAAAAAAAEwAAAAEAAAPpAAAAAQAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAQZ2V0X2NvbnRyaWJ1dGlvbgAAAAIAAAAAAAAABndhbGxldAAAAAAAEwAAAAAAAAAJcGVyaW9kX2lkAAAAAAAABAAAAAEAAAPpAAAD6AAAAAsAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAQZ2V0X21lbWJlcl9jb3VudAAAAAAAAAABAAAD6QAAAAQAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAQZ2V0X3Byb3Bvc2FsX2lkcwAAAAIAAAAAAAAABXN0YXJ0AAAAAAAABAAAAAAAAAAFbGltaXQAAAAAAAAEAAAAAQAAA+kAAAPqAAAABAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAARZmluYWxpemVfcHJvcG9zYWwAAAAAAAABAAAAAAAAAAtwcm9wb3NhbF9pZAAAAAAEAAAAAQAAA+kAAAABAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAARd2l0aGRyYXdfcmVzaWR1YWwAAAAAAAACAAAAAAAAAAlvcmdhbml6ZXIAAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAABAAAD6QAAAAIAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAASZ2V0X2xpZmVjeWNsZV92b3RlAAAAAAACAAAAAAAAAAtwcm9wb3NhbF9pZAAAAAAEAAAAAAAAAAV2b3RlcgAAAAAAABMAAAABAAAD6QAAAAEAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAASZ2V0X3RvdGFsX3BhaWRfb3V0AAAAAAAAAAAAAQAAA+kAAAALAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAATcmVmcmVzaF9zdG9yYWdlX3R0bAAAAAAAAAAAAQAAA+kAAAAEAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAUZ2V0X3ZvdGluZ19zdXNwZW5kZWQAAAABAAAAAAAAAAZ3YWxsZXQAAAAAABMAAAABAAAD6QAAAAEAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAUcHJvcG9zZV9jYW5jZWxsYXRpb24AAAACAAAAAAAAAAhwcm9wb3NlcgAAABMAAAAAAAAABnJlYXNvbgAAAAAAEAAAAAEAAAPpAAAABAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAWZ2V0X2FjY291bnRpbmdfc3VtbWFyeQAAAAAAAAAAAAEAAAPpAAAH0AAAABFBY2NvdW50aW5nU3VtbWFyeQAAAAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAWZ2V0X2xpZmVjeWNsZV9wcm9wb3NhbAAAAAAAAQAAAAAAAAALcHJvcG9zYWxfaWQAAAAABAAAAAEAAAPpAAAH0AAAABFMaWZlY3ljbGVQcm9wb3NhbAAAAAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAWZ2V0X3BheW91dF9lbnRpdGxlbWVudAAAAAAAAQAAAAAAAAAGd2FsbGV0AAAAAAATAAAAAQAAA+kAAAALAAAH0AAAAA9DaXJjbGVGdW5kRXJyb3IA",
        "AAAAAAAAAAAAAAAWcHJvcG9zZV9tZW1iZXJfcmVtb3ZhbAAAAAAAAwAAAAAAAAAIcHJvcG9zZXIAAAATAAAAAAAAAAZ0YXJnZXQAAAAAABMAAAAAAAAABnJlYXNvbgAAAAAAEAAAAAEAAAPpAAAABAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==",
        "AAAAAAAAAAAAAAAbZmluYWxpemVfbGlmZWN5Y2xlX3Byb3Bvc2FsAAAAAAEAAAAAAAAAC3Byb3Bvc2FsX2lkAAAAAAQAAAABAAAD6QAAAAEAAAfQAAAAD0NpcmNsZUZ1bmRFcnJvcgA=",
        "AAAAAAAAAAAAAAAfZ2V0X21lbWJlcl9jb250cmlidXRpb25fc3VtbWFyeQAAAAABAAAAAAAAAAZ3YWxsZXQAAAAAABMAAAABAAAD6QAAB9AAAAAZTWVtYmVyQ29udHJpYnV0aW9uU3VtbWFyeQAAAAAAB9AAAAAPQ2lyY2xlRnVuZEVycm9yAA==" ]),
      options
    )
  }
  public readonly fromJSON = {
    join: this.txFromJSON<Result<void>>,
        vote: this.txFromJSON<Result<void>>,
        get_vote: this.txFromJSON<Result<VoteChoice>>,
        contribute: this.txFromJSON<Result<void>>,
        get_config: this.txFromJSON<Result<CircleConfig>>,
        get_member: this.txFromJSON<Result<Member>>,
        get_status: this.txFromJSON<Result<CircleStatus>>,
        initialize: this.txFromJSON<Result<void>>,
        close_cycle: this.txFromJSON<Result<void>>,
        get_members: this.txFromJSON<Result<Array<string>>>,
        claim_payout: this.txFromJSON<Result<i128>>,
        get_proposal: this.txFromJSON<Result<ExpenseProposal>>,
        start_circle: this.txFromJSON<Result<void>>,
        get_member_at: this.txFromJSON<Result<string>>,
        get_total_pool: this.txFromJSON<Result<i128>>,
        vote_lifecycle: this.txFromJSON<Result<void>>,
        execute_expense: this.txFromJSON<Result<void>>,
        get_proposal_at: this.txFromJSON<Result<u32>>,
        propose_expense: this.txFromJSON<Result<u32>>,
        get_claim_status: this.txFromJSON<Result<boolean>>,
        get_contribution: this.txFromJSON<Result<Option<i128>>>,
        get_member_count: this.txFromJSON<Result<u32>>,
        get_proposal_ids: this.txFromJSON<Result<Array<u32>>>,
        finalize_proposal: this.txFromJSON<Result<boolean>>,
        withdraw_residual: this.txFromJSON<Result<void>>,
        get_lifecycle_vote: this.txFromJSON<Result<boolean>>,
        get_total_paid_out: this.txFromJSON<Result<i128>>,
        refresh_storage_ttl: this.txFromJSON<Result<u32>>,
        get_voting_suspended: this.txFromJSON<Result<boolean>>,
        propose_cancellation: this.txFromJSON<Result<u32>>,
        get_accounting_summary: this.txFromJSON<Result<AccountingSummary>>,
        get_lifecycle_proposal: this.txFromJSON<Result<LifecycleProposal>>,
        get_payout_entitlement: this.txFromJSON<Result<i128>>,
        propose_member_removal: this.txFromJSON<Result<u32>>,
        finalize_lifecycle_proposal: this.txFromJSON<Result<boolean>>,
        get_member_contribution_summary: this.txFromJSON<Result<MemberContributionSummary>>
  }
}