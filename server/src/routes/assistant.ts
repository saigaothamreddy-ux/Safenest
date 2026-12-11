import { Router } from "express";
import { z } from "zod";
import { intakeLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import { categorizeSupportText } from "../services/aiAssistant.js";

const router = Router();

const categorizeSchema = z.object({
  description: z.string().min(8).max(2000),
  language: z.enum(["en", "hi"]).default("en"),
});

router.post("/categorize", intakeLimiter, validateBody(categorizeSchema), async (req, res) => {
  const result = await categorizeSupportText(req.body.description, req.body.language);
  res.json(result);
});

export default router;
