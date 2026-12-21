export default function ServicesLoading() {
  return (
    <section className="explore-page">
      <header className="explore-heading">
        <span className="eyebrow">Home services</span>
        <h1>Home Services Marketplace</h1>
        <p>
          Find trusted service providers for your home.
        </p>
      </header>
      <div
        className="narrow"
        style={{
          display: "flex",
          justifyContent: "center",
          padding: "3rem 1rem",
        }}
      >
        <div className="loading-spinner" aria-label="Loading services">
          <img src="/_next/image?url=%2Fbasjao-social-icon.jpg&w=96&q=75" alt="" width={44} height={44} />
        </div>
      </div>
    </section>
  );
}
