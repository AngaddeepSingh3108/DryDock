# instructions.md — Build "Drydock"

**Read `PRD.md` in this same folder first — it defines the product, brand, and architecture decisions referenced throughout this file. This file is the step-by-step build runbook.**

You are building **Drydock**, a transaction-data validation and cleansing platform, for a 1-day build-and-ship deadline. Follow the milestones in order. Do not skip the design-token setup — the brand identity is a deliberate part of the brief, not decoration to add later.

---

## 0. Ground rules for this build

- **Two repos / two deployables:** `drydock-web` (Next.js, → Vercel) and `drydock-api` (Express, → Render). Keep them separate so the backend is a persistent Node process with no serverless time limits — this matters because CSV processing can take longer than a typical serverless function allows.
- **Don't introduce Redis/BullMQ/S3 in this build.** They're documented in `PRD.md` §10.2 as the future scale path. Building them now risks not shipping today. Use SQLite + local disk as specified.
- **Don't invent fake performance numbers in any copy.** If the homepage needs a benchmark figure, run an actual test (see Milestone 8) and use the real number, or omit the figure entirely.
- **Every empty/error state needs real copy**, not a placeholder. Write it in the product's voice (see PRD §16 / tone notes below) as you build each screen, not as a final pass.

---

## 1. Milestone order

| # | Milestone | Output |
|---|---|---|
| M0 | Repo scaffolding (both repos) | Two empty apps that run locally |
| M1 | Backend: upload + orders validation only | Can validate a single orders.csv end-to-end |
| M2 | Backend: products + payments + cross-table checks | Full validation engine |
| M3 | Backend: cleaned output + chunked zip export | Downloadable results |
| M4 | Backend: rules config endpoints | `/api/rules/*` CRUD |
| M5 | Frontend: homepage | Full marketing page per PRD §7 |
| M6 | Frontend: `/app` upload → progress → report flow | Full product UI per PRD §8 |
| M7 | Frontend: `/app/rules` config screen | UI for CountryRule/DateFormatRule/PaymentModeRule |
| M8 | Security pass + real load test | Confirms streaming works, gets a real benchmark number |
| M9 | Deploy both, generate test data, QA | Public hosted URL working end-to-end |
| M10 | Record walkthrough video + write submission write-up | Ready to submit |

---

## 2. M0 — Repo scaffolding

### Backend (`drydock-api`)
```bash
mkdir drydock-api && cd drydock-api
npm init -y
npm install express cors helmet express-rate-limit multer csv-parse \
  libphonenumber-js dayjs archiver zod @prisma/client
npm install -D typescript tsx @types/express @types/cors @types/node \
  @types/multer prisma
npx tsc --init
npx prisma init --datasource-provider sqlite
```

Folder structure to create:
```
drydock-api/
  src/
    server.ts              # Express app entry
    routes/
      upload.ts
      jobs.ts
      rules.ts
    engine/                 # pure, framework-agnostic validation engine
      validatePhone.ts
      validateDate.ts
      validateIntegrity.ts
      runPipeline.ts        # orchestrates intake -> inspection -> repair -> clearance
      chunkExport.ts
    db/
      client.ts             # Prisma client singleton
    seed/
      countryRules.json     # seed data, see Milestone 4
    middleware/
      rateLimiter.ts
  prisma/
    schema.prisma
  data/
    jobs/                   # uploaded + generated files live here, gitignored
  .env.example
  .gitignore
```

`prisma/schema.prisma` — implement the models exactly as specified in `PRD.md` §11 (`Job`, `ValidationIssue`, `CountryRule`, `DateFormatRule`, `PaymentModeRule`). Use `String @id @default(uuid())` for ids, SQLite as the datasource.

### Frontend (`drydock-web`)
```bash
npx create-next-app@latest drydock-web --typescript --tailwind --app --eslint
cd drydock-web
npm install framer-motion @tanstack/react-query react-dropzone \
  lucide-react clsx sonner recharts zod
npx shadcn@latest init
```

Folder structure to create:
```
drydock-web/
  app/
    page.tsx                 # homepage
    app/
      upload/page.tsx
      jobs/[id]/page.tsx
      jobs/[id]/report/page.tsx
      rules/page.tsx
    layout.tsx
  components/
    homepage/
      Hero.tsx
      InspectionTicket.tsx    # the signature element — build this carefully
      ProblemSection.tsx
      HowItWorks.tsx
      FeatureGrid.tsx
      ScaleSection.tsx
      FinalCta.tsx
    app/
      UploadZone.tsx
      ColumnMapper.tsx
      ProgressView.tsx
      ReportTabs.tsx
      RulesTable.tsx
  lib/
    api.ts                    # typed fetch wrapper to drydock-api
    tokens.ts                  # design tokens as exported constants
  tailwind.config.ts
  .env.local.example
```

