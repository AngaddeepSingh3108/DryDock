"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileSpreadsheet,
  Trash2,
  AlertTriangle,
  Play,
  ArrowRight,
  Database,
  Grid3X3,
} from "lucide-react";
import { toast } from "sonner";

interface UploadedFileState {
  file: File;
  headers: string[];
  inferredType: "orders" | "products" | "payments";
  mapping: Record<string, string>; // Maps standard keys to user CSV header names
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

// Schema definitions
const EXPECTED_FIELDS: Record<
  "orders" | "products" | "payments",
  { key: string; label: string; required: boolean; guesses: string[] }[]
> = {
  orders: [
    { key: "order_id", label: "Order ID", required: true, guesses: ["order_id", "order id", "id", "order", "manifest_id"] },
    { key: "customer_id", label: "Customer ID", required: true, guesses: ["customer_id", "customer id", "customer", "cust_id", "buyer"] },
    { key: "order_date", label: "Order Date", required: true, guesses: ["order_date", "order date", "date", "created_at", "timestamp"] },
    { key: "phone", label: "Phone Number", required: false, guesses: ["phone", "mobile", "contact", "tel", "telephone", "phone_number"] },
    { key: "country", label: "Country Hint", required: false, guesses: ["country", "nation", "iso", "country_code"] },
  ],
  products: [
    { key: "order_id", label: "Order ID", required: true, guesses: ["order_id", "order id", "id", "order"] },
    { key: "product_id", label: "Product ID", required: true, guesses: ["product_id", "product id", "product", "sku", "item_id"] },
    { key: "quantity", label: "Quantity", required: true, guesses: ["quantity", "qty", "count", "amount_items"] },
  ],
  payments: [
    { key: "order_id", label: "Order ID", required: true, guesses: ["order_id", "order id", "id", "order"] },
    { key: "amount", label: "Payment Amount", required: true, guesses: ["amount", "price", "payment", "value", "cost"] },
    { key: "payment_mode", label: "Payment Mode", required: true, guesses: ["payment_mode", "payment mode", "mode", "method", "type", "payment_method"] },
  ],
};

export default function UploadPage() {
  const router = useRouter();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileState[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Client-side CSV header sniffer
  const sniffHeaders = async (file: File): Promise<string[]> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      const blob = file.slice(0, 8192); // Read first 8KB
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (!text) {
          resolve([]);
          return;
        }
        const lines = text.split(/\r?\n/);
        const firstLine = lines.find((line) => line.trim().length > 0) || "";
        // Extract column names (ignoring quotes and trimming whitespace)
        const headers = firstLine
          .split(",")
          .map((col) => col.replace(/^["']|["']$/g, "").trim())
          .filter((col) => col.length > 0);
        resolve(headers);
      };
      reader.readAsText(blob);
    });
  };

  // Guess the dataset type based on header names and filename
  const guessDatasetType = (
    filename: string,
    headers: string[]
  ): "orders" | "products" | "payments" => {
    const fnLower = filename.toLowerCase();
    const headersJoin = headers.join(" ").toLowerCase();

    // Check headers keywords first
    if (headersJoin.includes("phone") || headersJoin.includes("mobile") || headersJoin.includes("country")) {
      return "orders";
    }
    if (headersJoin.includes("sku") || headersJoin.includes("product_id") || headersJoin.includes("quantity") || headersJoin.includes("qty")) {
      return "products";
    }
    if (headersJoin.includes("payment_mode") || headersJoin.includes("payment mode") || headersJoin.includes("payment_method") || headersJoin.includes("amount")) {
      return "payments";
    }

    // Fallback to filename search
    if (fnLower.includes("order")) return "orders";
    if (fnLower.includes("product") || fnLower.includes("item") || fnLower.includes("sku")) return "products";
    if (fnLower.includes("payment") || fnLower.includes("pay") || fnLower.includes("transaction")) return "payments";

    return "orders"; // Default guess
  };

  // Build a best-guess mapping from CSV headers to standard Drydock columns
  const getAutoMapping = (
    type: "orders" | "products" | "payments",
    headers: string[]
  ): Record<string, string> => {
    const mapping: Record<string, string> = {};
    const fields = EXPECTED_FIELDS[type];

    for (const field of fields) {
      // Find matching header by searching guesses
      let bestMatch = "";
      for (const guess of field.guesses) {
        const found = headers.find(
          (h) => h.toLowerCase() === guess.toLowerCase() || h.toLowerCase().includes(guess.toLowerCase())
        );
        if (found) {
          bestMatch = found;
          break;
        }
      }
      // If no guess match, default to first header matching key name, or empty string
      mapping[field.key] = bestMatch || headers.find(h => h.toLowerCase().includes(field.key.toLowerCase())) || "";
    }

    return mapping;
  };

  // react-dropzone callback
  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const parsedStates: UploadedFileState[] = [];

      for (const file of acceptedFiles) {
        // Enforce CSV only
        if (!file.name.endsWith(".csv")) {
          toast.error(`${file.name} is not a CSV file.`);
          continue;
        }

        // Avoid adding duplicate files
        if (uploadedFiles.some((f) => f.file.name === file.name)) {
          toast.error(`${file.name} is already uploaded.`);
          continue;
        }

        const headers = await sniffHeaders(file);
        if (headers.length === 0) {
          toast.error(`Could not read headers from ${file.name}. File might be empty.`);
          continue;
        }

        const inferredType = guessDatasetType(file.name, headers);
        const mapping = getAutoMapping(inferredType, headers);

        parsedStates.push({
          file,
          headers,
          inferredType,
          mapping,
        });
      }

      if (parsedStates.length > 0) {
        setUploadedFiles((prev) => [...prev, ...parsedStates]);
        toast.success(`Successfully uploaded ${parsedStates.length} file(s) for mapping.`);
      }
    },
    [uploadedFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
    },
  });

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTypeChange = (index: number, newType: "orders" | "products" | "payments") => {
    setUploadedFiles((prev) => {
      const copy = [...prev];
      copy[index]!.inferredType = newType;
      copy[index]!.mapping = getAutoMapping(newType, copy[index]!.headers);
      return copy;
    });
  };

  const handleMapChange = (fileIndex: number, stdKey: string, csvHeader: string) => {
    setUploadedFiles((prev) => {
      const copy = [...prev];
      copy[fileIndex]!.mapping[stdKey] = csvHeader;
      return copy;
    });
  };

  const startValidation = async () => {
    if (uploadedFiles.length === 0) return;

    // Enforce at least one orders dataset
    const hasOrders = uploadedFiles.some((f) => f.inferredType === "orders");
    if (!hasOrders) {
      toast.error("Manifest must contain at least one 'orders' dataset for validation.");
      return;
    }

    // Verify all required fields are mapped
    for (const f of uploadedFiles) {
      const fields = EXPECTED_FIELDS[f.inferredType];
      for (const field of fields) {
        if (field.required && !f.mapping[field.key]) {
          toast.error(`Required field '${field.label}' in file '${f.file.name}' is not mapped.`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    const formData = new FormData();

    // Attach files under their respective type
    uploadedFiles.forEach((uf) => {
      formData.append(uf.inferredType, uf.file);
    });

    // Structure the mappings for the backend upload schema
    const mappingsPayload: Record<string, Record<string, string>> = {};
    uploadedFiles.forEach((uf) => {
      mappingsPayload[uf.inferredType] = uf.mapping;
    });
    formData.append("mappings", JSON.stringify(mappingsPayload));

    try {
      const response = await fetch(`${API_BASE_URL}/api/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload manifest files.");
      }

      const data = await response.json();
      toast.success("Validation engine pipeline triggered!");
      router.push(`/app/jobs/${data.jobId}`);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Error submitting cargo intake form.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 p-8 space-y-8 max-w-5xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-steel/10 pb-6 gap-4">
        <div>
          <h1 className="text-3xl font-display font-black tracking-tight uppercase">
            manifest intake dock
          </h1>
          <p className="text-sm text-steel">
            Ingest custom orders, products, and payment files, align schemas, and route to drydock validation.
          </p>
        </div>
      </div>

      {/* File Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-150 select-none ${
          isDragActive
            ? "border-safety-amber bg-safety-amber/5"
            : "border-steel/30 hover:border-steel bg-[#FAF9F6]"
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-12 h-12 text-steel/60 mb-4" />
        <h3 className="font-display font-bold uppercase tracking-wider text-sm mb-1">
          {isDragActive ? "Drop manifest files here" : "Drag and drop CSV files"}
        </h3>
        <p className="text-xs text-steel">
          Only .csv files accepted. Upload orders, products, and/or payments manifests.
        </p>
      </div>

      {uploadedFiles.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-xs uppercase font-mono tracking-widest text-steel font-bold">
            stage 1: dataset alignment
          </h2>

          <div className="space-y-4">
            {uploadedFiles.map((uf, fileIndex) => (
              <div
                key={uf.file.name}
                className="bg-[#FAF9F6] border-2 border-hull p-6 space-y-6 shadow-sm"
              >
                {/* File Title and Type Selector */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-steel/10 pb-4 gap-4">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-8 h-8 text-steel shrink-0" />
                    <div>
                      <h4 className="font-display font-extrabold uppercase text-sm tracking-tight truncate max-w-md">
                        {uf.file.name}
                      </h4>
                      <p className="text-xs text-steel font-mono">
                        {(uf.file.size / 1024).toFixed(1)} KB // {uf.headers.length} headers sniffed
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-mono uppercase text-steel">inferred cargo type</span>
                      <select
                        value={uf.inferredType}
                        onChange={(e) =>
                          handleTypeChange(
                            fileIndex,
                            e.target.value as "orders" | "products" | "payments"
                          )
                        }
                        className="bg-[#FAF9F6] border border-steel px-3 py-1.5 text-xs font-mono uppercase font-bold focus:outline-none focus:ring-1 focus:ring-safety-amber"
                      >
                        <option value="orders">orders manifest</option>
                        <option value="products">products manifest</option>
                        <option value="payments">payments manifest</option>
                      </select>
                    </div>

                    <button
                      onClick={() => removeFile(fileIndex)}
                      className="text-steel hover:text-flagged-rust p-2 mt-4 hover:bg-concrete/50 transition-colors self-end md:self-auto"
                      title="Remove file"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Column Mapping Form */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Grid3X3 className="w-4 h-4 text-steel" />
                    <span className="text-xs uppercase font-mono tracking-widest text-steel font-bold">
                      schema column mapping overrides
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {EXPECTED_FIELDS[uf.inferredType].map((field) => (
                      <div
                        key={field.key}
                        className="flex flex-col bg-concrete/40 p-3 border border-steel/10 space-y-1.5"
                      >
                        <div className="flex justify-between">
                          <label className="text-xs font-display font-extrabold uppercase">
                            {field.label}
                            {field.required && (
                              <span className="text-flagged-rust ml-1" title="Required field">*</span>
                            )}
                          </label>
                          {!uf.mapping[field.key] && field.required && (
                            <span className="text-[10px] text-flagged-rust font-mono flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Unmapped
                            </span>
                          )}
                        </div>

                        <select
                          value={uf.mapping[field.key] || ""}
                          onChange={(e) => handleMapChange(fileIndex, field.key, e.target.value)}
                          className="bg-[#FAF9F6] border border-steel/30 px-3 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-safety-amber w-full"
                        >
                          <option value="">-- Ignore / Skip Column --</option>
                          {uf.headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Validation Trigger Action Panel */}
          <div className="flex flex-col md:flex-row justify-between items-center bg-hull text-concrete p-6 border-2 border-hull shadow-md gap-4">
            <div className="space-y-1 text-center md:text-left">
              <h3 className="font-display font-extrabold uppercase text-lg">
                ready to start cargo inspection?
              </h3>
              <p className="text-xs text-concrete/70 max-w-xl">
                Drydock will process files asynchronously over low-memory streaming lines, applying rule structures and validating primary keys.
              </p>
            </div>

            <button
              onClick={startValidation}
              disabled={isSubmitting}
              className={`inline-flex items-center gap-3 px-8 py-4 font-display font-bold uppercase tracking-wider shrink-0 transition-colors duration-150 ${
                isSubmitting
                  ? "bg-steel text-concrete cursor-not-allowed"
                  : "bg-safety-amber hover:bg-safety-amber/90 text-hull"
              }`}
            >
              {isSubmitting ? (
                <>
                  <span className="w-5 h-5 rounded-full border-2 border-t-transparent border-hull animate-spin" />
                  processing intake...
                </>
              ) : (
                <>
                  start inspection
                  <Play className="w-4 h-4 fill-current" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
