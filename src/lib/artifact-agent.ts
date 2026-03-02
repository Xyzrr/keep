import {
  getArtifactForProcessing,
  listEntitiesForResolution,
  replaceArtifactDerivations,
  setArtifactStatus
} from "@/db/queries";
import { parseArtifactAnalysis } from "@/lib/artifact-analysis";
import { embedTexts, openai } from "@/lib/openai";
import { readArtifactFileText } from "@/lib/r2";
import { env } from "@/lib/env";

export async function processArtifactWithAI(artifactId: string) {
  await setArtifactStatus(artifactId, "processing");

  try {
    const artifact = await getArtifactForProcessing(artifactId);
    if (!artifact) {
      throw new Error(`Artifact ${artifactId} was not found`);
    }

    const fileTexts = await Promise.all(artifact.files.map((file) => readArtifactFileText(file.r2Key)));
    const sourceText = [artifact.rawNotes, ...fileTexts].join("\n\n---\n\n");

    const resolution = await listEntitiesForResolution();

    const raw = await generateArtifactAnalysis({
      sourceText,
      knownEntities: resolution.list.map((entity) => ({
        id: entity.id,
        slug: entity.slug,
        name: entity.displayName,
        kind: entity.kind
      }))
    });

    const analysis = parseArtifactAnalysis(raw);

    const matchedEntityIds = new Map<string, string>();
    for (const referenced of analysis.referencedEntities) {
      const bySlug = resolution.bySlug.get(referenced.slug.toLowerCase());
      if (bySlug) {
        matchedEntityIds.set(referenced.slug, bySlug.id);
        continue;
      }

      const byName = resolution.byName.get(referenced.name.toLowerCase());
      if (byName) {
        matchedEntityIds.set(referenced.slug, byName.id);
      }
    }

    const observationEmbeddings = await embedTexts(analysis.observations.map((observation) => observation.note));

    const observations = analysis.observations.map((observation, index) => ({
      note: observation.note,
      confidence: observation.confidence,
      embedding: resizeEmbedding(observationEmbeddings[index] ?? []),
      entityIds: observation.referencedEntities
        .map((slugOrName) => {
          const slug = slugify(slugOrName);
          return matchedEntityIds.get(slug) ?? matchedEntityIds.get(slugOrName);
        })
        .filter((value): value is string => Boolean(value))
    }));

    const entityReferences = analysis.referencedEntities
      .map((entity) => {
        const entityId = matchedEntityIds.get(entity.slug);
        if (!entityId) {
          return null;
        }

        return {
          entityId,
          confidence: entity.confidence
        };
      })
      .filter((value): value is { entityId: string; confidence: number } => Boolean(value));

    const suggestions = analysis.suggestedEntities.filter((suggested) => {
      return !resolution.byName.has(suggested.name.toLowerCase());
    });

    await replaceArtifactDerivations({
      artifactId,
      metadata: {
        summary: analysis.summary,
        relationshipIdeas: analysis.relationshipIdeas,
        responseHints: analysis.responseHints
      },
      observations,
      entityReferences,
      suggestions
    });
  } catch (error) {
    await setArtifactStatus(artifactId, "failed", {
      agentError: error instanceof Error ? error.message : String(error)
    });
    throw error;
  }
}

async function generateArtifactAnalysis(input: {
  sourceText: string;
  knownEntities: Array<{ id: string; slug: string; name: string; kind: "person" | "organization" | "event" }>;
}) {
  const completion = await openai.chat.completions.create({
    model: env.OPENAI_CHAT_MODEL,
    temperature: 0.2,
    response_format: {
      type: "json_object"
    },
    messages: [
      {
        role: "system",
        content:
          "You derive relationship intelligence from private notes. Return strict JSON only. Make observations compact, each a single idea. Prefer known entities when referenced."
      },
      {
        role: "user",
        content: JSON.stringify({
          task: {
            objective:
              "Extract durable social-capital insights to help with warm outreach and suggested message replies.",
            outputShape: {
              summary: "optional string",
              relationshipIdeas: ["short actionable ideas to add value"],
              responseHints: ["context snippets useful for replying to messages"],
              observations: [
                {
                  note: "single compact idea",
                  confidence: "0..1",
                  referencedEntities: ["entity slug or plain name"]
                }
              ],
              referencedEntities: [
                {
                  slug: "canonical slug",
                  name: "display name",
                  kind: "person|organization|event",
                  confidence: "0..1",
                  socialLinks: [{ platform: "x|linkedin|github|website|other", url: "https://..." }]
                }
              ],
              suggestedEntities: [
                {
                  name: "display name",
                  kind: "person|organization|event",
                  whyNotable: "one sentence rationale",
                  confidence: "0..1"
                }
              ]
            }
          },
          knownEntities: input.knownEntities,
          sourceText: input.sourceText.slice(0, 80_000)
        })
      }
    ]
  });

  const text = completion.choices[0]?.message.content;
  if (!text) {
    throw new Error("OpenAI returned an empty analysis response.");
  }

  return JSON.parse(text);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/(^-|-$)/g, "");
}

function resizeEmbedding(values: number[]) {
  if (values.length === env.EMBEDDING_DIMENSIONS) {
    return values;
  }

  if (values.length > env.EMBEDDING_DIMENSIONS) {
    return values.slice(0, env.EMBEDDING_DIMENSIONS);
  }

  const padded = [...values];
  while (padded.length < env.EMBEDDING_DIMENSIONS) {
    padded.push(0);
  }

  return padded;
}
