export default function ExploreLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Find your next place</span>
        <h1>Explore properties</h1>
        <p>Search rentals across Pakistan and refine by location, budget, property type, and amenities.</p>
      </header>
      <div className="narrow" style={{ display: "flex", justifyContent: "center", padding: "3rem 1rem" }}>
        <div className="loading-spinner" aria-label="Loading properties">
          <img src="/_next/image?url=%2Fbasjao-social-icon.jpg&w=96&q=75" alt="" width={44} height={44} />
        </div>
      </div>
    </section>
  );
}
