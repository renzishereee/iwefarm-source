import { ProductService } from '../models/ProductService.js';
import { ProductServiceHistory } from '../models/ProductServiceHistory.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { ProductFeeOptions } from '../models/ProductFeeOptions.js';
import ProductServiceManager from '../services/ProductServiceManager.js';
import { CommissionService } from '../services/CommissionService.js';
import { Op } from 'sequelize';
import { Order } from '../models/Order.js';
import { OrderItem } from '../models/OrderItem.js';
import { PaymentMethod } from '../models/PaymentMethod.js';
import { Wallet } from '../models/Wallet.js';
import { Transaction } from '../models/Transaction.js';
import { Setting } from '../models/Setting.js';
import { notifyAdminsAndProvidersOrderPaidSafely } from '../helpers/orderPaidAdminNotifier.js';
import {
  calculateFeeOptionPrice,
  decorateFeeOptionForProduct,
} from '../services/ProductFeeCalculator.js';

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const parsePagination = (query) => {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, 20), 100);
  return { page, limit };
};

const getRenewalWindowStart = (endDateValue) => {
  const endDate = new Date(endDateValue);
  if (Number.isNaN(endDate.getTime())) return null;

  return new Date(
    endDate.getFullYear(),
    endDate.getMonth(),
    endDate.getDate() - 30,
    endDate.getHours(),
    endDate.getMinutes(),
    endDate.getSeconds(),
    endDate.getMilliseconds()
  );
};

const isWithinRenewalWindow = (endDateValue) => {
  const endDate = new Date(endDateValue);
  if (Number.isNaN(endDate.getTime())) return false;
  const windowStart = getRenewalWindowStart(endDateValue);
  if (!windowStart) return false;
  const now = new Date();
  return now >= windowStart && now <= endDate;
};

export const getUserServices = async (req, res) => {
  try {
    const { status, service_type } = req.query;
    const { page, limit } = parsePagination(req.query);
    
    const result = await ProductServiceManager.getUserServices(req.user.id, {
      page, limit, status, service_type
    });
    
    res.json({
      success: true,
      data: {
        services: result.rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(result.count / limit),
          totalItems: result.count,
          itemsPerPage: limit
        }
      }
    });
  } catch (error) {
    console.error('Get user services error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách dịch vụ'
    });
  }
};

export const getProductServices = async (req, res) => {
  try {
    const productId = parsePositiveInt(req.params.productId);
    if (!productId) {
      return res.status(400).json({ success: false, message: 'productId không hợp lệ' });
    }

    const services = await ProductServiceManager.getProductServices(
      productId,
      req.user.id
    );

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    }

    const feeOptions = await ProductFeeOptions.findAll({
      where: { age: product.age, is_active: true },
      order: [['fee_type', 'ASC'], ['price', 'ASC']]
    });
    const calculatedFeeOptions = feeOptions.map((option) => decorateFeeOptionForProduct(product, option));

    res.json({
      success: true,
      data: {
        services,
        fee_options: calculatedFeeOptions
      }
    });
  } catch (error) {
    console.error('Get product services error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy dịch vụ sản phẩm'
    });
  }
};

