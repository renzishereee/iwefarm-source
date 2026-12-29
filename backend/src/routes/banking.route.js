import express from "express";
import {createBanking, getBankings, deleteBanking } from '../controllers/banking.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();


router.use(authenticateToken);

router.post('/', createBanking);
router.get('/', getBankings);


router.delete('/:id', deleteBanking);


export default router;
