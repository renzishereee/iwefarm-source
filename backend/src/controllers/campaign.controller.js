import {
  FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
  FirstVerifiedFreeTreeCampaignService,
} from '../services/FirstVerifiedFreeTreeCampaignService.js';
import { CampaignReward, Document, Order, OrderItem, Product, User } from '../models/index.js';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import ProductServiceManager from '../services/ProductServiceManager.js';
import {
  finalizeOrderProductReservations,
  PRODUCT_INVENTORY_STATUS,
  reserveTreeProducts,
} from '../services/ProductInventoryService.js';

const parsePositiveInt = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const CAMPAIGN_REWARD_STATUSES = ['reserved', 'claimed', 'cancelled'];

const calculateCampaignAgeAt = (birthDate, referenceDate) => {
  if (!birthDate || !referenceDate) return null;
  const birth = new Date(birthDate);
  const reference = new Date(referenceDate);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(reference.getTime())) return null;

  let totalMonths = (reference.getFullYear() - birth.getFullYear()) * 12 + (reference.getMonth() - birth.getMonth());
  if (reference.getDate() < birth.getDate()) totalMonths -= 1;
  return Math.max(1, Math.floor(totalMonths / 12) + 1);
};

const getRewardCampaignAge = (reward) => {
  const plain = reward?.toJSON ? reward.toJSON() : reward;
  const metadataAge = Number(plain?.metadata?.product_age_at_reward || plain?.metadata?.campaign_product_age);
  if (Number.isInteger(metadataAge) && metadataAge > 0) return metadataAge;

  const referenceDate = plain?.claimed_at || plain?.created_at;
  const calculatedAge = calculateCampaignAgeAt(plain?.Product?.birth_date, referenceDate);
  if (calculatedAge) return calculatedAge;

  const currentProductAge = Number(plain?.Product?.age);
  return Number.isInteger(currentProductAge) && currentProductAge > 0 ? currentProductAge : null;
};

const findFallbackCampaignSourceProduct = async (sourceProductId, transaction) => {
  if (sourceProductId) {
    return Product.findOne({
      where: {
        id: sourceProductId,
        age: 1,
        is_active: true,
        stock: { [Op.gt]: 0 },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  return Product.findOne({
    where: {
      age: 1,
      is_active: true,
      stock: { [Op.gt]: 0 },
      parent_product_id: null,
    },
    order: [['id', 'ASC']],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
};

const createCampaignServicesIfNeeded = async (orderItem, order, transaction) => {
  try {
    await ProductServiceManager.createService(orderItem, order, transaction);
  } catch (error) {
    console.error('Create fallback campaign services error:', error);
  }
};

export const getFirstVerifiedFreeTreeCampaign = async (req, res) => {
  try {
    const availability = await FirstVerifiedFreeTreeCampaignService.getAvailability(req.user?.id || null);

    return res.json({
      success: true,
      data: {
        ...availability,
        title: 'Tặng cây sâm 1 năm',
        description: 'Chọn cây sâm 1 năm phù hợp, hoàn tất gói chăm sóc và bảo vệ cây để nhận ưu đãi dành riêng cho tài khoản đủ điều kiện.',
        cta_label: 'Nhận cây',
        cta_path: '/campaigns/free-tree',
      },
    });
  } catch (error) {
    console.error('Get first verified free tree campaign error:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thông tin chương trình tặng cây',
    });
  }
};

export const getFirstVerifiedFreeTreeRewardsByAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status = 'claimed',
      search = '',
    } = req.query;

    const parsedPage = parsePositiveInt(page, 1);
    const parsedLimit = Math.min(parsePositiveInt(limit, 10), 100);
    const offset = (parsedPage - 1) * parsedLimit;

    const whereClause = {
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
    };

    if (status && status !== 'all') {
      if (!CAMPAIGN_REWARD_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Trạng thái campaign không hợp lệ',
        });
      }
      whereClause.status = status;
    }

    const normalizedSearch = String(search || '').trim();
    const searchClause = {};
    if (normalizedSearch) {
      searchClause[Op.or] = [
        { '$User.full_name$': { [Op.like]: `%${normalizedSearch}%` } },
        { '$User.email$': { [Op.like]: `%${normalizedSearch}%` } },
        { '$User.phone$': { [Op.like]: `%${normalizedSearch}%` } },
        { '$Order.order_no$': { [Op.like]: `%${normalizedSearch}%` } },
        { '$Product.name$': { [Op.like]: `%${normalizedSearch}%` } },
        { '$Product.code$': { [Op.like]: `%${normalizedSearch}%` } },
      ];
      whereClause[Op.or] = searchClause[Op.or];
    }

    const include = [
      {
        model: User,
        attributes: ['id', 'full_name', 'email', 'phone'],
        required: false,
      },
      {
        model: Order,
        attributes: ['id', 'order_no', 'status', 'total_amount', 'created_at'],
        required: false,
      },
      {
        model: Product,
        attributes: ['id', 'code', 'name', 'age', 'price'],
        required: false,
      },
    ];

    const { rows } = await CampaignReward.findAndCountAll({
      where: whereClause,
      include,
      distinct: true,
      subQuery: false,
      order: [['id', 'DESC']],
    });

    const validCampaignRows = rows.filter((reward) => getRewardCampaignAge(reward) === 1);
    const count = validCampaignRows.length;
    const paginatedRows = validCampaignRows.slice(offset, offset + parsedLimit);

    const statusCounts = await CampaignReward.findAll({
      where: {
        campaign_code: whereClause.campaign_code,
        ...searchClause,
      },
      include,
      distinct: true,
      subQuery: false,
      order: [['id', 'DESC']],
    });

    const stats = CAMPAIGN_REWARD_STATUSES.reduce((acc, rewardStatus) => {
      acc[rewardStatus] = 0;
      return acc;
    }, {});
    statusCounts.forEach((reward) => {
      if (getRewardCampaignAge(reward) === 1) {
        stats[reward.status] = Number(stats[reward.status] || 0) + 1;
      }
    });

    return res.json({
      success: true,
      data: {
        rewards: paginatedRows,
        stats,
        pagination: {
          currentPage: parsedPage,
          totalPages: Math.ceil(count / parsedLimit),
          totalItems: count,
          itemsPerPage: parsedLimit,
        },
      },
    });
  } catch (error) {
    console.error('Get first verified free tree campaign rewards error:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách khách nhận cây',
    });
  }
};