export const extendService = async (req, res) => {
  try {
    const serviceId = parsePositiveInt(req.params.serviceId);
    const feeOptionId = parsePositiveInt(req.body.fee_option_id);
    const paymentMethodId = parsePositiveInt(req.body.payment_method_id);

    if (!serviceId) {
      return res.status(400).json({ success: false, message: 'serviceId không hợp lệ' });
    }

    if (!feeOptionId) {
      return res.status(400).json({ success: false, message: 'fee_option_id không hợp lệ' });
    }

    if (!paymentMethodId) {
      return res.status(400).json({ success: false, message: 'payment_method_id không hợp lệ' });
    }
    
    const service = await ProductService.findOne({
      where: { 
        id: serviceId, 
        user_id: req.user.id 
      }
    });
    if (!service) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy dịch vụ' });
    }

    if (!['care', 'insurance'].includes(service.service_type)) {
      return res.status(400).json({
        success: false,
        message: 'Hiện chỉ hỗ trợ gia hạn dịch vụ chăm sóc và bảo hiểm'
      });
    }

    if (!isWithinRenewalWindow(service.end_date)) {
      const renewalWindowStart = getRenewalWindowStart(service.end_date);
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể gia hạn trong vòng 30 ngày trước khi hết hạn dịch vụ',
        data: {
          can_extend_now: false,
          renewal_window_starts_at: renewalWindowStart,
          expires_at: service.end_date,
        }
      });
    }

    const product = await Product.findByPk(service.product_id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy cây của dịch vụ' });
    }
    const feeOption = await ProductFeeOptions.findOne({
      where: {
        id: feeOptionId,
        fee_type: service.service_type,
        age: product.age,
        is_active: true,
      }
    });
    if (!feeOption) {
      return res.status(400).json({ success: false, message: 'Gói gia hạn không hợp lệ' });
    }
    const renewalAmount = calculateFeeOptionPrice(product, feeOption);
    const paymentMethod = await PaymentMethod.findByPk(paymentMethodId);
    if (!paymentMethod) {
      return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ' });
    }
    const orderNo = `EXT${Date.now()}${Math.floor(Math.random()*1000)}`;
    const order = await Order.create({
      user_id: req.user.id,
      status: paymentMethod.code === 'point' ? 'pending' : 'pending',
      total_amount: renewalAmount,
      payment_method_id: paymentMethod.id,
      note: `Gia hạn dịch vụ ${serviceId} (${service.service_type})`,
      order_no: orderNo
    });
    const orderItem = await OrderItem.create({
      order_id: order.id,
      product_id: service.product_id,
      quantity: 1,
      unit_price: renewalAmount,
      total_price: renewalAmount,
      care_fee_option_id: service.service_type === 'care' ? feeOption.id : null,
      insurance_fee_option_id: service.service_type === 'insurance' ? feeOption.id : null
    });
    if (paymentMethod.code === 'point') {
      let updatedService;
      const extTransaction = await sequelize.transaction();
      try {
        const wallet = await Wallet.findOne({
          where: { user_id: req.user.id },
          lock: extTransaction.LOCK.UPDATE,
          transaction: extTransaction,
        });
        if (!wallet) {
          await extTransaction.rollback();
          return res.status(404).json({ success: false, message: 'Không tìm thấy ví người dùng' });
        }
        if (Number(wallet.balance) < Number(renewalAmount)) {
          await extTransaction.rollback();
          return res.status(400).json({ success: false, message: 'Số dư điểm không đủ để gia hạn' });
        }

        wallet.balance = Number(wallet.balance) - Number(renewalAmount);
        await wallet.save({ transaction: extTransaction });

        await Transaction.create({
          wallet_id: wallet.id,
          user_id: req.user.id,
          type: 'purchase',
          fluctuation_type: 'decrease',
          amount: renewalAmount,
          balance_after: wallet.balance,
          status: 'completed',
          note: `Gia hạn dịch vụ #${serviceId}`,
          created_at: new Date(),
          updated_at: new Date()
        }, { transaction: extTransaction });

        order.status = 'paid';
        order.paid_at = order.paid_at || new Date();
        await order.save({ transaction: extTransaction });

        updatedService = await ProductServiceManager.extendService(
          serviceId,
          feeOption.years,
          renewalAmount,
          order.id,
          orderItem.id,
          extTransaction
        );

        await extTransaction.commit();
      } catch (extPayError) {
        await extTransaction.rollback();
        throw extPayError;
      }

      try {
        if (product) {
          const commissionResult = await CommissionService.distributeCommission(
            req.user.id,
            renewalAmount,
            {
              note: `Khuyến mãi từ gia hạn dịch vụ ${service.service_type} #${serviceId}`,
              productId: service.product_id,
              orderId: order.id,
              orderNo: order.order_no,
              orderItems: [{
                product_id: service.product_id,
                quantity: 1,
                unit_price: renewalAmount,
                care_fee: service.service_type === 'care' ? renewalAmount : 0,
                insurance_fee: service.service_type === 'insurance' ? renewalAmount : 0,
              }],
            }
          );
          console.log('Commission distributed for service renewal:', commissionResult);
        }
      } catch (commissionError) {
        console.error('Commission distribution error for service renewal:', commissionError);
      }

      notifyAdminsAndProvidersOrderPaidSafely(order);

      return res.json({
        success: true,
        message: 'Gia hạn dịch vụ thành công',
        data: updatedService
      });
    } else if (paymentMethod.code === 'vnpay') {
      try {
        const [bankCodeSetting, bankAccountSetting, bankAccountNameSetting] = await Promise.all([
          Setting.findOne({ where: { key: 'bank_code' } }),
          Setting.findOne({ where: { key: 'bank_account' } }),
          Setting.findOne({ where: { key: 'bank_account_name' } })
        ]);
        if (!bankCodeSetting || !bankAccountSetting || !bankAccountNameSetting) {
          return res.status(500).json({ success: false, message: 'Thiếu thông tin ngân hàng trong Setting.' });
        }
        const bank_code = bankCodeSetting.value;
        const bank_account = bankAccountSetting.value;
        const bank_account_name = bankAccountNameSetting.value;
        const description = `EXTEND:${order.id}`;
        const vietqrLink = `https://img.vietqr.io/image/${bank_code}-${bank_account}-compact2.jpg?amount=${renewalAmount}&addInfo=${encodeURIComponent(description)}&accountName=${encodeURIComponent(bank_account_name)}`;
        return res.json({
          success: true,
          message: 'Tạo QR thanh toán gia hạn thành công. Sau khi chuyển khoản, vui lòng chờ admin xác nhận.',
          data: {
            vietqrLink,
            bank_code,
            bank_account,
            bank_account_name,
            amount: renewalAmount,
            description,
            order_id: order.id,
            order_status: 'pending_payment',
            note: 'Đơn gia hạn đang chờ admin xác nhận thanh toán. Dịch vụ sẽ được gia hạn sau khi xác nhận.'
          }
        });
      } catch (err) {
        console.error('Error generating VNPAY QR:', err);
        return res.status(500).json({ success: false, message: 'Lỗi khi tạo QR thanh toán VNPAY.' });
      }
    } else {
      return res.status(400).json({ success: false, message: 'Phương thức thanh toán không được hỗ trợ' });
    }
  } catch (error) {
    console.error('Extend service error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error' || 'Lỗi server khi gia hạn dịch vụ'
    });
  }
};

