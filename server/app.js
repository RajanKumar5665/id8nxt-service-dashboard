import express from "express";
import { fileURLToPath } from "node:url";
import usageRouter from "./routes/usage.js";

const app = express();
app.disable("x-powered-by");
app.use("/api/usage", usageRouter);
app.use(express.static(fileURLToPath(new URL("../client/dist", import.meta.url))));
export default app;
