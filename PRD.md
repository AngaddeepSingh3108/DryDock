# Drydock — Product Requirements Document

**Product:** Drydock — Transaction Data Validation & Cleansing Platform
**Prepared for:** Xeno Implementation Internship Assignment, Part 4 (AI Empowerment)
**Prepared by:** Angad
**Version:** 1.0
**Date:** 19 June 2026

---

## 1. Summary

Drydock is a web platform that takes messy, multi-country transaction exports — orders, products, and payment records — and inspects every row against configurable validation rules (phone formats, date formats, required fields, cross-references), repairs what can be safely repaired, and returns a clean, import-ready file along with a plain-English report of everything that was wrong.

It exists because every business that operates across more than one country eventually has to import a CSV where half the phone numbers are missing a digit, the dates silently swap day and month, and a few orders point to payments that don't exist. Today that gets fixed by a person scrolling through Excel. Drydock turns that into a 60-second automated pass.

**One-line pitch:** *Drydock is a quality-control inspection line for transaction data — every row gets checked, repaired where possible, and stamped before it ships downstream.*

---

## 2. Problem Statement

Operations and data teams that import transactional data from clients, point-of-sale systems, or marketing platforms run into the same three failure modes, repeatedly:

1. **Phone numbers don't validate cleanly across countries.** A Singapore number is 8 digits. An Indian mobile number is 10. A UK number is 10 digits once you drop the leading zero. Hardcoding "phone must be 10 digits" silently corrupts everyone outside that one country.
2. **Dates are ambiguous and inconsistently formatted.** `04/05/2025` means April 5th in the US and 4th May everywhere else. Mixed-format exports turn into silently wrong analytics.
3. **Data integrity breaks across related tables.** An order with no matching payment, a product line with no parent order, a duplicate customer ID — these don't throw an error on import, they just quietly poison downstream reporting.

None of this is hard to check individually. It's tedious to check *consistently, at scale, across every country a business operates in* — which is exactly the kind of repetitive judgment call a well-designed system should absorb so a person doesn't have to.

---

## 3. Goals & Non-Goals

### Goals
- Accept transaction datasets (orders, products, payment mode info) in CSV format.
- Validate phone numbers against **configurable, per-country rules** (not hardcoded).
- Validate dates against a configurable set of accepted formats and normalize them.
- Run general integrity and format checks across all fields, including cross-table referential checks.
- Auto-repair what is safely repairable (whitespace, casing, date normalization); flag what isn't.
- Produce a downloadable cleaned file, a downloadable issue report, and — for large files — the cleaned output **auto-split into smaller chunks**.
- Be usable by a non-technical operations person, not just an engineer.
- Be architected so it can scale from "one analyst uploading a 5,000-row file" to "a platform processing millions of rows a day" without a rewrite.

### Non-Goals (explicitly out of scope for v1)
- Multi-tenant user accounts, billing, or team permissions.
- Real-time/streaming ingestion (this is a batch upload-and-process tool).
- Editing individual rows by hand in the UI (v1 is automated repair + reporting, not a spreadsheet editor).
- Two-way sync with downstream CRMs/ERPs.
- Malware/virus scanning of uploads (noted as a future hardening step, not a v1 blocker).

---

## 4. Users & Use Cases

