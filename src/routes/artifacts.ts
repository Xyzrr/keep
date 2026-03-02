import { Hono } from "hono";
import { addArtifactFile, createArtifact, getArtifactById, listArtifacts } from "@/db/queries";
import { uploadArtifactFile } from "@/lib/r2";
import { enqueueArtifactProcessing } from "@/lib/trigger";
import { renderArtifactDetailPage, renderArtifactsPage } from "@/views/artifacts";

export const artifactsRouter = new Hono();

artifactsRouter.get("/", async (c) => {
  const artifacts = await listArtifacts();
  return c.html(renderArtifactsPage(artifacts));
});

artifactsRouter.get("/:id", async (c) => {
  const artifact = await getArtifactById(c.req.param("id"));
  return c.html(renderArtifactDetailPage(artifact));
});

artifactsRouter.post("/", async (c) => {
  const formData = await c.req.raw.formData();
  const rawNotes = String(formData.get("rawNotes") ?? "").trim();
  const titleRaw = String(formData.get("title") ?? "").trim();

  if (!rawNotes) {
    return c.text("rawNotes is required", 400);
  }

  const artifact = await createArtifact({
    title: titleRaw || null,
    rawNotes
  });

  const files = formData.getAll("files").filter((value): value is File => value instanceof File);

  for (const file of files) {
    const uploaded = await uploadArtifactFile({
      artifactId: artifact.id,
      file
    });

    await addArtifactFile({
      artifactId: artifact.id,
      r2Key: uploaded.key,
      fileName: file.name || "file.bin",
      contentType: file.type || "application/octet-stream",
      sizeBytes: file.size
    });
  }

  await enqueueArtifactProcessing(artifact.id);
  return c.redirect(`/artifacts/${artifact.id}`);
});
