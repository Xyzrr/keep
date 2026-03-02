import { z } from "zod";

export const ENTITY_KINDS = ["person", "organization", "event"] as const;

const socialLinkSchema = z.object({
  platform: z.string().min(1),
  url: z.string().url()
});

const referencedEntitySchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(ENTITY_KINDS),
  confidence: z.number().min(0).max(1),
  socialLinks: z.array(socialLinkSchema).default([])
});

const observationSchema = z.object({
  note: z.string().min(1),
  confidence: z.number().min(0).max(1),
  referencedEntities: z.array(z.string().min(1)).default([])
});

const suggestedEntitySchema = z.object({
  name: z.string().min(1),
  kind: z.enum(ENTITY_KINDS),
  whyNotable: z.string().min(1),
  confidence: z.number().min(0).max(1).default(0.5)
});

const analysisSchema = z.object({
  summary: z.string().optional(),
  relationshipIdeas: z.array(z.string().min(1)).default([]),
  responseHints: z.array(z.string().min(1)).default([]),
  observations: z.array(observationSchema),
  referencedEntities: z.array(referencedEntitySchema),
  suggestedEntities: z.array(suggestedEntitySchema)
});

const normalizePlatform = (platform: string): "x" | "linkedin" | "github" | "website" | "other" => {
  const normalized = platform.trim().toLowerCase();
  if (normalized === "twitter" || normalized === "x") {
    return "x";
  }

  if (normalized.includes("linkedin")) {
    return "linkedin";
  }

  if (normalized.includes("github")) {
    return "github";
  }

  if (normalized.includes("web") || normalized.includes("site") || normalized.includes("homepage")) {
    return "website";
  }

  return "other";
};

export type ArtifactAnalysis = z.infer<typeof analysisSchema>;

export function parseArtifactAnalysis(input: unknown): ArtifactAnalysis {
  const parsed = analysisSchema.parse(input);

  const referencedEntitiesBySlug = new Map<string, ArtifactAnalysis["referencedEntities"][number]>();
  for (const entity of parsed.referencedEntities) {
    const slug = entity.slug.trim().toLowerCase();
    if (!referencedEntitiesBySlug.has(slug)) {
      referencedEntitiesBySlug.set(slug, {
        ...entity,
        slug,
        socialLinks: dedupeSocialLinks(
          entity.socialLinks.map((link) => ({
            ...link,
            platform: normalizePlatform(link.platform)
          }))
        )
      });
    }
  }

  const suggestedByKey = new Map<string, ArtifactAnalysis["suggestedEntities"][number]>();
  for (const suggestion of parsed.suggestedEntities) {
    const key = `${suggestion.kind}:${suggestion.name.trim().toLowerCase()}`;
    if (!suggestedByKey.has(key)) {
      suggestedByKey.set(key, {
        ...suggestion,
        name: suggestion.name.trim()
      });
    }
  }

  return {
    ...parsed,
    observations: parsed.observations.map((observation) => ({
      ...observation,
      note: observation.note.trim(),
      referencedEntities: [...new Set(observation.referencedEntities.map((value) => value.trim()))]
    })),
    referencedEntities: [...referencedEntitiesBySlug.values()],
    suggestedEntities: [...suggestedByKey.values()]
  };
}

function dedupeSocialLinks(
  links: Array<{ platform: "x" | "linkedin" | "github" | "website" | "other"; url: string }>
) {
  const map = new Map<string, (typeof links)[number]>();
  for (const link of links) {
    const key = `${link.platform}:${link.url.trim().toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, {
        platform: link.platform,
        url: link.url.trim()
      });
    }
  }

  return [...map.values()];
}
