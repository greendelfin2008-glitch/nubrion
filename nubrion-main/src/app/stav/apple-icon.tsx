import { ImageResponse } from "next/og";

// Home-screen icon when the page is added to an iPhone ("Přidat na plochu").
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #1b2330 0%, #10151c 100%)",
        }}
      >
        <div
          style={{
            width: 104,
            height: 104,
            borderRadius: 28,
            background: "#d9a441",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#10151c",
            fontSize: 72,
            fontWeight: 800,
          }}
        >
          N
        </div>
      </div>
    ),
    size,
  );
}
