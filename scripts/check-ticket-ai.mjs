import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";

for (const name of ["ticketAi", "flow"]) {
  await esbuild.build({
    entryPoints: [`scripts/${name}.test.ts`],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: `/tmp/${name}-test.mjs`,
    external: ["node:test", "node:assert", "node:assert/strict"],
  });
  const result = spawnSync(process.execPath, [`/tmp/${name}-test.mjs`], { stdio: "inherit" });
  if (result.status) process.exit(result.status);
}
