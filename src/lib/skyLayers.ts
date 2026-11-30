/**
 * Definisi lapisan bintang (GSM v1.6) dan pembuat file SVG-nya.
 * Setiap lapisan dirender sekali saat build menjadi file statis /sky/<nama>.svg
 * (src/pages/sky/[layer].svg.ts) lalu dimuat sebagai <img>: tidak menambah DOM halaman,
 * didekode sekali oleh browser, dan ikut di-cache HTTP.
 */
import { makeLayer, SKY, type Star } from "./sky";

const far = makeLayer(20261130, { count: 350, r: [0.4, 0.6], o: [0.12, 0.25], band: 0.45 });
const mid = makeLayer(20261201, { count: 128, r: [0.6, 0.9], o: [0.2, 0.35] });
const near = makeLayer(20261202, { count: 22, r: [1.1, 1.5], o: [0.45, 0.6] });

// Sebagian bintang tengah + semua bintang dekat berkelip, dibagi ke tiga kelompok bergiliran
const midStatic = mid.filter((_, i) => i % 4 !== 0);
const midTwinkle = mid.filter((_, i) => i % 4 === 0);
const twinkle = (g: number) => ({
  mid: midTwinkle.filter((_, i) => i % 3 === g),
  near: near.filter((_, i) => i % 3 === g),
});

// Senter: lapisan bintang redup seukuran layar (tidak berputar)
const lantern = makeLayer(20261204, { count: 520, r: [0.4, 0.85], o: [0.35, 0.75] }, 1600, 1000);

// Langit kedatangan: lebih rapat ke bawah
const ARRIVAL = { w: 1600, h: 900 };
const arrival = makeLayer(20261203, { count: 70, r: [0.4, 0.9], o: [0.15, 0.35] }, ARRIVAL.w, ARRIVAL.h)
  .filter((s, i) => s.y > ARRIVAL.h / 3 || i % 3 === 0);

const STAR = "#ece9e2";
const dot = (s: Star) => `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" opacity="${s.o}"/>`;
const glow = (s: Star) =>
  `<circle cx="${s.x}" cy="${s.y}" r="${+(s.r * 3).toFixed(2)}" opacity="0.06"/>${dot(s)}`;

function svg(w: number, h: number, body: string, aspect = "xMidYMid meet"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${aspect}" fill="${STAR}">${body}</svg>`;
}

export const SKY_LAYERS: Record<string, () => string> = {
  stars: () => svg(SKY.w, SKY.h, far.map(dot).join("") + midStatic.map(dot).join("")),
  "twinkle-0": () => { const g = twinkle(0); return svg(SKY.w, SKY.h, g.mid.map(dot).join("") + g.near.map(glow).join("")); },
  "twinkle-1": () => { const g = twinkle(1); return svg(SKY.w, SKY.h, g.mid.map(dot).join("") + g.near.map(glow).join("")); },
  "twinkle-2": () => { const g = twinkle(2); return svg(SKY.w, SKY.h, g.mid.map(dot).join("") + g.near.map(glow).join("")); },
  lantern: () => svg(1600, 1000, lantern.map(dot).join(""), "xMidYMid slice"),
  arrival: () => svg(ARRIVAL.w, ARRIVAL.h, arrival.map(dot).join(""), "xMidYMax slice"),
};
