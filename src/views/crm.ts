import type { listEntitiesWithSocialLinks } from "@/db/queries";
import { escapeHtml, formatDate, htmlDocument } from "@/views/layout";

type Entities = Awaited<ReturnType<typeof listEntitiesWithSocialLinks>>;

export function renderCrmPage(entities: Entities) {
  const tableRows = entities
    .map((entity) => {
      const social = entity.socialLinks
        .map((link) => `<a href="${escapeHtml(link.url)}" target="_blank" rel="noreferrer">${escapeHtml(link.platform)}</a>`)
        .join(", ");

      return `<tr>
  <td>${escapeHtml(entity.displayName)}</td>
  <td>${escapeHtml(entity.kind)}</td>
  <td>${escapeHtml(entity.howWeMet || "-")}</td>
  <td>${entity.metStartDate ? escapeHtml(entity.metStartDate) : "-"}</td>
  <td>${entity.metEndDate ? escapeHtml(entity.metEndDate) : "-"}</td>
  <td>${social || "-"}</td>
  <td>${formatDate(entity.updatedAt)}</td>
</tr>`;
    })
    .join("\n");

  return htmlDocument(
    "Keep CRM",
    `<section class="panel stack">
      <div class="section-head">
      <h1>CRM</h1>
      <p class="muted">Read-only entity registry. Most edits are expected through MCP workflows.</p>
      </div>
      <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Kind</th>
            <th>How We Met</th>
            <th>Met (Start)</th>
            <th>Met (End)</th>
            <th>Social Links</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows || '<tr><td colspan="7">No entities yet.</td></tr>'}
        </tbody>
      </table>
      </div>
    </section>`,
    { activeNav: "crm" }
  );
}
