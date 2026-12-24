import { ImageResponse } from "next/og";

export const alt = "Start up houses — fix-and-flip calculator, rehab costs, lenders";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f4efe6",
          color: "#1c1915",
          padding: "64px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#1f4d3a",
            fontWeight: 700,
          }}
        >
          Start up houses
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 700 }}>
            Fix-and-flip math, sourced.
          </div>
          <div style={{ fontSize: 28, color: "#5f584e" }}>
            Calculator · Rehab costs · Hard money lenders · Real flips
          </div>
        </div>
      </div>
    ),
    size,
  );
}
