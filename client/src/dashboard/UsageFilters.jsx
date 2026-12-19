import React from "react";

export default function UsageFilters({ services, start, end, filters, update, reset }) {
  return (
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
      <button type="button" onClick={reset}>
        Reset
      </button>
    </form>
  );
}
