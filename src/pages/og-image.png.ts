/**
 * Membuat gambar pratinjau tautan (og-image, 1200×630) saat build,
 * dari name, headline, dan tagline di content/profile.yaml.
 * Tidak perlu diedit: ubah profile.yaml, gambar ikut berubah.
 */
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { APIRoute } from 'astro';
import { profile } from '../lib/content';
import { plain, withBase } from '../lib/format';

const font = (weight: 400 | 500 | 700) => ({
  name: 'Inter',
  weight,
  style: 'normal' as const,
  data: fs.readFileSync(path.join(process.cwd(), 'src/assets/fonts', `Inter-${weight}.ttf`)),
});

// Elemen sederhana tanpa JSX: h('div', style, ...children)
const h = (style: Record<string, unknown>, ...children: unknown[]) => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children },
});

export const GET: APIRoute = async ({ site }) => {
  const initials = profile.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const siteUrl = new URL(withBase('/'), site).href.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const svg = await satori(
    h(
      {
        width: '100%', height: '100%', flexDirection: 'column', gap: 64,
        padding: '64px 96px', color: '#e2e8f0', fontFamily: 'Inter',
        backgroundColor: '#0f172a',
        backgroundImage: 'radial-gradient(circle at 85% 15%, rgba(29, 78, 216, 0.32), rgba(15, 23, 42, 0) 55%)',
      },
      h(
        { width: 72, height: 72, borderRadius: 16, border: '3px solid rgba(103, 232, 249, 0.35)',
          alignItems: 'center', justifyContent: 'center', color: '#67e8f9', fontSize: 30, fontWeight: 700 },
        initials,
      ),
      h(
        { flexDirection: 'column' },
        h({ fontSize: 76, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.05 }, profile.name),
        h({ marginTop: 16, fontSize: 36, fontWeight: 500 }, profile.headline),
        h({ marginTop: 12, fontSize: 26, color: '#94a3b8', lineHeight: 1.4, maxWidth: 1000 }, plain(profile.tagline)),
      ),
      h(
        { position: 'absolute', left: 96, bottom: 64, flexDirection: 'column' },
        h({ width: 96, height: 3, backgroundColor: '#67e8f9', marginBottom: 16 }),
        h({ fontSize: 24, fontWeight: 500, color: '#67e8f9' }, siteUrl),
      ),
    ) as never,
    { width: 1200, height: 630, fonts: [font(400), font(500), font(700)] },
  );

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
