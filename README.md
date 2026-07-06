# BP Group Account Manage

Local Next.js app for the first `.xlsx` Excel upload and tag-annotation slice.

Supported upload format is `.xlsx` only. Legacy `.xls` is deferred/unsupported in this slice because the security-approved parser path uses ExcelJS for `.xlsx` workbooks and avoids the vulnerable `xlsx`/SheetJS package.

## Run Locally

1. Install dependencies: `npm install`
2. Create the local database: `npm run db:migrate`
3. Seed base organizations: `npm run db:seed`
4. Start development: `npm run dev -- --hostname 127.0.0.1 --port 3000`
5. Open `http://127.0.0.1:3000`

Production QA uses the built app:

```bash
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

## Verification

Run the full local gate:

```bash
npm run verify
npx playwright test --project=chromium --reporter=line
node scripts/qa/check-design-tokens.mjs
```

Task 8 full-flow evidence is produced by:

```bash
npx playwright test tests/e2e/full-flow.spec.ts --project=chromium --reporter=line
```

The flow uploads tax and bank `.xlsx` Excel workbooks, confirms duplicate prevention, opens transaction tables, edits a single row tag, applies a bulk tag, asserts database state, and writes screenshots under `.omo/evidence/`.

## Future Dashboard/Chart Path

No app chart dependency is declared or imported in this slice. `prisma` currently installs `chart.js` transitively through Prisma Studio dev tooling; that package is not an app dependency and is not used by source code. Future dashboards should add charts as isolated client components fed by server query modules, reusing transaction query services instead of querying from chart components directly. Install a chart dependency only when an actual dashboard is implemented.
