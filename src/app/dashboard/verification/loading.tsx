export default function VerificationLoading() {
  return (
    <div className="page">
      <div className="skeleton-block" style={{ height: "2rem", width: "10rem", marginBottom: "0.5rem" }} />

      {/* Verification tracker card */}
      <div className="card" style={{ padding: "1.25rem" }}>
        <div className="skeleton-block" style={{ height: "2.5rem", marginBottom: "1rem", borderRadius: "999px" }} />
        <div className="skeleton-block" style={{ height: "1rem", width: "80%", marginBottom: "1.5rem" }} />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <div>
              <div className="skeleton-block" style={{ height: "0.9rem", width: "9rem", marginBottom: "0.4rem" }} />
              <div className="skeleton-block" style={{ height: "0.75rem", width: "14rem" }} />
            </div>
            <div className="skeleton-block" style={{ height: "1.5rem", width: "5rem", borderRadius: "999px" }} />
          </div>
        ))}
      </div>

      {/* Upload form card */}
      <div className="card stack" style={{ padding: "1.25rem" }}>
        <div className="skeleton-block" style={{ height: "1.1rem", width: "8rem", marginBottom: "0.5rem" }} />
        <div className="skeleton-block" style={{ height: "2.5rem" }} />
        <div className="skeleton-block" style={{ height: "6rem", borderRadius: "var(--radius)" }} />
        <div className="skeleton-block" style={{ height: "2.5rem", width: "8rem" }} />
      </div>
    </div>
  );
}
