import type { getArtifactById, listArtifacts } from "@/db/queries";
import { escapeHtml, formatDate, htmlDocument } from "@/views/layout";

type Artifacts = Awaited<ReturnType<typeof listArtifacts>>;
type Artifact = Awaited<ReturnType<typeof getArtifactById>>;

export function renderArtifactsPage(artifacts: Artifacts) {
  const rows = artifacts
    .map((artifact) => {
      return `<tr>
  <td><a href="/artifacts/${artifact.id}">${escapeHtml(artifact.title || artifact.id.slice(0, 8))}</a></td>
  <td><span class="status status-${artifact.status}">${escapeHtml(artifact.status)}</span></td>
  <td>${artifact.files.length}</td>
  <td>${artifact.suggestions.length}</td>
  <td>${formatDate(artifact.createdAt)}</td>
</tr>`;
    })
    .join("\n");

  return htmlDocument(
    "Keep Artifacts",
    `<section class="panel stack">
      <div class="section-head">
      <h1>Artifacts</h1>
      <p class="muted">Upload notes and supporting files. Keep runs an AI processing job via Trigger.dev.</p>
      </div>
      <form action="/artifacts" method="post" enctype="multipart/form-data" class="artifact-form">
        <label>Title (optional)<input name="title" type="text" maxlength="200" /></label>
        <label>Raw Notes<textarea name="rawNotes" required rows="8"></textarea></label>
        <label>Files<input name="files" type="file" multiple /></label>
        <button type="submit">Upload Artifact</button>
      </form>
      <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Artifact</th>
            <th>Status</th>
            <th>Files</th>
            <th>Suggestions</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="5">No artifacts yet.</td></tr>'}
        </tbody>
      </table>
      </div>
    </section>`,
    { activeNav: "artifacts" }
  );
}

export function renderArtifactDetailPage(artifact: Artifact) {
  if (!artifact) {
    return htmlDocument(
      "Artifact Not Found",
      `<section class="panel stack"><h1>Artifact not found</h1><p><a href="/artifacts">Back to artifacts</a></p></section>`,
      { activeNav: "artifacts" }
    );
  }

  const observations = artifact.observations
    .map((item) => `<li>${escapeHtml(item.note)} <span class="muted">(${item.confidence.toFixed(2)})</span></li>`)
    .join("\n");

  const entityRefs = artifact.entityReferences
    .map((ref) => `<li>${escapeHtml(ref.entity.displayName)} <span class="muted">(${ref.confidence.toFixed(2)})</span></li>`)
    .join("\n");

  const suggestions = artifact.suggestions
    .map(
      (suggestion) =>
        `<li><strong>${escapeHtml(suggestion.name)}</strong> (${escapeHtml(suggestion.kind)}) - ${escapeHtml(suggestion.whyNotable)}</li>`
    )
    .join("\n");

  const files = artifact.files
    .map(
      (file) =>
        `<li>${escapeHtml(file.fileName)} <span class="muted">${escapeHtml(file.contentType)} • ${file.sizeBytes} bytes</span></li>`
    )
    .join("\n");

  const loading =
    artifact.status === "queued" || artifact.status === "processing"
      ? `<div class="loading"><span class="spinner"></span> AI agent is still processing this artifact...</div>`
      : "";

  return htmlDocument(
    `Artifact ${artifact.title || artifact.id}`,
    `<section class="panel stack">
      <div class="section-head">
      <h1>${escapeHtml(artifact.title || "Untitled Artifact")}</h1>
      <p><a href="/artifacts">Back to artifacts</a></p>
      <p class="muted">Status: <span class="status status-${artifact.status}">${escapeHtml(artifact.status)}</span></p>
      </div>
      ${loading}
      <h2>Raw Notes</h2>
      <pre>${escapeHtml(artifact.rawNotes)}</pre>
      <h2>Files</h2>
      <ul class="list-clean">${files || "<li>No files attached.</li>"}</ul>
      <h2>Derived Summary</h2>
      <p>${escapeHtml(artifact.derivedMetadata.summary || "-")}</p>
      <h2>Relationship Ideas</h2>
      <ul class="list-clean">${(artifact.derivedMetadata.relationshipIdeas ?? []).map((idea) => `<li>${escapeHtml(idea)}</li>`).join("\n") || "<li>-</li>"}</ul>
      <h2>Response Hints</h2>
      <ul class="list-clean">${(artifact.derivedMetadata.responseHints ?? []).map((hint) => `<li>${escapeHtml(hint)}</li>`).join("\n") || "<li>-</li>"}</ul>
      <h2>Observations</h2>
      <ul class="list-clean">${observations || "<li>No observations yet.</li>"}</ul>
      <h2>Referenced Existing Entities</h2>
      <ul class="list-clean">${entityRefs || "<li>None matched.</li>"}</ul>
      <h2>Suggested Entities</h2>
      <ul class="list-clean">${suggestions || "<li>No suggestions.</li>"}</ul>
      ${artifact.agentError ? `<h2>Agent Error</h2><pre>${escapeHtml(artifact.agentError)}</pre>` : ""}
    </section>`,
    { activeNav: "artifacts" }
  );
}
