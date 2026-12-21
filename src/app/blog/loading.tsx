export default function BlogLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Basjao Blog</span>
        <h1>Rental Guides &amp; Tips</h1>
        <p>Practical advice for tenants, landlords, and anyone looking for a rental in Pakistan.</p>
      </header>
      <div
        className="narrow"
        style={{
          display: "flex",
          justifyContent: "center",
          padding: "3rem 1rem",
        }}
      >
        <div className="loading-spinner" aria-label="Loading articles">
          <img src="/_next/image?url=%2Fbasjao-social-icon.jpg&w=96&q=75" alt="" width={44} height={44} />
        </div>
      </div>
    </section>
  );
}
