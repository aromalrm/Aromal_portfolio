import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { PERSONAL_INFO } from "@/lib/data";

// Shared renderer for app/opengraph-image.tsx and app/twitter-image.tsx.

export const ogSize = { width: 1200, height: 630 };
export const ogAlt = `${PERSONAL_INFO.name} — ${PERSONAL_INFO.title}`;

export async function renderOgImage() {
  const photo = await readFile(
    path.join(process.cwd(), "public/images/profile.jpg"),
  );
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "#0a0a0a",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoSrc}
          width={260}
          height={260}
          alt=""
          style={{
            borderRadius: 9999,
            objectFit: "cover",
            border: "4px solid #262626",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>
            {PERSONAL_INFO.name}
          </div>
          <div style={{ fontSize: 38, color: "#a3a3a3", marginTop: 12 }}>
            {`${PERSONAL_INFO.title} · ${PERSONAL_INFO.location}`}
          </div>
          <div
            style={{
              display: "flex",
              gap: 14,
              marginTop: 40,
              fontSize: 26,
              color: "#d4d4d4",
            }}
          >
            {["AI workflows", "Data pipelines", "GTM automation"].map((tag) => (
              <div
                key={tag}
                style={{
                  display: "flex",
                  alignItems: "center",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  padding: "10px 22px",
                  border: "2px solid #262626",
                  borderRadius: 9999,
                }}
              >
                {tag}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    ogSize,
  );
}