export const grantFirstVerifiedFreeTreeByAdmin = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const userId = parsePositiveInt(req.body.user_id, null);
    const orderId = parsePositiveInt(req.body.order_id, null);
    const orderNo = String(req.body.order_no || '').trim();
    const sourceProductId = parsePositiveInt(req.body.source_product_id, null);
    const careFeeOptionId = parsePositiveInt(req.body.care_fee_option_id, null);
    const insuranceFeeOptionId = parsePositiveInt(req.body.insurance_fee_option_id, null);

    if (!userId || (!orderId && !orderNo)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập user_id và order_id hoặc mã đơn hàng',
      });
    }

    const user = await User.findOne({
      where: { id: userId, role: 'user', is_active: true, is_deleted: false },
      attributes: ['id', 'full_name', 'email', 'phone'],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách hàng hợp lệ' });
    }

    const approvedDocument = await Document.findOne({
      where: { user_id: userId, is_approved: 'approved' },
      attributes: ['id'],
      transaction,
    });
    if (!approvedDocument) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Khách hàng chưa xác thực giấy tờ' });
    }

    const orderWhere = orderId ? { id: orderId } : { order_no: orderNo };
    const order = await Order.findOne({
      where: { ...orderWhere, user_id: userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!order) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng của khách này' });
    }
    if (!['paid', 'processing', 'completed'].includes(order.status)) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng chưa được xác nhận thanh toán. Vui lòng xác nhận thanh toán trước khi tặng cây backup.',
      });
    }

    const existingActiveReward = await CampaignReward.findOne({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        user_id: userId,
        status: { [Op.in]: ['reserved', 'claimed'] },
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (existingActiveReward?.status === 'claimed') {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Khách hàng đã nhận cây campaign' });
    }
    if (existingActiveReward && Number(existingActiveReward.order_id) !== Number(order.id)) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Khách hàng đang có suất campaign ở đơn hàng khác' });
    }

    let campaignOrderItem = await OrderItem.findOne({
      where: { order_id: order.id, product_id: { [Op.ne]: null } },
      include: [
        {
          model: Product,
          where: { age: 1 },
          required: true,
        },
      ],
      order: [['id', 'ASC']],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    let grantedProduct = campaignOrderItem?.Product || null;
    let sourceProduct = null;

    if (!campaignOrderItem || !grantedProduct) {
      sourceProduct = await findFallbackCampaignSourceProduct(sourceProductId, transaction);
      if (!sourceProduct) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: 'Không còn cây sâm 1 năm khả dụng để tặng' });
      }

      const reservation = await reserveTreeProducts({
        sourceProductId: sourceProduct.id,
        quantity: 1,
        orderId: order.id,
        transaction,
      });
      if (!reservation.success || reservation.legacy) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: reservation.message || 'Không thể giữ cây campaign backup',
        });
      }

      grantedProduct = reservation.reservedProducts[0];
      campaignOrderItem = await OrderItem.create({
        order_id: order.id,
        product_id: grantedProduct.id,
        source_product_id: sourceProduct.id,
        quantity: 1,
        unit_price: Number(sourceProduct.price) || 0,
        total_price: 0,
        care_fee: 0,
        insurance_fee: 0,
        vat_amount: 0,
        plant_vat: 0,
        care_vat: 0,
        insurance_vat: 0,
        care_fee_option_id: careFeeOptionId,
        insurance_fee_option_id: insuranceFeeOptionId,
      }, { transaction });
    } else {
      sourceProduct = campaignOrderItem.source_product_id
        ? await Product.findByPk(campaignOrderItem.source_product_id, { transaction })
        : grantedProduct;
    }

    if (
      grantedProduct.inventory_status === PRODUCT_INVENTORY_STATUS.AVAILABLE
      && grantedProduct.parent_product_id
    ) {
      await grantedProduct.update({
        inventory_status: PRODUCT_INVENTORY_STATUS.RESERVED,
        reserved_order_id: order.id,
        reserved_at: new Date(),
      }, { transaction });
    }

    await finalizeOrderProductReservations(order.id, userId, transaction);
    grantedProduct = await Product.findByPk(campaignOrderItem.product_id, { transaction });

    if (!grantedProduct || Number(grantedProduct.user_id) !== Number(userId)) {
      await transaction.rollback();
      return res.status(500).json({ success: false, message: 'Không thể chuyển cây campaign cho khách' });
    }

    if (!existingActiveReward) {
      await FirstVerifiedFreeTreeCampaignService.reserveReward({
        userId,
        orderId: order.id,
        productId: sourceProduct?.id || campaignOrderItem.source_product_id || grantedProduct.parent_product_id || grantedProduct.id,
        discountAmount: Number(sourceProduct?.price || grantedProduct.price || campaignOrderItem.unit_price || 1),
        metadata: {
          campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
          document_id: approvedDocument.id,
          product_age_at_reward: 1,
          campaign_product_age: 1,
          granted_by_admin_id: req.user?.id,
          fallback_grant: true,
        },
        transaction,
      });
    } else {
      await existingActiveReward.update({
        product_id: sourceProduct?.id || campaignOrderItem.source_product_id || grantedProduct.parent_product_id || grantedProduct.id,
        discount_amount: Number(sourceProduct?.price || grantedProduct.price || campaignOrderItem.unit_price || existingActiveReward.discount_amount || 1),
        metadata: {
          ...(existingActiveReward.metadata || {}),
          document_id: approvedDocument.id,
          product_age_at_reward: 1,
          campaign_product_age: 1,
          granted_by_admin_id: req.user?.id,
          fallback_grant: true,
        },
        status: 'reserved',
        updated_at: new Date(),
      }, { transaction });
    }

    await FirstVerifiedFreeTreeCampaignService.markOrderClaimed(order.id, { transaction });

    if (campaignOrderItem.care_fee_option_id || campaignOrderItem.insurance_fee_option_id) {
      await createCampaignServicesIfNeeded(campaignOrderItem, order, transaction);
    }

    await transaction.commit();

    return res.json({
      success: true,
      message: 'Đã tặng cây campaign backup cho khách hàng',
      data: {
        user,
        order_id: order.id,
        order_no: order.order_no,
        product_id: grantedProduct.id,
        product_code: grantedProduct.code,
        product_name: grantedProduct.name,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Grant first verified free tree by admin error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Lỗi server khi tặng cây campaign backup',
    });
  }
};
