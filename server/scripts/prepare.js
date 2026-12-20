import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

for (const name of ["client", "server"]) {
  const directory = new URL("../../" + name + "/", import.meta.url);
  if (!existsSync(new URL("node_modules/.package-lock.json", directory))) {
    execFileSync(process.execPath, [process.env.npm_execpath, "ci"], {
      cwd: fileURLToPath(directory),
      stdio: "inherit",
    });
  }
}
