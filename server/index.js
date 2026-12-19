import express from "express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { clean } from "./clean.js";

const data = clean(
  JSON.parse(
    readFileSync(
      new URL("../data/service-usage.json", import.meta.url),
      "utf8",
    ),
  ),
);
const app = express();
app.disable("x-powered-by");
app.get("/api/usage", (_req, res) => res.json(data));
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
const port = Number(process.env.PORT || 4173);
app.listen(port, () =>
  console.log("Relay running at http://localhost:" + port),
);
