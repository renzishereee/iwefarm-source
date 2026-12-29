import express from "express";
import {
  getCommissionLogs,
  getCommissionStatsByTime,
  getCommissionStatsByUser,
  getCommissionStatsByLevel,
  getUserCommissionDetail,
  getCommissionDashboard
} from "../controllers/commission.controller.js";
import { authenticateToken, authorize } from "../middlewares/auth.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/logs", authorize(["admin", "staff"]), getCommissionLogs);

router.get("/stats/time", authorize(["admin", "staff"]), getCommissionStatsByTime);

router.get("/stats/users", authorize(["admin", "staff"]), getCommissionStatsByUser);

router.get("/stats/levels", authorize(["admin", "staff"]), getCommissionStatsByLevel);

router.get("/users/:user_id", authorize(["admin", "staff"]), getUserCommissionDetail);

router.get("/dashboard", authorize(["admin", "staff"]), getCommissionDashboard);

export default router;