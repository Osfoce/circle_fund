import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().default("0.0.0.0"),
  DATABASE_URL: z.string().url(),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
  STELLAR_NETWORK: z.literal("testnet").default("testnet"),
  STELLAR_NETWORK_PASSPHRASE: z.string().min(1),
  STELLAR_RPC_URL: z.string().url(),
  STELLAR_HORIZON_URL: z.string().url(),
  CIRCLEFUND_WASM_HASH: z.string().regex(/^[a-f0-9]{64}$/),
  TESTNET_USDC_SAC: z.string().regex(/^C[A-Z2-7]{55}$/),
  CONSENT_VERSION: z.coerce.number().int().positive().default(1),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(24),
});

const parsed = configSchema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid backend environment configuration:\n${details}`);
}

export const config = parsed.data;
