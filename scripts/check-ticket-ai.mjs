import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";

await esbuild.build({
  entryPoints: ["scripts/ticketAi.test.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "/tmp/ticket-ai-test.mjs",
  external: ["node:test", "node:assert", "node:assert/strict"],
});

const result = spawnSync(process.execPath, ["/tmp/ticket-ai-test.mjs"], { stdio: "inherit" });
process.exit(result.status ?? 1);
