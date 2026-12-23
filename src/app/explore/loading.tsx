export default function ExploreLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Find your next place</span>
        <h1>Explore properties</h1>
        <p>Search rentals across Pakistan and refine by location, budget, property type, and amenities.</p>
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
