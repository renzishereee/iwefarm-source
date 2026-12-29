import express from 'express';
import {getDashboard, getRevenueChart} from '../controllers/dashboard.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
const router = express.Router();
router.use(authenticateToken);
router.get('/', authorize(['admin', 'provider', 'manager']), getDashboard);
router.get('/revenue-chart', authorize(['admin']), getRevenueChart);



export default router;
