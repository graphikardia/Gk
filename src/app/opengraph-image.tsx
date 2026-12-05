import { ImageResponse } from "next/og";

export const alt = "Geetha Gokula P (GK) — Creative Lead & Digital Storyteller, Bengaluru";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  const b = { position: "absolute" as const, width: 60, height: 60, borderColor: "#14110d" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#f2ece1", color: "#14110d", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, position: "relative" }}>
        <div style={{ ...b, left: 40, top: 40, borderLeft: "6px solid", borderTop: "6px solid" }} />
        <div style={{ ...b, right: 40, top: 40, borderRight: "6px solid", borderTop: "6px solid" }} />
        <div style={{ ...b, left: 40, bottom: 40, borderLeft: "6px solid", borderBottom: "6px solid" }} />
        <div style={{ ...b, right: 40, bottom: 40, borderRight: "6px solid", borderBottom: "6px solid" }} />
        <div style={{ fontSize: 26, letterSpacing: 4, color: "#7d7365", display: "flex" }}>THE DIRECTOR&apos;S CUT · BENGALURU</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 140, fontWeight: 800, lineHeight: 0.86, letterSpacing: -7 }}>
          <span>Geetha</span><span>Gokula P.</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 32 }}>
          <div style={{ width: 0, height: 0, borderTop: "16px solid transparent", borderBottom: "16px solid transparent", borderLeft: "26px solid #ff8a00" }} />
          Creative Lead &amp; Digital Storyteller
        </div>
      </div>
    ),
    size
  );
}
