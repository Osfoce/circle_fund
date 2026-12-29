import type { FastifyInstance } from "fastify";
import { FeeBumpTransaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { z } from "zod";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { findSession } from "./auth.js";
import {
  prepareCircleTransaction,
  TransactionInputError,
} from "../stellar/transaction-service.js";
import { stellarRpcServer } from "../stellar/read-client.js";

const paramsSchema = z.object({
  id: z.string().uuid(),
  method: z.string().min(1).max(80),
});
const submitParamsSchema = z.object({ id: z.string().uuid() });
const submitBodySchema = z.object({
  signedXdr: z.string().min(1).max(100_000),
});

export async function registerTransactionRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.post(
    "/v1/circles/:id/transactions/:method/prepare",
    {
      schema: {
        tags: ["Transactions"],
        summary:
          "Simulate and prepare one allowlisted wallet-signed contract invocation",
        params: {
          type: "object",
          required: ["id", "method"],
          properties: {
            id: { type: "string", format: "uuid" },
            method: { type: "string" },
          },
        },
        headers: {
          type: "object",
          required: ["idempotency-key"],
          properties: {
            "idempotency-key": { type: "string", minLength: 8, maxLength: 128 },
          },
        },
        body: {
          type: "object",
          properties: { args: { type: "object", additionalProperties: true } },
        },
      },
    },
    async (request, reply) => {
      const session = await findSession(request);
      if (!session) {
        return reply
          .code(401)
          .send({
            error: {
              code: "UNAUTHENTICATED",
              message: "A valid wallet session is required.",
            },
          });
      }
      const params = paramsSchema.safeParse(request.params);
      const idempotencyKey = z
        .string()
        .min(8)
        .max(128)
        .safeParse(request.headers["idempotency-key"]);
      const body = z
        .object({ args: z.unknown().optional() })
        .safeParse(request.body ?? {});
      if (!params.success || !idempotencyKey.success || !body.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_REQUEST",
              message:
                "Circle, method, idempotency key, or arguments are invalid.",
            },
          });
      }

      const wallet = session.wallet.publicKey;
      const circle = await prisma.circle.findFirst({
        where: {
          id: params.data.id,
          ...(params.data.method === "join"
            ? {}
            : {
                OR: [
                  { organizerWallet: wallet },
                  { members: { some: { walletPublicKey: wallet } } },
                ],
              }),
        },
      });
      if (!circle) {
        return reply
          .code(404)
          .send({
            error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
          });
      }

      const existing = await prisma.chainTransaction.findUnique({
        where: {
          network_wallet_idempotencyKey: {
            network: "TESTNET",
            wallet,
            idempotencyKey: idempotencyKey.data,
          },
        },
      });
      if (existing) {
        return reply
          .code(409)
          .send({
            error: {
              code: "IDEMPOTENCY_KEY_USED",
              message:
                "Use a new idempotency key for a new transaction intent.",
            },
          });
      }

      if (
        ["initialize", "start_circle", "withdraw_residual"].includes(
          params.data.method,
        ) &&
        circle.organizerWallet !== wallet
      ) {
        return reply
          .code(403)
          .send({
            error: {
              code: "ORGANIZER_REQUIRED",
              message: "This action requires the circle organizer wallet.",
            },
          });
      }
      if (
        ![
          "initialize",
          "start_circle",
          "join",
          "contribute",
          "propose_expense",
          "vote",
          "finalize_proposal",
          "execute_expense",
          "propose_member_removal",
          "propose_cancellation",
          "vote_lifecycle",
          "finalize_lifecycle_proposal",
          "close_cycle",
          "claim_payout",
          "withdraw_residual",
        ].includes(params.data.method)
      ) {
        return reply
          .code(400)
          .send({
            error: {
              code: "METHOD_NOT_ALLOWED",
              message:
                "This contract method is not available for wallet transaction preparation.",
            },
          });
      }

      try {
        const prepared = await prepareCircleTransaction({
          method: params.data.method,
          args: body.data.args,
          circle,
          wallet,
        });
        const transaction = await prisma.chainTransaction.create({
          data: {
            network: "TESTNET",
            circleId: circle.id,
            wallet,
            operation: params.data.method,
            idempotencyKey: idempotencyKey.data,
            status: "PREPARED",
            contractMethod: params.data.method,
            preparedHash: prepared.preparedHash,
          },
        });
        return reply.code(201).send({
          transactionId: transaction.id,
          method: transaction.contractMethod,
          status: transaction.status,
          requiredWallet: wallet,
          network: "testnet",
          networkPassphrase: config.STELLAR_NETWORK_PASSPHRASE,
          unsignedXdr: prepared.unsignedXdr,
          preparedHash: prepared.preparedHash,
        });
      } catch (error) {
        if (error instanceof TransactionInputError) {
          return reply
            .code(400)
            .send({
              error: {
                code: "INVALID_TRANSACTION_ARGUMENTS",
                message: error.message,
              },
            });
        }
        request.log.warn(
          { err: error, circleId: circle.id, method: params.data.method },
          "Soroban transaction simulation failed",
        );
        return reply
          .code(422)
          .send({
            error: {
              code: "SIMULATION_FAILED",
              message:
                "Soroban could not prepare this transaction from the current ledger state.",
            },
          });
      }
    },
  );

  app.post(
    "/v1/transactions/:id/submit",
    {
      schema: {
        tags: ["Transactions"],
        summary:
          "Relay a wallet-signed envelope that matches a prepared transaction",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string", format: "uuid" } },
        },
        body: {
          type: "object",
          required: ["signedXdr"],
          properties: { signedXdr: { type: "string" } },
        },
      },
    },
    async (request, reply) => {
      const session = await findSession(request);
      if (!session) {
        return reply
          .code(401)
          .send({
            error: {
              code: "UNAUTHENTICATED",
              message: "A valid wallet session is required.",
            },
          });
      }
      const params = submitParamsSchema.safeParse(request.params);
      const body = submitBodySchema.safeParse(request.body);
      if (!params.success || !body.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_REQUEST",
              message: "Transaction ID or signed XDR is invalid.",
            },
          });
      }
      const transaction = await prisma.chainTransaction.findFirst({
        where: {
          id: params.data.id,
          wallet: session.wallet.publicKey,
          network: "TESTNET",
        },
      });
      if (!transaction || !transaction.preparedHash) {
        return reply
          .code(404)
          .send({
            error: {
              code: "TRANSACTION_NOT_FOUND",
              message: "Prepared transaction not found.",
            },
          });
      }
      if (transaction.status !== "PREPARED") {
        return reply
          .code(409)
          .send({
            error: {
              code: "TRANSACTION_ALREADY_SUBMITTED",
              message: "This transaction intent has already been submitted.",
            },
          });
      }

      let signedTransaction;
      try {
        signedTransaction = TransactionBuilder.fromXdr(
          body.data.signedXdr,
          config.STELLAR_NETWORK_PASSPHRASE,
        );
      } catch {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_XDR",
              message:
                "Signed transaction XDR could not be decoded for Testnet.",
            },
          });
      }
      if (signedTransaction instanceof FeeBumpTransaction) {
        return reply
          .code(400)
          .send({
            error: {
              code: "FEE_BUMP_NOT_ALLOWED",
              message:
                "Submit the signed transaction envelope returned for this intent.",
            },
          });
      }

      const signedHash = Buffer.from(signedTransaction.hash()).toString("hex");
      if (signedHash !== transaction.preparedHash) {
        return reply
          .code(409)
          .send({
            error: {
              code: "PREPARED_TRANSACTION_MISMATCH",
              message: "Signed XDR does not match the prepared transaction.",
            },
          });
      }

      try {
        const result =
          await stellarRpcServer.sendTransaction(signedTransaction);
        const status = result.status === "ERROR" ? "FAILED" : "SUBMITTED";
        const updated = await prisma.chainTransaction.update({
          where: { id: transaction.id },
          data: {
            txHash: result.hash,
            status,
            ...(status === "FAILED" ? { errorCode: "RPC_REJECTED" } : {}),
          },
        });
        return reply.code(status === "FAILED" ? 422 : 202).send({
          transactionId: updated.id,
          txHash: result.hash,
          status: updated.status,
        });
      } catch (error) {
        request.log.warn(
          { err: error, transactionId: transaction.id },
          "Soroban transaction submission failed",
        );
        return reply
          .code(502)
          .send({
            error: {
              code: "SUBMISSION_FAILED",
              message: "Soroban RPC could not accept the signed transaction.",
            },
          });
      }
    },
  );

  app.get(
    "/v1/transactions/:id",
    {
      schema: {
        tags: ["Transactions"],
        summary: "Check transaction confirmation on Soroban RPC",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string", format: "uuid" } },
        },
      },
    },
    async (request, reply) => {
      const session = await findSession(request);
      if (!session) {
        return reply
          .code(401)
          .send({
            error: {
              code: "UNAUTHENTICATED",
              message: "A valid wallet session is required.",
            },
          });
      }
      const params = submitParamsSchema.safeParse(request.params);
      if (!params.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_TRANSACTION_ID",
              message: "Transaction ID must be a UUID.",
            },
          });
      }
      const transaction = await prisma.chainTransaction.findFirst({
        where: {
          id: params.data.id,
          wallet: session.wallet.publicKey,
          network: "TESTNET",
        },
        include: { circle: true },
      });
      if (!transaction) {
        return reply
          .code(404)
          .send({
            error: {
              code: "TRANSACTION_NOT_FOUND",
              message: "Transaction not found.",
            },
          });
      }
      if (!transaction.txHash || transaction.status === "PREPARED") {
        return {
          transactionId: transaction.id,
          status: transaction.status,
          txHash: null,
        };
      }

      try {
        const result = await stellarRpcServer.getTransaction(
          transaction.txHash,
        );
        if (result.status === "SUCCESS" || result.status === "FAILED") {
          const status = result.status === "SUCCESS" ? "CONFIRMED" : "FAILED";
          const updated = await prisma.chainTransaction.update({
            where: { id: transaction.id },
            data: {
              status,
              confirmedAt: status === "CONFIRMED" ? new Date() : null,
              ...(status === "FAILED" ? { errorCode: "ON_CHAIN_FAILED" } : {}),
            },
          });
          if (
            status === "CONFIRMED" &&
            transaction.circleId &&
            transaction.operation === "join"
          ) {
            await prisma.circleMember.upsert({
              where: {
                circleId_walletPublicKey: {
                  circleId: transaction.circleId,
                  walletPublicKey: transaction.wallet,
                },
              },
              create: {
                circleId: transaction.circleId,
                walletPublicKey: transaction.wallet,
                joinedAt: new Date(),
              },
              update: { joinedAt: new Date() },
            });
          }
          return {
            transactionId: updated.id,
            status: updated.status,
            txHash: updated.txHash,
            ledger:
              "ledger" in result && result.ledger != null
                ? String(result.ledger)
                : null,
          };
        }
        return {
          transactionId: transaction.id,
          status: "SUBMITTED",
          txHash: transaction.txHash,
        };
      } catch (error) {
        request.log.warn(
          { err: error, transactionId: transaction.id },
          "Soroban transaction lookup failed",
        );
        return reply
          .code(502)
          .send({
            error: {
              code: "RPC_UNAVAILABLE",
              message: "Could not check this transaction with Soroban RPC.",
            },
          });
      }
    },
  );
}
