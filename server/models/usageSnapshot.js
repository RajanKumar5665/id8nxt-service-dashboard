import { readFileSync } from "node:fs";
import { clean } from "../services/cleanUsage.js";

export const usageSnapshot = clean(
  JSON.parse(
    readFileSync(
      new URL("../data/service-usage.json", import.meta.url),
      "utf8",
    ),
  ),
);
