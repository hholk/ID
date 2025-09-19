import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "radial-gradient(circle at 20% 20%, rgba(255,106,213,0.35), transparent 60%), linear-gradient(135deg, #060019, #130338)",
          color: "#f6f3ff",
          fontFamily: "'Geist Sans', 'Inter', sans-serif",
        }}
      >
        <span
          style={{
            textTransform: "uppercase",
            letterSpacing: "0.4em",
            fontSize: 24,
            color: "#15e0ff",
          }}
        >
          Henriks Neon Night
        </span>
        <h1
          style={{
            fontSize: 88,
            margin: "24px 0 16px",
            lineHeight: 1.05,
            maxWidth: "780px",
          }}
        >
          Bist du bei der Party des Jahres dabei?
        </h1>
        <p
          style={{
            fontSize: 32,
            margin: 0,
            maxWidth: "720px",
            color: "rgba(246, 243, 255, 0.78)",
          }}
        >
          Sag mit zwei Klicks zu oder ab & sichere dir deinen Platz auf der Gästeliste.
        </p>
      </div>
    ),
    size,
  );
}
