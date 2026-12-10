import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const nextCli = resolve("node_modules/next/dist/bin/next");
const result = spawnSync(process.execPath, [nextCli, "build"], {
  stdio: "inherit",
  env: { ...process.env, CAPACITOR_BUILD: "true" },
});

if (result.error) {
  console.error("Could not start the Next.js Capacitor export build.", result.error);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
