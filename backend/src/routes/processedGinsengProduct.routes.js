import express from "express";
import {
  getProcessedGinsengProductBySlug,
  getProcessedGinsengProducts,
  getProcessedGinsengProductsByProvider,
  getOneProcessedGinsengProductByProvider,
  getProcessedGinsengProductById,
  createProcessedGinsengProduct,
  updateProcessedGinsengProduct,
  deleteProcessedGinsengProduct,
  getFeaturedProcessedGinsengProducts,
  getProcessedGinsengProductsByAdmin
} from "../controllers/processedGinsengProduct.controller.js";
import { authenticateToken, authorize } from "../middlewares/auth.js";
import upload from "../middlewares/MulterMiddleware.js";

const router = express.Router();

router.get("/featured", getFeaturedProcessedGinsengProducts);
router.get("/:id(\\d+)", getProcessedGinsengProductById);
router.get("/:slug", getProcessedGinsengProductBySlug);
router.get("/", getProcessedGinsengProducts);

router.use(authenticateToken);
router.get("/admin/list", authorize(["admin"]), getProcessedGinsengProductsByAdmin);

router.get(
  "/provider/list",
  authorize(["provider", "admin"]),
  getProcessedGinsengProductsByProvider
);
router.get(
  "/provider/:id",
  authorize(["provider", "admin"]),
  getOneProcessedGinsengProductByProvider
);
router.post(
  "/",
  authorize(["provider", "admin"]),
  upload.array("images", 10),
  createProcessedGinsengProduct
);
router.put(
  "/:id",
  authorize(["provider", "admin"]),
  upload.array("images", 10),
  updateProcessedGinsengProduct
);
router.delete(
  "/:id",
  authorize(["provider", "admin"]),
  deleteProcessedGinsengProduct
);

export default router;
