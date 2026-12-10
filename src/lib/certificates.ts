import { certificates } from "./content";
import type { ImageMetadata } from "astro";

const files = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/img/certificate/*.{png,jpg,jpeg,webp}",
  { eager: true },
);

const byName = new Map(
  Object.entries(files).map(([path, mod]) => [
    path.split("/").pop()!,
    mod.default,
  ]),
);

export const certificateItems = certificates.map((c, i) => {
  const image = byName.get(c.image);
  if (!image)
    throw new Error(
      `Isian tidak valid di content/certificates.yaml (sertifikat ke-${i + 1}):\n` +
        `  - image: file "${c.image}" tidak ada di src/assets/img/certificate/`,
    );

  return { ...c, src: image };
});

export type CertificateItem = (typeof certificateItems)[number];
