import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import type { ViteDevServer } from "vite";
import { handleCandlesRequest } from "./src/server/candles";
import { handleCotRequest } from "./src/server/cot";
import { handleQuotesRequest } from "./src/server/quotes";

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
      server.middlewares.use("/api", (req, res) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const apiKey = env.TWELVE_DATA_API_KEY;

        let request: Promise<{ status: number; body: unknown; cacheable: boolean }>;
        switch (url.pathname) {
          case "/quotes":
            request = handleQuotesRequest(apiKey, url.searchParams.get("symbols"));
            break;
          case "/candles":
            request = handleCandlesRequest(
              url.searchParams.get("timeframe"),
              url.searchParams.get("symbol"),
              apiKey,
            );
            break;
          case "/cot":
            request = handleCotRequest(url.searchParams.get("symbol"));
            break;
          default:
            request = Promise.resolve({
              status: 404,
              body: { error: { code: "not_found", message: "Unknown API route." } },
              cacheable: false,
            });
        }

        void request.then((result) => {
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(result.body));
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
