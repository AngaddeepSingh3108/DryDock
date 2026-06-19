"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Anchor,
  Shield,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

interface JobProgressPageProps {
  params: Promise<{ id: string }>;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function JobProgressPage({ params }: JobProgressPageProps) {
  const { id } = use(params);
  const router = useRouter();

  const [status, setStatus] = useState<"pending" | "processing" | "done" | "failed">("pending");
  const [progressPct, setProgressPct] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const [passedCount, setPassedCount] = useState(0);
  const [repairedCount, setRepairedCount] = useState(0);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    let pollInterval: NodeJS.Timeout;

    const checkStatus = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/jobs/${id}/status`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error("Job manifest ID not registered in database.");
          }
          throw new Error("Failed to reach Drydock status service.");
        }

        const data = await res.json();
        if (!active) return;

        setStatus(data.status);
        setProgressPct(data.progressPct || 0);
        setTotalRows(data.totalRows || 0);
        setPassedCount(data.passedCount || 0);
        setRepairedCount(data.repairedCount || 0);
        setFlaggedCount(data.flaggedCount || 0);

        if (data.status === "done") {
          clearInterval(pollInterval);
          // Redirect immediately to report page
          setTimeout(() => {
            router.push(`/app/jobs/${id}/report`);
          }, 1000);
        } else if (data.status === "failed") {
          clearInterval(pollInterval);
        }
      } catch (err: any) {
        if (!active) return;
        setErrorMsg(err.message || "Unknown error polling job status.");
        setStatus("failed");
        clearInterval(pollInterval);
      }
    };

    // Initial check
    checkStatus();

    // Poll every 1.5s
    pollInterval = setInterval(checkStatus, 1500);

    return () => {
      active = false;
      clearInterval(pollInterval);
    };
  }, [id, router]);

  // Map pipeline stage based on progress
  const getActiveStage = () => {
    if (status === "failed") return -1;
    if (status === "pending") return 0; // Intake
    if (progressPct < 40) return 1; // Inspection
    if (progressPct < 85) return 2; // Repair Bay
    return 3; // Clearance / Done
  };

  const activeStage = getActiveStage();

  const stages = [
    { name: "Intake", icon: Anchor, desc: "Sniffing CSV files, aligning column mappings" },
    { name: "Inspection", icon: Shield, desc: "Checking phone digit structures & date formatting calendars" },
    { name: "Repair Bay", icon: Wrench, desc: "Applying safe automated corrections & casing normalization" },
    { name: "Clearance", icon: CheckCircle2, desc: "Writing sanitized outputs & generating package manifest" },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-2xl mx-auto w-full">
      <div className="w-full bg-[#FAF9F6] border-2 border-hull p-8 shadow-md space-y-8 relative overflow-hidden">
        {/* Top visual detail representing a shipping progress line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-concrete" />
        {status !== "failed" && status !== "done" && (
          <div
            className="absolute top-0 left-0 h-1.5 bg-safety-amber transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        )}

        {/* Header */}
        <div className="flex justify-between items-start border-b border-steel/10 pb-4">
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase text-steel">cargo inspect line</span>
            <h1 className="text-xl font-display font-black uppercase tracking-tight">
              Job // {id.slice(0, 8)}...
            </h1>
          </div>
          <div>
            {status === "pending" || status === "processing" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-safety-amber/20 bg-safety-amber/5 text-safety-amber font-mono text-[10px] uppercase font-bold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                processing
              </span>
            ) : status === "done" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-cleared-green/20 bg-cleared-green/5 text-cleared-green font-mono text-[10px] uppercase font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                cleared
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-flagged-rust/20 bg-flagged-rust/5 text-flagged-rust font-mono text-[10px] uppercase font-bold">
                <AlertCircle className="w-3.5 h-3.5" />
                failed
              </span>
            )}
          </div>
        </div>

        {/* Failed View */}
        {status === "failed" && (
          <div className="space-y-6">
            <div className="flex gap-3 bg-flagged-rust/10 border-l-4 border-flagged-rust p-4 text-flagged-rust">
              <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-display font-extrabold uppercase text-sm">Cargo Inspection Terminated</h4>
                <p className="text-xs mt-1 text-hull/80">
                  {errorMsg || "An unexpected error occurred while parsing the CSV datasets. Make sure file formatting is correct."}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <Link
                href="/app/upload"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 border-2 border-hull hover:bg-concrete/40 text-hull font-display font-bold uppercase tracking-wider text-xs transition-colors duration-150"
              >
                Return to Intake
              </Link>
            </div>
          </div>
        )}

        {/* Processing / Success View */}
        {status !== "failed" && (
          <div className="space-y-8">
            {/* Live Progress Bar Counter */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline font-mono text-xs text-steel">
                <span>PROGRESS COUNT</span>
                <span className="text-lg font-bold text-hull">{progressPct}%</span>
              </div>
              <div className="h-4 bg-concrete border border-steel/20 relative overflow-hidden">
                <div
                  className="h-full bg-safety-amber transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-steel">
                <span>0% Intake</span>
                <span>Rows: {totalRows}</span>
                <span>100% Cleared</span>
              </div>
            </div>

            {/* Stages Protocol Checkbox Metaphor */}
            <div className="border border-steel/20 bg-concrete/20 divide-y divide-steel/10 font-mono text-xs">
              {stages.map((stage, idx) => {
                const Icon = stage.icon;
                const isCompleted = idx < activeStage;
                const isActive = idx === activeStage;

                return (
                  <div
                    key={stage.name}
                    className={`flex items-start gap-4 p-4 transition-colors duration-200 ${
                      isActive ? "bg-safety-amber/5" : ""
                    }`}
                  >
                    <div className="pt-0.5">
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-cleared-green fill-cleared-green/10" />
                      ) : isActive ? (
                        <Loader2 className="w-5 h-5 text-safety-amber animate-spin" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-steel/30 bg-concrete flex items-center justify-center text-[10px] text-steel">
                          {idx + 1}
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <h4
                        className={`font-display font-extrabold uppercase text-sm tracking-wide ${
                          isActive ? "text-safety-amber" : isCompleted ? "text-hull" : "text-steel"
                        }`}
                      >
                        {stage.name}
                      </h4>
                      <p className="text-[10px] text-steel">{stage.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Counters */}
            <div className="grid grid-cols-3 border border-steel/20 divide-x divide-steel/20 bg-[#FAF9F6] text-center">
              <div className="p-3">
                <span className="text-[8px] font-mono text-steel uppercase block">passed</span>
                <span className="text-xl font-display font-black text-cleared-green">{passedCount}</span>
              </div>
              <div className="p-3">
                <span className="text-[8px] font-mono text-steel uppercase block">repaired</span>
                <span className="text-xl font-display font-black text-safety-amber">{repairedCount}</span>
              </div>
              <div className="p-3">
                <span className="text-[8px] font-mono text-steel uppercase block">flagged</span>
                <span className="text-xl font-display font-black text-flagged-rust">{flaggedCount}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
