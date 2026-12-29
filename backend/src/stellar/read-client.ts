import { rpc } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import {
  isCircleFundReadMethod,
  type CircleFundReadMethod,
} from "./contract-spec.js";

const server = new rpc.Server(config.STELLAR_RPC_URL);

export async function queryCircleContract<T>(
  contractId: string,
  method: CircleFundReadMethod,
  args: Record<string, unknown> | null = null,
): Promise<T> {
  if (!isCircleFundReadMethod(method))
    throw new Error("Contract method is not allowed for a read call");
  const response = await server.queryContract<T>(
    contractId,
    method,
    args,
    config.STELLAR_NETWORK_PASSPHRASE,
  );
  if (!response.isReadCall)
    throw new Error(`Contract method ${method} was not a read-only invocation`);
  return response.result;
}

export function toJsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) {
    return `0x${Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  }
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, toJsonSafe(nested)]),
    );
  }
  return value;
}

export type CircleChainOverview = {
  status: string;
  memberCount: number;
  totalPoolBaseUnits: string;
  totalPaidOutBaseUnits: string;
  accounting: Record<string, unknown>;
  config: Record<string, unknown>;
};

export async function readCircleOverview(
  contractId: string,
): Promise<CircleChainOverview> {
  const [
    circleConfig,
    status,
    memberCount,
    totalPool,
    totalPaidOut,
    accounting,
  ] = await Promise.all([
    queryCircleContract<Record<string, unknown>>(contractId, "get_config"),
    queryCircleContract<string>(contractId, "get_status"),
    queryCircleContract<number>(contractId, "get_member_count"),
    queryCircleContract<bigint | number>(contractId, "get_total_pool"),
    queryCircleContract<bigint | number>(contractId, "get_total_paid_out"),
    queryCircleContract<Record<string, unknown>>(
      contractId,
      "get_accounting_summary",
    ),
  ]);

  return {
    status,
    memberCount,
    totalPoolBaseUnits: String(totalPool),
    totalPaidOutBaseUnits: String(totalPaidOut),
    accounting: toJsonSafe(accounting) as Record<string, unknown>,
    config: toJsonSafe(circleConfig) as Record<string, unknown>,
  };
}

export { server as stellarRpcServer };
