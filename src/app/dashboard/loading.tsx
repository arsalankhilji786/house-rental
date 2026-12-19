export default function DashboardLoading() {
  return (
    <div className="narrow" style={{ display: "flex", justifyContent: "center", padding: "4rem 1rem" }}>
      <div className="loading-spinner" aria-label="Loading dashboard">
        <img src="/basjao-social-icon.jpg" alt="" width={44} height={44} />
      </div>
    </div>
  );
}
