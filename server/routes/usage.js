import { Router } from "express";
import { usageSnapshot } from "../models/usageSnapshot.js";

const router = Router();
router.get("/", (_req, res) => res.json(usageSnapshot));

export default router;
