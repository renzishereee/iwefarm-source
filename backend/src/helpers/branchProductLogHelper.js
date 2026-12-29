import { BranchProcessedProductLog } from '../models/index.js'

export class BranchProductLogHelper {
  static async logCreate(branchProduct, actorId = null, options = {}) {
    try {
      await BranchProcessedProductLog.create({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'create',
        actor_id: actorId,
        new_values: {
          price: branchProduct.price,
          import_price: branchProduct.import_price,
          stock: branchProduct.stock,
          initial_stock: branchProduct.initial_stock,
          commission_percent: branchProduct.commission_percent,
          is_available: branchProduct.is_available
        },
        reason: options.reason || "Thêm sản phẩm vào chi nhánh",
        ip_address: options.ipAddress || null,
        user_agent: options.userAgent || null
      });
    } catch (error) {
      console.error('Error logging branch product create:', error);
    }
  }

  static async logUpdate(branchProduct, updateData, actorId = null, options = {}) {
    try {
      const changedFields = Object.keys(updateData);
      const oldValues = {};
      const newValues = { ...updateData };

      changedFields.forEach(field => {
        oldValues[field] = branchProduct[field];
      });

      await BranchProcessedProductLog.create({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'update',
        actor_id: actorId,
        old_values: oldValues,
        new_values: newValues,
        changed_fields: changedFields,
        reason: options.reason || "Cập nhật thông tin sản phẩm chi nhánh",
        ip_address: options.ipAddress || null,
        user_agent: options.userAgent || null
      });
    } catch (error) {
      console.error('Error logging branch product update:', error);
    }
  }

  static async logDelete(branchProduct, actorId = null, options = {}) {
    try {
      await BranchProcessedProductLog.create({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'delete',
        actor_id: actorId,
        old_values: {
          price: branchProduct.price,
          import_price: branchProduct.import_price,
          stock: branchProduct.stock,
          initial_stock: branchProduct.initial_stock,
          commission_percent: branchProduct.commission_percent,
          is_available: branchProduct.is_available
        },
        reason: options.reason || "Xoá sản phẩm khỏi chi nhánh",
        ip_address: options.ipAddress || null,
        user_agent: options.userAgent || null
      });
    } catch (error) {
      console.error('Error logging branch product delete:', error);
    }
  }

  static async getLogs(productId, options = {}) {
    try {
      const {
        limit = 10,
        offset = 0,
        action = null,
        startDate = null,
        endDate = null
      } = options;

      const whereClause = { branch_processed_product_id: productId };

      if (action) {
        whereClause.action = action;
      }

      if (startDate || endDate) {
        whereClause.created_at = {};
        if (startDate) {
          whereClause.created_at[Op.gte] = new Date(startDate);
        }
        if (endDate) {
          whereClause.created_at[Op.lte] = new Date(endDate);
        }
      }

      const { count, rows } = await BranchProcessedProductLog.findAndCountAll({
        where: whereClause,
        include: [
          {
            association: 'actor',
            attributes: ['id', 'full_name', 'email'],
            required: false
          }
        ],
        limit,
        offset,
        order: [['created_at', 'DESC']]
      });

      return { count, rows };
    } catch (error) {
      console.error('Error getting branch product logs:', error);
      throw error;
    }
  }

  static async getBranchLogs(branchId, options = {}) {
    try {
      const {
        limit = 10,
        offset = 0,
        action = null,
        startDate = null,
        endDate = null
      } = options;

      const whereClause = { branch_id: branchId };

      if (action) {
        whereClause.action = action;
      }

      if (startDate || endDate) {
        whereClause.created_at = {};
        if (startDate) {
          whereClause.created_at[Op.gte] = new Date(startDate);
        }
        if (endDate) {
          whereClause.created_at[Op.lte] = new Date(endDate);
        }
      }

      const { count, rows } = await BranchProcessedProductLog.findAndCountAll({
        where: whereClause,
        include: [
          {
            association: 'actor',
            attributes: ['id', 'full_name', 'email'],
            required: false
          },
          {
            association: 'branchProduct',
            attributes: ['id', 'stock', 'price'],
            required: false
          }
        ],
        limit,
        offset,
        order: [['created_at', 'DESC']]
      });

      return { count, rows };
    } catch (error) {
      console.error('Error getting branch logs:', error);
      throw error;
    }
  }
}

export default BranchProductLogHelper
