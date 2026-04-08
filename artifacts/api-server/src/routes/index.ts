import { Router, type IRouter } from "express";
import healthRouter from "./health";
import trainiqRouter from "./trainiq";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/trainiq", trainiqRouter);

export default router;
