"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en-PK">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 420, padding: "2rem" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Something went wrong</h1>
          <p style={{ color: "#666", marginBottom: "1.5rem" }}>
            We hit an unexpected error. Please try again.
          </p>
          <button
            onClick={reset}
            style={{ padding: "0.6rem 1.5rem", borderRadius: 8, border: "none", background: "#16a34a", color: "#fff", fontSize: "1rem", cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
