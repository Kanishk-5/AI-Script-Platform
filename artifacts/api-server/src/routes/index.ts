import { Router, type IRouter } from "express";
import healthRouter from "./health";
import trainiqRouter from "./trainiq";
import scriptaiRouter from "./scriptai";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/trainiq", trainiqRouter);
router.use("/scriptai", scriptaiRouter);

export default router;
