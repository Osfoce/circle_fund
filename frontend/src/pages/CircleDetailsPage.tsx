import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleDollarSign,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import {
  associateCircleContract,
  getCircle,
  getTransactionState,
  prepareCircleTransaction,
  submitSignedTransaction,
  type CircleDetails,
  type TransactionState,
} from "../lib/api";
import { readWalletSession, signPreparedXdr } from "../lib/wallet";

function formatUsdc(baseUnits: string): string {
  const amount = Number(baseUnits) / 10_000_000;
  return Number.isFinite(amount)
    ? amount.toLocaleString(undefined, { maximumFractionDigits: 2 })
    : "—";
}

function CircleDetailsPage() {
  const { id = "" } = useParams();
  const [circle, setCircle] = useState<CircleDetails | null>(null);
  const [contractId, setContractId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [transaction, setTransaction] = useState<TransactionState | null>(null);
  const session = readWalletSession();

  const refresh = useCallback(async () => {
    if (!session) return;
    const result = await getCircle(id, session.token);
    setCircle(result.circle);
  }, [id, session?.token]);

  useEffect(() => {
    let active = true;
    if (!session) return;
    void getCircle(id, session.token)
      .then((result) => {
        if (active) setCircle(result.circle);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load circle.",
          );
      });
    return () => {
      active = false;
    };
  }, [id, session?.token]);

  async function attachContract() {
    if (!session) return setError("Connect the organizer wallet first.");
    setBusy(true);
    setError("");
    try {
      await associateCircleContract(id, contractId.trim(), session.token);
      setContractId("");
      await refresh();
    } catch (attachError) {
      setError(
        attachError instanceof Error
          ? attachError.message
          : "Could not associate the contract.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function perform(method: string, args: Record<string, unknown> = {}) {
    if (!session || !circle)
      return setError("Connect the wallet that will sign this action.");
    setBusy(true);
    setError("");
    try {
      const prepared = await prepareCircleTransaction(
        circle.id,
        method,
        args,
        session.token,
      );
      const signedXdr = await signPreparedXdr(
        prepared.unsignedXdr,
        prepared.requiredWallet,
      );
      const submitted = await submitSignedTransaction(
        prepared.transactionId,
        signedXdr,
        session.token,
      );
      setTransaction({
        transactionId: submitted.transactionId,
        status: submitted.status,
        txHash: submitted.txHash,
      });
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const state = await getTransactionState(
          prepared.transactionId,
          session.token,
        );
        setTransaction(state);
        if (state.status === "CONFIRMED" || state.status === "FAILED") break;
        await new Promise((resolve) => window.setTimeout(resolve, 2_000));
      }
      await refresh();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "The wallet transaction could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardLayout>
      <section className="mx-auto max-w-5xl space-y-6">
        <Link
          to="/dashboard/circles"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to My Circles
        </Link>
        {!session && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            Connect a Testnet wallet in the dashboard header to load circle
            details and sign actions.
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {!circle ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-8 text-slate-600">
            {session
              ? "Loading circle…"
              : "Circle details require a verified wallet session."}
          </div>
        ) : (
          <>
            <header className="rounded-3xl bg-gradient-to-r from-blue-700 to-blue-500 p-7 text-white">
              <p className="text-sm text-blue-100">
                {circle.category ?? "Circle"} · Stellar Testnet ·{" "}
                {circle.status}
              </p>
              <h1 className="mt-2 text-3xl font-bold">{circle.name}</h1>
              <p className="mt-2 max-w-2xl text-blue-100">{circle.purpose}</p>
              <p className="mt-4 break-all font-mono text-xs">
                {circle.contractId ?? "Contract not associated"}
              </p>
            </header>

            {circle.chain.availability === "available" &&
            circle.chain.overview ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat
                  icon={<Users />}
                  label="Members"
                  value={`${circle.chain.overview.memberCount} / ${circle.maxMembers}`}
                />
                <Stat
                  icon={<Wallet />}
                  label="Pool (USDC base units)"
                  value={formatUsdc(circle.chain.overview.totalPoolBaseUnits)}
                />
                <Stat
                  icon={<CircleDollarSign />}
                  label="Paid out (USDC)"
                  value={formatUsdc(
                    circle.chain.overview.totalPaidOutBaseUnits,
                  )}
                />
              </div>
            ) : (
              <p className="rounded-xl border border-blue-100 bg-white p-4 text-sm text-slate-600">
                {circle.chain.availability === "unavailable"
                  ? "Soroban RPC is unavailable. Values are not refreshed."
                  : "This setup draft does not have an on-chain contract yet."}
              </p>
            )}

            {!circle.contractId &&
              circle.organizerWallet === session?.wallet.publicKey && (
                <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h2 className="font-bold text-amber-950">
                    Associate an initialized contract
                  </h2>
                  <p className="text-sm text-amber-900">
                    After an operator deploys and initializes the matching WASM
                    instance on Testnet, paste its contract ID here. The API
                    checks the on-chain configuration against this draft before
                    linking it.
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      aria-label="Testnet contract ID"
                      value={contractId}
                      onChange={(event) => setContractId(event.target.value)}
                      placeholder="C…"
                      className="min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-4 py-3 font-mono text-sm"
                    />
                    <button
                      disabled={busy || !contractId}
                      onClick={() => void attachContract()}
                      className="rounded-xl bg-amber-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
                    >
                      {busy ? "Checking…" : "Verify and associate"}
                    </button>
                  </div>
                </section>
              )}

            {circle.contractId && (
              <section className="rounded-2xl border border-blue-100 bg-white p-5">
                <h2 className="font-bold text-blue-950">
                  Available contract actions
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Every action is simulated first, then reviewed and signed in
                  Freighter. Status is refreshed from Soroban RPC.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {circle.status === "Setup" &&
                    circle.organizerWallet === session?.wallet.publicKey && (
                      <button
                        disabled={busy}
                        onClick={() => void perform("start_circle")}
                        className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
                      >
                        Start circle
                      </button>
                    )}
                  {circle.status === "Setup" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void perform("join", {
                          acceptedConsentVersion: circle.consentVersion,
                        })
                      }
                      className="rounded-xl border border-blue-200 px-4 py-2.5 font-semibold text-blue-700 disabled:opacity-50"
                    >
                      Join and accept consent v{circle.consentVersion}
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() =>
                      void refresh().catch((refreshError: unknown) =>
                        setError(
                          refreshError instanceof Error
                            ? refreshError.message
                            : "Could not refresh.",
                        ),
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-700 disabled:opacity-50"
                  >
                    <RefreshCw size={16} />
                    Refresh chain state
                  </button>
                </div>
                {transaction && (
                  <p className="mt-4 text-sm">
                    Transaction: <strong>{transaction.status}</strong>
                    {transaction.txHash && (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          className="text-blue-600 underline"
                          href={`https://testnet.stellarchain.io/transactions/${transaction.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View on Testnet Explorer
                        </a>
                      </>
                    )}
                  </p>
                )}
              </section>
            )}
          </>
        )}
      </section>
    </DashboardLayout>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5">
      <div className="flex items-center gap-2 text-blue-600">
        {icon}
        <span className="text-sm font-medium text-slate-500">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-bold text-blue-950">{value}</p>
    </div>
  );
}

export default CircleDetailsPage;
