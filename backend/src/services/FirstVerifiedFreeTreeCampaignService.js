import { Op } from 'sequelize';
import { CampaignReward, Document, User } from '../models/index.js';

export const FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE = 'FIRST_100_VERIFIED_FREE_TREE';

const parsePositiveInt = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

const isEnabled = () => process.env.FIRST_VERIFIED_FREE_TREE_ENABLED !== 'false';
const getCampaignLimit = () => parsePositiveInt(process.env.FIRST_VERIFIED_FREE_TREE_LIMIT, 100);

const toPlain = (value) => (value && typeof value.toJSON === 'function' ? value.toJSON() : value);

const hasRequiredFees = (careFeeOption, insuranceFeeOption) => Boolean(careFeeOption && insuranceFeeOption);

export const FirstVerifiedFreeTreeCampaignService = {
  async getAvailability(userId = null, options = {}) {
    const transaction = options.transaction || null;
    const limit = getCampaignLimit();

    if (!isEnabled()) {
      return {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        enabled: false,
        limit,
        used_count: 0,
        remaining_count: 0,
        has_available_rewards: false,
        eligible: false,
        reason: 'disabled',
        should_show_popup: false,
      };
    }

    const usedCount = await CampaignReward.count({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        status: { [Op.in]: ['reserved', 'claimed'] },
      },
      transaction,
    });
    const remainingCount = Math.max(0, limit - usedCount);
    const hasAvailableRewards = remainingCount > 0;

    if (!userId) {
      return {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        enabled: true,
        limit,
        used_count: usedCount,
        remaining_count: remainingCount,
        has_available_rewards: hasAvailableRewards,
        eligible: false,
        reason: 'login_required',
        should_show_popup: false,
      };
    }

    const eligibility = await this.getEligibility(userId, { transaction });
    const shouldShowPopup = hasAvailableRewards && (
      eligibility.eligible === true || eligibility.reason === 'identity_not_verified'
    );

    return {
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
      enabled: true,
      limit,
      used_count: usedCount,
      remaining_count: remainingCount,
      has_available_rewards: hasAvailableRewards,
      ...eligibility,
      should_show_popup: shouldShowPopup,
    };
  },

  async getEligibility(userId, options = {}) {
    const transaction = options.transaction || null;
    if (!isEnabled()) return { eligible: false, reason: 'disabled' };

    const user = await User.findOne({
      where: { id: userId, role: 'user', is_deleted: false, is_active: true },
      attributes: ['id', 'role'],
      transaction,
      raw: true,
    });
    if (!user) return { eligible: false, reason: 'invalid_user' };

    const approvedDocument = await Document.findOne({
      where: { user_id: userId, is_approved: 'approved' },
      attributes: ['id'],
      transaction,
      raw: true,
    });
    if (!approvedDocument) return { eligible: false, reason: 'identity_not_verified' };

    const existingReward = await CampaignReward.findOne({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        user_id: userId,
        status: { [Op.in]: ['reserved', 'claimed'] },
      },
      transaction,
    });
    if (existingReward) return { eligible: false, reason: 'already_used' };

    const limit = getCampaignLimit();
    const usedCount = await CampaignReward.count({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        status: { [Op.in]: ['reserved', 'claimed'] },
      },
      transaction,
    });
    const remainingCount = Math.max(0, limit - usedCount);
    if (remainingCount <= 0) {
      return { eligible: false, reason: 'no_available_slots', used_count: usedCount, remaining_count: 0, limit };
    }

    return {
      eligible: true,
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
      used_count: usedCount,
      remaining_count: remainingCount,
      limit,
      document_id: approvedDocument.id,
    };
  },

  async calculateLine({ userId, product, quantity = 1, careFeeOption = null, insuranceFeeOption = null, transaction = null }) {
    const plainProduct = toPlain(product);
    const itemQuantity = Math.max(1, Number(quantity) || 1);
    const basePrice = Number(plainProduct?.price) || 0;
    const productAge = Number(plainProduct?.age) || null;
    const careFee = Number(toPlain(careFeeOption)?.price) || 0;
    const insuranceFee = Number(toPlain(insuranceFeeOption)?.price) || 0;
    const normalUnitPrice = basePrice + careFee + insuranceFee;
    const normalLineTotal = normalUnitPrice * itemQuantity;

    const eligibility = await this.getEligibility(userId, { transaction });
    const hasFees = hasRequiredFees(careFeeOption, insuranceFeeOption);
    if (productAge !== 1) {
      return {
        eligible: false,
        reason: 'product_age_not_eligible',
        base_price: basePrice,
        care_fee: careFee,
        insurance_fee: insuranceFee,
        unit_price: normalUnitPrice,
        line_total: normalLineTotal,
        discount_amount: 0,
        metadata: { ...eligibility, product_age_at_reward: productAge, campaign_product_age: 1 },
      };
    }

    if (!eligibility.eligible || !hasFees) {
      return {
        eligible: eligibility.eligible,
        reason: eligibility.reason || (!hasFees ? 'missing_required_fees' : null),
        base_price: basePrice,
        care_fee: careFee,
        insurance_fee: insuranceFee,
        unit_price: normalUnitPrice,
        line_total: normalLineTotal,
        discount_amount: 0,
        metadata: { ...eligibility, product_age_at_reward: productAge, campaign_product_age: 1 },
      };
    }

    const discountAmount = Math.min(basePrice, normalLineTotal);
    const discountedLineTotal = normalLineTotal - discountAmount;
    return {
      eligible: true,
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
      base_price: basePrice,
      care_fee: careFee,
      insurance_fee: insuranceFee,
      unit_price: normalUnitPrice,
      line_total: discountedLineTotal,
      discount_amount: discountAmount,
      free_quantity: 1,
      metadata: { ...eligibility, product_age_at_reward: productAge, campaign_product_age: 1 },
    };
  },

  async calculateLineDynamic({ userId, product, quantity = 1, basePrice = 0, careFee = 0, guaranteeFee = 0, transaction = null }) {
    const plainProduct = toPlain(product);
    const itemQuantity = Math.max(1, Number(quantity) || 1);
    const base = Number(basePrice) || 0;
    const care = Number(careFee) || 0;
    const guarantee = Number(guaranteeFee) || 0;
    const productAge = Number(plainProduct?.age) || null;
    const normalUnitPrice = base + care + guarantee;
    const normalLineTotal = normalUnitPrice * itemQuantity;

    const baseResult = {
      base_price: base,
      care_fee: care,
      insurance_fee: guarantee,
      unit_price: normalUnitPrice,
      line_total: normalLineTotal,
      discount_amount: 0,
    };

    if (productAge !== 1) {
      return {
        ...baseResult,
        eligible: false,
        reason: 'product_age_not_eligible',
        metadata: { product_age_at_reward: productAge, campaign_product_age: 1, pricing_type: 'dynamic' },
      };
    }

    const eligibility = await this.getEligibility(userId, { transaction });
    if (!eligibility.eligible) {
      return {
        ...baseResult,
        eligible: false,
        reason: eligibility.reason,
        metadata: { ...eligibility, product_age_at_reward: productAge, campaign_product_age: 1, pricing_type: 'dynamic' },
      };
    }

    const discountAmount = Math.min(base, normalLineTotal);
    return {
      eligible: true,
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
      base_price: base,
      care_fee: care,
      insurance_fee: guarantee,
      unit_price: normalUnitPrice,
      line_total: normalLineTotal - discountAmount,
      discount_amount: discountAmount,
      free_quantity: 1,
      metadata: { ...eligibility, product_age_at_reward: productAge, campaign_product_age: 1, pricing_type: 'dynamic' },
    };
  },

  async reserveReward({ userId, orderId, productId, discountAmount, metadata = null, transaction = null }) {
    if (!discountAmount || discountAmount <= 0) return null;
    const limit = getCampaignLimit();
    const usedCount = await CampaignReward.count({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        status: { [Op.in]: ['reserved', 'claimed'] },
      },
      transaction,
      lock: transaction?.LOCK?.UPDATE,
    });

    if (usedCount >= limit) {
      throw new Error('FIRST_VERIFIED_FREE_TREE_NO_AVAILABLE_SLOTS');
    }

    const existingReward = await CampaignReward.findOne({
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        user_id: userId,
      },
      transaction,
      lock: transaction?.LOCK?.UPDATE,
    });

    if (existingReward) {
      if (existingReward.status === 'reserved' || existingReward.status === 'claimed') {
        if (Number(existingReward.order_id) === Number(orderId)) {
          return existingReward;
        }
        throw new Error('FIRST_VERIFIED_FREE_TREE_ALREADY_USED');
      }
      await existingReward.update({
        order_id: orderId,
        product_id: productId,
        discount_amount: discountAmount,
        status: 'reserved',
        metadata,
        claimed_at: null,
        updated_at: new Date(),
      }, { transaction });
      return existingReward;
    }

    return CampaignReward.create({
      campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
      user_id: userId,
      order_id: orderId,
      product_id: productId,
      discount_amount: discountAmount,
      status: 'reserved',
      metadata,
    }, { transaction });
  },

  async markOrderClaimed(orderId, options = {}) {
    const transaction = options.transaction || null;
    if (!orderId) return;
    await CampaignReward.update({
      status: 'claimed',
      claimed_at: new Date(),
      updated_at: new Date(),
    }, {
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        order_id: orderId,
        status: 'reserved',
      },
      transaction,
    });
  },

  async cancelOrderReservation(orderId, options = {}) {
    const transaction = options.transaction || null;
    if (!orderId) return;
    await CampaignReward.update({
      status: 'cancelled',
      updated_at: new Date(),
    }, {
      where: {
        campaign_code: FIRST_VERIFIED_FREE_TREE_CAMPAIGN_CODE,
        order_id: orderId,
        status: 'reserved',
      },
      transaction,
    });
  },
};
