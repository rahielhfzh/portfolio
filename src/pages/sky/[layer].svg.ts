/** File SVG statis untuk setiap lapisan bintang (lihat src/lib/skyLayers.ts). */
import type { APIRoute, GetStaticPaths } from "astro";
import { SKY_LAYERS } from "../../lib/skyLayers";

export const getStaticPaths: GetStaticPaths = () =>
  Object.keys(SKY_LAYERS).map((layer) => ({ params: { layer } }));

export const GET: APIRoute = ({ params }) => {
  const make = SKY_LAYERS[params.layer as string];
  if (!make) return new Response("Not found", { status: 404 });
  return new Response(make(), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" },
  });
};
