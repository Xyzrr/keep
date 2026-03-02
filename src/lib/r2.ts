import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY
  }
});

export function buildArtifactObjectKey(artifactId: string, fileName: string) {
  const safeName = fileName.replaceAll(/[^a-zA-Z0-9_.-]/g, "_");
  return `artifacts/${artifactId}/${Date.now()}-${safeName}`;
}

export async function uploadArtifactFile(input: { artifactId: string; file: File }) {
  const arrayBuffer = await input.file.arrayBuffer();
  const key = buildArtifactObjectKey(input.artifactId, input.file.name || "file.bin");

  await s3.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: new Uint8Array(arrayBuffer),
      ContentType: input.file.type || "application/octet-stream"
    })
  );

  return {
    key,
    publicUrl: env.R2_PUBLIC_BASE_URL ? `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}` : null
  };
}

export async function readArtifactFileText(key: string) {
  const response = await s3.send(
    new GetObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key
    })
  );

  if (!response.Body) {
    return "";
  }

  return await response.Body.transformToString();
}
