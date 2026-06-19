import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { prisma } from "../db/client";
import { runPipeline } from "../engine/runPipeline";

const router = Router();

// Ensure temp directory exists
const tempDir = path.join(__dirname, "../../data/jobs/temp");
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// Multer setup with 100MB limit and CSV filter
const upload = multer({
  dest: tempDir,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== ".csv") {
      return cb(new Error("Only CSV files are allowed"));
    }
    cb(null, true);
  },
});

router.post("/upload", upload.any(), async (req: any, res: any) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No files uploaded" });
    }

    // Parse column mappings from request body
    let mappings: Record<string, Record<string, string>> = {};
    if (req.body.mappings) {
      try {
        mappings = JSON.parse(req.body.mappings);
      } catch (err) {
        return res.status(400).json({ message: "Invalid mappings JSON" });
      }
    }

    // Determine which files represent which dataset
    // We expect headers or front-end metadata specifying mapping of file inputs
    // The files array could have fieldnames matching dataset types: 'orders', 'products', 'payments'
    const uploadedFilesData: Array<{
      path: string;
      type: "orders" | "products" | "payments";
      mapping: Record<string, string>;
    }> = [];

    const datasets: string[] = [];

    // Let's match by input fieldname or guess from file original name
    for (const file of files) {
      let datasetType: "orders" | "products" | "payments" | null = null;
      
      if (file.fieldname === "orders" || file.fieldname === "products" || file.fieldname === "payments") {
        datasetType = file.fieldname;
      } else {
        // Guess from original filename
        const name = file.originalname.toLowerCase();
        if (name.includes("order")) datasetType = "orders";
        else if (name.includes("product")) datasetType = "products";
        else if (name.includes("payment")) datasetType = "payments";
      }

      if (!datasetType) {
        // Default guess: first file is orders, second is products, third is payments
        if (!datasets.includes("orders")) datasetType = "orders";
        else if (!datasets.includes("products")) datasetType = "products";
        else if (!datasets.includes("payments")) datasetType = "payments";
        else datasetType = "orders"; // fallback
      }

      datasets.push(datasetType);
      
      uploadedFilesData.push({
        path: file.path,
        type: datasetType,
        mapping: mappings[datasetType] || {},
      });
    }

    // Create Job record in DB
    const job = await prisma.job.create({
      data: {
        status: "queued",
        datasets: JSON.stringify(datasets),
      },
    });

    const jobId = job.id;

    // Create job-specific folder
    const jobDir = path.join(__dirname, `../../data/jobs/${jobId}`);
    fs.mkdirSync(jobDir, { recursive: true });

    // Move uploaded files from temp to job folder
    const finalFiles = uploadedFilesData.map(file => {
      const destName = `raw_${file.type}.csv`;
      const finalPath = path.join(jobDir, destName);
      fs.renameSync(file.path, finalPath);
      return {
        path: finalPath,
        type: file.type,
        mapping: file.mapping,
      };
    });

    // Run the pipeline in the background (asynchronous execution)
    runPipeline(jobId, finalFiles).catch(err => {
      console.error(`Background job failure for Job ${jobId}:`, err);
    });

    return res.status(200).json({ jobId });
  } catch (error: any) {
    console.error("Error handling file upload:", error);
    return res.status(500).json({ message: error.message || "Failed to process upload" });
  }
});

export default router;
