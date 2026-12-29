import { config } from "../config.js";

// Keep this checked-in method and enum surface aligned with the deployed Soroban contract.
// Revalidate it against the WASM contract spec whenever the contract is rebuilt.
export const circleFundMethods = [
  "initialize",
  "start_circle",
  "propose_member_removal",
  "propose_cancellation",
  "vote_lifecycle",
  "finalize_lifecycle_proposal",
  "join",
  "contribute",
  "propose_expense",
  "vote",
  "finalize_proposal",
  "execute_expense",
  "close_cycle",
  "withdraw_residual",
  "claim_payout",
  "get_config",
  "get_member",
  "get_proposal",
  "get_status",
  "get_total_pool",
  "get_member_count",
  "get_total_paid_out",
  "get_member_at",
  "get_members",
  "get_proposal_at",
  "get_proposal_ids",
  "get_vote",
  "get_contribution",
  "get_member_contribution_summary",
  "get_voting_suspended",
  "get_lifecycle_proposal",
  "get_lifecycle_vote",
  "refresh_storage_ttl",
  "get_claim_status",
  "get_payout_entitlement",
  "get_accounting_summary",
] as const;

export type CircleFundMethod = (typeof circleFundMethods)[number];
export const circleFundReadMethods = [
  "get_config",
  "get_member",
  "get_proposal",
  "get_status",
  "get_total_pool",
  "get_member_count",
  "get_total_paid_out",
  "get_member_at",
  "get_members",
  "get_proposal_at",
  "get_proposal_ids",
  "get_vote",
  "get_contribution",
  "get_member_contribution_summary",
  "get_voting_suspended",
  "get_lifecycle_proposal",
  "get_lifecycle_vote",
  "get_claim_status",
  "get_payout_entitlement",
  "get_accounting_summary",
] as const satisfies readonly CircleFundMethod[];
export type CircleFundReadMethod = (typeof circleFundReadMethods)[number];
export type CircleStatus =
  | "Setup"
  | "Active"
  | "Cancelling"
  | "Closing"
  | "Closed";
export type MemberStatus = "Active" | "Removed";
export type ExpenseCategory =
  | "FoodAndGroceries"
  | "Utilities"
  | "Healthcare"
  | "Transportation"
  | "RentAndAccommodation"
  | "Emergency"
  | "Maintenance"
  | "Other";
export type VoteChoice = "Approve" | "Reject";

export type InitializeArgs = {
  organizer: string;
  organizerConsentVersion: number;
  asset: string;
  name: string;
  purpose: string;
  contributionAmount: string;
  startAt: string;
  endAt: string;
  maxMembers: number;
  quorumBps: 5001;
  approvalBps: 6667;
  voteWindowSeconds: 172800;
  maxExpenseBps: 2000;
  consentVersion: number;
};

export const circleFundDeployment = {
  network: config.STELLAR_NETWORK,
  networkPassphrase: config.STELLAR_NETWORK_PASSPHRASE,
  rpcUrl: config.STELLAR_RPC_URL,
  horizonUrl: config.STELLAR_HORIZON_URL,
  wasmHash: config.CIRCLEFUND_WASM_HASH,
  testnetUsdcSac: config.TESTNET_USDC_SAC,
} as const;

export function isCircleFundMethod(value: string): value is CircleFundMethod {
  return (circleFundMethods as readonly string[]).includes(value);
}

export function isWalletWriteMethod(value: string): value is CircleFundMethod {
  return (
    isCircleFundMethod(value) &&
    !value.startsWith("get_") &&
    value !== "refresh_storage_ttl"
  );
}

export function isCircleFundReadMethod(
  value: string,
): value is CircleFundReadMethod {
  return (circleFundReadMethods as readonly string[]).includes(value);
}
