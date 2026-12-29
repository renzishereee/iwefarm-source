import { ProductService } from '../models/ProductService.js';
import { Product } from '../models/Product.js';
import { ProductServiceHistory } from '../models/ProductServiceHistory.js';
import { User } from '../models/User.js';
import { Op } from 'sequelize';
import NotificationService from './NotificationService.js';
import { getCalculatedFeeOption } from './ProductFeeCalculator.js';

const ProductServiceManager = {
  async findServiceByProductAndUser(productId, userId, serviceType) {
    return await ProductService.findOne({
      where: {
        product_id: productId,
        user_id: userId,
        service_type: serviceType,
        status: { [Op.in]: ['active', 'extended'] }
      },
      order: [['end_date', 'DESC']]
    });
  },
  async createService(orderItem, order, transaction = null) {
    const services = [];
    const product = await Product.findByPk(orderItem.product_id, { transaction });
    
    const createServiceWithRetry = async (serviceData, retryCount = 3) => {
      for (let i = 0; i < retryCount; i++) {
        try {
          const existingService = await ProductService.findOne({
            where: {
              order_item_id: serviceData.order_item_id,
              service_type: serviceData.service_type,
            },
            transaction,
          });

          if (existingService) return existingService;

          return await ProductService.create(serviceData, { transaction });
        } catch (error) {
          const retryable =
            (error.name === 'SequelizeDatabaseError' && error.parent?.code === 'ER_LOCK_WAIT_TIMEOUT') ||
            error.name === 'SequelizeConnectionAcquireTimeoutError' ||
            error.name === 'ConnectionAcquireTimeoutError' ||
            error.name === 'SequelizeConnectionError';
          if (retryable && i < retryCount - 1) {
            console.log(`createService retryable error (${error.name}), retrying... (${i + 1}/${retryCount})`);
            await new Promise(resolve => setTimeout(resolve, 200 * (i + 1) + Math.random() * 200));
            continue;
          }
          throw error;
        }
      }
    };
    
    if (orderItem.care_fee_option_id) {
      const careFeeOption = await getCalculatedFeeOption(product, orderItem.care_fee_option_id, 'care', transaction);
      if (careFeeOption) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + careFeeOption.years);
        
        const careService = await createServiceWithRetry({
          product_id: orderItem.product_id,
          user_id: order.user_id,
          order_id: order.id,
          order_item_id: orderItem.id,
          service_type: 'care',
          start_date: startDate,
          end_date: endDate,
          years_paid: careFeeOption.years,
          amount_paid: careFeeOption.price,
          status: 'active'
        });
        services.push(careService);
      }
    }
    
    if (orderItem.insurance_fee_option_id) {
      const insuranceFeeOption = await getCalculatedFeeOption(product, orderItem.insurance_fee_option_id, 'insurance', transaction);
      if (insuranceFeeOption) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() + insuranceFeeOption.years);
        
        const insuranceService = await createServiceWithRetry({
          product_id: orderItem.product_id,
          user_id: order.user_id,
          order_id: order.id,
          order_item_id: orderItem.id,
          service_type: 'insurance',
          start_date: startDate,
          end_date: endDate,
          years_paid: insuranceFeeOption.years,
          amount_paid: insuranceFeeOption.price,
          status: 'active'
        });
        services.push(insuranceService);
      }
    }
    
    return services;
  },

  async getProductServices(productId, userId = null) {
    const whereClause = { product_id: productId };
    if (userId) whereClause.user_id = userId;
    
    return await ProductService.findAll({
      where: whereClause,
      include: [
        {
          model: Product,
          attributes: ['id', 'name', 'age']
        },
        {
          model: User,
          attributes: ['id', 'full_name', 'email']
        }
      ],
      order: [['created_at', 'DESC']]
    });
  },

  async extendService(serviceId, additionalYears, amountPaid, orderId, orderItemId, transaction = null) {
    const service = await ProductService.findByPk(serviceId, transaction ? { transaction } : {});
    if (!service) {
      throw new Error('Không tìm thấy dịch vụ');
    }
    
    const newEndDate = new Date(service.end_date);
    newEndDate.setFullYear(newEndDate.getFullYear() + additionalYears);
    const previousEndDate = new Date(service.end_date);
    
    const updateServiceWithRetry = async (retryCount = 3) => {
      for (let i = 0; i < retryCount; i++) {
        try {
          return await service.update({
            end_date: newEndDate,
            years_paid: service.years_paid + additionalYears,
            amount_paid: service.amount_paid + amountPaid,
            status: 'extended',
            renewal_reminder_sent: false
          }, transaction ? { transaction } : {});
        } catch (error) {
          if (error.name === 'SequelizeDatabaseError' && error.parent?.code === 'ER_LOCK_WAIT_TIMEOUT' && i < retryCount - 1) {
            console.log(`Lock timeout on update, retrying... (${i + 1}/${retryCount})`);
            await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
            continue;
          }
          throw error;
        }
      }
    };
    
    await updateServiceWithRetry();
    
    const createHistoryWithRetry = async (retryCount = 3) => {
      for (let i = 0; i < retryCount; i++) {
        try {
          return await ProductServiceHistory.create({
            service_id: serviceId,
            action: 'extend',
            years_added: additionalYears,
            amount_paid: amountPaid,
            order_id: orderId,
            order_item_id: orderItemId,
            previous_end_date: previousEndDate,
            new_end_date: newEndDate
          }, transaction ? { transaction } : {});
        } catch (error) {
          if (error.name === 'SequelizeDatabaseError' && error.parent?.code === 'ER_LOCK_WAIT_TIMEOUT' && i < retryCount - 1) {
            console.log(`Lock timeout on history, retrying... (${i + 1}/${retryCount})`);
            await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
            continue;
          }
          throw error;
        }
      }
    };
    
    await createHistoryWithRetry();
    
    return service;
  },

  async checkExpiringServices() {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const expiringServices = await ProductService.findAll({
      where: {
        status: 'active',
        end_date: { [Op.lte]: thirtyDaysFromNow },
        renewal_reminder_sent: false
      },
      include: [
        {
          model: Product,
          attributes: ['id', 'name']
        },
        {
          model: User,
          attributes: ['id', 'full_name', 'email']
        }
      ]
    });
    
    for (const service of expiringServices) {
      try {
        await NotificationService.sendToUser(
          service.user_id,
          {
            title: 'Dịch vụ sắp hết hạn',
            body: `Dịch vụ ${service.service_type === 'care' ? 'chăm sóc' : 'bảo vệ cây'} cho sản phẩm ${service.Product.name} sẽ hết hạn vào ${service.end_date.toLocaleDateString('vi-VN')}`
          },
          {
            type: 'SERVICE_EXPIRING',
            service_id: service.id,
            product_id: service.product_id,
            end_date: service.end_date
          }
        );
        
        await service.update({ renewal_reminder_sent: true });
      } catch (error) {
        console.error('Failed to send expiring service notification:', error);
      }
    }
    
    return expiringServices;
  },

  async markExpiredServices() {
    const now = new Date();
    
    const expiredServices = await ProductService.findAll({
      where: {
        status: 'active',
        end_date: { [Op.lt]: now }
      }
    });
    
    for (const service of expiredServices) {
      await service.update({ status: 'expired' });
    }
    
    return expiredServices;
  },

  async getUserServices(userId, options = {}) {
    const { page = 1, limit = 20, status, service_type } = options;
    const whereClause = { user_id: userId };
    
    if (status) whereClause.status = status;
    if (service_type) whereClause.service_type = service_type;
    
    return await ProductService.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Product,
          attributes: ['id', 'name', 'age', 'images']
        }
      ],
      order: [['end_date', 'ASC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });
  }
};

export default ProductServiceManager;
