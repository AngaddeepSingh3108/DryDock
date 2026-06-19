"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Table,
  Filter,
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  Archive,
  ArrowLeft,
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface JobReportPageProps {
  params: Promise<{ id: string }>;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function JobReportPage({ params }: JobReportPageProps) {
  const { id } = use(params);

  // State managers
  const [activeTab, setActiveTab] = useState<"report" | "flagged" | "preview">("report");
  const [loading, setLoading] = useState(true);
  const [job, setJob] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [issuesSummary, setIssuesSummary] = useState<Record<string, number>>({});
  const [clearedPreview, setClearedPreview] = useState<any[]>([]);
  
  // Pagination & Filtering state
  const [page, setPage] = useState(1);
  const [totalIssues, setTotalIssues] = useState(0);
  const [severityFilter, setSeverityFilter] = useState("");
  const [datasetFilter, setDatasetFilter] = useState("");
  const [chunkSize, setChunkSize] = useState(10000);
  const [isDownloading, setIsDownloading] = useState(false);

  const fetchReportData = async (currentPage: number, severity: string, dataset: string) => {
    try {
      setLoading(true);
      let url = `${API_BASE_URL}/api/jobs/${id}/report?page=${currentPage}&limit=50`;
      if (severity) url += `&severity=${severity}`;
      if (dataset) url += `&dataset=${dataset}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load inspection report details.");
      
      const data = await res.json();
      setJob(data.job);
      setIssues(data.issues.data);
      setTotalIssues(data.issues.total);
      setIssuesSummary(data.issuesSummary);
      setClearedPreview(data.clearedPreview || []);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Error loading job report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData(page, severityFilter, datasetFilter);
  }, [id, page, severityFilter, datasetFilter]);

  const handleFilterChange = (type: "severity" | "dataset", val: string) => {
    setPage(1);
    if (type === "severity") setSeverityFilter(val);
    if (type === "dataset") setDatasetFilter(val);
  };

  const getCleanedHeaderKeys = () => {
    if (clearedPreview.length === 0) return [];
    return Object.keys(clearedPreview[0]);
  };

  const handleDownload = (type: "cleaned" | "report" | "chunks") => {
    let url = `${API_BASE_URL}/api/jobs/${id}/download?type=${type}`;
    if (type === "chunks") {
      url += `&chunkSize=${chunkSize}`;
    }
    window.open(url, "_blank");
    toast.success(`Download started for ${type} file.`);
  };

  if (loading && !job) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
        <RefreshCw className="w-8 h-8 text-safety-amber animate-spin" />
        <span className="font-mono text-xs uppercase text-steel">unloading cargo manifests...</span>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6 text-center">
        <AlertTriangle className="w-12 h-12 text-flagged-rust" />
        <div className="space-y-2">
          <h3 className="font-display font-extrabold uppercase text-lg">Job Report Not Available</h3>
          <p className="text-sm text-steel max-w-sm">
            We could not locate this job manifest ID. It may have failed or been cleared from disk.
          </p>
        </div>
        <Link
          href="/app/upload"
          className="inline-flex items-center gap-2 px-6 py-3 bg-hull hover:bg-hull/90 text-concrete font-display font-bold uppercase tracking-wider text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Go to Intake
        </Link>
      </div>
    );
  }

  // Calculate ratio metrics for visual progress bar
  const total = job.passedCount + job.repairedCount + job.flaggedCount;
  const passedPct = total > 0 ? (job.passedCount / total) * 100 : 0;
  const repairedPct = total > 0 ? (job.repairedCount / total) * 100 : 0;
  const flaggedPct = total > 0 ? (job.flaggedCount / total) * 100 : 0;

  // Format issue type labels
  const formatIssueType = (type: string) => {
    return type
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      {/* 1. Page Header with Navigation and Downloads */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-steel/10 pb-6 gap-6">
        <div className="space-y-1">
          <Link
            href="/app/upload"
            className="inline-flex items-center gap-1 text-xs text-steel hover:text-hull font-mono uppercase mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Manifest Intake
          </Link>
          <h1 className="text-3xl font-display font-black tracking-tight uppercase">
            manifest clearance report
          </h1>
          <p className="text-sm text-steel font-mono">
            JOB_ID: {job.id} // Processed: {job.totalRows} rows
          </p>
        </div>

        {/* Action Panel for Downloads */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto bg-[#FAF9F6] p-4 border border-steel/20 shadow-sm">
          <button
            onClick={() => handleDownload("cleaned")}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 border border-hull hover:bg-concrete/40 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors"
          >
            <Download className="w-4 h-4" /> Cleaned CSV
          </button>
          
          <button
            onClick={() => handleDownload("report")}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 border border-hull hover:bg-concrete/40 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors"
          >
            <FileText className="w-4 h-4" /> Issues Ledger
          </button>

          {/* Chunked ZIP download input */}
          <div className="w-full sm:w-auto flex items-center border border-steel/30 bg-[#FAF9F6]">
            <span className="text-[10px] font-mono px-3 text-steel uppercase shrink-0 border-r border-steel/10">
              chunk size
            </span>
            <input
              type="number"
              min={10}
              max={100000}
              value={chunkSize}
              onChange={(e) => setChunkSize(parseInt(e.target.value) || 10000)}
              className="w-20 px-2 py-1.5 text-xs font-mono bg-transparent border-0 focus:outline-none focus:ring-0 text-center"
            />
            <button
              onClick={() => handleDownload("chunks")}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider text-xs border-l border-steel/30 shrink-0"
              title="Download zipped CSV partitions"
            >
              <Archive className="w-4 h-4" /> Zip Chunks
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top-level Manifest Overview Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-[#FAF9F6] border-2 border-hull p-6 shadow-sm">
        {/* Passed Box */}
        <div className="space-y-1.5 p-3">
          <div className="flex items-center gap-2 text-cleared-green">
            <CheckCircle2 className="w-5 h-5 fill-current/10" />
            <span className="text-[10px] font-mono uppercase text-steel">passed manifest</span>
          </div>
          <p className="text-3xl font-display font-black text-cleared-green leading-none">
            {job.passedCount}
          </p>
          <p className="text-[10px] text-steel font-mono">
            {passedPct.toFixed(1)}% of rows clean
          </p>
        </div>

        {/* Repaired Box */}
        <div className="space-y-1.5 p-3 border-t md:border-t-0 md:border-l border-steel/10">
          <div className="flex items-center gap-2 text-safety-amber">
            <RefreshCw className="w-5 h-5" />
            <span className="text-[10px] font-mono uppercase text-steel">auto-repaired</span>
          </div>
          <p className="text-3xl font-display font-black text-safety-amber leading-none">
            {job.repairedCount}
          </p>
          <p className="text-[10px] text-steel font-mono">
            {repairedPct.toFixed(1)}% corrections applied
          </p>
        </div>

        {/* Flagged Box */}
        <div className="space-y-1.5 p-3 border-t md:border-t-0 md:border-l border-steel/10">
          <div className="flex items-center gap-2 text-flagged-rust">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-[10px] font-mono uppercase text-steel">flagged / holds</span>
          </div>
          <p className="text-3xl font-display font-black text-flagged-rust leading-none">
            {job.flaggedCount}
          </p>
          <p className="text-[10px] text-steel font-mono">
            {flaggedPct.toFixed(1)}% errors outstanding
          </p>
        </div>

        {/* Visual Segmented Progress Bar */}
        <div className="flex flex-col justify-center p-3 border-t md:border-t-0 md:border-l border-steel/10 space-y-2">
          <span className="text-[9px] font-mono uppercase text-steel">manifest composition</span>
          <div className="h-5 flex border border-steel/20 overflow-hidden bg-concrete">
            {job.passedCount > 0 && (
              <div
                style={{ width: `${passedPct}%` }}
                className="bg-cleared-green h-full"
                title={`Passed: ${job.passedCount}`}
              />
            )}
            {job.repairedCount > 0 && (
              <div
                style={{ width: `${repairedPct}%` }}
                className="bg-safety-amber h-full"
                title={`Repaired: ${job.repairedCount}`}
              />
            )}
            {job.flaggedCount > 0 && (
              <div
                style={{ width: `${flaggedPct}%` }}
                className="bg-flagged-rust h-full"
                title={`Flagged: ${job.flaggedCount}`}
              />
            )}
          </div>
          <div className="flex justify-between text-[8px] font-mono text-steel">
            <span>PASSED</span>
            <span>REPAIRED</span>
            <span>FLAGGED</span>
          </div>
        </div>
      </div>

      {/* 3. TABS SELECTOR */}
      <div className="border-b border-steel/20 flex gap-4">
        <button
          onClick={() => setActiveTab("report")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all ${
            activeTab === "report"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          Inspection Report
        </button>
        <button
          onClick={() => setActiveTab("flagged")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "flagged"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          Flagged Ledger
          {job && job.flaggedCount > 0 && (
            <span className="bg-flagged-rust text-concrete text-[10px] px-1.5 py-0.5 font-mono font-bold">
              {job.flaggedCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("preview")}
          className={`pb-4 px-2 font-display font-bold uppercase tracking-wider text-xs border-b-2 transition-all ${
            activeTab === "preview"
              ? "border-safety-amber text-hull"
              : "border-transparent text-steel hover:text-hull"
          }`}
        >
          Cleared Preview
        </button>
      </div>

      {/* Tab 1: Inspection Report */}
      {activeTab === "report" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Issue Frequencies List */}
          <div className="lg:col-span-2 space-y-6 bg-[#FAF9F6] border border-steel/20 p-6 shadow-sm">
            <h3 className="font-display font-extrabold uppercase text-sm tracking-wide border-b border-steel/10 pb-3">
              issue code frequencies
            </h3>
            
            {Object.keys(issuesSummary).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-steel font-mono text-xs">
                <CheckCircle2 className="w-8 h-8 text-cleared-green mb-2" />
                <span>NO STRUCTURAL CONSTRAINTS BROKEN</span>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(issuesSummary).map(([issueType, count]) => {
                  const maxCount = Math.max(...Object.values(issuesSummary));
                  const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                  
                  return (
                    <div key={issueType} className="space-y-1.5 font-mono text-xs">
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-hull uppercase">{formatIssueType(issueType)}</span>
                        <span className="text-steel font-bold">{count} occurrences</span>
                      </div>
                      <div className="h-2 bg-concrete relative">
                        <div
                          style={{ width: `${percentage}%` }}
                          className={`h-full ${
                            issueType.includes("bad") || issueType.includes("invalid") || issueType.includes("duplicate") || issueType.includes("orphan") || issueType.includes("missing")
                              ? "bg-flagged-rust"
                              : "bg-safety-amber"
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dataset source distributions */}
          <div className="bg-[#FAF9F6] border border-steel/20 p-6 shadow-sm space-y-6">
            <h3 className="font-display font-extrabold uppercase text-sm tracking-wide border-b border-steel/10 pb-3">
              cargo datasets
            </h3>
            <div className="space-y-4 font-mono text-xs">
              {(Array.isArray(job.datasets) ? job.datasets : job.datasets ? JSON.parse(job.datasets) : []).map((ds: string) => (
                <div key={ds} className="flex justify-between items-center bg-concrete/40 p-3 border border-steel/10">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-steel" />
                    <span className="uppercase font-bold text-hull">{ds} manifest</span>
                  </div>
                  <span className="bg-hull text-concrete text-[10px] px-2 py-0.5 uppercase font-bold">
                    active
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Flagged Rows (Paginated Table) */}
      {activeTab === "flagged" && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#FAF9F6] border border-steel/20 p-4 gap-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
              <div className="flex items-center gap-2 text-xs font-mono text-steel">
                <Filter className="w-4 h-4" />
                <span>FILTERS:</span>
              </div>
              
              <select
                value={severityFilter}
                onChange={(e) => handleFilterChange("severity", e.target.value)}
                className="bg-concrete/40 border border-steel/20 px-3 py-1.5 text-xs font-mono uppercase focus:outline-none"
              >
                <option value="">all severities</option>
                <option value="flagged">flagged errors only</option>
                <option value="auto_repaired">auto-repaired only</option>
              </select>

              <select
                value={datasetFilter}
                onChange={(e) => handleFilterChange("dataset", e.target.value)}
                className="bg-concrete/40 border border-steel/20 px-3 py-1.5 text-xs font-mono uppercase focus:outline-none"
              >
                <option value="">all datasets</option>
                <option value="orders">orders dataset</option>
                <option value="products">products dataset</option>
                <option value="payments">payments dataset</option>
              </select>
            </div>

            <div className="text-[10px] font-mono text-steel uppercase">
              showing {issues.length} of {totalIssues} total records
            </div>
          </div>

          {/* Issues Grid Table */}
          <div className="bg-[#FAF9F6] border-2 border-hull shadow-sm overflow-x-auto">
            {issues.length === 0 ? (
              <div className="text-center py-20 font-mono text-xs text-steel">
                No matching validation records found.
              </div>
            ) : (
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="bg-hull text-concrete uppercase tracking-wider text-[10px]">
                    <th className="p-3 border-r border-steel/20">row #</th>
                    <th className="p-3 border-r border-steel/20">dataset</th>
                    <th className="p-3 border-r border-steel/20">field</th>
                    <th className="p-3 border-r border-steel/20">issue type</th>
                    <th className="p-3 border-r border-steel/20">original value</th>
                    <th className="p-3 border-r border-steel/20">suggested fix</th>
                    <th className="p-3">severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel/20">
                  {issues.map((issue) => (
                    <tr key={issue.id} className="hover:bg-concrete/20 transition-colors">
                      <td className="p-3 border-r border-steel/20 font-bold text-hull">{issue.rowNumber}</td>
                      <td className="p-3 border-r border-steel/20 uppercase text-[10px]">{issue.dataset}</td>
                      <td className="p-3 border-r border-steel/20 font-bold text-steel">{issue.field}</td>
                      <td className="p-3 border-r border-steel/20 uppercase text-[10px] text-steel">
                        {formatIssueType(issue.issueType)}
                      </td>
                      <td className="p-3 border-r border-steel/20 text-flagged-rust truncate max-w-[150px]" title={issue.originalValue}>
                        {issue.originalValue === "" ? "[EMPTY]" : issue.originalValue}
                      </td>
                      <td className="p-3 border-r border-steel/20 text-cleared-green font-bold">
                        {issue.suggestedFix || "--"}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-block px-2 py-0.5 text-[9px] uppercase font-bold ${
                            issue.severity === "flagged"
                              ? "bg-flagged-rust text-concrete"
                              : "bg-safety-amber text-hull"
                          }`}
                        >
                          {issue.severity === "flagged" ? "flagged" : "repaired"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination Controls */}
          {totalIssues > 50 && (
            <div className="flex justify-between items-center font-mono text-xs">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-4 py-2 border border-steel/30 bg-[#FAF9F6] hover:bg-concrete/40 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-steel">
                Page {page} of {Math.ceil(totalIssues / 50)}
              </span>
              <button
                disabled={page >= Math.ceil(totalIssues / 50)}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 border border-steel/30 bg-[#FAF9F6] hover:bg-concrete/40 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Cleared Preview (Spreadsheet) */}
      {activeTab === "preview" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-steel">
            <span>PREVIEW // FIRST 10 CLEARED ROWS</span>
            <span>SANITIZED CELL FORMATTING ACTIVE</span>
          </div>

          <div className="bg-[#FAF9F6] border-2 border-hull shadow-sm overflow-x-auto">
            {clearedPreview.length === 0 ? (
              <div className="text-center py-20 font-mono text-xs text-steel">
                No cleaned records are available for preview.
              </div>
            ) : (
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="bg-hull text-concrete uppercase tracking-wider text-[10px]">
                    <th className="p-3 border-r border-steel/20 w-12 text-center bg-steel/10 font-bold">#</th>
                    {getCleanedHeaderKeys().map((key) => (
                      <th key={key} className="p-3 border-r border-steel/20">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel/20">
                  {clearedPreview.map((row, index) => (
                    <tr key={index} className="hover:bg-concrete/20 transition-colors">
                      <td className="p-3 border-r border-steel/20 text-center bg-steel/5 font-bold text-steel">
                        {index + 1}
                      </td>
                      {getCleanedHeaderKeys().map((key) => (
                        <td key={key} className="p-3 border-r border-steel/20 truncate max-w-[200px]" title={row[key]}>
                          {row[key] === "" ? (
                            <span className="text-steel/40 font-italic">[empty]</span>
                          ) : (
                            row[key]
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
