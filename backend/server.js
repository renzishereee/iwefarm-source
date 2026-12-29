import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import hpp from 'hpp'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { sequelize } from './src/config/database.js'
import redisConfig from './src/config/redis.js'
import socketService from './src/services/socketService.js'
import morgan from 'morgan'
import { globalLimiter } from './src/middlewares/rateLimiter.js'
import { sanitizeInput, rejectDuplicateParams } from './src/middlewares/inputValidator.js'
import { startAutoCancelBankingTransferingOrdersScheduler } from './src/cron/autoCancelBankingTransferingOrders.js';
import { startAutoCancelExpiredBuyOrdersScheduler } from './src/cron/autoCancelExpiredBuyOrders.js';
import { seedProductPriceSchedule } from './src/seeders/productPriceScheduleSeeder.js';
import userRoutes from './src/routes/user.routes.js'
import gardenRoutes from './src/routes/garden.routes.js'
import bedsRoutes from './src/routes/beds.routes.js'
import productRoutes from './src/routes/product.routes.js'
import orderRoutes from './src/routes/order.routes.js'
import transactionRoutes from './src/routes/transaction.routes.js'
import walletRoutes from './src/routes/wallet.routes.js'
import rankRoutes from './src/routes/rank.routes.js'
import articleRoutes from './src/routes/article.routes.js'
import categoryRoutes from './src/routes/category.routes.js'
import cartRoutes from './src/routes/cart.routes.js'
import bannerRoutes from './src/routes/banner.routes.js'
import processedGinsengProductRoutes from './src/routes/processedGinsengProduct.routes.js'
import cellRoutes from './src/routes/cell.routes.js'
import shippingFeeRoutes from './src/routes/shippingFee.routes.js'
import paymentmethodRoutes from './src/routes/paymentMethod.routes.js'
import settingRoutes from './src/routes/setting.routes.js'
import dashboardRoutes from './src/routes/dashboard.routes.js'
import notificationRoutes from './src/routes/notification.routes.js'
import commissionLevelRoutes from './src/routes/commissionLevel.routes.js'
import productFeeOptionsRoutes from './src/routes/productFeeOptions.routes.js'
import rankConditionRoutes from './src/routes/rankCondition.routes.js'
import messageRoutes from './src/routes/message.routes.js'
import seoSettingRoutes from './src/routes/seoSetting.routes.js'
import rankTreeRoutes from './src/routes/rankTree.routes.js'
import networkRoutes from './src/routes/network.routes.js'
import pinRoutes from './src/routes/pin.routes.js'
import productServiceRoute from './src/routes/productService.routes.js'
import bankingRoutes from './src/routes/banking.route.js'
import documentRoutes from './src/routes/document.route.js'
import sellOrderRoutes from './src/routes/sellOrder.routes.js'
import buyOrderRoutes from './src/routes/buyOrder.routes.js'
import tradingRoutes from './src/routes/trading.routes.js'
import commissionRoutes from './src/routes/commission.routes.js'
import complainRoutes from './src/routes/complain.routes.js'
import masterWalletRoutes from './src/routes/masterWallet.routes.js'
import branchRoutes from './src/routes/branch.routes.js'
import branchProcessedProductRoutes from './src/routes/branchProcessedProduct.routes.js'
import branchProductLogRoutes from './src/routes/branchProductLog.routes.js'
import aiChatRoutes from './src/routes/aiChat.routes.js'
import plantCareHistoryRoutes from './src/routes/plantCareHistory.routes.js'
import paymentRoutes from './src/routes/payment.routes.js'
import campaignRoutes from './src/routes/campaign.routes.js'
import aiTrainingRoutes from './src/routes/aiTraining.routes.js'
import productPriceScheduleRoutes from './src/routes/productPriceSchedule.routes.js'
import promoRoutes from './src/routes/promo.routes.js'
import bookingRoutes from './src/routes/booking.routes.js'
import branchRatingRoutes from './src/routes/branchRating.routes.js'
import platformFeeRoutes from './src/routes/platformFee.routes.js'
import conversationRoutes from './src/routes/conversation.routes.js'

dotenv.config()

const app = express()
app.set('trust proxy', 1)
const server = createServer(app)
const PORT = process.env.PORT || 8080
app.use(morgan('combined'))

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https:", "wss:"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'", "https://pay.sepay.vn"],
    },
  },
}))

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? (process.env.CORS_ORIGINS || '').split(',').filter(Boolean)
  : '*'
app.use(cors(allowedOrigins === '*' ? undefined : {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
}))

app.use(hpp())

app.use('/api/', globalLimiter)

app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}))
app.use(express.urlencoded({ limit: '10mb', extended: true }))

app.use(sanitizeInput)
app.use(rejectDuplicateParams)

app.use('/api/files', express.static('files', {
  maxAge: '365d',
  immutable: true,
  setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'),
}))

