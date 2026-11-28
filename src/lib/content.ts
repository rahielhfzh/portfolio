/**
 * Memuat dan memeriksa semua file di folder content/.
 *
 * Jika ada isian yang salah (field wajib kosong, URL tidak valid, salah ketik nama field),
 * `npm run dev` dan `npm run build` berhenti dengan pesan yang menyebut file dan field-nya.
 * Isi konten tidak perlu diubah di sini.
 */
import { z } from 'zod';
import profileRaw from '../../content/profile.yaml';
import experienceRaw from '../../content/experience.yaml';
import projectsRaw from '../../content/projects.yaml';
import skillsRaw from '../../content/skills.yaml';
import educationRaw from '../../content/education.yaml';

const text = z.string().trim().min(1);
const url = z.url('harus berupa URL lengkap, diawali https://');
const list = <T extends z.ZodTypeAny>(item: T) => z.array(item).nullish().transform((v) => v ?? []);

const profileSchema = z.strictObject({
  name: text,
  headline: text,
  tagline: text,
  location: text,
  email: z.email(),
  links: z.strictObject({ github: url.optional(), linkedin: url.optional() }),
  about: z.array(text).min(1),
  contact: text,
});

const experienceSchema = z.array(
  z.strictObject({
    role: text,
    company: text,
    period: text,
    description: text.optional(),
    highlights: list(text),
    tags: list(text),
  }),
);

const projectSchema = z
  .strictObject({
    title: text,
    year: z.coerce.number().int(),
    madeAt: text,
    featured: z.boolean().default(false),
    description: text.optional(),
    tags: list(text),
    links: z
      .strictObject({ live: url.optional(), store: url.optional(), repo: url.optional() })
      .nullish()
      .transform((v) => v ?? {}),
  })
  .refine((p) => !p.featured || p.description, {
    message: 'project dengan featured: true wajib punya description',
    path: ['description'],
  });

const skillsSchema = z.array(
  z.strictObject({
    group: text,
    items: z.array(z.coerce.string()).min(1),
    style: z.enum(['muted']).optional(),
  }),
);

const educationItem = z.strictObject({
  title: text,
  organization: text,
  period: z.coerce.string().pipe(text),
  description: text.optional(),
  certificate: url.optional(),
  highlights: list(text),
  tags: list(text),
});

const educationSchema = z.strictObject({
  degrees: list(educationItem),
  training: list(educationItem),
  certifications: list(educationItem),
  leadership: list(educationItem),
});

function load<T extends z.ZodTypeAny>(file: string, schema: T, raw: unknown): z.infer<T> {
  const result = schema.safeParse(raw);
  if (result.success) return result.data;
  const issues = result.error.issues
    .map((i) => `  - ${i.path.join(' → ') || '(root)'}: ${i.message}`)
    .join('\n');
  throw new Error(`Isian tidak valid di content/${file}:\n${issues}`);
}

export const profile = load('profile.yaml', profileSchema, profileRaw);
export const experience = load('experience.yaml', experienceSchema, experienceRaw);
export const projects = z.array(z.unknown()).parse(projectsRaw).map((p, i) =>
  load(`projects.yaml (project ke-${i + 1})`, projectSchema, p),
);
export const skills = load('skills.yaml', skillsSchema, skillsRaw);
export const education = load('education.yaml', educationSchema, educationRaw);

/**
 * Pekerjaan saat ini = entri pertama di experience.yaml yang period-nya berisi "Present".
 * Dipakai untuk data mesin pencari, jadi jabatan cukup ditulis sekali di experience.yaml.
 */
export const currentJob = experience.find((job) => /present/i.test(job.period));

export type Project = (typeof projects)[number];
export type EducationItem = z.infer<typeof educationItem>;

/** Nama toko aplikasi berdasarkan alamat tautannya. */
export function storeLabel(href: string): string {
  if (href.includes('play.google.com')) return 'Google Play';
  if (href.includes('apps.apple.com')) return 'App Store';
  return 'Store';
}

/** Tautan utama sebuah project (prioritas: live → store → repo). */
export function primaryLink(p: Project): { href: string; label: string } | undefined {
  if (p.links.live) return { href: p.links.live, label: 'Live' };
  if (p.links.store) return { href: p.links.store, label: storeLabel(p.links.store) };
  if (p.links.repo) return { href: p.links.repo, label: 'Repository' };
  return undefined;
}
