import { StrKey } from "@stellar/stellar-sdk";
import { z } from "zod";
import { config } from "../config.js";
import { isWalletWriteMethod, type CircleFundMethod } from "./contract-spec.js";
import { Client as CircleFundContractClient } from "./generated/src/index.js";

const MAX_I128 = 170141183460469231731687303715884105727n;
const categories = [
  "FoodAndGroceries",
  "Utilities",
  "Healthcare",
  "Transportation",
  "RentAndAccommodation",
  "Emergency",
  "Maintenance",
  "Other",
] as const;

type ContractArgMap = Record<string, unknown>;
type Circle = {
  contractId: string | null;
  organizerWallet: string;
  assetAddress: string;
  name: string;
  purpose: string;
  contributionAmountBaseUnits: { toFixed(decimalPlaces?: number): string };
  startAt: Date;
  endAt: Date;
  maxMembers: number;
  consentVersion: number;
};
type PreparedCall = {
  built?: { hash(): Uint8Array };
  toXdr(): string;
};
type ContractMethodRunner = (args?: ContractArgMap) => Promise<PreparedCall>;

function objectArgs(value: unknown): ContractArgMap {
  const result = z.record(z.string(), z.unknown()).safeParse(value ?? {});
  if (!result.success)
    throw new TransactionInputError("Arguments must be a JSON object.");
  return result.data;
}

function requiredU32(args: ContractArgMap, key: string): number {
  const parsed = z
    .number()
    .int()
    .min(0)
    .max(4_294_967_295)
    .safeParse(args[key]);
  if (!parsed.success)
    throw new TransactionInputError(`${key} must be a valid u32 integer.`);
  return parsed.data;
}

function requiredAmount(args: ContractArgMap, key: string): bigint {
  const parsed = z
    .string()
    .regex(/^[1-9][0-9]{0,38}$/)
    .safeParse(args[key]);
  if (!parsed.success || BigInt(parsed.data) > MAX_I128) {
    throw new TransactionInputError(
      `${key} must be a positive i128 amount in USDC base units.`,
    );
  }
  return BigInt(parsed.data);
}

function requiredText(
  args: ContractArgMap,
  key: string,
  maxLength = 1_000,
): string {
  const parsed = z.string().trim().min(1).max(maxLength).safeParse(args[key]);
  if (!parsed.success)
    throw new TransactionInputError(
      `${key} must be a nonempty string of at most ${maxLength} characters.`,
    );
  return parsed.data;
}

function requiredWallet(args: ContractArgMap, key: string): string {
  const parsed = z
    .string()
    .refine((value) => StrKey.isValidEd25519PublicKey(value))
    .safeParse(args[key]);
  if (!parsed.success)
    throw new TransactionInputError(
      `${key} must be a valid Stellar G address.`,
    );
  return parsed.data;
}

function seconds(date: Date): bigint {
  return BigInt(Math.floor(date.getTime() / 1_000));
}

