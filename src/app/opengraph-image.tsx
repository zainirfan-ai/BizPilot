import { ImageResponse } from "next/og";

export const alt = "BizPilot: business management software for independent retail shops";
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
          position: "relative",
          overflow: "hidden",
          padding: "64px 76px",
          background: "linear-gradient(135deg, #faf5ec 0%, #fffdf8 100%)",
          color: "#3b2f2a",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -140,
            top: -190,
            width: 610,
            height: 610,
            borderRadius: 305,
            background: "#efe6d6",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#b5651d",
              color: "#fffdf8",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            B
          </div>
          <div style={{ fontSize: 30, fontWeight: 700 }}>BizPilot</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 3, color: "#8b4b16" }}>
            BUILT FOR INDEPENDENT RETAIL
          </div>
          <div
            style={{
              maxWidth: 900,
              fontSize: 66,
              lineHeight: 1.08,
              fontWeight: 700,
              letterSpacing: -2,
            }}
          >
            Run your shop smarter with an AI business assistant.
          </div>
          <div style={{ fontSize: 25, color: "#6e5b52" }}>
            Products | Customers | Orders | Sales insights
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#b5651d" }} />
          <div style={{ fontSize: 19, color: "#6e5b52" }}>
            A clear view of your business, every day.
          </div>
        </div>
      </div>
    ),
    size
  );
}
