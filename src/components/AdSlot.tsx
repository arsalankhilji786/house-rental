const ADS: Record<string, { src: string; alt: string; href: string }[]> = {
  leaderboard: [
    { src: "/ads/moving-services.svg", alt: "SafeMove Packers & Movers", href: "/services" },
    { src: "/ads/furniture-store.svg", alt: "HomeStyle Furniture", href: "/services" },
    { src: "/ads/home-insurance.svg", alt: "SecureHome Insurance", href: "/services" },
  ],
  sidebar: [
    { src: "/ads/interior-designer.svg", alt: "DesignPro Interior Services", href: "/services" },
    { src: "/ads/pest-control.svg", alt: "CleanHome Pest Control", href: "/services" },
    { src: "/ads/home-loans.svg", alt: "EasyFinance Home Loans", href: "/services" },
  ],
  infeed: [
    { src: "/ads/paint-services.svg", alt: "ColorMaster Paint Services", href: "/services" },
    { src: "/ads/security-systems.svg", alt: "GuardTech Security Systems", href: "/services" },
  ],
};

function pickAd(position: string, index = 0) {
  const pool = ADS[position] ?? ADS.infeed;
  return pool[index % pool.length];
}

export function AdSlot({ position, index = 0 }: { position: "leaderboard" | "sidebar" | "infeed"; index?: number }) {
  const ad = pickAd(position, index);
  return (
    <div className={`ad-slot ad-${position}`} role="complementary" aria-label="Advertisement">
      <span className="ad-slot-label">Ad</span>
      <a href={ad.href} aria-label={ad.alt}>
        <img src={ad.src} alt={ad.alt} loading="lazy" />
      </a>
    </div>
  );
}
