import React, { useState } from "react";
import UsageFilters from "../components/UsageFilters.jsx";
import UsageTrend from "../components/UsageTrend.jsx";
import { selectRows, summarize } from "../utils/metrics.js";
import { number, compact, pct, dateLabel, usd } from "../utils/format.js";

export default function DashboardPage({ data }) {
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
        <UsageFilters services={services} start={start} end={end} filters={filters} update={update} reset={() => setFilters(defaults)} />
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
            <div className="my-[18px] grid gap-4 min-[761px]:grid-cols-[2.25fr_1fr]">
              <UsageTrend days={m.days} from={viewStart} to={viewEnd} />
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
              <div className="overflow-x-auto">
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
