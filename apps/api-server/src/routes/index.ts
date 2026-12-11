import { Router, type IRouter } from "express";
import healthRouter from "./health";
import organizationsRouter from "./organizations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(organizationsRouter);

export default router;
