import { Hono } from "hono";
import { crmRouter } from "@/routes/crm";
import { artifactsRouter } from "@/routes/artifacts";
import { env } from "@/lib/env";

const app = new Hono();

app.get("/", (c) => c.redirect("/crm"));

app.get("/styles.css", async (c) => {
  const css = await Bun.file("src/styles/styles.css").text();
  c.header("content-type", "text/css; charset=utf-8");
  return c.body(css);
});

app.get("/healthz", (c) => c.json({ ok: true, service: "keep" }));

app.route("/crm", crmRouter);
app.route("/artifacts", artifactsRouter);

export default {
  port: env.PORT,
  fetch: app.fetch
};

console.log(`Keep running on http://localhost:${env.PORT}`);
