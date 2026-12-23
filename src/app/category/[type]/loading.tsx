export default function CategoryLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <div className="skeleton-block" style={{ width: "8rem", height: "1rem", marginBottom: "0.9rem", borderRadius: "4px" }} />
        <div className="skeleton-block" style={{ width: "14rem", height: "2rem", marginBottom: "0.5rem" }} />
        <div className="skeleton-block" style={{ width: "22rem", maxWidth: "100%", height: "1rem" }} />
      </header>
      <div className="search-layout search-layout-skeleton">
        <aside className="explore-filter-skeleton">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-block" style={{ height: i === 0 ? "2.5rem" : "5rem", marginBottom: "0.75rem" }} />
          ))}
        </aside>
        <div className="listing-skeleton-grid">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="skeleton-block listing-skeleton-card" />
          ))}
        </div>
      </div>
    </section>
  );
}
