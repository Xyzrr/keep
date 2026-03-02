import { Hono } from "hono";
import { listEntitiesWithSocialLinks } from "@/db/queries";
import { renderCrmPage } from "@/views/crm";

export const crmRouter = new Hono();

crmRouter.get("/", async (c) => {
  const allEntities = await listEntitiesWithSocialLinks();
  return c.html(renderCrmPage(allEntities));
});
