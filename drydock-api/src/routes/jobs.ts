import { Router } from "express";
import path from "path";
import fs from "fs";
import { parse } from "csv-parse/sync";
import { prisma } from "../db/client";
import { createChunkedZipStream } from "../engine/chunkExport";

const router = Router();

// GET /api/jobs/:id/status
router.get("/:id/status", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    return res.json({
      id: job.id,
      status: job.status,
      progressPct: job.progressPct,
      totalRows: job.totalRows,
      passedCount: job.passedCount,
      repairedCount: job.repairedCount,
      flaggedCount: job.flaggedCount,
      createdAt: job.createdAt,
    });
  } catch (error: any) {
    console.error("Error fetching job status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// GET /api/jobs/:id/report
router.get("/:id/report", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Fetch paginated issues
    const whereClause: any = { jobId: id };
    if (req.query.severity) {
      whereClause.severity = req.query.severity as string;
    }
    if (req.query.dataset) {
      whereClause.dataset = req.query.dataset as string;
    }

    const [issues, totalIssues] = await Promise.all([
      prisma.validationIssue.findMany({
        where: whereClause,
        orderBy: [{ severity: "desc" }, { rowNumber: "asc" }],
        skip,
        take: limit,
      }),
      prisma.validationIssue.count({
        where: whereClause,
      }),
    ]);

    // Fetch cleared preview (first 10 rows of cleaned.csv)
    let clearedPreview: any[] = [];
    if (job.status === "done" && job.cleanedPath) {
      try {
        if (fs.existsSync(job.cleanedPath)) {
          const fileContent = fs.readFileSync(job.cleanedPath, "utf-8");
          // Parse only the first few lines of CSV
          const rows = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            to: 11, // headers + 10 rows
          });
          clearedPreview = rows;
        }
      } catch (err) {
        console.error("Error generating cleared preview:", err);
      }
    }

    // Calculate issues summary counts by issueType
    const issuesGrouped = await prisma.validationIssue.groupBy({
      by: ["issueType"],
      where: { jobId: id },
      _count: {
        _all: true,
      },
    });

    const issuesSummary = issuesGrouped.reduce((acc: Record<string, number>, curr) => {
      acc[curr.issueType] = curr._count._all;
      return acc;
    }, {});

    return res.json({
      job: {
        id: job.id,
        status: job.status,
        createdAt: job.createdAt,
        datasets: JSON.parse(job.datasets),
        totalRows: job.totalRows,
        passedCount: job.passedCount,
        repairedCount: job.repairedCount,
        flaggedCount: job.flaggedCount,
      },
      issues: {
        data: issues,
        total: totalIssues,
        page,
        limit,
      },
      issuesSummary,
      clearedPreview,
    });
  } catch (error: any) {
    console.error("Error fetching job report:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// GET /api/jobs/:id/download
router.get("/:id/download", async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const type = req.query.type as string; // 'cleaned' | 'report' | 'chunks'

    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.status !== "done") {
      return res.status(400).json({ message: "Job processing is not complete yet" });
    }

    if (type === "cleaned") {
      if (!job.cleanedPath || !fs.existsSync(job.cleanedPath)) {
        return res.status(404).json({ message: "Cleaned file not found" });
      }
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="cleaned_${id}.csv"`);
      return fs.createReadStream(job.cleanedPath).pipe(res);
    } else if (type === "report") {
      // Generate a temporary CSV for the issues report
      const jobDir = path.dirname(job.cleanedPath || "");
      const reportCSVPath = path.join(jobDir, `report_${id}.csv`);

      // If it doesn't exist, we write it
      if (!fs.existsSync(reportCSVPath)) {
        const issues = await prisma.validationIssue.findMany({
          where: { jobId: id },
          orderBy: { rowNumber: "asc" },
        });

        const headers = ["Row Number", "Dataset", "Field", "Issue Type", "Original Value", "Suggested Fix", "Severity"];
        const rows = [headers.join(",")];

        for (const issue of issues) {
          const row = [
            issue.rowNumber,
            issue.dataset,
            issue.field,
            issue.issueType,
            `"${(issue.originalValue || "").replace(/"/g, '""')}"`,
            `"${(issue.suggestedFix || "").replace(/"/g, '""')}"`,
            issue.severity,
          ];
          rows.push(row.join(","));
        }

        fs.writeFileSync(reportCSVPath, rows.join("\n"));
      }

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="report_${id}.csv"`);
      return fs.createReadStream(reportCSVPath).pipe(res);
    } else if (type === "chunks") {
      if (!job.cleanedPath || !fs.existsSync(job.cleanedPath)) {
        return res.status(404).json({ message: "Cleaned file not found" });
      }
      const chunkSize = parseInt(req.query.chunkSize as string) || 10000;
      if (isNaN(chunkSize) || chunkSize <= 0) {
        return res.status(400).json({ message: "Invalid chunkSize parameter" });
      }
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="cleaned_chunks_${id}.zip"`);
      const zipStream = createChunkedZipStream(job.cleanedPath, chunkSize);
      zipStream.on("error", (err) => {
        console.error("Error streaming chunked zip:", err);
      });
      return zipStream.pipe(res);
    } else {
      return res.status(400).json({ message: "Invalid download type requested" });
    }
  } catch (error: any) {
    console.error("Error downloading file:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
