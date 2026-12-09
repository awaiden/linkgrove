import { Hono } from "hono";
import { auth } from "./auth";
import { errorHandler } from "./common/errors";
import { rateLimit } from "./middleware/rate-limit";
import { linkRoutes } from "./modules/links/links.routes";
import { profileRoutes } from "./modules/profiles/profiles.routes";
import { publicRoutes } from "./modules/public/public.routes";
import { adminUserRoutes, userRoutes } from "./modules/users/users.routes";

const api = new Hono()
  .basePath("/api")
  .use("*", rateLimit())
  .get("/health", (c) => {
    return c.json({ ok: true });
  })
  .route("/me", userRoutes)
  .route("/users", adminUserRoutes)
  .route("/profile", profileRoutes)
  .route("/links", linkRoutes)
  .route("/public", publicRoutes);

const app = new Hono()
  .onError(errorHandler)
  .on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .route("/", api)
  .all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

if ("Bun" in globalThis) {
  const { serveStatic } = await import("hono/bun");
  app.use("*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

export type AppType = typeof api;
export default app;
