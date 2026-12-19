import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clean } from "../server/usage/clean.js";
import { selectRows, summarize } from "../client/src/dashboard/metrics.js";

const sample = {
  date: "2026-10-01",
  service: "Mail",
  region: " US ",
  requests: 10,
  errors: 1,
  p95_ms: null,
  cost_usd: -1,
};
test("canonical keys collapse repeats and conflicting values exclude the whole key", () => {
  const copy = { ...sample, service: "mail" };
  assert.equal(clean([sample, copy]).audit.duplicates, 1);
  for (const input of [
    [sample, copy, { ...copy, requests: 20 }],
    [{ ...copy, requests: 20 }, copy, sample],
  ]) {
    const result = clean(input);
    assert.equal(result.rows.length, 0);
    assert.equal(result.audit.conflicts, 2);
  }
});
test("invalid dates and counts are rejected, unknown measures preserve traffic", () => {
  const { rows, audit } = clean([
    sample,
    null,
    { ...sample, date: "2026-02-30" },
    { ...sample, errors: 11 },
    { ...sample, requests: "10" },
  ]);
  assert.equal(audit.invalid, 4);
  assert.deepEqual(rows, [
    { ...sample, service: "mail", region: "us", cost_usd: null },
  ]);
  assert.equal(summarize(rows).spend, null);
});
test("filters intersect with inclusive boundaries and rates use traffic weights", () => {
  const rows = clean([
    sample,
    { ...sample, date: "2026-10-02", requests: 90, errors: 0, cost_usd: 0 },
  ]).rows;
  assert.equal(
    selectRows(rows, {
      search: " US ",
      service: "mail",
      from: "2026-10-02",
      to: "2026-10-02",
    }).length,
    1,
  );
  assert.equal(selectRows(rows, { service: "other" }).length, 0);
  const m = summarize(rows);
  assert.equal(m.rate, 0.01);
  assert.equal(m.spend, 0);
  assert.equal(m.priced, 1);
  assert.equal(summarize([{ ...rows[0], requests: 0, errors: 0 }]).rate, null);
});
test("assessment snapshot reconciles with the audited baseline", () => {
  const data = clean(
    JSON.parse(
      readFileSync(new URL("../server/data/service-usage.json", import.meta.url)),
    ),
  );
  assert.deepEqual(data.audit, {
    input: 241,
    duplicates: 1,
    conflicts: 2,
    invalid: 0,
    missingLatency: 2,
    missingCost: 1,
  });
  assert.equal(data.rows.length, 238);
  const m = summarize(data.rows);
  assert.equal(m.requests, 44133921);
  assert.equal(m.errors, 167073);
  assert.equal(m.spend, 16616.27);
  assert.equal(m.ranked[0].name, "search");
  assert.equal(m.ranked[0].errors, 79002);
});
