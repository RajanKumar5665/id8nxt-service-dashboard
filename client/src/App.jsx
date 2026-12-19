import React, { useEffect, useState } from "react";
import Dashboard from "./dashboard/Dashboard.jsx";

export default function App() {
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
