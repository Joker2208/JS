import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// Dev-only middleware so Vercel /api/*.js endpoints also work on localhost during `npm run dev`
function localApiPlugin(env) {
  return {
    name: "local-api-endpoints",
    configureServer(server) {
      // Load local .env server variables (FIREBASE_SERVICE_ACCOUNT_KEY, GMAIL_USER, GMAIL_APP_PASSWORD)
      Object.assign(process.env, env);

      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || "").split("?")[0];
        if (!urlPath.startsWith("/api/")) return next();

        const routeName = urlPath.slice("/api/".length).replace(/[^a-zA-Z0-9_-]/g, "");
        const filePath = path.resolve(process.cwd(), "api", `${routeName}.js`);
        if (!routeName || routeName.startsWith("_") || !fs.existsSync(filePath)) {
          return next();
        }

        try {
          // Parse JSON request body just like Vercel serverless functions do
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const rawBody = Buffer.concat(chunks).toString("utf8");
          req.body = rawBody ? JSON.parse(rawBody) : {};

          // Add Vercel-compatible res.status() and res.json() helpers
          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (data) => {
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(data));
          };

          const mod = await import(pathToFileURL(filePath).href);
          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), localApiPlugin(env)],
    test: {
      exclude: ["node_modules", "dist", "legacy-csv", "backup-js-redux"],
    },
  };
});
