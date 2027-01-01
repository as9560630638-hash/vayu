import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "73a69222336281702adfb93b05fe8cd0",
  worker: defineWorker({
    name: "vayu-drifters",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: true,
    domains: ["vayudrifters.in", "www.vayudrifters.in"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        id: "6034d34d-9cd1-4112-8a2a-847b0e63d7d8",
        name: "vayu-portal-db",
      }),
    },
  }),
});
