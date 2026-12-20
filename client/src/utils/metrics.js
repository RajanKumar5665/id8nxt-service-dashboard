export function selectRows(
  rows,
  { service = "", search = "", from = "", to = "" },
) {
  const term = search.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!service || r.service === service) &&
      (!from || r.date >= from) &&
      (!to || r.date <= to) &&
      (r.service.includes(term) || r.region.includes(term)),
  );
}

export function summarize(rows) {
  const days = new Map(),
    services = new Map();
  let requests = 0,
    errors = 0,
    cents = 0,
    priced = 0;
  for (const r of rows) {
    requests += r.requests;
    errors += r.errors;
    if (r.cost_usd !== null) {
      cents += Math.round(r.cost_usd * 100);
      priced++;
    }
    days.set(r.date, (days.get(r.date) ?? 0) + r.requests);
    const service = services.get(r.service) ?? {
      name: r.service,
      requests: 0,
      errors: 0,
      peak: null,
    };
    service.requests += r.requests;
    service.errors += r.errors;
    if (r.p95_ms !== null) service.peak = Math.max(service.peak ?? 0, r.p95_ms);
    services.set(r.service, service);
  }
  const ranked = [...services.values()]
    .map((s) => ({ ...s, rate: s.requests ? s.errors / s.requests : null }))
    .sort(
      (a, b) => (b.rate ?? -1) - (a.rate ?? -1) || a.name.localeCompare(b.name),
    );
  return {
    requests,
    errors,
    rate: requests ? errors / requests : null,
    spend: priced ? cents / 100 : null,
    priced,
    ranked,
    days: [...days].sort(([a], [b]) => a.localeCompare(b)),
  };
}
