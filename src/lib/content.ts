import certificatesRaw from "../../content/certificates.yaml";
import educationRaw from "../../content/education.yaml";
import experienceRaw from "../../content/experience.yaml";
import profileRaw from "../../content/profile.yaml";
import projectsRaw from "../../content/projects.yaml";
import skillsRaw from "../../content/skills.yaml";
import { z } from "zod";

const text = z.string().trim().min(1);

// Skills read in alphabetical order wherever they appear: the Skills
// section and the tags on every entry. Case and accents are ignored.
const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true })
  .compare;
const url = z.url("harus berupa URL lengkap, diawali https://");

const list = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(item)
    .nullish()
    .transform((v) => v ?? []);

const tags = list(text)
  .superRefine((names, ctx) => {
    names.forEach((name, i) => {
      if (!skillNames.includes(name))
        ctx.addIssue(`"${name}" tidak ada di content/skills.yaml`);
      else if (names.indexOf(name) !== i)
        ctx.addIssue(`"${name}" ditulis lebih dari sekali`);
    });
  })
  .transform((names) => names.toSorted(byName));

const profileSchema = z.strictObject({
  name: text,
  headline: text,
  tagline: text,
  location: text,
  email: z.email(),
  links: z.strictObject({ github: url.optional(), linkedin: url.optional() }),
  about: z.array(text).min(1),
  contact: text,
  figures: list(z.strictObject({ value: text, label: text })),
});

const experienceSchema = z.array(
  z.strictObject({
    role: text,
    company: text,
    period: text,
    description: text.optional(),
    highlights: list(text),
    tags,
  }),
);

const projectSchema = z
  .strictObject({
    title: text,
    year: z.coerce.number().int(),
    madeAt: text,
    featured: z.boolean().default(false),
    description: text.optional(),
    tags,
    links: z
      .strictObject({
        live: url.optional(),
        store: url.optional(),
        repo: url.optional(),
      })
      .nullish()
      .transform((v) => v ?? {}),
  })
  .refine((p) => !p.featured || p.description, {
    message: "project dengan featured: true wajib punya description",
    path: ["description"],
  });

const skillsSchema = z.array(
  z.strictObject({
    group: text,
    items: z
      .array(z.coerce.string())
      .min(1)
      .transform((items) => items.toSorted(byName)),
    style: z.enum(["muted"]).optional(),
  }),
);

const educationItem = z.strictObject({
  title: text,
  organization: text,
  period: z.coerce.string().pipe(text),
  description: text.optional(),
  certificate: url.optional(),
  highlights: list(text),
  tags,
});

const educationSchema = z.strictObject({
  degrees: list(educationItem),
  training: list(educationItem),
  certifications: list(educationItem),
  leadership: list(educationItem),
});

const certificatesSchema = z.array(
  z
    .strictObject({
      title: text,
      year: z.number().int(),
      image: text,
      url: url.optional(),
      issuer: text.optional(),
    })
    .refine((c) => c.url || c.issuer, {
      path: ["issuer"],
      message: "wajib diisi untuk sertifikat tanpa url",
    })
    .transform((c) => ({ ...c, issuer: c.issuer ?? "Dicoding Indonesia" })),
);

function load<T extends z.ZodTypeAny>(
  file: string,
  schema: T,
  raw: unknown,
): z.infer<T> {
  const result = schema.safeParse(raw);
  if (result.success) return result.data;

  const issues = result.error.issues
    .map((i) => `  - ${i.path.join(" → ") || "(root)"}: ${i.message}`)
    .join("\n");
  throw new Error(`Isian tidak valid di content/${file}:\n${issues}`);
}

// Loaded before the entries: their tags are checked against it.
export const skills = load("skills.yaml", skillsSchema, skillsRaw);
const skillNames = skills.flatMap((g) => g.items);

export const profile = load("profile.yaml", profileSchema, profileRaw);

export const experience = load(
  "experience.yaml",
  experienceSchema,
  experienceRaw,
);

export const projects = z
  .array(z.unknown())
  .parse(projectsRaw)
  .map((p, i) => load(`projects.yaml (project ke-${i + 1})`, projectSchema, p));

export const education = load("education.yaml", educationSchema, educationRaw);

export const certificates = load(
  "certificates.yaml",
  certificatesSchema,
  certificatesRaw,
);

export const currentJob = experience.find((job) => /present/i.test(job.period));

export type Project = (typeof projects)[number];
export type Certificate = (typeof certificates)[number];
export type EducationItem = z.infer<typeof educationItem>;

function storeLabel(href: string): string {
  if (href.includes("play.google.com")) return "Google Play";
  if (href.includes("apps.apple.com")) return "App Store";

  return "Store";
}

export function primaryLink(
  p: Project,
): { href: string; label: string } | undefined {
  if (p.links.live) return { href: p.links.live, label: "Live" };
  if (p.links.store)
    return { href: p.links.store, label: storeLabel(p.links.store) };
  if (p.links.repo) return { href: p.links.repo, label: "Repository" };

  return undefined;
}
