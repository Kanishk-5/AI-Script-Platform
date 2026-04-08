import { Router } from "express";
import generateScriptRouter from "./generate-script";
import analyzeEmotionsRouter from "./analyze-emotions";
import localizeRouter from "./localize";
import reviewRouter from "./review";

const router = Router();

router.use(generateScriptRouter);
router.use(analyzeEmotionsRouter);
router.use(localizeRouter);
router.use(reviewRouter);

export default router;
