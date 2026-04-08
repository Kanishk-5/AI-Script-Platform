import { Router } from "express";
import generateScriptRouter from "./generate-script";
import generateQuizRouter from "./generate-quiz";
import gradeResponseRouter from "./grade-response";
import avatarSpeakRouter from "./avatar-speak";
import nextTopicRouter from "./next-topic";
import rewritePolicyRouter from "./rewrite-policy";

const router = Router();

router.use(generateScriptRouter);
router.use(generateQuizRouter);
router.use(gradeResponseRouter);
router.use(avatarSpeakRouter);
router.use(nextTopicRouter);
router.use(rewritePolicyRouter);

export default router;
