import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { selectRows, summarize } from "./metrics.js";
import "./style.css";

const number = (n) => n.toLocaleString("en-US");
const compact = (n) =>
  Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(n);
const pct = (n) => (n === null ? "—" : (n * 100).toFixed(2) + "%");
const dateLabel = (day) =>
  new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const usd = (n) =>
  n === null
    ? "—"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD" });
function Trend({ days, from, to }) {
  const observed = new Map(days);
  const calendar = [];
  for (
    let day = new Date(from + "T00:00:00Z");
    day <= new Date(to + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const key = day.toISOString().slice(0, 10);
    calendar.push([key, observed.get(key)]);
  }
  const peak = Math.max(1, ...days.map((d) => d[1]));
  return (
    <section className="panel trend">
      <div className="panelhead">
        <h2>Usage trend</h2>
        <span>
          <i /> Daily requests
        </span>
      </div>
      <div className="plot">
        <div className="scale">
          {[peak, peak / 2, 0].map((n, i) => (
            <span key={i}>{compact(n)}</span>
          ))}
        </div>
        <div className="bars">
          {calendar.map(([day, value]) => (
            <div
              className="slot"
              key={day}
              title={
                dateLabel(day) +
                " · " +
                (value === undefined
                  ? "No observation"
                  : number(value) + " requests")
              }
            >
              <div
                style={{
                  height:
                    value === undefined
                      ? "0"
                      : Math.max(1, (value / peak) * 100) + "%",
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="axis">
        <span>{dateLabel(from)}</span>
        {from !== to && <span>{dateLabel(to)}</span>}
      </div>
      <details>
        <summary>Daily values</summary>
        <ul>
          {calendar.map(([d, v]) => (
            <li key={d}>
              {dateLabel(d)} ·{" "}
              {v === undefined ? "No observation" : number(v) + " requests"}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
function Dashboard({ data }) {
  const { rows, audit } = data;
  const start = rows[0]?.date,
    end = rows.at(-1)?.date;
  const defaults = { service: "", search: "", from: start, to: end };
  const [filters, setFilters] = useState(defaults);
  const update = (k, v) => setFilters((prev) => ({ ...prev, [k]: v }));
  const result = selectRows(rows, filters);
  const m = summarize(result),
    top = m.ranked[0];
  const services = [...new Set(rows.map((r) => r.service))].sort();
  const viewStart = filters.from && filters.from > start ? filters.from : start;
  const viewEnd = filters.to && filters.to < end ? filters.to : end;
  return (
    <>
      <header>
        <div className="wrap brand">
          <b aria-hidden="true">≋</b> Relay <span>Operations console</span>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <p className="eyebrow">SERVICE OPERATIONS</p>
            <h1>Usage overview</h1>
          </div>
          {start && (
            <p className="period">
              {dateLabel(start)} – {dateLabel(end)} {end.slice(0, 4)}{" "}
              <small>Dataset window</small>
            </p>
          )}
        </div>
        <form className="filters" onSubmit={(e) => e.preventDefault()}>
          <label>
            Service
            <select
              aria-label="Service"
              value={filters.service}
              onChange={(e) => update("service", e.target.value)}
            >
              <option value="">All services</option>
              {services.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {["from", "to"].map((k) => (
            <label key={k}>
              {k === "from" ? "From" : "Through"}
              <input
                type="date"
                min={start}
                max={end}
                value={filters[k] ?? ""}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          <label>
            Search
            <input
              placeholder="Service or region"
              type="search"
              value={filters.search}
              onChange={(e) => update("search", e.target.value)}
            />
          </label>
          <button type="button" onClick={() => setFilters(defaults)}>
            Reset
          </button>
        </form>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [
              "Total requests",
              compact(m.requests),
              number(m.requests) + " observed requests",
            ],
            ["Error rate", pct(m.rate), number(m.errors) + " failed requests"],
            [
              "Known spend",
              usd(m.spend),
              m.priced + " of " + result.length + " records priced",
            ],
          ].map(([name, value, note]) => (
            <article className="card" key={name}>
              <h2>{name}</h2>
              <strong>{value}</strong>
              <p>{note}</p>
            </article>
          ))}
        </div>
        {result.length ? (
          <>
            <div className="analysis">
              <Trend days={m.days} from={viewStart} to={viewEnd} />
              <aside>
                <p className="eyebrow">RELIABILITY INSIGHT</p>
                <h2>{top.rate === null ? "No traffic observed" : top.name}</h2>
                <strong>{pct(top.rate)}</strong>
                <p>
                  {top.rate === null
                    ? "An error rate needs at least one request."
                    : m.ranked.length > 1
                      ? "Highest observed error rate among selected services."
                      : "Observed error rate for this service."}
                </p>
                <div>
                  {number(top.errors)} errors / {number(top.requests)} requests
                </div>
              </aside>
            </div>
            <section className="panel">
              <div className="panelhead">
                <h2>Service breakdown</h2>
                <span>{m.ranked.length} services</span>
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Service",
                        "Requests",
                        "Errors",
                        "Error rate",
                        "Peak daily p95",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.ranked.map((s) => (
                      <tr key={s.name}>
                        <th scope="row">{s.name}</th>
                        <td>{number(s.requests)}</td>
                        <td>{number(s.errors)}</td>
                        <td>{pct(s.rate)}</td>
                        <td>
                          {s.peak === null ? "—" : number(s.peak) + " ms"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <section className="panel empty">
            <h2>
              {filters.from && filters.to && filters.from > filters.to
                ? "Start date is after the end date"
                : "No matching observations"}
            </h2>
            <p>Adjust the date range, service or search.</p>
          </section>
        )}
        <footer>
          <details>
            <summary>Dataset quality · {rows.length} usable records</summary>
            <p>
              Full dataset: {audit.input} source rows, {audit.duplicates}{" "}
              duplicate removed, {audit.conflicts} conflicting rows excluded and{" "}
              {audit.invalid} invalid rows excluded. {audit.missingLatency}{" "}
              missing latency readings and {audit.missingCost} unknown cost
              retained as null.
            </p>
          </details>
        </footer>
      </main>
    </>
  );
}
function App() {
  const [data, setData] = useState(null),
    [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/usage")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setData)
      .catch(() => setError(true));
  }, []);
  if (!data)
    return (
      <main className="wrap empty" role="status">
        {error ? (
          <>
            <h1>Usage data unavailable</h1>
            <button onClick={() => location.reload()}>Retry</button>
          </>
        ) : (
          "Loading service usage…"
        )}
      </main>
    );
  return <Dashboard data={data} />;
}
createRoot(document.getElementById("root")).render(<App />);
