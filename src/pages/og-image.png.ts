import { profile } from "../lib/content";
import { plain, withBase } from "../lib/format";
import { Resvg } from "@resvg/resvg-js";
import type { APIRoute } from "astro";
import fs from "node:fs";
import path from "node:path";
import satori from "satori";

const font = (weight: 400 | 500) => ({
  name: "Inter",
  weight,
  style: "normal" as const,
  data: fs.readFileSync(
    path.join(process.cwd(), "src/assets/fonts", `Inter-${weight}.ttf`),
  ),
});

const serif = {
  name: "Instrument Serif",
  weight: 400 as const,
  style: "normal" as const,
  data: fs.readFileSync(
    path.join(process.cwd(), "src/assets/fonts", "InstrumentSerif-Regular.ttf"),
  ),
};

const h = (style: Record<string, unknown>, ...children: unknown[]) => ({
  type: "div",
  props: {
    style: { display: "flex", ...style },
    children: children.length === 1 ? children[0] : children,
  },
});

export const GET: APIRoute = async ({ site }) => {
  const siteUrl = new URL(withBase("/"), site).href
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  const svg = await satori(
    h(
      {
        width: 1200,
        height: 630,
        flexDirection: "column",
        padding: "96px",
        color: "#ECE9E2",
        fontFamily: "Inter",
        backgroundColor: "#0F1314",
      },
      h(
        { flexDirection: "column" },
        h(
          {
            fontFamily: "Instrument Serif",
            fontSize: 104,
            fontWeight: 400,
            letterSpacing: "-0.01em",
            lineHeight: 1,
          },
          profile.name,
        ),
        h({ marginTop: 24, fontSize: 34, fontWeight: 500 }, profile.headline),
        h(
          {
            marginTop: 16,
            fontSize: 26,
            color: "#B4BAB7",
            lineHeight: 1.5,
            maxWidth: 900,
          },
          plain(profile.tagline),
        ),
      ),
      h(
        {
          position: "absolute",
          left: 96,
          right: 96,
          bottom: 72,
          alignItems: "center",
          gap: 16,
          paddingTop: 24,
          borderTop: "1px solid #252C2D",
        },
        h({
          width: 10,
          height: 10,
          borderRadius: 999,
          backgroundColor: "#8EC3B5",
        }),
        h({ fontSize: 22, fontWeight: 500, color: "#949D9A" }, siteUrl),
      ),
    ) as never,
    { width: 1200, height: 630, fonts: [font(400), font(500), serif] },
  );

  const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } })
    .render()
    .asPng();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
