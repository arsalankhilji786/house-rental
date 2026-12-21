export default function DashboardLoading() {
  return (
    <div className="narrow" style={{ display: "flex", justifyContent: "center", padding: "4rem 1rem" }}>
      <div className="loading-spinner" aria-label="Loading dashboard">
        <img src="/_next/image?url=%2Fbasjao-social-icon.jpg&w=96&q=75" alt="" width={44} height={44} />
      </div>
    </div>
  );
}
