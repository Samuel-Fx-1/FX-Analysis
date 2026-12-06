import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import type { ViteDevServer } from "vite";
import { clientIdFromHeaders, createApiRouterFromEnv } from "./src/server/api";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Serves the /api routes during `vite dev` with the same handlers deployed as
 * Vercel functions, so keys stay server-side in both environments.
 */
function marketDataApi(env: Record<string, string>) {
  return {
    name: "market-data-api",
    apply: "serve" as const,
    configureServer(server: ViteDevServer) {
      const api = createApiRouterFromEnv(env);

      server.middlewares.use("/api", (req, res) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        void api
          .handle(
            req.method ?? "GET",
            url.pathname,
            url.searchParams,
            clientIdFromHeaders(req.headers),
          )
          .then((response) => {
            res.statusCode = response.status;
            for (const [name, value] of Object.entries(response.headers)) {
              res.setHeader(name, value);
            }
            res.end(req.method === "HEAD" ? undefined : JSON.stringify(response.body));
          })
          .catch(() => {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(
              JSON.stringify({
                error: { code: "internal_error", message: "Unexpected API failure." },
              }),
            );
          });
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    // No vite-plugin-singlefile: it forces inlineDynamicImports, which makes
    // lazy routes impossible and ships jsPDF/lightweight-charts on first paint.
    plugins: [react(), tailwindcss(), marketDataApi(env)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
});
