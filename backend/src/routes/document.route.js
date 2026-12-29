import express from "express";
import {createDocument, getMyDocument, ocrDocument, adminDeleteDocument,
    adminApproveDocument, adminRejectDocument
 } from '../controllers/document.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();


router.use(authenticateToken); 

router.post('/', upload.fields([
    { name: 'front_image', maxCount: 1 },
    { name: 'behind_image', maxCount: 1 }
]), createDocument);

router.post('/ocr', upload.single('image'), ocrDocument);
router.get('/my-document', getMyDocument);
router.delete('/admin/:id', authorize(['admin']), adminDeleteDocument);

router.post('/admin/approve/:id', authorize(['admin']), adminApproveDocument);
router.post('/admin/reject/:id', authorize(['admin']), adminRejectDocument);

export default router;
