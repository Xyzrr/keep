import { logger, task } from "@trigger.dev/sdk/v3";
import { processArtifactWithAI } from "@/lib/artifact-agent";

export const processArtifactTask = task({
  id: "process-artifact",
  maxDuration: 300,
  run: async (payload: { artifactId: string }) => {
    logger.info("Processing artifact", { artifactId: payload.artifactId });
    await processArtifactWithAI(payload.artifactId);

    return {
      ok: true,
      artifactId: payload.artifactId
    };
  }
});
