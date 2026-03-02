type ActiveNav = "crm" | "artifacts";

export function htmlDocument(title: string, body: string, options: { activeNav?: ActiveNav } = {}) {
  const crmClass = options.activeNav === "crm" ? "is-active" : "";
  const artifactsClass = options.activeNav === "artifacts" ? "is-active" : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body class="zen-body">
    <div class="ambient-glow" aria-hidden="true"></div>
    <header class="topbar">
      <div class="brand-wrap">
        <div class="brand">Keep</div>
        <p class="tagline">Personal relationship memory</p>
      </div>
      <nav class="topnav">
        <a class="${crmClass}" href="/crm">CRM</a>
        <a class="${artifactsClass}" href="/artifacts">Artifacts</a>
      </nav>
    </header>
    <main class="content">${body}</main>
  </body>
</html>`;
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) {
    return "-";
  }

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.valueOf())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}
