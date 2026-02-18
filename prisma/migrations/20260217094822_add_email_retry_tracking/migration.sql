-- AlterTable
ALTER TABLE "email_logs" ADD COLUMN     "lastRetryAt" TIMESTAMP(3),
ADD COLUMN     "nextRetryAt" TIMESTAMP(3),
ADD COLUMN     "retryCount" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "email_logs_status_retryCount_idx" ON "email_logs"("status", "retryCount");