In `tailwind.config.ts`, register the design tokens from `PRD.md` §5.2 directly as custom colors and fonts:
```ts
theme: {
  extend: {
    colors: {
      hull: "#13202B",
      concrete: "#EDEAE2",
      "safety-amber": "#FF8A1E",
      "cleared-green": "#2E7D5B",
      "flagged-rust": "#C1432A",
      steel: "#5B6770",
    },
    fontFamily: {
      display: ["var(--font-space-grotesk)"],
      body: ["var(--font-inter)"],
      data: ["var(--font-jetbrains-mono)"],
    },
  },
},
```
Load `Space Grotesk`, `Inter`, and `JetBrains Mono` via `next/font/google` in `app/layout.tsx` and expose them as the CSS variables referenced above. Do not substitute a different font trio — it was chosen deliberately (see PRD §5.2 for the reasoning) and substituting it will pull the design back toward generic defaults.

---

## 3. M1–M2 — Validation engine (the core of the product)

Build the engine as **pure functions with no Express/Next.js imports** — they take parsed rows and config, return issues. This makes them trivially unit-testable and movable into a worker process later (PRD §10.2).

### `validatePhone.ts`
```ts
type CountryRule = { isoCode: string; callingCode: string; digitLength: number | [number, number] };

function validatePhone(rawPhone: string, countryHint: string | null, rules: CountryRule[]) {
  const digitsOnly = rawPhone.replace(/[^\d]/g, "");
  const rule = rules.find(r => r.isoCode === countryHint || digitsOnly.startsWith(r.callingCode.replace("+", "")));
  if (!rule) return { issueType: "unknown_country_rule", originalValue: rawPhone };

  const localDigits = digitsOnly.replace(rule.callingCode.replace("+", ""), "");
  const [min, max] = Array.isArray(rule.digitLength) ? rule.digitLength : [rule.digitLength, rule.digitLength];
  if (localDigits.length < min || localDigits.length > max) {
    return { issueType: "bad_phone", originalValue: rawPhone, expected: rule.digitLength };
  }
  return null; // passes
}
```
Cross-check with `libphonenumber-js`'s `isValidPhoneNumber` as a secondary signal — if the digit-length rule passes but `libphonenumber-js` flags it as structurally invalid, surface it as a lower-severity "review" flag rather than a hard fail (the configurable digit rule is the assignment's specified mechanism and takes priority).

### `validateDate.ts`
Maintain `acceptedFormats: string[]` (loaded from `DateFormatRule` table). For each raw date string, try parsing against each format with `dayjs(value, format, true)` (strict mode). If exactly one format matches strictly, normalize to `YYYY-MM-DD`. If zero match, flag `invalid_date`. If more than one format matches (e.g. day/month both ≤12), flag `ambiguous_date` — never silently guess.

### `validateIntegrity.ts`
Implement, per `PRD.md` §9.3:
- required-field presence (per dataset type: orders need `order_id`, `customer_id`, `order_date`; products need `order_id`, `product_id`; payments need `order_id`, `amount`, `payment_mode`)
- numeric/type checks on `amount`/`quantity`
- payment mode enum check against `PaymentModeRule`
- duplicate `order_id` detection within orders
- orphan detection: every `products.order_id` and `payments.order_id` must exist in the orders set

### `runPipeline.ts`
Orchestrates: stream-parse each uploaded file with `csv-parse` in batches of ~1,000 rows → run phone/date/integrity checks on each batch → accumulate `ValidationIssue` rows into SQLite as you go (don't hold the full issue list in memory for large files) → update `Job.progressPct` after each batch → on completion, write the cleaned output file and mark `Job.status = "done"`.

**This streaming/batching behavior is the actual implementation of "scalable" — make sure it's real, not just structured to look like it (e.g. don't accidentally call `fs.readFileSync` on the whole upload anywhere in the pipeline).**

---

## 4. M3 — Chunked export

In `chunkExport.ts`, after the cleaned CSV is written: split it into files of a configurable row count (default 10,000) and zip them with `archiver`. Offer the chunk size as a query param on the download endpoint (`?chunkSize=5000`) defaulting to 10,000.

Also implement the **output sanitization** step here per PRD §13: before writing any cell, if it starts with `=`, `+`, `-`, or `@`, prefix it with a single quote.

---

## 5. M4 — Rules config endpoints + seed data