function contractArgs(
  method: CircleFundMethod,
  input: unknown,
  circle: Circle,
  wallet: string,
): ContractArgMap | undefined {
  const args = objectArgs(input);
  switch (method) {
    case "initialize":
      return {
        cfg: {
          organizer: circle.organizerWallet,
          organizer_consent_version: circle.consentVersion,
          asset: circle.assetAddress,
          name: circle.name,
          purpose: circle.purpose,
          contribution_amount: BigInt(
            circle.contributionAmountBaseUnits.toFixed(0),
          ),
          start_at: seconds(circle.startAt),
          end_at: seconds(circle.endAt),
          max_members: circle.maxMembers,
          quorum_bps: 5001,
          approval_bps: 6667,
          vote_window_seconds: 172800n,
          max_expense_bps: 2000,
          consent_version: circle.consentVersion,
        },
      };
    case "start_circle":
      return { organizer: wallet };
    case "join": {
      const acceptedConsentVersion = requiredU32(
        args,
        "acceptedConsentVersion",
      );
      if (acceptedConsentVersion !== circle.consentVersion) {
        throw new TransactionInputError(
          "Accept the current consent version before joining.",
        );
      }
      return { wallet, accepted_consent_version: acceptedConsentVersion };
    }
    case "contribute":
      return {
        wallet,
        amount: BigInt(circle.contributionAmountBaseUnits.toFixed(0)),
        period_id: requiredU32(args, "periodId"),
      };
    case "propose_expense": {
      const category = z.enum(categories).safeParse(args.category);
      if (!category.success)
        throw new TransactionInputError(
          "category must match one of the contract expense categories.",
        );
      let evidence: string | null = null;
      if (
        args.evidence !== undefined &&
        args.evidence !== null &&
        args.evidence !== ""
      ) {
        const parsedEvidence = z
          .string()
          .url()
          .max(1_000)
          .safeParse(args.evidence);
        if (!parsedEvidence.success)
          throw new TransactionInputError(
            "evidence must be a valid URL of at most 1,000 characters.",
          );
        evidence = parsedEvidence.data;
      }
      return {
        proposer: wallet,
        recipient: requiredWallet(args, "recipient"),
        amount: requiredAmount(args, "amountBaseUnits"),
        description: requiredText(args, "description", 1_000),
        category: { tag: category.data, values: undefined },
        evidence,
      };
    }
    case "vote": {
      const choice = z.enum(["Approve", "Reject"]).safeParse(args.choice);
      if (!choice.success)
        throw new TransactionInputError("choice must be Approve or Reject.");
      return {
        voter: wallet,
        proposal_id: requiredU32(args, "proposalId"),
        choice: { tag: choice.data, values: undefined },
      };
    }
    case "finalize_proposal":
      return { proposal_id: requiredU32(args, "proposalId") };
    case "execute_expense":
      return { executor: wallet, proposal_id: requiredU32(args, "proposalId") };
    case "propose_member_removal":
      return {
        proposer: wallet,
        target: requiredWallet(args, "target"),
        reason: requiredText(args, "reason", 1_000),
      };
    case "propose_cancellation":
      return { proposer: wallet, reason: requiredText(args, "reason", 1_000) };
    case "vote_lifecycle": {
      const approve = z.boolean().safeParse(args.approve);
      if (!approve.success)
        throw new TransactionInputError("approve must be a boolean.");
      return {
        voter: wallet,
        proposal_id: requiredU32(args, "proposalId"),
        approve: approve.data,
      };
    }
    case "finalize_lifecycle_proposal":
      return { proposal_id: requiredU32(args, "proposalId") };
    case "close_cycle":
      return undefined;
    case "claim_payout":
      return { wallet };
    case "withdraw_residual":
      return {
        organizer: wallet,
        amount: requiredAmount(args, "amountBaseUnits"),
      };
    default:
      throw new TransactionInputError(
        `${method} is not an available wallet write.`,
      );
  }
}

export class TransactionInputError extends Error {}

export async function prepareCircleTransaction(input: {
  method: string;
  args: unknown;
  circle: Circle;
  wallet: string;
}): Promise<{ unsignedXdr: string; preparedHash: string }> {
  if (!isWalletWriteMethod(input.method)) {
    throw new TransactionInputError(
      "Contract method is not in the wallet write allowlist.",
    );
  }
  if (!input.circle.contractId)
    throw new TransactionInputError(
      "Circle has no deployed contract instance yet.",
    );

  const args = contractArgs(
    input.method,
    input.args,
    input.circle,
    input.wallet,
  );
  const client = new CircleFundContractClient({
    contractId: input.circle.contractId,
    rpcUrl: config.STELLAR_RPC_URL,
    networkPassphrase: config.STELLAR_NETWORK_PASSPHRASE,
    publicKey: input.wallet,
  });
  const method = (client as unknown as Record<string, ContractMethodRunner>)[
    input.method
  ];
  if (typeof method !== "function")
    throw new TransactionInputError(
      "Contract method is missing from generated bindings.",
    );

  const assembled = args === undefined ? await method() : await method(args);
  if (!assembled.built)
    throw new Error("Soroban simulation did not produce a transaction.");
  return {
    unsignedXdr: assembled.toXdr(),
    preparedHash: Buffer.from(assembled.built.hash()).toString("hex"),
  };
}
