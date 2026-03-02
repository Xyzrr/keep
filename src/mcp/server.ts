import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  getEntityById,
  getEntityBySlug,
  listEntitiesWithSocialLinks,
  listRecentObservationsByEntity,
  semanticSearchObservations
} from "@/db/queries";
import { embedTexts } from "@/lib/openai";

const mcp = new McpServer({
  name: "keep-memory-mcp",
  version: "0.1.0"
});

mcp.registerTool(
  "list_entities",
  {
    description:
      "List people/organizations/events in Keep. Useful when deciding who to follow up with and for grounding outreach ideas.",
    inputSchema: {
      query: z.string().optional().describe("Optional case-insensitive filter on display name"),
      limit: z.number().int().min(1).max(200).default(50)
    }
  },
  async ({ query, limit }) => {
    const all = await listEntitiesWithSocialLinks();
    const q = query?.toLowerCase().trim();

    const filtered = q
      ? all.filter((entity) => entity.displayName.toLowerCase().includes(q) || entity.slug.toLowerCase().includes(q))
      : all;

    const result = filtered.slice(0, limit).map((entity) => ({
      id: entity.id,
      slug: entity.slug,
      name: entity.displayName,
      kind: entity.kind,
      howWeMet: entity.howWeMet,
      metStartDate: entity.metStartDate,
      metEndDate: entity.metEndDate,
      socialLinks: entity.socialLinks.map((link) => ({
        platform: link.platform,
        url: link.url,
        handle: link.handle
      }))
    }));

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ count: result.length, entities: result }, null, 2)
        }
      ]
    };
  }
);

mcp.registerTool(
  "get_entity_context",
  {
    description:
      "Get complete context for a specific entity, including social links and recent observations for writing warmer, more relevant messages.",
    inputSchema: {
      idOrSlug: z.string().min(1),
      observationLimit: z.number().int().min(1).max(100).default(20)
    }
  },
  async ({ idOrSlug, observationLimit }) => {
    const entity =
      (await getEntityById(idOrSlug)) ??
      (await getEntityBySlug(idOrSlug)) ??
      (await getEntityBySlug(idOrSlug.toLowerCase()));

    if (!entity) {
      return {
        isError: true,
        content: [{ type: "text", text: `Entity ${idOrSlug} was not found` }]
      };
    }

    const observations = await listRecentObservationsByEntity(entity.id, observationLimit);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              entity: {
                id: entity.id,
                slug: entity.slug,
                name: entity.displayName,
                kind: entity.kind,
                howWeMet: entity.howWeMet,
                metStartDate: entity.metStartDate,
                metEndDate: entity.metEndDate,
                socialLinks: entity.socialLinks
              },
              observations
            },
            null,
            2
          )
        }
      ]
    };
  }
);

mcp.registerTool(
  "search_observations",
  {
    description:
      "Semantic search over observations derived from artifacts. Useful for drafting replies and finding relevant historical context.",
    inputSchema: {
      query: z.string().min(2),
      limit: z.number().int().min(1).max(50).default(10)
    }
  },
  async ({ query, limit }) => {
    const [embedding] = await embedTexts([query]);
    const rows = await semanticSearchObservations({
      queryEmbedding: embedding ?? [],
      limit
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              query,
              matches: rows.map((row) => ({
                id: row.id,
                artifactId: row.artifactId,
                note: row.note,
                confidence: row.confidence,
                distance: row.distance
              }))
            },
            null,
            2
          )
        }
      ]
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await mcp.connect(transport);
}

main().catch((error) => {
  console.error("MCP server failed", error);
  process.exit(1);
});
