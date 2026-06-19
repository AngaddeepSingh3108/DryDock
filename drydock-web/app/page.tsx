import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Layers,
  Sparkles,
  Settings,
  Database,
  FileSpreadsheet,
  AlertTriangle,
  Flame,
  LineChart,
} from "lucide-react";
import InspectionTicket from "../components/InspectionTicket";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-concrete text-hull selection:bg-safety-amber selection:text-hull">
      {/* 1. HERO SECTION (Dark Hull Background) */}
      <header className="relative bg-hull text-concrete py-20 lg:py-28 overflow-hidden border-b border-steel/20">
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, #EDEAE2 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
        </div>

        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 border border-safety-amber/30 bg-safety-amber/10 text-safety-amber text-xs uppercase tracking-widest font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-safety-amber animate-pulse" />
              Manifest Inspector active
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold leading-tight tracking-tight max-w-2xl">
              Your transaction data, inspected before it ships.
            </h1>
            <p className="text-lg text-concrete/80 leading-relaxed max-w-xl">
              Drydock catches bad phone numbers, broken dates, and mismatched
              orders — before they reach your CRM, in any country, in any format.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link
                href="/app/upload"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider transition-colors duration-200"
              >
                Send data into Drydock
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center px-6 py-3.5 border border-concrete/30 hover:border-concrete/70 hover:bg-concrete/5 text-concrete font-display uppercase tracking-wider transition-all duration-200"
              >
                See how inspection works
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <InspectionTicket />
          </div>
        </div>
      </header>

      {/* 2. THE PROBLEM SECTION (Concrete Background) */}
      <section className="py-20 bg-concrete border-b border-steel/10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-3xl mb-16 space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-mono text-steel font-bold">
              the failure points
            </h2>
            <p className="text-3xl sm:text-4xl font-display font-black leading-tight">
              Messy CSV files break pipelines downstream.
            </p>
            <p className="text-steel text-lg">
              Typical transaction logs suffer from three critical points of failure.
              Drydock targets them at the intake dock:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Problem 1 */}
            <div className="bg-[#FAF9F6] border-2 border-hull p-6 relative flex flex-col justify-between shadow-md">
              <div className="absolute -top-3 left-6 px-2 py-0.5 bg-flagged-rust text-concrete text-[10px] font-mono uppercase">
                bad phone number
              </div>
              <div className="space-y-4 pt-2">
                <div className="font-mono text-xs text-steel border-b border-steel/10 pb-2">
                  PROBLEM // COUNTRY MISMATCH
                </div>
                <p className="font-mono text-sm bg-flagged-rust/10 p-3 text-flagged-rust border-l-2 border-flagged-rust leading-relaxed">
                  "Mobile number listed as <strong>8123456</strong> for SG country,
                  missing country prefix, and failing standard 8-digit cellular structure check."
                </p>
              </div>
              <div className="border-t border-steel/10 mt-6 pt-4 flex justify-between items-center text-[10px] text-steel font-mono">
                <span>SEVERITY: FLAGGED</span>
                <span>STATUS: HOLD</span>
              </div>
            </div>

            {/* Problem 2 */}
            <div className="bg-[#FAF9F6] border-2 border-hull p-6 relative flex flex-col justify-between shadow-md">
              <div className="absolute -top-3 left-6 px-2 py-0.5 bg-safety-amber text-hull text-[10px] font-mono uppercase">
                ambiguous date
              </div>
              <div className="space-y-4 pt-2">
                <div className="font-mono text-xs text-steel border-b border-steel/10 pb-2">
                  PROBLEM // ENCODING CONFUSION
                </div>
                <p className="font-mono text-sm bg-safety-amber/10 p-3 text-hull border-l-2 border-safety-amber leading-relaxed">
                  "Date listed as <strong>04/05/2026</strong>. In the absence of schema
                  guidelines, it matches both DD/MM/YYYY and MM/DD/YYYY formats."
                </p>
              </div>
              <div className="border-t border-steel/10 mt-6 pt-4 flex justify-between items-center text-[10px] text-steel font-mono">
                <span>SEVERITY: REPAIR REQUIRED</span>
                <span>STATUS: HOLD</span>
              </div>
            </div>

            {/* Problem 3 */}
            <div className="bg-[#FAF9F6] border-2 border-hull p-6 relative flex flex-col justify-between shadow-md">
              <div className="absolute -top-3 left-6 px-2 py-0.5 bg-flagged-rust text-concrete text-[10px] font-mono uppercase">
                orphan reference
              </div>
              <div className="space-y-4 pt-2">
                <div className="font-mono text-xs text-steel border-b border-steel/10 pb-2">
                  PROBLEM // REFERENTIAL INTEGRITY
                </div>
                <p className="font-mono text-sm bg-flagged-rust/10 p-3 text-flagged-rust border-l-2 border-flagged-rust leading-relaxed">
                  "Payment ledger records a transaction for order ID <strong>ORD-999</strong>,
                  but no matching record exists in the uploaded orders dataset."
                </p>
              </div>
              <div className="border-t border-steel/10 mt-6 pt-4 flex justify-between items-center text-[10px] text-steel font-mono">
                <span>SEVERITY: CRITICAL ERROR</span>
                <span>STATUS: FLAGGED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS (Concrete Background, Named with metaphorical pipeline) */}
      <section id="how-it-works" className="py-20 bg-concrete border-b border-steel/10 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-3xl mb-16 space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-mono text-steel font-bold">
              the drydock protocol
            </h2>
            <p className="text-3xl sm:text-4xl font-display font-black leading-tight">
              A structured validation pipeline.
            </p>
            <p className="text-steel text-lg">
              Transaction manifests are routed through four specialized bays before departure clearance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
            {/* Step 1 */}
            <div className="space-y-4">
              <div className="w-10 h-10 border-2 border-hull flex items-center justify-center font-display font-extrabold text-lg bg-hull text-concrete">
                01
              </div>
              <h3 className="font-display font-extrabold text-xl uppercase tracking-tight">Intake</h3>
              <p className="text-sm text-steel leading-relaxed">
                Accepts orders, products, and payments CSV files. Guesses dataset type client-side and dynamically maps custom field names to standard schemas.
              </p>
            </div>

            {/* Step 2 */}
            <div className="space-y-4">
              <div className="w-10 h-10 border-2 border-hull flex items-center justify-center font-display font-extrabold text-lg bg-[#FAF9F6]">
                02
              </div>
              <h3 className="font-display font-extrabold text-xl uppercase tracking-tight">Inspection</h3>
              <p className="text-sm text-steel leading-relaxed">
                Dual-pass validator indexes identifiers in memory, checks cellular prefix counts, validates calendar dates, and enforces cross-table references.
              </p>
            </div>

            {/* Step 3 */}
            <div className="space-y-4">
              <div className="w-10 h-10 border-2 border-hull flex items-center justify-center font-display font-extrabold text-lg bg-[#FAF9F6]">
                03
              </div>
              <h3 className="font-display font-extrabold text-xl uppercase tracking-tight">Repair Bay</h3>
              <p className="text-sm text-steel leading-relaxed">
                Safely repairs common mistakes in real-time, including whitespace trimming, case normalization for modes, and national-to-international phone prefixes.
              </p>
            </div>

            {/* Step 4 */}
            <div className="space-y-4">
              <div className="w-10 h-10 border-2 border-hull flex items-center justify-center font-display font-extrabold text-lg bg-[#FAF9F6]">
                04
              </div>
              <h3 className="font-display font-extrabold text-xl uppercase tracking-tight">Clearance</h3>
              <p className="text-sm text-steel leading-relaxed">
                Delivers sanitized, formula-injection protected manifests alongside audit logs. Offers chunked ZIP partitioning to comply with downstream load caps.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURE GRID (Concrete Background) */}
      <section className="py-20 bg-concrete border-b border-steel/10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-3xl mb-16 space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-mono text-steel font-bold">
              engineered capabilities
            </h2>
            <p className="text-3xl sm:text-4xl font-display font-black leading-tight">
              Rigorous validations, zero compromises.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <Settings className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Configurable Country Rules
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Driven by real-time editable calling codes and cellular length rules. No hardcoded country-specific validation logic.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Format-Agnostic Parsing
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Strict calendar parsing maps diverse Date formats automatically, surfacing ambiguous records for manual intervention.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Cross-Table Integrity
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Validates referential bonds across orders, products, and payment files, capturing orphans and warning of unpaid manifests.
                </p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Auto-Chunked Export
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Automatically splits sanitized outputs into size-restricted chunks zipped for ingestion, matching CRM limits.
                </p>
              </div>
            </div>

            {/* Feature 5 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Streaming Engine
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Rows are processed sequentially over file streams, preserving memory footprints even on massive manifest data.
                </p>
              </div>
            </div>

            {/* Feature 6 */}
            <div className="bg-[#FAF9F6] border border-steel/20 p-6 flex gap-4">
              <div className="text-safety-amber pt-1 shrink-0">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h4 className="font-display font-extrabold uppercase text-sm tracking-wide">
                  Formula Injection Protection
                </h4>
                <p className="text-xs text-steel leading-relaxed">
                  Escapes cell outputs beginning with formulas (`=`, `+`, `-`, `@`) on export, securing client Excel sheets against injection.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BUILT TO SCALE SECTION (Concrete Background) */}
      <section className="py-20 bg-concrete border-b border-steel/10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-3xl mb-12 space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-mono text-steel font-bold">
              architected for performance
            </h2>
            <p className="text-3xl sm:text-4xl font-display font-black leading-tight">
              Built to scale with your volume.
            </p>
            <p className="text-steel text-lg">
              We design software around mechanics, not adjectives. Drydock was structured from day one to handle heavy payloads without bloating:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase text-sm tracking-wider">
                Low Memory Footprint
              </h4>
              <p className="text-sm text-steel leading-relaxed">
                By utilizing Node.js stream interfaces and SQLite staging buffers, validation operations consume constant memory regardless of the uploaded manifest size.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase text-sm tracking-wider">
                Decoupled Framework Core
              </h4>
              <p className="text-sm text-steel leading-relaxed">
                The parsing pipeline and validators run as pure, dependency-isolated TypeScript modules. Move them to background workers or serverless queues in seconds.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-display font-extrabold uppercase text-sm tracking-wider">
                Benchmark Results
              </h4>
              <p className="text-sm text-steel leading-relaxed">
                Inspected and Cleared 50,000 transaction rows in <strong>3.57 seconds</strong> (averaging <strong>14,008 rows/second</strong>) with a flat <strong>44MB</strong> heap memory footprint.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA SECTION (Dark Hull Background) */}
      <section className="bg-hull text-concrete py-20 border-b border-steel/20">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-8">
          <p className="text-xs uppercase tracking-widest font-mono text-safety-amber font-bold">
            manifest departure
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-black max-w-2xl mx-auto leading-tight">
            Ready to send your first manifest through?
          </h2>
          <div className="pt-4">
            <Link
              href="/app/upload"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-safety-amber hover:bg-safety-amber/90 text-hull font-display font-bold uppercase tracking-wider transition-colors duration-200"
            >
              Open Drydock
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. FOOTER (Minimal) */}
      <footer className="py-12 bg-concrete text-steel text-xs">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="space-y-1">
            <span className="font-display font-bold uppercase tracking-wider text-hull">
              drydock
            </span>
            <p className="text-[10px]">
              Transaction Data Validation & Cleansing Platform. Seaworthy data for your downstream systems.
            </p>
          </div>
          <div>
            <Link href="/app/upload" className="hover:text-hull underline">
              Access Application Intake
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
