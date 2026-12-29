import { deleteBanner } from '../controllers/banner.controller.js';
import express from "express";
import { createBanner, updateBanner, getActiveBanners, getAllBanners } from '../controllers/banner.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();
router.get("/", getActiveBanners);
router.use(authenticateToken);

router.get("/admin", authorize(["admin"]), getAllBanners);
router.post("/", authorize(["admin"]), upload.single('image'), createBanner);
router.put("/:id", authorize(["admin"]), upload.single('image'), updateBanner);
router.delete('/:id', authorize(['admin']), deleteBanner);
export default router;