app.use('/api/user', userRoutes)
app.use('/api/gardens', gardenRoutes)
app.use('/api/beds', bedsRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/wallets', walletRoutes)
app.use('/api/ranks', rankRoutes)
app.use('/api/articles', articleRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/banners', bannerRoutes)
app.use('/api/processed-ginseng-products', processedGinsengProductRoutes)
app.use('/api/cells', cellRoutes)
app.use('/api/shipping-fees', shippingFeeRoutes)
app.use('/api/payment-methods', paymentmethodRoutes)
app.use('/api/settings', settingRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/commission-levels', commissionLevelRoutes)
app.use('/api/fee-options', productFeeOptionsRoutes)
app.use('/api/price-schedule', productPriceScheduleRoutes)
app.use('/api/rank-conditions', rankConditionRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/seo-settings', seoSettingRoutes)
app.use('/api/rank-tree', rankTreeRoutes)
app.use('/api/network', networkRoutes)
app.use('/api/pin', pinRoutes)
app.use('/api/product-services', productServiceRoute)
app.use('/api/bankings', bankingRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/sell-orders', sellOrderRoutes);
app.use('/api/buy-orders', buyOrderRoutes);
app.use('/api/tradings', tradingRoutes);
app.use('/api/commissions', commissionRoutes);
app.use('/api/complains', complainRoutes);
app.use('/api/master-wallet', masterWalletRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/branch-products', branchProcessedProductRoutes);
app.use('/api/branch-product-logs', branchProductLogRoutes);
app.use('/api/ai-chat', aiChatRoutes);
app.use('/api/plant-care-histories', plantCareHistoryRoutes);
app.use('/api/payments', paymentRoutes)
app.use('/api/campaigns', campaignRoutes)
app.use('/api/ai-training', aiTrainingRoutes)
app.use('/api/promo', promoRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/branch-ratings', branchRatingRoutes)
app.use('/api/platform-fees', platformFeeRoutes)
app.use('/api/conversations', conversationRoutes)

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Farm Management API is running',
    timestamp: new Date().toISOString()
  })
})

app.get('/api/user/:id/plants', async (req, res) => {
});

app.get('/', (req, res) => {
  res.json({
    message: '� Farm Management Backend API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      users: '/api/user',
      gardens: '/api/gardens',
      beds: '/api/beds',
      products: '/api/products',
      orders: '/api/orders',
      transactions: '/api/transactions',
      wallets: '/api/wallets',
      ranks: '/api/ranks',
      articles: '/api/articles',
      categories: '/api/categories',
      cart: '/api/cart',
      banners: '/api/banners',
      processedGinsengProducts: '/api/processed-ginseng-products',
      shippingFees: '/api/shipping-fees',
      paymentMethods: '/api/payment-methods',
      settings: '/api/settings',
      payments: '/api/payments',
      messages: '/api/messages'
    }
  })
})
const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'development' && process.env.SKIP_DB_CHECK === 'true') {
      console.warn('⚠️  SKIP_DB_CHECK=true: starting API without database verification.')
    } else {
      await sequelize.authenticate().then(() => {
        
      })
    }

    try {
      await redisConfig.connect()
      console.log('✅ Redis connection established successfully.')
    } catch (redisError) {
      console.log('⚠️  Redis connection failed, using in-memory storage for OTP')
    }
    
    await import('./src/models/index.js')
    console.log('✅ Models loaded successfully.')

    try {
      await seedProductPriceSchedule();
    } catch (priceSeedError) {
      console.warn('⚠️ Dynamic pricing seed failed (non-fatal):', priceSeedError.message);
    }

    try {
      const { PaymentMethod } = await import('./src/models/PaymentMethod.js');
      await PaymentMethod.update({ name: 'Thanh toán trực tuyến' }, { where: { code: 'vnpay' } });
      console.log('✅ Updated payment method label to "Thanh toán trực tuyến".');
    } catch (paymentMethodUpdateError) {
      console.warn('⚠️ Could not auto-update payment method label:', paymentMethodUpdateError.message);
    }

    if (process.env.DISABLE_CRON === 'true') {
      console.warn('⚠️  DISABLE_CRON=true: cron schedulers are disabled.')
    } else {
      try {
        await import('./src/cron/autoCancelPendingOrders.js')
        await import('./src/cron/scheduleAutoIncreaseAge.js')
        await import('./src/cron/scheduleBackfillMissingProductServices.js')
        startAutoCancelBankingTransferingOrdersScheduler();
        startAutoCancelExpiredBuyOrdersScheduler();
        const { startPublishScheduledArticlesScheduler } = await import('./src/cron/publishScheduledArticles.js');
        startPublishScheduledArticlesScheduler();
        const { startQuotaProgressScheduler } = await import('./src/cron/scheduleQuotaProgress.js');
        startQuotaProgressScheduler();
        const { startTradingMatchScheduler } = await import('./src/cron/tradingMatch.js');
        startTradingMatchScheduler();
        const { startExpireSellListingsScheduler } = await import('./src/cron/expireSellListings.js');
        startExpireSellListingsScheduler();
        const { startAreaOrderExpiryScheduler } = await import('./src/controllers/areaOrder.controller.js');
        startAreaOrderExpiryScheduler();
      } catch (e) {
        console.error('❌ Không thể khởi động scheduler:', e);
      }
    }
    
    socketService.initialize(server)
    console.log('✅ Socket.IO initialized successfully.')
    
    server.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`)
      console.log(`📖 API Documentation: http://localhost:${PORT}`)
      console.log(`💚 Health Check: http://localhost:${PORT}/api/health`)
      console.log(`🔌 WebSocket Server: ws://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('❌ Unable to start server:', error)
    process.exit(1)
  }
}

startServer()

process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server gracefully...')
  
  try {
    await redisConfig.disconnect()
    console.log('✅ Redis disconnected')
    
    await sequelize.close()
    console.log('✅ Database disconnected')
    
    process.exit(0)
  } catch (error) {
    console.error('❌ Error during shutdown:', error)
    process.exit(1)
  }
})

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...')
  
  try {
    await redisConfig.disconnect()
    await sequelize.close()
    process.exit(0)
  } catch (error) {
    console.error('❌ Error during shutdown:', error)
    process.exit(1)
  }
})
