const label = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const measure = (value) =>
  Number.isFinite(value) && value >= 0 ? value : null;
const count = (value) => Number.isSafeInteger(value) && value >= 0;
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const day = new Date(value + "T00:00:00Z");
  return Number.isFinite(+day) && day.toISOString().startsWith(value);
}

export function clean(input) {
  const audit = {
    input: input.length,
    duplicates: 0,
    conflicts: 0,
    invalid: 0,
    missingLatency: 0,
    missingCost: 0,
  };
  const groups = new Map();
  for (const item of input) {
    const { date, requests, errors } = item ?? {};
    const service = label(item?.service);
    const region = label(item?.region);
    if (
      !service ||
      !region ||
      !validDate(date) ||
      !count(requests) ||
      !count(errors) ||
      errors > requests
    ) {
      audit.invalid++;
      continue;
    }
    const row = {
      date,
      service,
      region,
      requests,
      errors,
      p95_ms: measure(item.p95_ms),
      cost_usd: measure(item.cost_usd),
    };
    const key = JSON.stringify([date, service, region]);
    if (!groups.has(key)) groups.set(key, new Map());
    const group = groups.get(key);
    const signature = JSON.stringify(row);
    if (group.has(signature)) audit.duplicates++;
    else group.set(signature, row);
  }
  const rows = [];
  for (const group of groups.values()) {
    if (group.size > 1) {
      audit.conflicts += group.size;
      continue;
    }
    const [row] = group.values();
    if (row.p95_ms === null) audit.missingLatency++;
    if (row.cost_usd === null) audit.missingCost++;
    rows.push(row);
  }
  rows.sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.service.localeCompare(b.service),
  );
  return { rows, audit };
}
