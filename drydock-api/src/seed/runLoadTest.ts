import { performance } from "perf_hooks";
import path from "path";
import { prisma } from "../db/client";
import { runPipeline } from "../engine/runPipeline";

async function main() {
  console.log("Preparing database record for benchmark run...");
  
  // 1. Create a dummy job record
  const job = await prisma.job.create({
    data: {
      status: "pending",
      datasets: JSON.stringify(["orders"]),
      totalRows: 50000,
    },
  });

  const testFilePath = path.join(__dirname, "../../data/test_data/orders_large.csv");

  const filesConfig = [
    {
      path: testFilePath,
      type: "orders" as const,
      mapping: {
        order_id: "Order ID",
        customer_id: "Customer ID",
        order_date: "Order Date",
        phone: "Phone",
        country: "Country",
      },
    },
  ];

  console.log("Triggering garbage collection hint if available...");
  if (global.gc) {
    global.gc();
  }

  const initialMemory = process.memoryUsage().heapUsed / (1024 * 1024);
  console.log(`Initial Heap Memory: ${initialMemory.toFixed(2)} MB`);

  console.log("Running pipeline validation on 50,000 rows...");
  const startTime = performance.now();

  // 2. Execute the engine
  await runPipeline(job.id, filesConfig);

  const endTime = performance.now();
  const finalMemory = process.memoryUsage().heapUsed / (1024 * 1024);
  
  const timeElapsedSec = (endTime - startTime) / 1000;
  const rowsPerSec = Math.round(50000 / timeElapsedSec);

  // 3. Count issues registered in the DB for verification
  const issueCount = await prisma.validationIssue.count({
    where: { jobId: job.id },
  });

  console.log("\n=================== BENCHMARK PROFILE ===================");
  console.log(`Total Rows Processed: 50,000`);
  console.log(`Time Elapsed:         ${timeElapsedSec.toFixed(3)} seconds`);
  console.log(`Throughput Rate:      ${rowsPerSec} rows/second`);
  console.log(`Heap Memory Delta:    ${(finalMemory - initialMemory).toFixed(2)} MB (Final: ${finalMemory.toFixed(2)} MB)`);
  console.log(`Issues Registered:    ${issueCount}`);
  console.log("=========================================================\n");

  // 4. Cleanup to keep DB lightweight
  console.log("Cleaning up database benchmark records...");
  await prisma.validationIssue.deleteMany({ where: { jobId: job.id } });
  await prisma.job.delete({ where: { id: job.id } });
  
  console.log("Cleanup complete.");
}

main()
  .catch((e) => {
    console.error("Benchmark failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
