import express from "express";
import { complainSeller, getAllComplains, handleComplain } from '../controllers/complain.controller.js';
import { getMyComplains, getComplainDetail, updateComplainStatus, addComplainNote } from '../controllers/complainWorkflow.controller.js';
import { authenticateToken, authorize } from '../middlewares/auth.js';
import upload from '../middlewares/MulterMiddleware.js';

const router = express.Router();


router.use(authenticateToken); 


router.post('/', complainSeller);

router.get('/all', authorize(['admin']), getAllComplains);
router.post('/handle', authorize(['admin']), handleComplain);

router.get('/mine', getMyComplains);
router.put('/status', authorize(['admin']), updateComplainStatus);
router.post('/note', authorize(['admin']), addComplainNote);
router.get('/:id', getComplainDetail);


export default router;
