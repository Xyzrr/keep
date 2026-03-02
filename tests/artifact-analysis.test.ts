import { describe, expect, it } from "bun:test";
import { parseArtifactAnalysis } from "@/lib/artifact-analysis";

describe("parseArtifactAnalysis", () => {
  it("normalizes platforms and deduplicates entities", () => {
    const parsed = parseArtifactAnalysis({
      observations: [
        {
          note: "John prefers async communication in the morning.",
          confidence: 0.8,
          referencedEntities: ["john-doe", "john-doe", "Acme Inc"]
        }
      ],
      referencedEntities: [
        {
          slug: "john-doe",
          name: "John Doe",
          kind: "person",
          confidence: 0.9,
          socialLinks: [
            { platform: "Twitter", url: "https://x.com/john" },
            { platform: "linkedin", url: "https://linkedin.com/in/john" }
          ]
        }
      ],
      suggestedEntities: [
        {
          name: "Acme Inc",
          kind: "organization",
          whyNotable: "Mentioned as current employer"
        },
        {
          name: "Acme Inc",
          kind: "organization",
          whyNotable: "Duplicate mention"
        }
      ]
    });

    expect(parsed.referencedEntities).toHaveLength(1);
    expect(parsed.referencedEntities[0]?.socialLinks).toEqual([
      { platform: "x", url: "https://x.com/john" },
      { platform: "linkedin", url: "https://linkedin.com/in/john" }
    ]);

    expect(parsed.suggestedEntities).toHaveLength(1);
    expect(parsed.suggestedEntities[0]?.name).toBe("Acme Inc");
  });

  it("rejects empty observation notes", () => {
    expect(() =>
      parseArtifactAnalysis({
        observations: [{ note: "", confidence: 0.9, referencedEntities: [] }],
        referencedEntities: [],
        suggestedEntities: []
      })
    ).toThrow();
  });
});
