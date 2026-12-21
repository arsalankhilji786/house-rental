export default function CategoryLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Loading</span>
        <h1>Loading properties…</h1>
        <p>Fetching rental listings for this category.</p>
      </header>
      <div className="narrow" style={{ display: "flex", justifyContent: "center", padding: "3rem 1rem" }}>
        <div className="loading-spinner" aria-label="Loading properties">
          <img src="/_next/image?url=%2Fbasjao-social-icon.jpg&w=96&q=75" alt="" width={44} height={44} />
        </div>
      </div>
    </section>
  );
}
