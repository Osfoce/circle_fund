import Fastify from "fastify";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerCircleRoutes } from "./routes/circles.js";
import { registerTransactionRoutes } from "./routes/transactions.js";

const app = Fastify({ logger: true, requestIdHeader: "x-request-id" });

await app.register(cors, {
  origin: config.FRONTEND_ORIGIN,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "content-type",
    "authorization",
    "x-request-id",
    "idempotency-key",
  ],
});

await app.register(swagger, {
  openapi: {
    info: {
      title: "CircleFund API",
      version: "0.1.0",
      description: "CircleFund MVP backend API",
    },
    servers: [{ url: `http://localhost:${config.PORT}` }],
  },
});
await app.register(swaggerUi, { routePrefix: "/docs" });

app.get("/health/live", async () => ({ status: "ok" }));
app.get("/health/ready", async (_request, reply) => {
  const dependencies = { database: "ok", stellarRpc: "ok" };
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    dependencies.database = "unavailable";
    app.log.error({ err: error }, "Database readiness check failed");
  }

  try {
    const rpcResponse = await fetch(config.STELLAR_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getHealth" }),
      signal: AbortSignal.timeout(3_000),
    });
    if (!rpcResponse.ok)
      throw new Error(`Stellar RPC returned HTTP ${rpcResponse.status}`);
    const rpcResult = (await rpcResponse.json()) as {
      error?: { message?: string };
    };
    if (rpcResult.error)
      throw new Error(
        rpcResult.error.message ?? "Stellar RPC health check failed",
      );
  } catch (error) {
    dependencies.stellarRpc = "unavailable";
    app.log.error({ err: error }, "Stellar RPC readiness check failed");
  }

  if (dependencies.database !== "ok" || dependencies.stellarRpc !== "ok") {
    return reply.code(503).send({ status: "not_ready", dependencies });
  }
  return { status: "ready", dependencies };
});

await registerAuthRoutes(app);
await registerCircleRoutes(app);
await registerTransactionRoutes(app);

app.setErrorHandler((error, request, reply) => {
  request.log.error({ err: error }, "Unhandled API error");
  return reply.code(500).send({
    error: {
      code: "INTERNAL_ERROR",
      message: "The request could not be completed.",
      details: {},
    },
  });
});

const close = async () => {
  await app.close();
  await prisma.$disconnect();
};
process.on("SIGINT", () => void close());
process.on("SIGTERM", () => void close());

try {
  await app.listen({ port: config.PORT, host: config.HOST });
} catch (error) {
  app.log.error(error);
  await prisma.$disconnect();
  process.exit(1);
}
