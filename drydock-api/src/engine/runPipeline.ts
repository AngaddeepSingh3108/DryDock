import fs from "fs";
import path from "path";
import { parse } from "csv-parse";
import { prisma } from "../db/client";
import { validatePhone, CountryRule } from "./validatePhone";
import { validateDate } from "./validateDate";
import {
  validateRequiredFields,
  validateNumericField,
  validateEnumField,
  IntegrityValidationResult
} from "./validateIntegrity";

interface UploadedFile {
  path: string;
  type: "orders" | "products" | "payments";
  mapping: Record<string, string>;
}

// Utility to quickly count lines in a file to estimate total rows
async function countFileRows(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let count = 0;
    fs.createReadStream(filePath)
      .on("data", (chunk) => {
        for (let i = 0; i < chunk.length; ++i) {
          if (chunk[i] === 10) count++; // ASCII code for \n
        }
      })
      .on("end", () => {
        // Subtract 1 for the header row if count > 0
        resolve(count > 0 ? count - 1 : 0);
      })
      .on("error", reject);
  });
}

function escapeCSV(val: string): string {
  let safeVal = val || "";
  // CSV/Formula injection protection (prefix with a single quote if starting with =, +, -, @)
  if (
    safeVal.startsWith("=") ||
    safeVal.startsWith("+") ||
    safeVal.startsWith("-") ||
    safeVal.startsWith("@")
  ) {
    safeVal = "'" + safeVal;
  }
  if (safeVal.includes('"') || safeVal.includes(",") || safeVal.includes("\n") || safeVal.includes("\r")) {
    return `"${safeVal.replace(/"/g, '""')}"`;
  }
  return safeVal;
}

