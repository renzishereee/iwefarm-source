import express from "express";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByProvider,
  getOneProductByProvider,
  getProductBySlug,
  getMyGardenPlants,
  transferProduct,
  transferMultipleProducts,
  getProductByAdmin,
  getProductTransferHistory,
  getProductTransferHistoryAdmin,
  assignProductToCell,
  getAvailableCells,
  getCellUsageStats,
  moveProductToNewCell,
  getMyProductsWithLocation,
  getGardensForProductAge,
  getBedsForProductAge,
  getMyPlantDetail,
  getBedStatuses,
  getBedBirthDates,
  getAdminProductsUnSold,
  getSoldProducts,
  getProductCountByAge,
  getProductAges,
  getAgeListOfMyPlant,
  getProductByCode,
  updateProductApproval,
  harvestMyPlant
} from "../controllers/product.controller.js";
import { authenticateToken, authorize } from "../middlewares/auth.js";
import { pinVerification } from '../middlewares/pinVerification.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();

router.get("/", getProducts);
router.get("/:slug", getProductBySlug);
router.get("/count/by-age", getProductCountByAge);
router.get("/ages/list", getProductAges);
router.get("/:code/code", getProductByCode);


router.use(authenticateToken);


router.get("/my-plants/list", getMyGardenPlants);
router.get("/my-plants/ages", getAgeListOfMyPlant);
router.get("/my-plants/:slug/details", getMyPlantDetail);
router.post("/my-plants/:id/harvest", harvestMyPlant);
router.post("/my-plants/transfer", pinVerification.requirePin, transferProduct);
router.post("/my-plants/transfer-multi", pinVerification.requirePin, transferMultipleProducts);
router.get("/my-plants/transfer-history", getProductTransferHistory);
router.get("/my-plants/with-location", getMyProductsWithLocation);
router.get("/admin/transfer-history", authorize(["admin"]), getProductTransferHistoryAdmin);
router.post("/assign-cells", assignProductToCell);
router.get("/available-cells/all", getAvailableCells);
router.get("/search/gardens", getGardensForProductAge);
router.get("/search/beds", getBedsForProductAge);

router.get("/search/bed-statuses", getBedStatuses);
router.get("/search/bed-birth-dates", getBedBirthDates);

router.get("/admin/cell-usage-stats", authorize(["admin"]), getCellUsageStats);
router.post("/admin/move-to-cell", authorize(["admin"]), moveProductToNewCell);
router.get("/provider/list", authorize(["provider"]), getProductsByProvider);
router.get("/provider/:id", authorize(["provider"]), getOneProductByProvider);
router.get("/admin/get", authorize(["admin"]), getProductByAdmin);
router.get("/admin/unsold", authorize(["admin"]), getAdminProductsUnSold);
router.get("/admin/sold", authorize(["admin"]), getSoldProducts);
router.patch("/admin/:id/approval", authorize(["admin", "provider", "staff", "manager"]), updateProductApproval);
router.post("/", authorize(["admin", "provider"]), upload.array('images'), createProduct);
router.put("/:id", authorize(["admin", "provider"]), upload.array('images'), updateProduct);
router.delete("/:id", authorize(["admin", "provider"]), deleteProduct);

export default router;
