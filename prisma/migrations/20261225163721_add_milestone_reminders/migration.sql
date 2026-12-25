-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Milestone" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'custom',
    "expectedAgeMonths" INTEGER,
    "scheduledOn" DATETIME,
    "completedOn" DATETIME,
    "remindAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'upcoming',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Milestone_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Milestone" ("category", "childId", "completedOn", "createdAt", "expectedAgeMonths", "id", "notes", "scheduledOn", "status", "title", "updatedAt") SELECT "category", "childId", "completedOn", "createdAt", "expectedAgeMonths", "id", "notes", "scheduledOn", "status", "title", "updatedAt" FROM "Milestone";
DROP TABLE "Milestone";
ALTER TABLE "new_Milestone" RENAME TO "Milestone";
CREATE INDEX "Milestone_childId_status_scheduledOn_idx" ON "Milestone"("childId", "status", "scheduledOn");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
