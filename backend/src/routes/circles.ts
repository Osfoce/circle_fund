import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { queryCircleContract, readCircleOverview, toJsonSafe } from "../stellar/read-client.js";
import { isCircleFundReadMethod } from "../stellar/contract-spec.js";
import { findSession } from "./auth.js";

const MAX_I128 = 170141183460469231731687303715884105727n;

const createCircleBody = z.object({
  name: z.string().trim().min(1).max(80),
  purpose: z.string().trim().min(1).max(500),
  category: z.string().trim().min(1).max(80).optional(),
  contributionAmountBaseUnits: z
    .string()
    .regex(
      /^[1-9][0-9]{0,38}$/,
      "Expected a positive integer amount in 7-decimal USDC base units",
    )
    .refine(
      (value) => BigInt(value) <= MAX_I128,
      "Amount exceeds the contract's i128 limit",
    ),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }),
  maxMembers: z.number().int().min(3).max(20),
  consentVersion: z.number().int().positive(),
});
const contractAssociationBody = z.object({
  contractId: z.string().regex(/^C[A-Z2-7]{55}$/),
});

export async function registerCircleRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.post(
    "/v1/circles/:id/contract",
    {
      schema: {
        tags: ["Circles"],
        summary:
          "Associate an initialized matching Testnet contract instance with a setup draft",
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string", format: "uuid" } },
        },
        body: {
          type: "object",
          required: ["contractId"],
          properties: {
            contractId: { type: "string", pattern: "^C[A-Z2-7]{55}$" },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await findSession(request);
      if (!session)
        return reply
          .code(401)
          .send({
            error: {
              code: "UNAUTHENTICATED",
              message: "A valid wallet session is required.",
            },
          });
      const params = z
        .object({ id: z.string().uuid() })
        .safeParse(request.params);
      const body = contractAssociationBody.safeParse(request.body);
      if (!params.success || !body.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_REQUEST",
              message: "Circle ID or contract ID is invalid.",
            },
          });
      }
      const circle = await prisma.circle.findFirst({
        where: {
          id: params.data.id,
          organizerWallet: session.wallet.publicKey,
        },
      });
      if (!circle)
        return reply
          .code(404)
          .send({
            error: {
              code: "CIRCLE_NOT_FOUND",
              message: "Organizer circle draft not found.",
            },
          });
      if (circle.contractId)
        return reply
          .code(409)
          .send({
            error: {
              code: "CONTRACT_ALREADY_ASSOCIATED",
              message: "This circle already has a contract instance.",
            },
          });

      let overview: Awaited<ReturnType<typeof readCircleOverview>>;
      try {
        overview = await readCircleOverview(body.data.contractId);
      } catch (error) {
        request.log.info(
          { err: error, contractId: body.data.contractId },
          "Contract association did not resolve to an initialized CircleFund instance",
        );
        return reply
          .code(422)
          .send({
            error: {
              code: "CONTRACT_UNAVAILABLE",
              message:
                "The contract must be initialized and readable on Stellar Testnet before it can be associated.",
            },
          });
      }
      const chainConfig = overview.config;
      const matchesDraft =
        chainConfig.organizer === circle.organizerWallet &&
        chainConfig.asset === circle.assetAddress &&
        chainConfig.name === circle.name &&
        chainConfig.purpose === circle.purpose &&
        String(chainConfig.contribution_amount) ===
          circle.contributionAmountBaseUnits.toFixed(0) &&
        String(chainConfig.start_at) ===
          String(Math.floor(circle.startAt.getTime() / 1_000)) &&
        String(chainConfig.end_at) ===
          String(Math.floor(circle.endAt.getTime() / 1_000)) &&
        Number(chainConfig.max_members) === circle.maxMembers &&
        Number(chainConfig.consent_version) === circle.consentVersion;
      if (!matchesDraft) {
        return reply
          .code(409)
          .send({
            error: {
              code: "CONTRACT_CONFIG_MISMATCH",
              message:
                "The initialized contract configuration does not match this draft.",
            },
          });
      }

      try {
        const updated = await prisma.circle.update({
          where: { id: circle.id },
          data: {
            contractId: body.data.contractId,
            statusProjection: overview.status,
          },
        });
        return reply.code(200).send({
          circle: {
            id: updated.id,
            contractId: updated.contractId,
            status: overview.status,
            network: "testnet",
            onChain: true,
          },
          nextStep:
            overview.status === "Setup"
              ? "Share an invite and have members join with the current consent version."
              : "Refresh the circle to load current chain state.",
        });
      } catch (error) {
        request.log.warn(
          { err: error, circleId: circle.id },
          "Could not associate the CircleFund instance",
        );
        return reply
          .code(409)
          .send({
            error: {
              code: "CONTRACT_ALREADY_LINKED",
              message:
                "This contract instance is already associated with another circle.",
            },
          });
      }
    },
  );

  app.post(
    "/v1/circles/:id/contract/read/:method",
    {
      schema: {
        tags: ["Circles"],
        summary: "Call one allowlisted read-only method on this circle's Soroban instance",
        params: {
          type: "object",
          required: ["id", "method"],
          properties: {
            id: { type: "string", format: "uuid" },
            method: { type: "string" },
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
        return reply.code(401).send({
          error: {
            code: "UNAUTHENTICATED",
            message: "A valid wallet session is required.",
          },
        });
      }
      const params = z
        .object({
          id: z.string().uuid(),
          method: z.string().min(1).max(80),
        })
        .safeParse(request.params);
      const body = z
        .object({ args: z.record(z.string(), z.unknown()).optional() })
        .safeParse(request.body ?? {});
      if (
        !params.success ||
        !body.success ||
        !isCircleFundReadMethod(params.data.method)
      ) {
        return reply.code(400).send({
          error: {
            code: "INVALID_READ_REQUEST",
            message: "Circle ID, read method, or arguments are invalid.",
          },
        });
      }
      const circle = await prisma.circle.findFirst({
        where: {
          id: params.data.id,
          OR: [
            { organizerWallet: session.wallet.publicKey },
            { members: { some: { walletPublicKey: session.wallet.publicKey } } },
          ],
        },
        select: { contractId: true },
      });
      if (!circle) {
        return reply.code(404).send({
          error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
        });
      }
      if (!circle.contractId) {
        return reply.code(409).send({
          error: {
            code: "CIRCLE_NOT_DEPLOYED",
            message: "This circle does not have an associated contract instance.",
          },
        });
      }
      try {
        const value = await queryCircleContract(
          circle.contractId,
          params.data.method,
          body.data.args ?? null,
        );
        return { method: params.data.method, value: toJsonSafe(value) };
      } catch (error) {
        request.log.warn(
          { err: error, circleId: params.data.id, method: params.data.method },
          "Soroban read method failed",
        );
        return reply.code(502).send({
          error: {
            code: "CONTRACT_READ_FAILED",
            message: "Soroban could not return this contract value.",
          },
        });
      }
    },
  );

  app.get(
    "/v1/circles/:id",
    {
      schema: {
        tags: ["Circles"],
        summary:
          "Return circle metadata and an authoritative Soroban state snapshot",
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
      const params = z
        .object({ id: z.string().uuid() })
        .safeParse(request.params);
      if (!params.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_CIRCLE_ID",
              message: "Circle ID must be a UUID.",
            },
          });
      }

      const wallet = session.wallet.publicKey;
      const circle = await prisma.circle.findFirst({
        where: {
          id: params.data.id,
          OR: [
            { organizerWallet: wallet },
            { members: { some: { walletPublicKey: wallet } } },
          ],
        },
      });
      if (!circle) {
        return reply
          .code(404)
          .send({
            error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
          });
      }

      const base = {
        id: circle.id,
        name: circle.name,
        purpose: circle.purpose,
        category: circle.category,
        network: "testnet" as const,
        contractId: circle.contractId,
        organizerWallet: circle.organizerWallet,
        contributionAmountBaseUnits:
          circle.contributionAmountBaseUnits.toFixed(0),
        assetAddress: circle.assetAddress,
        startAt: circle.startAt.toISOString(),
        endAt: circle.endAt.toISOString(),
        maxMembers: circle.maxMembers,
        consentVersion: circle.consentVersion,
        createdAt: circle.createdAt.toISOString(),
        updatedAt: circle.updatedAt.toISOString(),
      };

      if (!circle.contractId) {
        return {
          circle: {
            ...base,
            status: "SetupPending",
            onChain: false,
            chain: { availability: "not_deployed" },
          },
        };
      }

      let overview: Awaited<ReturnType<typeof readCircleOverview>>;
      try {
        overview = await readCircleOverview(circle.contractId);
      } catch (error) {
        request.log.warn(
          { err: error, circleId: circle.id },
          "Soroban circle read failed",
        );
        return {
          circle: {
            ...base,
            status: circle.statusProjection,
            onChain: true,
            chain: { availability: "unavailable" },
          },
        };
      }

      try {
        await prisma.circle.update({
          where: { id: circle.id },
          data: { statusProjection: overview.status },
        });
      } catch (error) {
        request.log.warn(
          { err: error, circleId: circle.id },
          "Could not refresh the cached status projection",
        );
      }
      return {
        circle: {
          ...base,
          status: overview.status,
          onChain: true,
          chain: { availability: "available", overview },
        },
      };
    },
  );

  app.get(
    "/v1/circles",
    {
      schema: {
        tags: ["Circles"],
        summary:
          "List the authenticated wallet's circle drafts and memberships",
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

      const wallet = session.wallet.publicKey;
      const circles = await prisma.circle.findMany({
        where: {
          OR: [
            { organizerWallet: wallet },
            { members: { some: { walletPublicKey: wallet } } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { members: true } } },
      });

      return {
      circles: circles.map((circle: {
        id: string;
        name: string;
        purpose: string;
        category: string | null;
        contractId: string | null;
        statusProjection: string;
        organizerWallet: string;
        maxMembers: number;
        createdAt: Date;
        updatedAt: Date;
        _count: { members: number };
      }) => ({
          id: circle.id,
          name: circle.name,
          purpose: circle.purpose,
          category: circle.category,
          network: "testnet",
          contractId: circle.contractId,
          status: circle.statusProjection,
          organizerWallet: circle.organizerWallet,
          memberCount: circle._count.members,
          maxMembers: circle.maxMembers,
          createdAt: circle.createdAt.toISOString(),
          updatedAt: circle.updatedAt.toISOString(),
          onChain: circle.contractId !== null,
        })),
      };
    },
  );

  app.post(
    "/v1/circles",
    {
      schema: {
        tags: ["Circles"],
        summary: "Create an off-chain circle setup draft",
        body: {
          type: "object",
          required: [
            "name",
            "purpose",
            "contributionAmountBaseUnits",
            "startAt",
            "endAt",
            "maxMembers",
            "consentVersion",
          ],
          properties: {
            name: { type: "string", maxLength: 80 },
            purpose: { type: "string", maxLength: 500 },
            category: { type: "string" },
            contributionAmountBaseUnits: {
              type: "string",
              pattern: "^[1-9][0-9]{0,38}$",
            },
            startAt: { type: "string", format: "date-time" },
            endAt: { type: "string", format: "date-time" },
            maxMembers: { type: "integer", minimum: 3, maximum: 20 },
            consentVersion: { type: "integer", minimum: 1 },
          },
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

      const parsed = createCircleBody.safeParse(request.body);
      if (!parsed.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_CIRCLE_CONFIG",
              message: "Circle setup values are invalid.",
              details: parsed.error.flatten(),
            },
          });
      }

      const input = parsed.data;
      const startAt = new Date(input.startAt);
      const endAt = new Date(input.endAt);
      const now = new Date();
      if (startAt <= now || endAt <= startAt) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_CYCLE_DATES",
              message:
                "Start must be in the future and end must be after start.",
            },
          });
      }
      if (input.consentVersion !== config.CONSENT_VERSION) {
        return reply
          .code(400)
          .send({
            error: {
              code: "CONSENT_VERSION_MISMATCH",
              message: "The requested consent version is not current.",
            },
          });
      }

      const circle = await prisma.circle.create({
        data: {
          name: input.name,
          purpose: input.purpose,
          ...(input.category ? { category: input.category } : {}),
          network: "TESTNET",
          wasmHash: config.CIRCLEFUND_WASM_HASH,
          organizerWallet: session.wallet.publicKey,
          assetAddress: config.TESTNET_USDC_SAC,
          contributionAmountBaseUnits: input.contributionAmountBaseUnits,
          startAt,
          endAt,
          maxMembers: input.maxMembers,
          consentVersion: input.consentVersion,
          statusProjection: "SetupPending",
        },
      });

      return reply.code(201).send({
        circle: {
          id: circle.id,
          name: circle.name,
          purpose: circle.purpose,
          category: circle.category,
          network: "testnet",
          contractId: null,
          status: "SetupPending",
          organizerWallet: circle.organizerWallet,
          memberCount: 0,
          maxMembers: circle.maxMembers,
          onChain: false,
          createdAt: circle.createdAt.toISOString(),
        },
        nextStep:
          "Deploy and initialize an instance with the organizer wallet before inviting members to join on-chain.",
      });
    },
  );
}