export const getServiceHistory = async (req, res) => {
  try {
    const serviceId = parsePositiveInt(req.params.serviceId);
    if (!serviceId) {
      return res.status(400).json({ success: false, message: 'serviceId không hợp lệ' });
    }
    
    const service = await ProductService.findOne({
      where: { 
        id: serviceId, 
        user_id: req.user.id 
      }
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy dịch vụ'
      });
    }
    
    const history = await ProductServiceHistory.findAll({
      where: { service_id: serviceId },
      order: [['created_at', 'DESC']]
    });
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get service history error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy lịch sử dịch vụ'
    });
  }
};

export const getAllServices = async (req, res) => {
  try {
    const { 
      status, 
      service_type, 
      user_id,
      product_id 
    } = req.query;
    const { page, limit } = parsePagination(req.query);
    const userId = user_id ? parsePositiveInt(user_id) : null;
    const productId = product_id ? parsePositiveInt(product_id) : null;

    if (user_id && !userId) {
      return res.status(400).json({ success: false, message: 'user_id không hợp lệ' });
    }

    if (product_id && !productId) {
      return res.status(400).json({ success: false, message: 'product_id không hợp lệ' });
    }
    
    const whereClause = {};
    if (status) whereClause.status = status;
    if (service_type) whereClause.service_type = service_type;
    if (userId) whereClause.user_id = userId;
    if (productId) whereClause.product_id = productId;
    
    const { count, rows } = await ProductService.findAndCountAll({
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
      order: [['created_at', 'DESC']],
      limit,
      offset: (page - 1) * limit
    });
    
    res.json({
      success: true,
      data: {
        services: rows,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: limit
        }
      }
    });
  } catch (error) {
    console.error('Get all services error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách dịch vụ'
    });
  }
};

export const checkExpiringServices = async (req, res) => {
  try {
    const expiringServices = await ProductServiceManager.checkExpiringServices();
    
    res.json({
      success: true,
      message: `Đã kiểm tra và gửi thông báo cho ${expiringServices.length} dịch vụ sắp hết hạn`,
      data: expiringServices
    });
  } catch (error) {
    console.error('Check expiring services error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra dịch vụ sắp hết hạn'
    });
  }
};
