import express from "express";
import {
  getBeds,
  getBedById,
  createBed,
  updateBed,
  deleteBed,
  getAllBedsByProvider,
  getOneBedByProvider,
  getBedImages,
  updateBedImages,
} from "../controllers/beds.controller.js";
import { authenticateToken, authorize } from "../middlewares/auth.js";
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();

router.get("/", getBeds);
router.get("/:id/images", getBedImages);

router.get(
  "/provider/my-beds",
  authenticateToken,
  authorize(["provider"]),
  getAllBedsByProvider
);
router.get(
  "/provider/:id",
  authenticateToken,
  authorize(["provider"]),
  getOneBedByProvider
);

router.get("/:id", getBedById);

router.post(
  "/",
  authenticateToken,
  authorize(["admin", "provider"]),
  upload.array('images'),
  createBed
);
router.post(
  "/:id/images",
  authenticateToken,
  authorize(["admin", "provider", "staff"]),
  upload.array('images'),
  updateBedImages
);
router.put(
  "/:id",
  authenticateToken,
  authorize(["admin", "provider", "staff"]),
  upload.array('images'),
  updateBed
);
router.delete(
  "/:id",
  authenticateToken,
  authorize(["admin", "provider"]),
  deleteBed
);

export default router;
