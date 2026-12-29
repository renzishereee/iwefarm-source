import { Cart } from '../models/Cart.js';
import { CartItem } from '../models/CartItem.js';
import { Product } from '../models/Product.js';
import { ProductFeeOptions } from '../models/ProductFeeOptions.js';
import { ProcessedGinsengProduct } from '../models/ProcessedGinsengProduct.js';
import { sequelize } from '../config/database.js';
import {
  calculateProductTotalPrice,
  getCalculatedFeeOption,
  getGroupedFeeOptionsForProduct,
} from '../services/ProductFeeCalculator.js';
import { FirstVerifiedFreeTreeCampaignService } from '../services/FirstVerifiedFreeTreeCampaignService.js';

const validateProductFeeOption = async (product, feeOptionId, feeType) => {
  if (!feeOptionId) return true;
  const feeOption = await ProductFeeOptions.findByPk(feeOptionId);
  if (!feeOption || feeOption.fee_type !== feeType || feeOption.is_active !== true) return false;
  return Number(feeOption.age) === Number(product?.age);
};

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const parseNullablePositiveInt = (value) => {
  if (value === undefined || value === null || value === '') return null;
  return parsePositiveInt(value);
};

export const CartController = {
  async getCart(req, res) {
    try {
      const cart = await Cart.findOne({
        where: { user_id: req.user.id, status: 'active' },
        include: { model: CartItem }
      });
      if (!cart) return res.json({ items: [], total: 0 });
      const cartItems = [...(cart.CartItems || [])].sort((a, b) => {
        const createdDiff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return createdDiff || Number(a.id) - Number(b.id);
      });
      const items = await Promise.all(cartItems.map(async (item) => {
        let product = null;
        let unitPriceWithFees = 0;
        let lineTotal = 0;
        let care_fee_option = null;
        let insurance_fee_option = null;
        let care_fee_options = [];
        let insurance_fee_options = [];
        if (item.item_type === 'product') {
          product = await Product.findByPk(item.item_id);
          if (item.care_fee_option_id) {
            care_fee_option = await getCalculatedFeeOption(product, item.care_fee_option_id, 'care');
          }
          if (item.insurance_fee_option_id) {
            insurance_fee_option = await getCalculatedFeeOption(product, item.insurance_fee_option_id, 'insurance');
          }
          if (product && product.age) {
            const groupedFeeOptions = await getGroupedFeeOptionsForProduct(product);
            care_fee_options = groupedFeeOptions.care_fees;
            insurance_fee_options = groupedFeeOptions.insurance_fees;
          }
          const careFeeOptionId = item.care_fee_option_id;
          const insuranceFeeOptionId = item.insurance_fee_option_id;
          unitPriceWithFees = await calculateProductTotalPrice(product, 1, careFeeOptionId, insuranceFeeOptionId);
          lineTotal = unitPriceWithFees * item.quantity;
          let campaign_discount_amount = 0;
          const campaignLine = await FirstVerifiedFreeTreeCampaignService.calculateLine({
            userId: req.user.id,
            product,
            quantity: item.quantity,
            careFeeOption: care_fee_option,
            insuranceFeeOption: insurance_fee_option,
          });
          const campaign_eligible_discount_amount = Number(campaignLine.discount_amount || 0);
          item = {
            ...item.toJSON(),
            care_fee_option,
            insurance_fee_option,
            care_fee_options,
            insurance_fee_options,
            campaign_discount_amount,
            campaign_eligible_discount_amount,
            unit_price_with_fees: unitPriceWithFees,
            line_total: lineTotal,
          };
        } else if (item.item_type === 'processed_ginseng_product') {
          product = await ProcessedGinsengProduct.findByPk(item.item_id);
          unitPriceWithFees = Number(product?.price) || 0;
          lineTotal = unitPriceWithFees * item.quantity;
          item = {
            ...item.toJSON(),
            care_fee_option: null,
            insurance_fee_option: null,
            care_fee_options: [],
            insurance_fee_options: [],
            unit_price_with_fees: unitPriceWithFees,
            line_total: lineTotal,
          };
        }
        return {
          ...item,
          product: {
            ...product?.toJSON(),
            calculated_price: Number(product?.price) || 0,
            price_with_fees: unitPriceWithFees,
          }
        };
      }));

      const campaignPreviewItem = items.find((item) => Number(item.campaign_eligible_discount_amount || 0) > 0);
      if (campaignPreviewItem) {
        campaignPreviewItem.campaign_discount_amount = Number(campaignPreviewItem.campaign_eligible_discount_amount || 0);
        campaignPreviewItem.line_total = Math.max(
          0,
          Number(campaignPreviewItem.line_total || 0) - campaignPreviewItem.campaign_discount_amount
        );
      }

      const total = items.reduce((sum, item) => {
        const itemPrice = item.line_total || 0;
        return sum + itemPrice;
      }, 0);
      res.json({ items, total });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async addItem(req, res) {
    try {
      const { item_type, item_id, quantity, care_fee_option_id, insurance_fee_option_id, clear_item_before_add = false } = req.body;
      console.log("Add to cart request:", req.body);
      if (typeof clear_item_before_add !== 'boolean' && !['true', 'false', '1', '0'].includes(String(clear_item_before_add))) {
        return res.status(400).json({ error: 'clear_item_before_add phải là boolean' });
      }

      const parsedItemId = parsePositiveInt(item_id);
      const parsedQuantity = quantity === undefined ? 1 : parsePositiveInt(quantity);
      const parsedCareFeeOptionId = parseNullablePositiveInt(care_fee_option_id);
      const parsedInsuranceFeeOptionId = parseNullablePositiveInt(insurance_fee_option_id);
      if (!parsedItemId || !parsedQuantity) {
        return res.status(400).json({ error: 'Sản phẩm hoặc số lượng không hợp lệ' });
      }
      if ((care_fee_option_id !== undefined && care_fee_option_id !== null && !parsedCareFeeOptionId) ||
          (insurance_fee_option_id !== undefined && insurance_fee_option_id !== null && !parsedInsuranceFeeOptionId)) {
        return res.status(400).json({ error: 'Tùy chọn phí không hợp lệ' });
      }
      
      let product = null;
      if (item_type === 'product') {
        product = await Product.findByPk(parsedItemId);

        if (parsedCareFeeOptionId) {
          if (!(await validateProductFeeOption(product, parsedCareFeeOptionId, 'care'))) {
            return res.status(400).json({ error: 'Care fee option không hợp lệ' });
          }
        }

        if (parsedInsuranceFeeOptionId) {
          if (!(await validateProductFeeOption(product, parsedInsuranceFeeOptionId, 'insurance'))) {
            return res.status(400).json({ error: 'Insurance fee option không hợp lệ' });
          }
        }
      } else if (item_type === 'processed_ginseng_product') {
        product = await ProcessedGinsengProduct.findByPk(parsedItemId);
      } else {
        return res.status(400).json({ error: 'Loại sản phẩm không hợp lệ' });
      }
      if (!product) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
      
      let cart = await Cart.findOne({ where: { user_id: req.user.id, status: 'active' } });
      if (!cart) cart = await Cart.create({ user_id: req.user.id });
      
      const whereCondition = { 
        cart_id: cart.id, 
        item_type, 
        item_id: parsedItemId 
      };
      
      if (item_type === 'product') {
        whereCondition.care_fee_option_id = parsedCareFeeOptionId;
        whereCondition.insurance_fee_option_id = parsedInsuranceFeeOptionId;
      }
      
      let item = await CartItem.findOne({ where: whereCondition });
      const clearBefore =
        clear_item_before_add === true ||
        clear_item_before_add === 'true' ||
        clear_item_before_add === '1';
      const addQty = clearBefore ? 1 : parsedQuantity;
      const currentQty = item ? item.quantity : 0;

      if (clearBefore) {
        if (1 > product.stock) {
          return res.status(400).json({ error: 'Số lượng vượt quá tồn kho, không thể thêm vào giỏ hàng' });
        }
      } else {
        if (currentQty + addQty > product.stock) {
          return res.status(400).json({ error: 'Số lượng vượt quá tồn kho, không thể thêm vào giỏ hàng' });
        }
      }

      if (item) {
        if (clearBefore) {
          item.quantity = 1;
          if (item_type === 'product') {
            if (typeof care_fee_option_id !== 'undefined') item.care_fee_option_id = parsedCareFeeOptionId;
            if (typeof insurance_fee_option_id !== 'undefined') item.insurance_fee_option_id = parsedInsuranceFeeOptionId;
          }
        } else {
          item.quantity += addQty;
        }
        await item.save();
      } else {
        const createData = { 
          cart_id: cart.id, 
          item_type, 
          item_id: parsedItemId, 
          quantity: addQty 
        };
        
        if (item_type === 'product') {
          createData.care_fee_option_id = parsedCareFeeOptionId;
          createData.insurance_fee_option_id = parsedInsuranceFeeOptionId;
        }
        
        item = await CartItem.create(createData);
      }
      res.status(201).json({ item, success: "Thêm vào giỏ hàng thành công" });
    } catch (err) {
      res.status(400).json({ error: 'Internal server error' });
    }
  },

  async updateItem(req, res) {
    try {
      const { quantity, care_fee_option_id, insurance_fee_option_id } = req.body;
      const itemId = parsePositiveInt(req.params.itemId);
      if (!itemId) return res.status(400).json({ error: 'ID item không hợp lệ' });

      const cart = await Cart.findOne({ where: { user_id: req.user.id, status: 'active' } });
      if (!cart) return res.status(404).json({ error: 'Cart not found' });

      const item = await CartItem.findOne({ where: { id: itemId, cart_id: cart.id } });
      if (!item) return res.status(404).json({ error: 'Item not found' });
      const parsedQuantity = quantity === undefined ? undefined : parsePositiveInt(quantity);
      const parsedCareFeeOptionId = parseNullablePositiveInt(care_fee_option_id);
      const parsedInsuranceFeeOptionId = parseNullablePositiveInt(insurance_fee_option_id);
      if (quantity !== undefined && !parsedQuantity) {
        return res.status(400).json({ error: 'Số lượng không hợp lệ' });
      }
      if ((care_fee_option_id !== undefined && care_fee_option_id !== null && !parsedCareFeeOptionId) ||
          (insurance_fee_option_id !== undefined && insurance_fee_option_id !== null && !parsedInsuranceFeeOptionId)) {
        return res.status(400).json({ error: 'Tùy chọn phí không hợp lệ' });
      }
      
      let product = null;
      if (item.item_type === 'product') {
        product = await Product.findByPk(item.item_id);
        
        if (care_fee_option_id !== undefined) {
          if (parsedCareFeeOptionId !== null) {
            if (!(await validateProductFeeOption(product, parsedCareFeeOptionId, 'care'))) {
              return res.status(400).json({ error: 'Care fee option không hợp lệ' });
            }
          }
        }

        if (insurance_fee_option_id !== undefined) {
          if (parsedInsuranceFeeOptionId !== null) {
            if (!(await validateProductFeeOption(product, parsedInsuranceFeeOptionId, 'insurance'))) {
              return res.status(400).json({ error: 'Insurance fee option không hợp lệ' });
            }
          }
        }
      } else if (item.item_type === 'processed_ginseng_product') {
        product = await ProcessedGinsengProduct.findByPk(item.item_id);
      }
      
      if (!product) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
      
      if (parsedQuantity !== undefined && parsedQuantity > product.stock) {
        return res.status(400).json({ error: 'Số lượng vượt quá tồn kho, không thể cập nhật' });
      }
      
      if (quantity !== undefined) {
        item.quantity = parsedQuantity;
      }
      
      if (item.item_type === 'product') {
        if (care_fee_option_id !== undefined) {
          item.care_fee_option_id = parsedCareFeeOptionId;
        }
        if (insurance_fee_option_id !== undefined) {
          item.insurance_fee_option_id = parsedInsuranceFeeOptionId;
        }
      }
      
      await item.save();
      res.json({ item, success: "Cập nhật giỏ hàng thành công" });
    } catch (err) {
      res.status(400).json({ error: 'Internal server error' });
    }
  },

  async removeItem(req, res) {
    try {
      const itemId = parsePositiveInt(req.params.itemId);
      if (!itemId) return res.status(400).json({ error: 'ID item không hợp lệ' });

      const cart = await Cart.findOne({ where: { user_id: req.user.id, status: 'active' } });
      if (!cart) return res.status(404).json({ error: 'Cart not found' });

      const item = await CartItem.findOne({ where: { id: itemId, cart_id: cart.id } });
      if (!item) return res.status(404).json({ error: 'Item not found' });
      await item.destroy();
      res.json({ message: 'Item removed' });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async clearCart(req, res) {
    try {
      const cart = await Cart.findOne({ where: { user_id: req.user.id, status: 'active' } });
      if (!cart) return res.json({ message: 'Cart is already empty' });
      await CartItem.destroy({ where: { cart_id: cart.id } });
      res.json({ message: 'Cart cleared' });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};