export async function runPipeline(jobId: string, files: UploadedFile[]) {
  try {
    console.log(`Starting validation pipeline for Job ${jobId}...`);
    
    // Update job status to processing
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "processing" },
    });

    // 1. Load active rules from DB
    const dbCountryRules = await prisma.countryRule.findMany({ where: { active: true } });
    const dbDateFormats = await prisma.dateFormatRule.findMany({ where: { active: true } });
    const dbPaymentModes = await prisma.paymentModeRule.findMany({ where: { active: true } });

    const countryRules: CountryRule[] = dbCountryRules.map(r => ({
      isoCode: r.isoCode,
      countryName: r.countryName,
      callingCode: r.callingCode,
      digitLength: r.digitLength,
      active: r.active,
    }));
    const dateFormats = dbDateFormats.map(r => r.formatPattern);
    const paymentModes = dbPaymentModes.map(r => r.value);

    // Calculate total rows across all files to track progress percentage
    let totalRows = 0;
    for (const file of files) {
      const fileRows = await countFileRows(file.path);
      totalRows += fileRows;
    }
    
    await prisma.job.update({
      where: { id: jobId },
      data: { totalRows },
    });

    // --- PASS 1: GATHER INDEXES FOR CROSS-TABLE INTEGRITY ---
    // We will collect order_ids from orders, products, and payments
    const orderIds = new Set<string>();
    const duplicateOrderIds = new Set<string>();
    const productOrderIds = new Set<string>();
    const paymentOrderIds = new Set<string>();

    for (const file of files) {
      if (file.type === "orders") {
        const orderIdCol = file.mapping.order_id;
        if (orderIdCol) {
          const parser = fs.createReadStream(file.path).pipe(parse({ columns: true, skip_empty_lines: true }));
          for await (const row of parser) {
            const orderId = (row[orderIdCol] || "").trim();
            if (orderId) {
              if (orderIds.has(orderId)) {
                duplicateOrderIds.add(orderId);
              }
              orderIds.add(orderId);
            }
          }
        }
      } else if (file.type === "products") {
        const orderIdCol = file.mapping.order_id;
        if (orderIdCol) {
          const parser = fs.createReadStream(file.path).pipe(parse({ columns: true, skip_empty_lines: true }));
          for await (const row of parser) {
            const orderId = (row[orderIdCol] || "").trim();
            if (orderId) productOrderIds.add(orderId);
          }
        }
      } else if (file.type === "payments") {
        const orderIdCol = file.mapping.order_id;
        if (orderIdCol) {
          const parser = fs.createReadStream(file.path).pipe(parse({ columns: true, skip_empty_lines: true }));
          for await (const row of parser) {
            const orderId = (row[orderIdCol] || "").trim();
            if (orderId) paymentOrderIds.add(orderId);
          }
        }
      }
    }

    // --- PASS 2: DETAILED VALIDATION AND CLEANING ---
    let processedRowsCount = 0;
    let passedCount = 0;
    let repairedCount = 0;
    let flaggedCount = 0;

    const jobDir = path.dirname(files[0]!.path);
    const issuesBuffer: any[] = [];
    
    // We will keep cleaned rows in temporary arrays or stream them to files.
    // Streaming to temporary cleaned files is safer for large datasets.
    const cleanedFilePaths: Record<string, string> = {};
    const cleanedRowsMap: Record<string, any[]> = { orders: [], products: [], payments: [] };

    for (const file of files) {
      const cleanedPath = path.join(jobDir, `cleaned_${file.type}.csv`);
      cleanedFilePaths[file.type] = cleanedPath;
      
      const writeStream = fs.createWriteStream(cleanedPath);
      
      // Determine standard columns based on type
      let stdCols: string[] = [];
      let requiredCols: string[] = [];
      if (file.type === "orders") {
        stdCols = ["order_id", "customer_id", "order_date", "phone", "country"];
        requiredCols = ["order_id", "customer_id", "order_date"];
      } else if (file.type === "products") {
        stdCols = ["order_id", "product_id", "quantity"];
        requiredCols = ["order_id", "product_id"];
      } else if (file.type === "payments") {
        stdCols = ["order_id", "amount", "payment_mode"];
        requiredCols = ["order_id", "amount", "payment_mode"];
      }

      // Write header row to cleaned file
      writeStream.write(stdCols.join(",") + "\n");

      const parser = fs.createReadStream(file.path).pipe(parse({ columns: true, skip_empty_lines: true }));
      let fileRowIndex = 0;

      for await (const row of parser) {
        fileRowIndex++;
        processedRowsCount++;

        // Map raw columns to Drydock standard columns
        const stdRow: Record<string, string> = {};
        for (const stdKey of stdCols) {
          const rawColName = file.mapping[stdKey];
          stdRow[stdKey] = rawColName ? (row[rawColName] || "").trim() : "";
        }

        const rowIssues: any[] = [];
        let hasFlaggedIssue = false;
        let hasRepairedIssue = false;

        // 1. Required fields check
        const reqIssues = validateRequiredFields(stdRow, requiredCols, file.type);
        rowIssues.push(...reqIssues);

        // 2. Format checks
        // Date check (only for orders.order_date)
        if (file.type === "orders" && stdRow.order_date) {
          const dateResult = validateDate(stdRow.order_date, dateFormats);
          if (dateResult) {
            rowIssues.push({
              issueType: dateResult.issueType,
              originalValue: dateResult.originalValue,
              field: "order_date",
              severity: dateResult.severity,
              suggestedFix: dateResult.suggestedFix,
              repairedValue: dateResult.repairedValue,
            });
          }
        }

        // Phone check (only for orders.phone)
        if (file.type === "orders" && stdRow.phone) {
          const countryHint = stdRow.country || null;
          const phoneResult = validatePhone(stdRow.phone, countryHint, countryRules);
          if (phoneResult) {
            rowIssues.push({
              issueType: phoneResult.issueType,
              originalValue: phoneResult.originalValue,
              field: "phone",
              severity: phoneResult.severity,
              suggestedFix: phoneResult.suggestedFix,
              repairedValue: phoneResult.repairedValue,
            });
          }
        }

        // Numeric checks (products.quantity, payments.amount)
        if (file.type === "products" && stdRow.quantity) {
          const numResult = validateNumericField(stdRow.quantity, "quantity");
          if (numResult) {
            rowIssues.push(numResult);
          }
        }
        if (file.type === "payments" && stdRow.amount) {
          const numResult = validateNumericField(stdRow.amount, "amount");
          if (numResult) {
            rowIssues.push(numResult);
          }
        }

        // Enum check (payments.payment_mode)
        if (file.type === "payments" && stdRow.payment_mode) {
          const enumResult = validateEnumField(stdRow.payment_mode, "payment_mode", paymentModes);
          if (enumResult) {
            rowIssues.push(enumResult);
          }
        }

        // 3. Integrity checks (duplicate keys, orphans)
        if (file.type === "orders" && stdRow.order_id && duplicateOrderIds.has(stdRow.order_id)) {
          rowIssues.push({
            issueType: "duplicate_id",
            originalValue: stdRow.order_id,
            field: "order_id",
            severity: "flagged",
            suggestedFix: null,
          });
        }

        if ((file.type === "products" || file.type === "payments") && stdRow.order_id) {
          if (!orderIds.has(stdRow.order_id)) {
            rowIssues.push({
              issueType: "orphan_reference",
              originalValue: stdRow.order_id,
              field: "order_id",
              severity: "flagged",
              suggestedFix: null,
            });
          }
        }

        // Apply repairs & track severities
        for (const issue of rowIssues) {
          if (issue.severity === "flagged") {
            hasFlaggedIssue = true;
          } else if (issue.severity === "auto_repaired") {
            hasRepairedIssue = true;
            // Apply repair
            if (issue.repairedValue !== undefined) {
              stdRow[issue.field] = issue.repairedValue;
            }
          }

          // Buffer issue to DB
          issuesBuffer.push({
            jobId,
            dataset: file.type,
            rowNumber: fileRowIndex,
            field: issue.field,
            issueType: issue.issueType,
            originalValue: String(issue.originalValue),
            suggestedFix: issue.suggestedFix ? String(issue.suggestedFix) : null,
            severity: issue.severity,
          });
        }

        let rowState: "passed" | "repaired" | "flagged" = "passed";
        if (hasFlaggedIssue) {
          rowState = "flagged";
          flaggedCount++;
        } else if (hasRepairedIssue) {
          rowState = "repaired";
          repairedCount++;
        } else {
          passedCount++;
        }

        (stdRow as any)._initialState = rowState;

        // Write row to cleaned file
        const escapedValues = stdCols.map(col => escapeCSV(stdRow[col] || ""));
        writeStream.write(escapedValues.join(",") + "\n");

        // Keep clean row in memory for cross-table joins if multiple files exist
        cleanedRowsMap[file.type].push(stdRow);

        // Update progress in database in batches
        if (processedRowsCount % 500 === 0) {
          const progressPct = Math.round((processedRowsCount / totalRows) * 100);
          await prisma.job.update({
            where: { id: jobId },
            data: {
              progressPct: Math.min(progressPct, 99),
              passedCount,
              repairedCount,
              flaggedCount,
            },
          });
        }
      }
      writeStream.end();
    }

    // --- CHECK FOR UNPAID ORDERS (Orphan orders in orders dataset) ---
    // If payments dataset was uploaded, check if any order doesn't have a matching payment row
    const hasPaymentsDataset = files.some(f => f.type === "payments");
    if (hasPaymentsDataset) {
      let ordersFileRowIndex = 0;
      for (const order of cleanedRowsMap.orders) {
        ordersFileRowIndex++;
        const orderId = order.order_id;
        if (orderId && !paymentOrderIds.has(orderId)) {
          // Unpaid order flag
          issuesBuffer.push({
            jobId,
            dataset: "orders",
            rowNumber: ordersFileRowIndex,
            field: "order_id",
            issueType: "orphan_reference",
            originalValue: orderId,
            suggestedFix: "No matching payment record found",
            severity: "flagged",
          });

          // Adjust counts to prevent double-counting this row
          const prevState = (order as any)._initialState;
          if (prevState === "passed") {
            passedCount--;
            flaggedCount++;
            (order as any)._initialState = "flagged";
          } else if (prevState === "repaired") {
            repairedCount--;
            flaggedCount++;
            (order as any)._initialState = "flagged";
          }
        }
      }
    }

    // --- BATCH INSERT ALL ISSUES ---
    if (issuesBuffer.length > 0) {
      // Chunk issues to prevent sqlite limits (max 999 variables per query)
      const chunkSize = 100;
      for (let i = 0; i < issuesBuffer.length; i += chunkSize) {
        const chunk = issuesBuffer.slice(i, i + chunkSize);
        await prisma.validationIssue.createMany({
          data: chunk,
        });
      }
    }

    // --- CREATE THE CONSOLIDATED NORMALIZED OUTPUT FILE ---
    // If only one file uploaded, cleaned.csv is just that file.
    // If multiple uploaded, we create a single denormalized CSV joining orders, products, and payments on order_id.
    const consolidatedCleanedPath = path.join(jobDir, "cleaned.csv");

    if (files.length === 1) {
      // Copy single cleaned file content to cleaned.csv
      const singleCleanedPath = cleanedFilePaths[files[0]!.type]!;
      fs.copyFileSync(singleCleanedPath, consolidatedCleanedPath);
    } else {
      const writeStreamConsolidated = fs.createWriteStream(consolidatedCleanedPath);
      // Denormalized joined export
      const headers = [
        "order_id",
        "customer_id",
        "order_date",
        "phone",
        "country",
        "product_id",
        "quantity",
        "payment_amount",
        "payment_mode",
      ];
      writeStreamConsolidated.write(headers.join(",") + "\n");

      // Join matching rows from orders, products, payments using index pairing
      const orders = cleanedRowsMap.orders;
      const products = cleanedRowsMap.products;
      const payments = cleanedRowsMap.payments;

      const ordersByOrderId: Record<string, any[]> = {};
      const productsByOrderId: Record<string, any[]> = {};
      const paymentsByOrderId: Record<string, any[]> = {};

      for (const o of orders) {
        const id = o.order_id || "";
        if (!ordersByOrderId[id]) ordersByOrderId[id] = [];
        ordersByOrderId[id].push(o);
      }
      for (const p of products) {
        const id = p.order_id || "";
        if (!productsByOrderId[id]) productsByOrderId[id] = [];
        productsByOrderId[id].push(p);
      }
      for (const pay of payments) {
        const id = pay.order_id || "";
        if (!paymentsByOrderId[id]) paymentsByOrderId[id] = [];
        paymentsByOrderId[id].push(pay);
      }

      // Collect all unique order IDs across all datasets
      const allOrderIds = new Set([
        ...Object.keys(ordersByOrderId),
        ...Object.keys(productsByOrderId),
        ...Object.keys(paymentsByOrderId),
      ]);

      for (const orderId of allOrderIds) {
        if (!orderId) continue;

        const oRows = ordersByOrderId[orderId] || [];
        const pRows = productsByOrderId[orderId] || [];
        const payRows = paymentsByOrderId[orderId] || [];

        const maxRows = Math.max(oRows.length, pRows.length, payRows.length);
        for (let i = 0; i < maxRows; i++) {
          const o = oRows[i] || oRows[0] || {};
          const p = pRows[i] || pRows[0] || {};
          const pay = payRows[i] || payRows[0] || {};

          const joinedRow = [
            orderId,
            o.customer_id || "",
            o.order_date || "",
            o.phone || "",
            o.country || "",
            p.product_id || "",
            p.quantity || "",
            pay.amount || "",
            pay.payment_mode || "",
          ];
          writeStreamConsolidated.write(joinedRow.map(escapeCSV).join(",") + "\n");
        }
      }
      writeStreamConsolidated.end();
    }

    // Validate Invariant: sum of categories must equal total rows processed
    const sumCounts = passedCount + repairedCount + flaggedCount;
    if (sumCounts !== processedRowsCount) {
      throw new Error(`Mathematical Invariant Violation: passedCount (${passedCount}) + repairedCount (${repairedCount}) + flaggedCount (${flaggedCount}) = ${sumCounts} does not equal processedRowsCount (${processedRowsCount})`);
    }

    // Update job to completed
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: "done",
        progressPct: 100,
        totalRows: processedRowsCount,
        passedCount,
        repairedCount,
        flaggedCount,
        cleanedPath: consolidatedCleanedPath,
      },
    });

    console.log(`Validation pipeline for Job ${jobId} finished successfully!`);
  } catch (error: any) {
    console.error(`Error in validation pipeline for Job ${jobId}:`, error);
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: "failed",
      },
    });
  }
}
