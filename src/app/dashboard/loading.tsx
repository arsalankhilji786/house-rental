export default function DashboardLoading() {
  return (
    <div className="dashboard-shell">
      <div className="dashboard-loading-skeleton">
        <div className="dashboard-loading-banner" />
        <div className="dashboard-loading-stats">
          <div className="dashboard-loading-card" />
          <div className="dashboard-loading-card" />
          <div className="dashboard-loading-card" />
        </div>
        <div className="dashboard-loading-actions">
          <div className="dashboard-loading-card dashboard-loading-card-wide" />
          <div className="dashboard-loading-card dashboard-loading-card-wide" />
          <div className="dashboard-loading-card dashboard-loading-card-wide" />
          <div className="dashboard-loading-card dashboard-loading-card-wide" />
        </div>
      </div>
    </div>
  );
}
