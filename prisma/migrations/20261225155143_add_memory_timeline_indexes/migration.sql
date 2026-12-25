-- CreateIndex
CREATE INDEX "Memory_childId_capturedAt_idx" ON "Memory"("childId", "capturedAt");

-- CreateIndex
CREATE INDEX "Memory_childId_type_capturedAt_idx" ON "Memory"("childId", "type", "capturedAt");

-- CreateIndex
CREATE INDEX "Memory_milestoneId_idx" ON "Memory"("milestoneId");