Create `src/seed/countryRules.json` with this starter set (these are general, well-known public conventions for representative-length mobile numbers — note in a code comment that production use should be validated against the client's actual data, since carrier-level edge cases exist):

```json
[
  { "countryName": "India", "isoCode": "IN", "callingCode": "+91", "digitLength": 10, "example": "9876543210" },
  { "countryName": "Singapore", "isoCode": "SG", "callingCode": "+65", "digitLength": 8, "example": "81234567" },
  { "countryName": "United States", "isoCode": "US", "callingCode": "+1", "digitLength": 10, "example": "2025550123" },
  { "countryName": "United Kingdom", "isoCode": "GB", "callingCode": "+44", "digitLength": 10, "example": "7911123456" },
  { "countryName": "Australia", "isoCode": "AU", "callingCode": "+61", "digitLength": 9, "example": "412345678" },
  { "countryName": "United Arab Emirates", "isoCode": "AE", "callingCode": "+971", "digitLength": 9, "example": "501234567" },
  { "countryName": "Germany", "isoCode": "DE", "callingCode": "+49", "digitLength": [10, 11], "example": "15123456789" },
  { "countryName": "Philippines", "isoCode": "PH", "callingCode": "+63", "digitLength": 10, "example": "9171234567" },
  { "countryName": "Indonesia", "isoCode": "ID", "callingCode": "+62", "digitLength": [9, 12], "example": "81234567890" },
  { "countryName": "Brazil", "isoCode": "BR", "callingCode": "+55", "digitLength": [10, 11], "example": "11987654321" }
]
```

Write a one-time seed script (`prisma/seed.ts`) that loads this JSON plus a default `DateFormatRule` set (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD-MM-YYYY`) and default `PaymentModeRule` set (`card`, `upi`, `bank_transfer`, `cod`, `wallet`). Run it with `npx prisma db seed`.

Implement `GET`/`POST` for all three rule types as plain REST CRUD, validated with `zod`.

---

## 6. M5 — Homepage build

Build each section from `PRD.md` §7, in this order, using the copy already specified there verbatim as a starting point (refine wording slightly if it improves flow, but keep the voice and the metaphor):

1. **Hero + `InspectionTicket.tsx`** — this is the signature element, spend real effort here. Structure: a rotated card (`rotate-[-2deg]`), perforated edge (CSS `radial-gradient` repeating circles or an SVG mask along one edge), `font-data` (JetBrains Mono) for the data row. On mount, animate through: typing a sample row → fields flashing `flagged-rust` → `safety-amber` → `cleared-green` → a `CLEARED` stamp rotating into place with a slight overshoot (Framer Motion spring). Loop gently every ~12s. **Respect `prefers-reduced-motion`**: render the final "cleared" state statically instead of animating, for anyone with that OS setting on.
2. **Problem section** — three small "before" ticket snippets (reuse a static, smaller variant of the ticket styling) for the three concrete examples in PRD §7. No invented statistics.
3. **How It Works** — four stages with the dock metaphor names. This is the one place a numbered/sequential treatment is justified (it's a real pipeline).
4. **Feature grid** — six items per PRD §7, simple icon (lucide-react) + short label + one sentence, on `concrete` background.
5. **Built to Scale** — write this section's copy referencing real, verifiable mechanisms (streaming, batching, decoupled engine) and leave a `{/* TODO: insert real benchmark from load test, Milestone 8 */}` comment rather than a number, until M8 is done.
6. **Final CTA** — dark `hull` band, single amber button.

Throughout: dark `hull` background only on hero + final CTA; everything else on `concrete`. Keep section padding consistent and watch CSS selector specificity between `.section` and component-level classes (don't let global section padding accidentally get overridden or double-applied — a common source of layout bugs in generated CSS).

---

## 7. M6 — App flow build

- **`/app/upload`**: `react-dropzone` zone, accepts multiple `.csv` files. After drop, call a lightweight header-sniffing step (just read the first line of each file client-side) to guess dataset type (orders/products/payments) by matching common header keywords (`order`, `product`/`sku`, `payment`/`amount`+`mode`). Show the guess with an editable dropdown per file.
- **Column mapping**: for the dataset the user confirms, show its actual headers next to Drydock's expected fields with a best-guess auto-mapping (simple string-similarity match is enough — e.g. `phone`, `mobile`, `contact` all map to `phone`). Let the user override any mapping before submitting.
- On submit: `POST /api/upload` with the files + confirmed mapping, get `{ jobId }`, redirect to `/app/jobs/[id]`.
- **Progress view**: poll `GET /api/jobs/:id/status` with TanStack Query (`refetchInterval: 1500`), show the four pipeline stages with the current one highlighted, a progress bar from `progressPct`.
- **Report view**: three tabs per PRD §8.3. Use a simple bar chart (recharts) for the issue-type breakdown in the Summary tab. Virtualize the Flagged Rows table if it can exceed a few hundred rows (e.g. `react-virtual` or simple pagination — pagination is fine and simpler to ship today). Three download buttons calling the download endpoint with the right `type` query param.

**Copy tone for empty/error states** (per PRD §16): system voice, never apologetic, always says what happened and what to do. Example for a rejected upload: *"This file didn't pass intake. Drydock only accepts .csv files under 100MB."* Not: *"Oops! Sorry, something went wrong with your file ☹️"*.

---

## 8. M7 — Rules config screen

Build `/app/rules` as three stacked tables (Country Rules, Date Formats, Payment Modes), each with an "Add" row at the bottom that becomes an inline form. This screen is small but matters a lot for the evaluation — it's the literal, visible proof that phone validation is "driven by configurable country codes" rather than hardcoded, which is the assignment's exact phrasing.

---

## 9. M8 — Security pass + real load test

Go through `PRD.md` §13 as a checklist and confirm each item is actually implemented (rate limiter mounted, helmet applied, file type+size checked, CSV injection sanitization present, `.env` gitignored, CORS locked to the frontend origin).

Then: generate a synthetic CSV with a script (~100,000+ rows, mixed countries/date formats, some deliberately broken rows) and run it through the deployed pipeline. Confirm memory stays stable (the batching is working) and record the actual rows/sec and total time. **Use this real number** to replace the `{/* TODO */}` in the "Built to Scale" homepage section — or simply state the row count tested and that it completed successfully, without manufacturing a number you don't have.

---

## 10. M9 — Deploy

**Backend (Render):**
1. Push `drydock-api` to GitHub.
2. New Web Service on Render → connect repo → build command `npm install && npx prisma migrate deploy && npm run build` → start command `node dist/server.js`.
3. Add environment variables from `.env.example` (at minimum `DATABASE_URL=file:./prisma/dev.db`, `FRONTEND_ORIGIN=<your-vercel-url>`).
4. Confirm `/data/jobs` is writable on Render's filesystem (it is, for the lifetime of the running service — note in your write-up that this resets on redeploy, which is the documented v1 limitation, not a bug).

**Frontend (Vercel):**
1. Push `drydock-web` to GitHub, import into Vercel.
2. Set `NEXT_PUBLIC_API_URL=<your-render-url>` as an environment variable.
3. Deploy.

**Final check:** open the deployed homepage in an incognito window, click through to `/app`, upload a real test file, confirm a download actually arrives. Test on a real mobile device or device emulator too — the assignment explicitly asks for "user-friendly," and a layout that breaks on mobile undercuts that directly.

---

## 11. M10 — Submission checklist

The assignment is explicit that Part 4 deliverables go on the **submission form**, not inside the Part 1–3 PDF. Before submitting, confirm you have:

- [ ] Hosted product URL (publicly accessible — test it logged out, in incognito)
- [ ] A 2-minute walkthrough video, publicly accessible (unlisted YouTube/Loom link works)
  - Suggested structure: 15s — what the problem is → 60s — upload a real messy file and show the report → 30s — show the `/app/rules` config screen and explain it's configurable per the assignment's own wording → 15s — close
- [ ] A 2–3 line written approach/tradeoffs note. Suggested starting point (edit to be true to what you actually built):
  > *"I built Drydock as a streaming validation pipeline with a configurable rules engine for phone and date formats, rather than hardcoded checks, so new countries or formats can be added without code changes. I chose a single-server architecture with SQLite over a queue-based system to ship reliably within the deadline, and documented the queue/object-storage upgrade path in the PRD instead of building it prematurely. I didn't build authentication or multi-tenant accounts, since the brief is a single-operator data-cleaning tool, not a multi-user SaaS."*
- [ ] Confirm Part 1–3 (SQL screenshots etc.) are in the separate PDF, **not** mixed into this submission.

---

## 12. What NOT to build (keep scope tight)

Do not implement, for this deadline: user authentication, billing, multi-tenancy, WebSocket live-updates (polling is sufficient), virus scanning, a queue/worker system, S3/object storage, or a UI for editing individual data rows by hand. All of these are explicitly deferred to `PRD.md` §17/§10.2. Building any of them now risks the one thing that actually matters today: a working, polished, hosted product by end of day.
