-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Job" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "datasets" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "progressPct" INTEGER NOT NULL DEFAULT 0,
    "passedCount" INTEGER NOT NULL DEFAULT 0,
    "repairedCount" INTEGER NOT NULL DEFAULT 0,
    "flaggedCount" INTEGER NOT NULL DEFAULT 0,
    "cleanedPath" TEXT,
    "reportPath" TEXT,
    "chunksPath" TEXT
);
INSERT INTO "new_Job" ("chunksPath", "cleanedPath", "createdAt", "datasets", "flaggedCount", "id", "passedCount", "repairedCount", "reportPath", "status", "totalRows") SELECT "chunksPath", "cleanedPath", "createdAt", "datasets", "flaggedCount", "id", "passedCount", "repairedCount", "reportPath", "status", "totalRows" FROM "Job";
DROP TABLE "Job";
ALTER TABLE "new_Job" RENAME TO "Job";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
