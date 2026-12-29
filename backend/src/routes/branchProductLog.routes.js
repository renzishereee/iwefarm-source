import express from 'express'
import {
  getAllLogs,
} from '../controllers/branchProductLog.controller.js'
import { authenticateToken, authorize } from '../middlewares/auth.js'

const router = express.Router()

router.use(authenticateToken)

router.get('/', authorize(['admin', 'manager']), getAllLogs)

export default router
