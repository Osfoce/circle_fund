import { randomBytes } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { z } from "zod";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { createOpaqueToken, sha256 } from "../security.js";

const challengeBody = z.object({
  wallet: z
    .string()
    .refine(
      (value) => StrKey.isValidEd25519PublicKey(value),
      "Expected a valid Stellar G address",
    ),
});

const verifyBody = z.object({
  challengeId: z.string().uuid(),
  signature: z.string().min(1),
});

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    "/v1/auth/challenge",
    {
      schema: {
        tags: ["Authentication"],
        summary: "Create a one-time Stellar wallet sign-in challenge",
        body: {
          type: "object",
          required: ["wallet"],
          properties: {
            wallet: { type: "string", description: "Stellar G public key" },
          },
        },
      },
    },
    async (request, reply) => {
      const parsed = challengeBody.safeParse(request.body);
      if (!parsed.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_REQUEST",
              message: "Provide a valid Stellar public key.",
              details: parsed.error.flatten(),
            },
          });
      }

      const wallet = await prisma.wallet.upsert({
        where: {
          network_publicKey: {
            network: "TESTNET",
            publicKey: parsed.data.wallet,
          },
        },
        create: { network: "TESTNET", publicKey: parsed.data.wallet },
        update: {},
      });
      const nonce = randomBytes(32).toString("base64url");
      const message = [
        "CircleFund wallet sign-in",
        `Network: ${config.STELLAR_NETWORK}`,
        `Audience: ${config.FRONTEND_ORIGIN}`,
        `Wallet: ${wallet.publicKey}`,
        `Nonce: ${nonce}`,
        `Issued: ${new Date().toISOString()}`,
      ].join("\n");
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
      const challenge = await prisma.walletChallenge.create({
        data: {
          walletId: wallet.id,
          nonceHash: sha256(nonce),
          message,
          expiresAt,
        },
      });

      return reply
        .code(201)
        .send({
          challengeId: challenge.id,
          message,
          expiresAt: expiresAt.toISOString(),
        });
    },
  );

  app.post(
    "/v1/auth/verify",
    {
      schema: {
        tags: ["Authentication"],
        summary: "Verify a wallet signature and create a bearer session",
        body: {
          type: "object",
          required: ["challengeId", "signature"],
          properties: {
            challengeId: { type: "string", format: "uuid" },
            signature: {
              type: "string",
              description: "64-byte SEP-53 signature encoded as hex or base64",
            },
          },
        },
      },
    },
    async (request, reply) => {
      const parsed = verifyBody.safeParse(request.body);
      if (!parsed.success) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_REQUEST",
              message: "Provide the challenge ID and wallet signature.",
              details: parsed.error.flatten(),
            },
          });
      }

      const challenge = await prisma.walletChallenge.findUnique({
        where: { id: parsed.data.challengeId },
        include: { wallet: true },
      });
      if (
        !challenge ||
        challenge.consumedAt ||
        challenge.expiresAt <= new Date()
      ) {
        return reply
          .code(401)
          .send({
            error: {
              code: "CHALLENGE_EXPIRED",
              message:
                "The wallet challenge is missing, expired, or already used.",
            },
          });
      }

      const signatureText = parsed.data.signature;
      const signatureIsHex = /^[a-fA-F0-9]{128}$/.test(signatureText);
      const signatureIsBase64 =
        /^(?:[A-Za-z0-9+/]{86}==|[A-Za-z0-9+/]{87}=)$/.test(signatureText);
      if (!signatureIsHex && !signatureIsBase64) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_SIGNATURE",
              message:
                "The signature must be a 64-byte SEP-53 signature encoded as hex or base64.",
            },
          });
      }
      const signature = Buffer.from(
        signatureText,
        signatureIsHex ? "hex" : "base64",
      );
      if (signature.length !== 64) {
        return reply
          .code(400)
          .send({
            error: {
              code: "INVALID_SIGNATURE",
              message:
                "The signature must be a valid 64-byte Stellar wallet signature.",
            },
          });
      }

      let signatureValid = false;
      try {
        signatureValid = Keypair.fromPublicKey(
          challenge.wallet.publicKey,
        ).verifyMessage(challenge.message, signature);
      } catch {
        signatureValid = false;
      }
      if (!signatureValid) {
        return reply
          .code(401)
          .send({
            error: {
              code: "INVALID_SIGNATURE",
              message: "The wallet signature did not match the challenge.",
            },
          });
      }

      const consumed = await prisma.walletChallenge.updateMany({
        where: {
          id: challenge.id,
          consumedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) {
        return reply
          .code(409)
          .send({
            error: {
              code: "CHALLENGE_ALREADY_USED",
              message: "This wallet challenge has already been used.",
            },
          });
      }

      const token = createOpaqueToken();
      const expiresAt = new Date(
        Date.now() + config.SESSION_TTL_HOURS * 60 * 60 * 1000,
      );
      await prisma.$transaction([
        prisma.wallet.update({
          where: { id: challenge.walletId },
          data: { verifiedAt: new Date() },
        }),
        prisma.walletSession.create({
          data: {
            walletId: challenge.walletId,
            tokenHash: sha256(token),
            expiresAt,
          },
        }),
      ]);

      return reply.code(201).send({
        token,
        tokenType: "Bearer",
        expiresAt: expiresAt.toISOString(),
        wallet: { publicKey: challenge.wallet.publicKey, network: "testnet" },
      });
    },
  );

  app.get(
    "/v1/me",
    {
      schema: {
        tags: ["Authentication"],
        summary: "Return the current verified wallet and profile",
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

      const wallet = session.wallet;
      const user = wallet.user;
      return {
        wallet: {
          publicKey: wallet.publicKey,
          network: "testnet",
          verifiedAt: wallet.verifiedAt,
        },
        user,
      };
    },
  );

  app.post(
    "/v1/auth/logout",
    {
      schema: {
        tags: ["Authentication"],
        summary: "Revoke the current wallet session",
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
      await prisma.walletSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
      return reply.code(204).send();
    },
  );
}

export async function findSession(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice("Bearer ".length).trim();
  if (!token) return null;
  const session = await prisma.walletSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { wallet: { include: { user: true } } },
  });
  if (!session || session.revokedAt || session.expiresAt <= new Date())
    return null;
  return session;
}
