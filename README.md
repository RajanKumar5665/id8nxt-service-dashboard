# Relay · Service operations

A morning dashboard for an operations lead reviewing eight services across four regions, 1–30 October 2026. Search has the highest observed failure rate over the full period: 79,002 errors across 6,930,654 requests (1.14%). Select it to inspect daily traffic and peak reported latency.

## Run locally

Install Node.js 22.12+ with npm. From the repository root run:

```sh
npm start
```

First launch installs the locked dependencies, builds the React frontend with Vite and serves the UI and API from Express at http://localhost:4173. First launch requires internet access. Set PORT to override the port. Run `npm test` for the data tests or `npm run build` for the frontend build after installation.

## Project layout

```text
client/
  index.html
  src/
    main.jsx          React entry point
    App.jsx           Application loading and error states
    pages/            Dashboard screen and filter state
    components/       Service filters and usage trend chart
    hooks/            API request lifecycle
    utils/            Metrics and formatting
    style.css         Dashboard styles
server/
  app.js              Express app and GET /api/usage
  index.js            Local HTTP listener
  routes/             Express router for GET /api/usage
  models/             Loads the usage snapshot
  services/           Input validation and deduplication
  data/               Original assessment JSON
  tests/              Data cleaning, filter and KPI tests
  scripts/            First-launch dependency installation
```

Run npm commands from the repository root. The client and server each own their package manifest, lockfile and installed dependencies. The root scripts coordinate the two packages. Vite builds the client into `client/dist/`. Express serves that directory locally; Vercel serves the client build and routes API requests to server/app.js.

## Data audit

The provided JSON contains 241 rows. The observation key is (calendar date, normalized service, normalized region). Whitespace and casing are normalized on identifiers. Required fields must have valid dates and nonnegative integer request/error counts with errors no greater than requests.

| Finding | Decision |
| --- | --- |
| Two identical payments-api rows on 12 Oct | Count the observation once. |
| Payments-API and payments-api share a key on 19 Oct but disagree on every measurement. The expected web-gateway row is missing that day. | Exclude both conflicting records. Inferring which service generated the extra row could misattribute traffic. |
| Missing p95 for media-resize on 5 Oct and auth-api on 15 Oct | Retain both traffic records and represent latency as null. |
| Search cost is −130.28 USD on 9 Oct | Treat this field as unknown under the assumption that operational usage charges are nonnegative. Preserve the other measurements. A billing feed with credits would need a different rule. |

238 usable observations remain. Payments and web-gateway each cover 29 days. Full-window traffic and cost are partial because of the exclusions. Unknown observations are never filled with zero. The chart sums available observations per day, so fleet traffic on 19 October has reduced coverage.

## Architecture and calculations

- Express loads the fixed input once at startup. `server/services/cleanUsage.js` validates rows, groups canonical records, removes repeats and excludes conflicting groups independent of input order. `GET /api/usage` returns `{ rows, audit }` with normalized records and full-snapshot quality counts.
- React fetches the snapshot once. Service, inclusive dates, and case-insensitive service/region search intersect. Every KPI, chart bar, table row and reliability insight uses that same selection. The quality disclosure describes the complete snapshot.
- Total requests = sum of observed requests (44,133,921). Error rate = total errors / total requests (167,073 / 44,133,921 = 0.38%). A busy service therefore contributes proportionally. Zero traffic yields an undefined rate.
- Known spend sums reported USD costs in integer cents ($16,616.27 from 237 priced records). Unknown prices stay visible through the coverage count.
- Services rank by error rate, then name for ties. The insight describes the worst observed rate, without asserting an outage or SLA violation. Peak daily p95 is the maximum reported daily regional p95. A fleet-wide percentile requires raw timings or mergeable histograms.
- The chart uses CSS bars with an accessible daily values disclosure. The small snapshot fits comfortably in memory, so a database, chart library and separate client state store would add little value.

## Interview walkthrough

Start with the full snapshot, select search and inspect error volume alongside its percentage. Narrow the date range, then reset. Select payments-api on 19 October to demonstrate the empty state produced by the conflict policy. Explain the trade-off: preserving an uncertain row increases apparent completeness while weakening attribution.

With more time, I would add per-day expected-service coverage to the chart, so an operator can distinguish a traffic drop from incomplete reporting directly on each bar. A low-volume service can also top the error-rate ranking on a single failure; the numerator and denominator give context.
