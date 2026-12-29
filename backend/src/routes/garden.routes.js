import express from 'express'
import {
  getGardens,
  getGardenById,
  createGarden,
  updateGarden,
  deleteGarden,
  getGardensByProvider,
  getOneGardenByProvider
} from '../controllers/garden.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'
import upload from '../middlewares/MulterMiddleware.js'

const router = express.Router()

router.get('/', getGardens)

router.get('/provider/my-gardens', authenticateToken, authorize(['provider']), getGardensByProvider)
router.get('/provider/:id', authenticateToken, authorize(['provider']), getOneGardenByProvider)

router.get('/:id', getGardenById)

router.use(authenticateToken);

router.post('/', authorize(['admin', 'provider']), upload.single('image'), createGarden)
router.put('/:id', authorize(['admin', 'provider']), upload.single('image'), updateGarden)

router.delete('/:id', authorize(['admin']), deleteGarden)

export default router
