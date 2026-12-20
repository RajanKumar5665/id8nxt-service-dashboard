import React from "react";
import DashboardPage from "./pages/DashboardPage.jsx";
import { useUsage } from "./hooks/useUsage.js";

export default function App() {
  const { data, error } = useUsage();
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
  return <DashboardPage data={data} />;
}
