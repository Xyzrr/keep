import { configure, tasks } from "@trigger.dev/sdk/v3";
import { env } from "@/lib/env";

configure({
  baseURL: env.TRIGGER_API_URL,
  accessToken: env.TRIGGER_API_KEY
});

export async function enqueueArtifactProcessing(artifactId: string) {
  await tasks.trigger("process-artifact", { artifactId });
}
