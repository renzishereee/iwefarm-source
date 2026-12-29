import { ProductService } from '../models/index.js';

export const transferProductServices = async ({ productId, fromUserId, toUserId, transaction = null }) => {
  if (!productId || !fromUserId || !toUserId || Number(fromUserId) === Number(toUserId)) {
    return 0;
  }

  const [updatedCount] = await ProductService.update(
    {
      user_id: toUserId,
      updated_at: new Date(),
    },
    {
      where: {
        product_id: productId,
        user_id: fromUserId,
      },
      ...(transaction ? { transaction } : {}),
    }
  );

  return updatedCount;
};

export const transferProductsServices = async ({ productIds, fromUserId, toUserId, transaction = null }) => {
  if (!Array.isArray(productIds) || productIds.length === 0 || !fromUserId || !toUserId || Number(fromUserId) === Number(toUserId)) {
    return 0;
  }

  const [updatedCount] = await ProductService.update(
    {
      user_id: toUserId,
      updated_at: new Date(),
    },
    {
      where: {
        product_id: productIds,
        user_id: fromUserId,
      },
      ...(transaction ? { transaction } : {}),
    }
  );

  return updatedCount;
};
