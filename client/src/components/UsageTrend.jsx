import React from "react";
import { number, compact, dateLabel } from "../utils/format.js";

export default function UsageTrend({ days, from, to }) {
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
