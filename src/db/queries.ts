import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  artifactEntityReferences,
  artifactFiles,
  artifacts,
  entities,
  entitySocialLinks,
  observationEntities,
  observations,
  suggestedEntities,
  type ArtifactDerivedMetadata
} from "@/db/schema";

export async function listEntitiesWithSocialLinks() {
  return db.query.entities.findMany({
    orderBy: [entities.displayName],
    with: {
      socialLinks: true
    }
  });
}

export async function listArtifacts() {
  return db.query.artifacts.findMany({
    orderBy: [desc(artifacts.createdAt)],
    with: {
      files: true,
      suggestions: true
    }
  });
}

export async function getArtifactById(artifactId: string) {
  return db.query.artifacts.findFirst({
    where: eq(artifacts.id, artifactId),
    with: {
      files: true,
      suggestions: true,
      observations: true,
      entityReferences: {
        with: {
          entity: {
            with: {
              socialLinks: true
            }
          }
        }
      }
    }
  });
}

export async function createArtifact(input: { title?: string | null; rawNotes: string }) {
  const [artifact] = await db
    .insert(artifacts)
    .values({
      title: input.title ?? null,
      rawNotes: input.rawNotes,
      status: "queued"
    })
    .returning();

  return artifact;
}

export async function addArtifactFile(input: {
  artifactId: string;
  r2Key: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}) {
  const [file] = await db.insert(artifactFiles).values(input).returning();
  return file;
}

export async function setArtifactStatus(
  artifactId: string,
  status: "queued" | "processing" | "completed" | "failed",
  updates: { agentError?: string | null; metadata?: ArtifactDerivedMetadata } = {}
) {
  await db
    .update(artifacts)
    .set({
      status,
      agentError: updates.agentError ?? null,
      derivedMetadata: updates.metadata ?? sql`derived_metadata`,
      processedAt: status === "completed" || status === "failed" ? new Date() : null,
      updatedAt: new Date()
    })
    .where(eq(artifacts.id, artifactId));
}

export async function getArtifactForProcessing(artifactId: string) {
  const artifact = await db.query.artifacts.findFirst({
    where: eq(artifacts.id, artifactId),
    with: {
      files: true
    }
  });

  return artifact;
}

export async function listEntitiesForResolution() {
  const all = await db.query.entities.findMany({
    with: { socialLinks: true }
  });
  const bySlug = new Map(all.map((entity) => [entity.slug.toLowerCase(), entity]));
  const byName = new Map(all.map((entity) => [entity.displayName.toLowerCase(), entity]));

  return { bySlug, byName, list: all };
}

export async function replaceArtifactDerivations(input: {
  artifactId: string;
  metadata: ArtifactDerivedMetadata;
  observations: Array<{ note: string; confidence: number; embedding: number[]; entityIds: string[] }>;
  entityReferences: Array<{ entityId: string; confidence: number }>;
  suggestions: Array<{ name: string; kind: "person" | "organization" | "event"; whyNotable: string; confidence: number }>;
}) {
  await db.transaction(async (tx) => {
    const artifactObservationRows = await tx
      .select({ id: observations.id })
      .from(observations)
      .where(eq(observations.artifactId, input.artifactId));

    const observationIds = artifactObservationRows.map((row) => row.id);

    if (observationIds.length > 0) {
      await tx.delete(observationEntities).where(inArray(observationEntities.observationId, observationIds));
    }

    await tx.delete(observations).where(eq(observations.artifactId, input.artifactId));
    await tx.delete(artifactEntityReferences).where(eq(artifactEntityReferences.artifactId, input.artifactId));
    await tx.delete(suggestedEntities).where(eq(suggestedEntities.artifactId, input.artifactId));

    const insertedObservationIds: string[] = [];

    for (const observation of input.observations) {
      const [inserted] = await tx
        .insert(observations)
        .values({
          artifactId: input.artifactId,
          note: observation.note,
          confidence: observation.confidence,
          embedding: observation.embedding
        })
        .returning({ id: observations.id });

      insertedObservationIds.push(inserted.id);
    }

    const observationLinks = input.observations.flatMap((observation, index) => {
      const observationId = insertedObservationIds[index];
      if (!observationId) {
        return [];
      }

      return observation.entityIds.map((entityId) => ({
        observationId,
        entityId
      }));
    });

    if (observationLinks.length > 0) {
      await tx.insert(observationEntities).values(observationLinks);
    }

    if (input.entityReferences.length > 0) {
      await tx.insert(artifactEntityReferences).values(
        input.entityReferences.map((reference) => ({
          artifactId: input.artifactId,
          entityId: reference.entityId,
          confidence: reference.confidence
        }))
      );
    }

    if (input.suggestions.length > 0) {
      await tx.insert(suggestedEntities).values(
        input.suggestions.map((suggestion) => ({
          artifactId: input.artifactId,
          name: suggestion.name,
          kind: suggestion.kind,
          whyNotable: suggestion.whyNotable,
          confidence: suggestion.confidence
        }))
      );
    }

    await tx
      .update(artifacts)
      .set({
        derivedMetadata: input.metadata,
        status: "completed",
        agentError: null,
        processedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(artifacts.id, input.artifactId));
  });
}

export async function semanticSearchObservations(input: { queryEmbedding: number[]; limit: number }) {
  return db
    .select({
      id: observations.id,
      note: observations.note,
      confidence: observations.confidence,
      artifactId: observations.artifactId,
      distance: sql<number>`${observations.embedding} <=> ${JSON.stringify(input.queryEmbedding)}::vector`
    })
    .from(observations)
    .orderBy(sql`${observations.embedding} <=> ${JSON.stringify(input.queryEmbedding)}::vector`)
    .limit(input.limit);
}

export async function listRecentObservationsByEntity(entityId: string, limit = 20) {
  return db
    .select({
      observationId: observations.id,
      note: observations.note,
      createdAt: observations.createdAt,
      artifactId: observations.artifactId
    })
    .from(observationEntities)
    .innerJoin(observations, eq(observationEntities.observationId, observations.id))
    .where(eq(observationEntities.entityId, entityId))
    .orderBy(desc(observations.createdAt))
    .limit(limit);
}

export async function listEntityWarmIdeas(limit = 50) {
  return db
    .select({
      entityId: entities.id,
      entityName: entities.displayName,
      kind: entities.kind,
      latestArtifactAt: sql<Date | null>`max(${artifacts.createdAt})`
    })
    .from(entities)
    .leftJoin(artifactEntityReferences, eq(artifactEntityReferences.entityId, entities.id))
    .leftJoin(artifacts, eq(artifacts.id, artifactEntityReferences.artifactId))
    .groupBy(entities.id)
    .orderBy(sql`max(${artifacts.createdAt}) asc nulls first`)
    .limit(limit);
}

export async function getEntityBySlug(slug: string) {
  return db.query.entities.findFirst({
    where: eq(entities.slug, slug),
    with: {
      socialLinks: true
    }
  });
}

export async function getEntityById(entityId: string) {
  return db.query.entities.findFirst({
    where: eq(entities.id, entityId),
    with: {
      socialLinks: true
    }
  });
}
