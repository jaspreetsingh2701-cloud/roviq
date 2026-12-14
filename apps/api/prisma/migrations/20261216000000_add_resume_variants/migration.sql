ALTER TABLE "Resume" ADD COLUMN "parentResumeId" UUID;
CREATE INDEX "Resume_parentResumeId_updatedAt_idx" ON "Resume"("parentResumeId", "updatedAt");
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_parentResumeId_fkey" FOREIGN KEY ("parentResumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;
