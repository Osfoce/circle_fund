ALTER TABLE "ChainTransaction"
  ADD COLUMN "preparedHash" TEXT;

CREATE INDEX "ChainTransaction_preparedHash_idx" ON "ChainTransaction"("preparedHash");
