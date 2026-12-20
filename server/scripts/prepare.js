import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

// npm supplies the path to its own CLI on both Windows and Unix.
if (
  !existsSync(new URL("../../node_modules/.package-lock.json", import.meta.url))
) {
  execFileSync(process.execPath, [process.env.npm_execpath, "ci"], {
    stdio: "inherit",
  });
}
