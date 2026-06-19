-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "datasets" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "passedCount" INTEGER NOT NULL DEFAULT 0,
    "repairedCount" INTEGER NOT NULL DEFAULT 0,
    "flaggedCount" INTEGER NOT NULL DEFAULT 0,
    "cleanedPath" TEXT,
    "reportPath" TEXT,
    "chunksPath" TEXT
);

-- CreateTable
CREATE TABLE "ValidationIssue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jobId" TEXT NOT NULL,
    "dataset" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "field" TEXT NOT NULL,
    "issueType" TEXT NOT NULL,
    "originalValue" TEXT NOT NULL,
    "suggestedFix" TEXT,
    "severity" TEXT NOT NULL,
    CONSTRAINT "ValidationIssue_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CountryRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "countryName" TEXT NOT NULL,
    "isoCode" TEXT NOT NULL,
    "callingCode" TEXT NOT NULL,
    "digitLength" TEXT NOT NULL,
    "example" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "DateFormatRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "formatPattern" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "PaymentModeRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

-- CreateIndex
CREATE UNIQUE INDEX "CountryRule_isoCode_key" ON "CountryRule"("isoCode");

-- CreateIndex
CREATE UNIQUE INDEX "DateFormatRule_formatPattern_key" ON "DateFormatRule"("formatPattern");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentModeRule_value_key" ON "PaymentModeRule"("value");
