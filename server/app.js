import express from "express";
import { fileURLToPath } from "node:url";
import { usageSnapshot } from "./usage/snapshot.js";

const app = express();
app.disable("x-powered-by");
app.get("/api/usage", (_req, res) => res.json(usageSnapshot));
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
export default app;
