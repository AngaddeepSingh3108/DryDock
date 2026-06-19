

https://github.com/user-attachments/assets/5a4cb01b-af73-4933-9c24-cdfef2ce2e57

# Drydock

**A quality-control inspection line for transaction data.**

Drydock takes messy, multi-country order/product/payment exports, runs every row through a configurable validation engine — phone format, date format, required fields, cross-table integrity — repairs what's safely fixable, and hands back a clean file plus a full report of everything that wasn't.

🔗 **Live app:** [dry-dock-mu.vercel.app](https://dry-dock-mu.vercel.app)

---

## Why

Every business that imports transaction data from more than one country runs into the same three problems on repeat:

- **Phone numbers don't validate cleanly across countries.** A Singapore number is 8 digits. India is 10. Hardcoding one rule silently breaks every other country.
- **Dates are ambiguous.** `04/05/2025` means April 5th in the US and the 4th of May almost everywhere else. Mixed-format exports quietly corrupt downstream analytics.
- **Referential integrity breaks across related tables** — an order with no matching payment, a product line pointing at an order that doesn't exist — and nothing throws an error on import, it just poisons the data silently.

Drydock exists to catch all three automatically, instead of someone scrolling through Excel.

---

## How it works

The product is built around a real four-stage pipeline, not a marketing metaphor stretched thin:

| Stage | What happens |
|---|---|
| **Manifest Intake** | Upload orders, products, and payment files. Columns are mapped automatically — Drydock doesn't assume a fixed schema. |
| **Inspection** | Every row is checked against configurable phone, date, and integrity rules. |
| **Repair** | Safely-fixable issues (whitespace, casing, formatting) are corrected automatically. |
| **Clearance** | You get a cleaned CSV, a full issues ledger, and — for large files — the output auto-split into chunked `.zip` downloads. |

### What gets checked

- **Phone validation, per country, fully configurable** — not hardcoded. Add a new country's calling code and expected digit length(s) through the **Validation Configuration Desk** and it applies to the next run, no code change required.
- **Date validation** against a configurable list of accepted formats, with dates normalized to ISO `YYYY-MM-DD` in the output. Genuinely ambiguous dates (where more than one format could apply) are flagged rather than guessed.
- **Integrity checks**: missing required fields, duplicate IDs, orphaned references between orders/products/payments, and payment-mode values against a configurable allow-list.
- **Output sanitization**: any cell that could be interpreted as a spreadsheet formula (leading `=`, `+`, `-`, `@`) is escaped before the cleaned file is written.

### What you get back

- A **Manifest Clearance Report** — pass/repair/flag counts, an issue-type breakdown, a flagged-rows ledger, and a preview of the cleared data.
- A **cleaned CSV** ready to import downstream.
- An **issues ledger** (CSV) listing every flagged row, what was wrong, and the suggested fix.
- A **chunked `.zip` export** of the cleaned file for large datasets, with a configurable rows-per-chunk size.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router, TypeScript), Tailwind CSS, Framer Motion |
| Backend | Node.js + Express (TypeScript) |
| Database / ORM | SQLite + Prisma |
| CSV processing | Streaming parser, processed in batches — large files aren't loaded fully into memory |
| Phone validation | Configurable per-country digit-length rules engine |
| Hosting | Frontend on Vercel; backend as a persistent Node service |

---

## Project structure

```
DryDock/
├── drydock-web/        # Next.js frontend — homepage + app (Manifest Intake, Reports, Validation Rules)
├── drydock-api/        # Express backend — upload handling, validation engine, rules CRUD
├── PRD.md              # Full product requirements doc: brand, architecture, data model, scaling plan
└── instructions.md     # Build runbook used to generate this project end-to-end
```

`PRD.md` and `instructions.md` are kept in the repo intentionally — they document the actual design decisions and the milestone-by-milestone build process, not just the finished code.

---

## Getting started locally

### Backend

```bash
cd drydock-api
npm install
npx prisma migrate dev
npx prisma db seed     # loads default country/date/payment-mode rules
npm run dev
```

### Frontend

```bash
cd drydock-web
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `drydock-web` to point at your running backend (see `.env.example` in each folder).

### First run

1. Open the **Validation Configuration Desk** (`/app/rules`) and confirm the country phone rules, date formats, and payment modes are seeded. If the lists are empty, re-run the seed step — the validation engine has nothing to check against otherwise.
2. Go to **Manifest Intake**, upload an orders/products/payments CSV set, and review the **Manifest Clearance Report**.

---

## Configuration model

Nothing in the validation engine is hardcoded to a specific country, date format, or payment method — all three are stored as data and editable from the UI:

- **Country Phone Rules** — country name, ISO code, calling code, expected digit length (a fixed number or a `[min, max]` range), and an example number.
- **Date Formats** — the list of input patterns the engine will accept (e.g. `YYYY-MM-DD`, `DD/MM/YYYY`).
- **Payment Modes** — the allow-list of valid payment mode values.

This is deliberate: the system is meant to extend to a new market by adding a row, not shipping a code change.

---

## Roadmap

Drydock v1 is intentionally a single-server, synchronous-processing architecture so it could ship fast and stay simple to operate. The documented next steps (see `PRD.md` for the full reasoning) are:

- Queue-based processing (Redis + a job queue) to decouple upload latency from large-file processing time.
- Object storage (S3-compatible) instead of local disk, for durability across deploys.
- Managed Postgres instead of SQLite once concurrent load requires it.
- Authentication and per-user job history, if this moves beyond a single-operator tool.

---

## Background

Drydock was designed and built end-to-end — product spec, brand, architecture, and implementation — as a real product, not a script. The full design reasoning (problem statement, validation engine spec, system architecture, security model, and the scale-up plan) lives in [`PRD.md`](./PRD.md).
