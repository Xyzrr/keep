import { relations, sql } from "drizzle-orm";
import {
  customType,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
  varchar
} from "drizzle-orm/pg-core";

export type ArtifactDerivedMetadata = {
  summary?: string;
  relationshipIdeas?: string[];
  responseHints?: string[];
};

const vector = customType<{
  data: number[];
  driverData: string;
  config: { dimensions: number };
}>({
  dataType(config) {
    return `vector(${config?.dimensions ?? 1536})`;
  },
  toDriver(value) {
    return `[${value.join(",")}]`;
  },
  fromDriver(value) {
    const normalized = value.replaceAll("[", "").replaceAll("]", "").trim();
    if (!normalized) {
      return [];
    }

    return normalized.split(",").map((x) => Number(x.trim()));
  }
});

export const entityKindEnum = pgEnum("entity_kind", ["person", "organization", "event"]);
export const artifactStatusEnum = pgEnum("artifact_status", ["queued", "processing", "completed", "failed"]);
export const socialPlatformEnum = pgEnum("social_platform", [
  "x",
  "linkedin",
  "github",
  "website",
  "other"
]);

export const entities = pgTable("entities", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  kind: entityKindEnum("kind").notNull(),
  displayName: text("display_name").notNull(),
  howWeMet: text("how_we_met").notNull().default(""),
  metStartDate: date("met_start_date"),
  metEndDate: date("met_end_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
});

export const entitySocialLinks = pgTable("entity_social_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  platform: socialPlatformEnum("platform").notNull(),
  url: text("url").notNull(),
  handle: varchar("handle", { length: 120 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const artifacts = pgTable("artifacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title"),
  rawNotes: text("raw_notes").notNull(),
  status: artifactStatusEnum("status").notNull().default("queued"),
  agentError: text("agent_error"),
  derivedMetadata: jsonb("derived_metadata")
    .$type<ArtifactDerivedMetadata>()
    .notNull()
    .default(sql`'{}'::jsonb`),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
});

export const artifactFiles = pgTable("artifact_files", {
  id: uuid("id").defaultRandom().primaryKey(),
  artifactId: uuid("artifact_id")
    .notNull()
    .references(() => artifacts.id, { onDelete: "cascade" }),
  r2Key: text("r2_key").notNull().unique(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const observations = pgTable("observations", {
  id: uuid("id").defaultRandom().primaryKey(),
  artifactId: uuid("artifact_id")
    .notNull()
    .references(() => artifacts.id, { onDelete: "cascade" }),
  note: text("note").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }).notNull(),
  confidence: real("confidence").notNull().default(0.5),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const observationEntities = pgTable(
  "observation_entities",
  {
    observationId: uuid("observation_id")
      .notNull()
      .references(() => observations.id, { onDelete: "cascade" }),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "cascade" })
  },
  (table) => [primaryKey({ columns: [table.observationId, table.entityId] })]
);

export const artifactEntityReferences = pgTable(
  "artifact_entity_references",
  {
    artifactId: uuid("artifact_id")
      .notNull()
      .references(() => artifacts.id, { onDelete: "cascade" }),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "cascade" }),
    confidence: real("confidence").notNull().default(0.5),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [primaryKey({ columns: [table.artifactId, table.entityId] })]
);

export const suggestedEntities = pgTable("suggested_entities", {
  id: uuid("id").defaultRandom().primaryKey(),
  artifactId: uuid("artifact_id")
    .notNull()
    .references(() => artifacts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: entityKindEnum("kind").notNull(),
  whyNotable: text("why_notable").notNull(),
  confidence: real("confidence").notNull().default(0.5),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const entitiesRelations = relations(entities, ({ many }) => ({
  socialLinks: many(entitySocialLinks),
  artifactRefs: many(artifactEntityReferences),
  observationRefs: many(observationEntities)
}));

export const entitySocialLinksRelations = relations(entitySocialLinks, ({ one }) => ({
  entity: one(entities, {
    fields: [entitySocialLinks.entityId],
    references: [entities.id]
  })
}));

export const artifactsRelations = relations(artifacts, ({ many }) => ({
  files: many(artifactFiles),
  observations: many(observations),
  entityReferences: many(artifactEntityReferences),
  suggestions: many(suggestedEntities)
}));

export const artifactFilesRelations = relations(artifactFiles, ({ one }) => ({
  artifact: one(artifacts, {
    fields: [artifactFiles.artifactId],
    references: [artifacts.id]
  })
}));

export const observationsRelations = relations(observations, ({ one, many }) => ({
  artifact: one(artifacts, {
    fields: [observations.artifactId],
    references: [artifacts.id]
  }),
  entityRefs: many(observationEntities)
}));

export const observationEntitiesRelations = relations(observationEntities, ({ one }) => ({
  observation: one(observations, {
    fields: [observationEntities.observationId],
    references: [observations.id]
  }),
  entity: one(entities, {
    fields: [observationEntities.entityId],
    references: [entities.id]
  })
}));

export const artifactEntityReferencesRelations = relations(artifactEntityReferences, ({ one }) => ({
  artifact: one(artifacts, {
    fields: [artifactEntityReferences.artifactId],
    references: [artifacts.id]
  }),
  entity: one(entities, {
    fields: [artifactEntityReferences.entityId],
    references: [entities.id]
  })
}));

export const suggestedEntitiesRelations = relations(suggestedEntities, ({ one }) => ({
  artifact: one(artifacts, {
    fields: [suggestedEntities.artifactId],
    references: [artifacts.id]
  })
}));