| User | Need |
|---|---|
| **Ops / data analyst** | Upload a client's export, get a clean file back without manually scrubbing rows in Excel. |
| **Implementation / onboarding team** (Drydock's actual real-world buyer — same role this internship is for) | Validate a new client's data before it ever touches the production CRM. |
| **Engineer extending the system** | Add a new country's phone rule or a new accepted date format without touching code — just a config entry. |

**Primary use case walkthrough:** An ops analyst at a retail company receives a CSV of last month's orders from a client in Singapore and Indonesia mixed together. Phone formats differ by country, some dates are DD/MM and some MM/DD, a handful of orders have no matching payment row. They drop the file into Drydock, get a report in under a minute showing exactly which rows are broken and why, download the cleaned file, and import it with confidence.

---

## 5. Brand & Product Identity

Naming and visual direction were chosen deliberately to avoid generic "AI dashboard" defaults (cream background + serif headline, or near-black + neon-green) in favor of something grounded in what the product actually does: **inspection and clearance before departure.**

### 5.1 Name & Positioning
- **Name:** Drydock
- **What a drydock is:** a dock where a ship is taken out of the water so it can be inspected, cleaned, and repaired before it's cleared to sail again.
- **Why it fits:** transaction data goes "into drydock" for inspection and repair before it's cleared to ship downstream into a CRM, warehouse, or reporting system. The metaphor gives every piece of copy a natural, non-generic vocabulary: *intake, inspection, repair bay, clearance, manifest, cleared for departure.*
- **Tagline:** "Inspect. Repair. Clear for departure."
- **One-liner for the homepage:** "Drydock gets your transaction data seaworthy before it ships downstream."

### 5.2 Design Tokens

**Color (named, 6 hex values):**

| Token | Hex | Use |
|---|---|---|
| `hull` | `#13202B` | Primary dark background, headlines on light surfaces |
| `concrete` | `#EDEAE2` | Primary light background (dock floor — warm grey, not cream) |
| `safety-amber` | `#FF8A1E` | Primary CTA, the signature "stamp" color, in-progress states |
| `cleared-green` | `#2E7D5B` | Passed validation / success states |
| `flagged-rust` | `#C1432A` | Failed validation / error states |
| `steel` | `#5B6770` | Secondary text, borders, dividers |

**Typography (three roles, deliberately picked, not the same trio for every project):**

| Role | Face | Why |
|---|---|---|
| Display | **Space Grotesk** | Has an engineered, slightly mechanical character without going full stencil/industrial-cliché. Used sparingly, large, tight tracking. |
| Body | **Inter** | Quiet, legible workhorse for paragraphs and UI copy. |
| Data / utility | **JetBrains Mono** | Used for anything that *is* data — table cells, phone numbers, dates, the inspection ticket, stamps. Reinforces "this is a precision tool," and echoes the look of a real manifest or ledger. |

**Layout concept:** Generous whitespace on `concrete`, dark `hull` sections used only for the hero and the final CTA band (so dark mode reads as a deliberate accent, not a default theme). Content grid is a calm 12-column grid; no decorative numbered badges except where a real sequence exists (the 4 pipeline stages, which genuinely are sequential).

**Signature element:** an **Inspection Ticket** — a single interactive component on the homepage styled like a perforated customs/luggage tag, slightly rotated, rendered in `JetBrains Mono`. It shows a live sample data row being typed and "stamped" — fields flash `flagged-rust` → `safety-amber` (in repair) → `cleared-green`, ending with a rotated `CLEARED` stamp. This is the one bold, memorable element. Everything else on the page stays quiet and disciplined around it.

**Motion:** one orchestrated page-load sequence (the inspection ticket animates once, on load, then loops gently every ~12s) plus subtle scroll-reveals on section entry. No floating blobs, no gradient mesh backgrounds, no parallax for its own sake — per the design principle that excess ambient motion is itself a tell of generic AI-generated design.

---

## 6. Information Architecture

```
Drydock
├── / (Homepage — marketing/explainer)
│   ├── Hero (live Inspection Ticket demo)
│   ├── The Problem (3 concrete failure examples, not fabricated stats)
│   ├── How It Works (Intake → Inspection → Repair Bay → Clearance)
│   ├── Feature grid
│   ├── Built to Scale (architecture trust section)
│   └── Final CTA → /app
│
├── /app (the product)
│   ├── /app/upload          — drop files, map columns
│   ├── /app/jobs/[id]        — live processing status
│   ├── /app/jobs/[id]/report — inspection report (summary, flagged rows, cleared preview)
│   └── /app/rules            — configurable country / date-format / payment-mode rules
│
└── /api (backend, consumed by /app)
    ├── POST /api/upload
    ├── GET  /api/jobs/:id/status
    ├── GET  /api/jobs/:id/report
    ├── GET  /api/jobs/:id/download
    ├── GET/POST /api/rules/countries
    ├── GET/POST /api/rules/date-formats
    └── GET/POST /api/rules/payment-modes
```

---

## 7. Homepage Specification

| Section | Purpose | Content notes |
|---|---|---|
| **Hero** | State the thesis immediately | Headline: *"Your transaction data, inspected before it ships."* Subhead: *"Drydock catches bad phone numbers, broken dates, and mismatched orders — before they reach your CRM, in any country, in any format."* Live Inspection Ticket animation (signature element) sits beside/below the headline, not generic stock illustration. Primary CTA: **"Send data into Drydock"** → `/app/upload`. Secondary: **"See how inspection works"** → scrolls to section 3. |
| **The Problem** | Make the pain concrete, not abstract | Three short, specific examples instead of invented statistics: a phone number formatted for the wrong country, a date that's secretly DD/MM not MM/DD, an order with no matching payment. Each rendered as a small "before" inspection-ticket snippet. |
| **How It Works** | Explain the real pipeline | Four stages, named for what they actually are (sequence is genuine, so numbering/labels are justified): **Intake** (accepts orders/products/payments, any column names) → **Inspection** (checks phone, date, required fields, cross-references) → **Repair Bay** (auto-fixes what's safely fixable) → **Clearance** (cleaned file + report + chunked export). |
| **Feature grid** | Concrete capabilities | Configurable country phone rules · Format-agnostic date parsing · Cross-table integrity checks · Auto-chunked exports for large files · Streaming architecture (no full-file memory load) · Sanitized, injection-safe output. |
| **Built to Scale** | Earn trust on the engineering, not adjectives | Plain statements of *how* it scales (streaming row-by-row processing, decoupled validation engine, horizontal worker scaling path) rather than invented benchmark numbers. **Note:** once the app is built, replace this section's example numbers with a real benchmark from your own test run — don't publish a number you haven't actually measured. |
| **Final CTA band** | Convert | Dark `hull` background, amber CTA: *"Ready to send your first manifest through?"* → **"Open Drydock"**. |
| **Footer** | Minimal | Product name, one-line tagline, link back to `/app`. No fake social links, no fake company boilerplate. |

---

## 8. Application Specification

### 8.1 `/app/upload`
- Drag-and-drop zone (and click-to-browse) accepting `.csv` only.
- Accepts one or multiple files — Drydock infers whether a file is an **orders**, **products**, or **payments** dataset by header matching, and lets the user confirm/correct that guess.
- **Column mapping step:** because real-world exports never use your exact column names, after upload the user sees a simple mapping screen: *"We think `Mobile No.` is your phone column — correct?"* This single feature is what makes the platform actually handle "diverse international data formats" rather than assuming a fixed schema.
- "Start inspection" button → creates a job, redirects to `/app/jobs/[id]`.

### 8.2 `/app/jobs/[id]` (processing)
- Live progress (rows processed / total), stage indicator matching the four pipeline stages.
- Polled via the status endpoint every ~1.5s (simple, reliable; no WebSocket complexity needed at this scale).

### 8.3 `/app/jobs/[id]/report` (results)
Three tabs:
1. **Inspection Report** — summary counts: rows passed clean / auto-repaired / flagged, broken down by issue type (phone, date, missing field, duplicate, orphan reference), a small bar chart.
2. **Flagged Rows** — paginated/virtualized table: row number, dataset, field, what was wrong, original value, suggested fix (if any). Exportable as CSV.
3. **Cleared Preview** — sample of the cleaned output before download.

Downloads available from this screen:
- **Cleaned file** (single CSV, normalized).
- **Inspection report** (CSV/PDF of the issues table).
- **Chunked export** (`.zip` containing the cleaned file split into N-row chunks — default 10,000 rows/chunk, user-adjustable).

### 8.4 `/app/rules` (configuration)
- **Country phone rules** table: country, calling code, expected digit length(s), example, active toggle, "Add a country" form. This directly demonstrates the assignment's explicit requirement that phone validation be *"driven by configurable country codes"* — a real person can add Vietnam tomorrow without anyone touching code.
- **Date format rules**: list of accepted input formats (editable), normalized output format (fixed: ISO 8601).
- **Payment mode rules**: editable list of allowed values (e.g. `card`, `upi`, `bank_transfer`, `cod`, `wallet`).

---

## 9. Validation Engine Specification

This is the core of the product. It runs as a pure, decoupled module — independent of the web framework — so it can be unit-tested on its own and later moved into a queue worker without rewriting business logic.

### 9.1 Phone validation
- Driven by a **`CountryRule`** config (table, see §11), not hardcoded conditionals.
- For each row: read the row's country field (or infer from a `+countrycode` prefix on the phone number itself if no explicit country column exists).
- Look up the matching `CountryRule`. If found: strip formatting characters (spaces, dashes, parentheses), check digit count against the rule's `digitLength` (a single number or a `[min, max]` range — some countries genuinely have variable-length mobile numbers).
- If no rule exists for that country: flag as `unknown_country_rule` rather than silently passing or silently failing — the system should never guess.
- Cross-check structural validity with `libphonenumber-js` as a second pass (catches things a digit-count check alone would miss, like an obviously invalid prefix), but the **configurable digit-length rule is the primary, assignment-specified mechanism.**

### 9.2 Date validation
- Maintain a configurable list of **accepted input formats** (e.g. `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD-MM-YYYY`).
- Parse each date attempting each accepted format in order; on first unambiguous match, normalize to ISO `YYYY-MM-DD` in the cleaned output.
- If a date matches more than one format ambiguously (e.g. `04/05/2025`) and no per-dataset locale hint is available, flag as `ambiguous_date` rather than guessing — silently guessing wrong is worse than asking.
- Reject and flag dates that are calendrically invalid (`2025-13-45`) outright.

### 9.3 General integrity & format checks
- Required-field presence per dataset type (e.g. orders require `order_id`, `customer_id`, `order_date`).
- Type checks (amount/quantity must be numeric and non-negative).
- Enum checks (payment mode must be in the configurable allowed list).
- Duplicate primary key detection (`order_id` appearing twice).
- **Cross-table referential checks:** every `product` row's `order_id` must exist in `orders`; every `payment` row's `order_id` must exist in `orders`; orders with no matching payment are flagged (not necessarily rejected — flagged as "needs review," since a legitimately unpaid order is valid business data, just worth surfacing).
- Whitespace/casing normalization (auto-repaired, not flagged) and encoding checks (non-UTF-8 bytes flagged).
- **Output sanitization:** any cell beginning with `=`, `+`, `-`, or `@` is prefixed with a single quote on export to prevent CSV/formula injection when the cleaned file is opened in Excel/Sheets by the client.

### 9.4 Auto-repair vs. flag — the rule of thumb
| Repaired automatically | Flagged for human review |
|---|---|
| Leading/trailing whitespace | Phone number with wrong digit count |
| Inconsistent but unambiguous date format | Ambiguous date |
| Inconsistent casing in enum fields (`Card` → `card`) | Payment mode not in allowed list at all |
| Stripped formatting chars in phone numbers | Missing required field |
| — | Duplicate ID / orphan reference |

---

## 10. System Architecture

### 10.1 Ship-today architecture (v1, what `instructions.md` builds)

```
┌─────────────────┐        HTTPS         ┌──────────────────────────┐
│   Next.js app    │ ───────────────────▶ │   Express API (Node/TS)  │
│ (Vercel)         │ ◀─────────────────── │   (Render web service)   │
│  - Homepage      │      JSON / files     │                          │
│  - /app screens   │                      │  ┌────────────────────┐  │
└─────────────────┘                       │  │ Validation Engine   │  │
                                            │  │ (pure functions,    │  │
                                            │  │  framework-agnostic)│  │
                                            │  └────────────────────┘  │
                                            │           │              │
                                            │           ▼              │
                                            │  ┌────────────────────┐  │
                                            │  │ SQLite + Prisma     │  │
                                            │  │ (job + rule data)   │  │
                                            │  └────────────────────┘  │
                                            │           │              │
                                            │           ▼              │
                                            │  ┌────────────────────┐  │
                                            │  │ Local disk storage  │  │
                                            │  │ /data/jobs/{id}/    │  │
                                            │  │ (uploads + outputs) │  │
                                            │  └────────────────────┘  │
                                            └──────────────────────────┘
```

CSV files are parsed with a **streaming parser** (`csv-parse`) and processed in batches (e.g. 1,000 rows at a time, yielding between batches) — so even a 500,000-row file never gets fully loaded into memory at once. This is the detail that actually makes "scalable" true rather than just a word on a slide, even in the simple v1 deployment.

### 10.2 Scale-path architecture (documented now, built later, not blocking submission)

When real load arrives (many concurrent uploads, very large files, multiple workers needed):

- **Queue:** uploads are pushed to a **Redis + BullMQ** queue instead of processed inline; the API responds immediately with a job ID, and one or more **worker processes** consume the queue. This decouples upload latency from processing time and allows horizontal scaling of workers independently of the API.
- **Storage:** swap local disk for **S3-compatible object storage** (e.g. AWS S3, Cloudflare R2) with presigned URLs for upload/download — removes the single-server disk bottleneck and survives redeploys.
- **Database:** swap SQLite for managed **PostgreSQL** (e.g. Supabase/RDS). Because the v1 build uses Prisma as the ORM, this is a connection-string change, not a rewrite.
- **Reporting at scale:** for jobs with very large flagged-row counts, paginate from the database rather than holding the full issue list in memory; add a read replica if reporting load grows.
- **Observability:** structured logs + a basic metrics endpoint (rows/sec processed, queue depth) once there's real traffic to observe.

This two-tier approach is intentional: it lets the submitted product be honest about what it actually is (a well-built v1) while demonstrating that the scaling story has been thought through — which is the actual point of the exercise.

---

## 11. Data Model

```
Job
 ├─ id (uuid)
 ├─ status        (queued | processing | done | failed)
 ├─ createdAt
 ├─ datasets       (which of orders/products/payments were provided)
 ├─ totalRows
 ├─ passedCount
 ├─ repairedCount
 ├─ flaggedCount
 └─ outputPaths    (cleaned file, report file, chunk zip)

ValidationIssue
 ├─ id
 ├─ jobId        → Job
 ├─ dataset       (orders | products | payments)
 ├─ rowNumber
 ├─ field
 ├─ issueType     (bad_phone | ambiguous_date | invalid_date | missing_field |
                    invalid_enum | duplicate_id | orphan_reference | unknown_country_rule)
 ├─ originalValue
 ├─ suggestedFix  (nullable)
 └─ severity      (auto_repaired | flagged)

CountryRule
 ├─ id
 ├─ countryName
 ├─ isoCode        (e.g. "IN", "SG")
 ├─ callingCode     (e.g. "+91")
 ├─ digitLength     (number, or [min, max])
 ├─ example
 └─ active

DateFormatRule
 ├─ id
 ├─ formatPattern  (e.g. "DD/MM/YYYY")
 └─ active

PaymentModeRule
 ├─ id
 ├─ value           (e.g. "upi")
 └─ active
```

---

## 12. API Design

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/upload` | Multipart upload of one or more CSVs; returns `{ jobId }` |
| `GET` | `/api/jobs/:id/status` | `{ status, progressPct, stage }` for polling |
| `GET` | `/api/jobs/:id/report` | Summary counts + paginated issue list |
| `GET` | `/api/jobs/:id/download?type=cleaned\|report\|chunks` | Streams the requested file |
| `GET` | `/api/rules/countries` | List country phone rules |
| `POST` | `/api/rules/countries` | Add/update a country rule |
| `GET` | `/api/rules/date-formats` | List accepted date formats |
| `POST` | `/api/rules/date-formats` | Add/update a date format |
| `GET` | `/api/rules/payment-modes` | List allowed payment modes |
| `POST` | `/api/rules/payment-modes` | Add/update allowed payment modes |

All `POST`/mutation endpoints validate input with `zod` before touching the database.

---

## 13. Security & Privacy

- **File whitelist:** `.csv` only, rejected by both extension and sniffed MIME type.
- **Size limit:** 100MB per upload (matches the assignment's own submission size convention; adjustable).
- **CSV/formula injection prevention:** sanitize any output cell starting with `=`, `+`, `-`, `@` before writing the cleaned file.
- **Rate limiting:** `express-rate-limit` on `/api/upload` (e.g. 20 uploads/hour/IP) to prevent abuse on a publicly accessible demo URL.
- **Input validation:** all API parameters validated with `zod`; no raw query/body values reach the database or filesystem unchecked.
- **No code execution from uploaded content:** CSV cells are treated as data only, never evaluated.
- **Secrets:** all credentials in environment variables, never committed; `.env.example` checked in, `.env` gitignored.
- **Transport:** HTTPS enforced on both Vercel and Render by default.
- **Data retention:** uploaded files and generated outputs are deleted automatically after 24 hours via a scheduled cleanup job — this is a demo tool processing potentially real customer data (names, phone numbers), so it shouldn't retain it indefinitely.
- **CORS:** API only accepts requests from the deployed frontend origin.
- **Headers:** `helmet.js` defaults applied to the Express app.
- **Future hardening (post-submission):** virus scanning of uploads (e.g. ClamAV), authenticated access if the tool moves from demo to internal-only use.

---

## 14. Non-Functional Requirements

- **Accessibility:** visible keyboard focus states throughout, sufficient color contrast (validated against the token palette above), all interactive elements reachable by keyboard, `prefers-reduced-motion` respected (the inspection-ticket animation becomes a static "cleared" state).
- **Internationalization of data, not UI:** the *validation engine* must handle international formats; the UI copy itself stays in English for v1 (a real i18n'd UI is a reasonable v2 item, not required here).
- **Responsiveness:** homepage and app both usable down to mobile widths (~375px) — upload and report tables in particular need a mobile-sane layout (stacked cards instead of wide tables below `md` breakpoint).
- **Error/empty states:** every empty or failed state explains what happened and what to do next, in the product's own voice — never a raw stack trace surfaced to the user.

---

## 15. Tech Stack (v1)

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | Next.js 14 (App Router, TypeScript) | Fast to build, great DX for an AI code editor, deploys cleanly to Vercel |
| Styling | Tailwind CSS | Pairs naturally with the design-token system above |
| Animation | Framer Motion | For the one orchestrated hero sequence + scroll reveals |
| UI components | shadcn/ui (Radix-based) | Accessible primitives, fully customizable to the brand tokens (not left as default shadcn styling) |
| Data fetching | TanStack Query | Simple polling for job status without WebSocket complexity |
| Backend | Node.js + Express (TypeScript) | Persistent server, no serverless execution-time limits — important since CSV processing can run longer than a typical serverless function allows |
| ORM / DB | Prisma + SQLite (v1) → Postgres (scale path) | Zero external dependency to ship today; one-line swap later |
| CSV parsing | `csv-parse` (streaming) | Never loads a full file into memory |
| Phone validation | Custom `CountryRule` engine + `libphonenumber-js` cross-check | Satisfies the assignment's explicit "configurable country codes" requirement while still catching structural errors |
| Date handling | `dayjs` | Lightweight, reliable parsing/formatting |
| Zip/chunking | `archiver` | Streams chunked CSVs into a downloadable `.zip` |
| Validation (API input) | `zod` | Type-safe request validation |
| Hosting | Vercel (frontend) + Render (backend) | Both have generous free tiers and persistent (non-serverless) backend hosting — no cold-start/timeout fights during file processing |

---

## 16. Success Metrics

Since this is a demo/internship deliverable rather than a live product with real users, "success" means:
- A real CSV with deliberately mixed-country, mixed-format, intentionally broken data can be uploaded and produces a correct, downloadable cleaned file + accurate report.
- Adding a new country's phone rule via `/app/rules` (no code change) is reflected in the very next validation run.
- A generated large CSV (e.g. 100k+ rows) processes without the server running out of memory, and produces correctly chunked output.
- The hosted URL, in the actual evaluation, loads fast and the homepage clearly explains the product to someone who has never seen it before within the first screen.

---

## 17. Roadmap (post-submission, not required now)
- Authentication + per-user job history.
- Queue-based processing (BullMQ) for concurrent large jobs.
- Object storage (S3/R2) instead of local disk.
- Webhook/API integration so a CRM can call Drydock directly instead of a human uploading a file.
- Configurable validation rules beyond phone/date/payment-mode (e.g. custom regex per field).

---

## 18. Assignment Requirement Mapping

A direct checklist against the assignment's Part 4 wording, so nothing gets missed before submission:

| Assignment requirement | Where it's addressed |
|---|---|
| Accept order-level, product-level, payment mode datasets | §8.1 Upload, §11 Data Model |
| Phone validation, country-specific, configurable by country code | §9.1, §8.4, §11 CountryRule |
| Date/time validation against predefined formats | §9.2, §8.4 DateFormatRule |
| General data integrity and format checks | §9.3 |
| Cleaned/validated output file for download | §8.3 |
| Auto-split large CSVs into chunks | §8.3, §10.1 |
| Scalable | §10.1 (streaming) + §10.2 (scale path) |
| User-friendly | §8 (column mapping, plain-language reports) |
| Handles diverse international formats | §8.1 column mapping + §9 validation engine design |
| Hosted URL / walkthrough video / write-up | **Submitted separately on the form, not in this PRD or the assignment PDF — see `instructions.md` §11 for a submission checklist.** |
