-- AlterTable
ALTER TABLE "Memory" ADD COLUMN "aiError" TEXT;
ALTER TABLE "Memory" ADD COLUMN "aiStatus" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Story" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "ageLabel" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "captions" TEXT NOT NULL DEFAULT '[]',
    "memoryIds" TEXT NOT NULL DEFAULT '[]',
    "languageCode" TEXT NOT NULL DEFAULT 'en-IN',
    "translatedBody" TEXT,
    "audioPath" TEXT,
    "draftStatus" TEXT NOT NULL DEFAULT 'draft',
    "providerModel" TEXT,
    "narrationStatus" TEXT,
    "approvedAt" DATETIME,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Story_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Story_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Story" ("ageLabel", "audioPath", "body", "captions", "childId", "consentGiven", "createdAt", "createdById", "id", "languageCode", "memoryIds", "title", "translatedBody") SELECT "ageLabel", "audioPath", "body", "captions", "childId", "consentGiven", "createdAt", "createdById", "id", "languageCode", "memoryIds", "title", "translatedBody" FROM "Story";
DROP TABLE "Story";
ALTER TABLE "new_Story" RENAME TO "Story";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
