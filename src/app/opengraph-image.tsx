import { ImageResponse } from "next/og";

export const alt = "House Rentals: find a home with confidence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        width: "100%", height: "100%", padding: 72, position: "relative",
        background: "linear-gradient(125deg, #123238, #15565a 65%, #167267)", color: "#fff",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{
            width: 24, height: 24, borderRadius: 999, background: "#0e7c72",
            boxShadow: "0 0 0 10px rgba(14,124,114,.25)",
          }} />
          <span style={{ fontSize: 32, fontWeight: 700 }}>House Rentals</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 800 }}>
          <span style={{ color: "#f0b857", fontSize: 22, fontWeight: 700, letterSpacing: 4 }}>
            A SAFER WAY TO RENT
          </span>
          <span style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>
            Find a home with confidence.
          </span>
          <span style={{ color: "#d8e9e6", fontSize: 28 }}>
            Clear rental costs · Reviewed listers · Location checks
          </span>
        </div>
        <div style={{
          position: "absolute", right: 72, bottom: 76, width: 130, height: 130,
          border: "1px solid rgba(255,255,255,.2)", borderRadius: 999,
          boxShadow: "0 0 0 24px rgba(255,255,255,.04), 0 0 0 48px rgba(255,255,255,.025)",
        }} />
      </div>
    ),
    size,
  );
}
