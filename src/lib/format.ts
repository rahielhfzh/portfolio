/**
 * Mengubah format sederhana di file content/ menjadi HTML yang aman:
 *   **teks** → tebal, *teks* → miring.
 * Karakter HTML lain di-escape, jadi isi content/ tidak bisa merusak halaman.
 */
export function inline(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

/** Teks polos tanpa penanda format, untuk metadata (judul, deskripsi). */
export function plain(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");
}

/** Path di dalam situs yang memperhitungkan base di astro.config.mjs. */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${base}/${path.replace(/^\//, "")}`;
}

/**
 * Kunci pencocokan teknologi: huruf kecil, hanya huruf/angka, tanpa akhiran jamak "s".
 * "React.js" dan "ReactJS" → "reactjs"; "REST API" dan "REST APIs" → "restapi".
 */
export function techKey(name: string): string {
  const k = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return k.length > 4 && k.endsWith("s") ? k.slice(0, -1) : k;
}

/** Id anchor yang stabil dari teks, mis. "Mobile Developer · Benemica" → "mobile-developer-benemica". */
export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
