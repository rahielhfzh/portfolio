// Build-time noise textures for the background sky (see src/scripts/sky/textures.js).
import { TEXTURES } from "../../scripts/sky/textures.js";
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";

type Name = keyof typeof TEXTURES;

export const getStaticPaths = (() =>
  Object.keys(TEXTURES).map((name) => ({
    params: { name },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const make = TEXTURES[params.name as Name];
  if (!make) return new Response(null, { status: 404 });

  const { w, h, channels, data } = make();

  const webp = await sharp(Buffer.from(data.buffer), {
    raw: { width: w, height: h, channels },
  })
    .webp({ quality: 90, alphaQuality: 90, effort: 6 })
    .toBuffer();
  return new Response(new Uint8Array(webp), {
    headers: { "Content-Type": "image/webp" },
  });
};
