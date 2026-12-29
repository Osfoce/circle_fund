CREATE TYPE "Network" AS ENUM ('TESTNET');
CREATE TYPE "TransactionStatus" AS ENUM ('PREPARED', 'SUBMITTED', 'CONFIRMED', 'FAILED');

CREATE TABLE "User" (
  "id" UUID NOT NULL,
  "displayName" TEXT,
  "email" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Wallet" (
  "id" UUID NOT NULL,
  "userId" UUID,
  "network" "Network" NOT NULL DEFAULT 'TESTNET',
  "publicKey" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Wallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WalletChallenge" (
  "id" UUID NOT NULL,
  "walletId" UUID NOT NULL,
  "nonceHash" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletChallenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WalletSession" (
  "id" UUID NOT NULL,
  "walletId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WalletSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Circle" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "category" TEXT,
  "network" "Network" NOT NULL DEFAULT 'TESTNET',
  "contractId" TEXT,
  "wasmHash" TEXT NOT NULL,
  "organizerWallet" TEXT NOT NULL,
  "statusProjection" TEXT NOT NULL DEFAULT 'SetupPending',
  "consentVersion" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Circle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Invite" (
  "id" UUID NOT NULL,
  "circleId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "createdByWallet" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Invite_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CircleMember" (
  "id" UUID NOT NULL,
  "circleId" UUID NOT NULL,
  "walletPublicKey" TEXT NOT NULL,
  "inviteId" UUID,
  "joinedAt" TIMESTAMP(3),
  "roleLabel" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CircleMember_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChainTransaction" (
  "id" UUID NOT NULL,
  "network" "Network" NOT NULL DEFAULT 'TESTNET',
  "circleId" UUID,
  "wallet" TEXT NOT NULL,
  "operation" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "txHash" TEXT,
  "status" "TransactionStatus" NOT NULL DEFAULT 'PREPARED',
  "contractMethod" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "confirmedAt" TIMESTAMP(3),
  "errorCode" TEXT,
  CONSTRAINT "ChainTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChainEvent" (
  "id" UUID NOT NULL,
  "network" "Network" NOT NULL DEFAULT 'TESTNET',
  "circleId" UUID NOT NULL,
  "contractId" TEXT NOT NULL,
  "ledger" BIGINT NOT NULL,
  "txHash" TEXT NOT NULL,
  "eventIndex" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChainEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IndexerCursor" (
  "id" UUID NOT NULL,
  "circleId" UUID NOT NULL,
  "lastLedger" BIGINT NOT NULL DEFAULT 0,
  "lastPagingToken" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IndexerCursor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "NotificationPreference" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "contributionAlerts" BOOLEAN NOT NULL DEFAULT true,
  "proposalAlerts" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Wallet_network_publicKey_key" ON "Wallet"("network", "publicKey");
CREATE INDEX "Wallet_userId_idx" ON "Wallet"("userId");
CREATE UNIQUE INDEX "WalletChallenge_nonceHash_key" ON "WalletChallenge"("nonceHash");
CREATE INDEX "WalletChallenge_walletId_expiresAt_idx" ON "WalletChallenge"("walletId", "expiresAt");
CREATE UNIQUE INDEX "WalletSession_tokenHash_key" ON "WalletSession"("tokenHash");
CREATE INDEX "WalletSession_walletId_expiresAt_idx" ON "WalletSession"("walletId", "expiresAt");
CREATE UNIQUE INDEX "Circle_contractId_key" ON "Circle"("contractId");
CREATE INDEX "Circle_organizerWallet_idx" ON "Circle"("organizerWallet");
CREATE INDEX "Circle_network_statusProjection_idx" ON "Circle"("network", "statusProjection");
CREATE UNIQUE INDEX "Invite_tokenHash_key" ON "Invite"("tokenHash");
CREATE INDEX "Invite_circleId_expiresAt_idx" ON "Invite"("circleId", "expiresAt");
CREATE UNIQUE INDEX "CircleMember_circleId_walletPublicKey_key" ON "CircleMember"("circleId", "walletPublicKey");
CREATE INDEX "CircleMember_walletPublicKey_idx" ON "CircleMember"("walletPublicKey");
CREATE UNIQUE INDEX "ChainTransaction_network_wallet_idempotencyKey_key" ON "ChainTransaction"("network", "wallet", "idempotencyKey");
CREATE UNIQUE INDEX "ChainTransaction_network_txHash_key" ON "ChainTransaction"("network", "txHash");
CREATE INDEX "ChainTransaction_circleId_createdAt_idx" ON "ChainTransaction"("circleId", "createdAt");
CREATE INDEX "ChainTransaction_status_createdAt_idx" ON "ChainTransaction"("status", "createdAt");
CREATE UNIQUE INDEX "ChainEvent_network_txHash_eventIndex_key" ON "ChainEvent"("network", "txHash", "eventIndex");
CREATE INDEX "ChainEvent_circleId_ledger_eventIndex_idx" ON "ChainEvent"("circleId", "ledger", "eventIndex");
CREATE UNIQUE INDEX "IndexerCursor_circleId_key" ON "IndexerCursor"("circleId");
CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

ALTER TABLE "Wallet" ADD CONSTRAINT "Wallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WalletChallenge" ADD CONSTRAINT "WalletChallenge_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WalletSession" ADD CONSTRAINT "WalletSession_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "Circle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CircleMember" ADD CONSTRAINT "CircleMember_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "Circle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CircleMember" ADD CONSTRAINT "CircleMember_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "Invite"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ChainTransaction" ADD CONSTRAINT "ChainTransaction_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "Circle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ChainEvent" ADD CONSTRAINT "ChainEvent_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "Circle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "IndexerCursor" ADD CONSTRAINT "IndexerCursor_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "Circle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
