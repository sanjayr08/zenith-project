-- CreateEnum
CREATE TYPE "PredictionType" AS ENUM ('DEMAND_FORECAST', 'REORDER_PREDICTION', 'EXPIRY_RISK', 'PROFIT_TREND');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('DRUG', 'BATCH', 'SUPPLIER');

-- CreateTable
CREATE TABLE "prediction_models" (
    "id" TEXT NOT NULL,
    "type" "PredictionType" NOT NULL,
    "version" TEXT NOT NULL,
    "trainedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataPointsUsed" INTEGER NOT NULL,
    "accuracy" DOUBLE PRECISION,
    "config" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "prediction_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictions" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "targetEntityId" TEXT NOT NULL,
    "targetType" "EntityType" NOT NULL,
    "predictionType" "PredictionType" NOT NULL,
    "predictedValue" DOUBLE PRECISION NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "features" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "actualValue" DOUBLE PRECISION,
    "actualRecordedAt" TIMESTAMP(3),

    CONSTRAINT "predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_snapshots" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entityType" "EntityType" NOT NULL,
    "features" JSONB NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "prediction_models_type_isActive_idx" ON "prediction_models"("type", "isActive");

-- CreateIndex
CREATE INDEX "predictions_targetEntityId_targetType_idx" ON "predictions"("targetEntityId", "targetType");

-- CreateIndex
CREATE INDEX "predictions_predictionType_createdAt_idx" ON "predictions"("predictionType", "createdAt");

-- CreateIndex
CREATE INDEX "predictions_expiresAt_idx" ON "predictions"("expiresAt");

-- CreateIndex
CREATE INDEX "feature_snapshots_entityId_entityType_calculatedAt_idx" ON "feature_snapshots"("entityId", "entityType", "calculatedAt");

-- AddForeignKey
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "prediction_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;
