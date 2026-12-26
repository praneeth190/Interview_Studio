ALTER TABLE "mockInterview" ADD COLUMN IF NOT EXISTS "ownerId" varchar;
ALTER TABLE "userAnswer" ADD COLUMN IF NOT EXISTS "submissionId" varchar,
  ADD COLUMN IF NOT EXISTS "details" jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS "userAnswer_submissionId_unique" ON "userAnswer" ("submissionId");
