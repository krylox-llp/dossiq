import { ImageResponse } from "next/og";

/** The social preview for every public page: brand mark, headline and the three steps. */
export const alt = "Dossiq: draft, review and compile CTD dossiers with AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STEPS = ["Draft", "Review", "Compile"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(180deg, #f5f8fc 0%, #ffffff 100%)",
          color: "#192637",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="56" height="56" viewBox="0 0 24 24">
            <path fill="#006af5" d="M7 2h7.6c.5 0 1 .2 1.4.6l3.4 3.4c.4.4.6.9.6 1.4V20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
            <path fill="#fff" d="M11 10.5h2v2.5h2.5v2H13v2.5h-2V15H8.5v-2H11z" />
          </svg>
          <span style={{ fontSize: 44, fontWeight: 700 }}>Dossiq</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>Draft, review and compile</span>
          <span style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>CTD dossiers with AI.</span>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {STEPS.map((step, index) => (
            <div
              key={step}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 26px",
                borderRadius: 14,
                border: "2px solid #dbe3ee",
                background: "#ffffff",
                fontSize: 32,
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  background: "#e8f1fe",
                  color: "#005fdb",
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                {index + 1}
              </span>
              {step}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
