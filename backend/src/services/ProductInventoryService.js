import { Op } from "sequelize";
import { Beds, Cell, Garden, OrderItem, Product, ProcessedGinsengProduct } from "../models/index.js";

export const PRODUCT_INVENTORY_STATUS = {
  AVAILABLE: "available",
  RESERVED: "reserved",
  SOLD: "sold",
};

const pad2 = (value) => String(value).padStart(2, "0");

const removeVietnameseTones = (str = "") =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

const getPlantInitials = (name = "") => {
  const tokens = removeVietnameseTones(name).match(/[a-zA-Z0-9]+/g) || [];
  const code = tokens
    .map((token) => (/^\d+$/.test(token) ? token : token[0]?.toUpperCase()))
    .join("");

  return code || "C";
};

const getBedCode = (bed) => {
  const source = String(bed?.name || bed?.id || "1").trim();
  const numberPart = source.match(/\d+/)?.[0];
  if (numberPart) return pad2(numberPart);

  return getPlantInitials(source);
};

const getAvailableProductCode = async (baseCode, fallbackSuffix, transaction) => {
  const candidates = [baseCode];
  if (fallbackSuffix) {
    candidates.push(`${baseCode}.${fallbackSuffix}`);
  }

  for (let index = 2; index <= 100; index += 1) {
    candidates.push(`${baseCode}.${fallbackSuffix || "D"}${index}`);
  }

  for (const code of candidates) {
    const existingProduct = await Product.findOne({
      where: { code },
      attributes: ["id"],
      transaction,
    });

    if (!existingProduct) return code;
  }

  throw new Error(`Unable to generate unique product code from ${baseCode}`);
};

export const generateTreeProductCode = async (productLike, cell, options = {}) => {
  const { transaction } = options;
  const bed = await Beds.findByPk(productLike.bed_id, { transaction });
  if (!bed) return null;

  const garden = productLike.garden_id
    ? await Garden.findByPk(productLike.garden_id, { transaction })
    : null;

  const year = productLike.birth_date
    ? new Date(productLike.birth_date).getFullYear().toString().slice(-2)
    : new Date().getFullYear().toString().slice(-2);

  const gardenPrefix = garden?.name
    ? getPlantInitials(garden.name)
    : getPlantInitials(productLike.garden_name || productLike.name);

  const bedCode = getBedCode(bed);
  const columns = Math.max(Number(bed.column) || 1, 1);
  const cellNumber = Number(cell.number) || 1;
  const row = Math.ceil(cellNumber / columns);
  const columnIndex = ((cellNumber - 1) % columns) + 1;
  const columnLetter = String.fromCharCode(64 + Math.min(columnIndex, 26));
  const position = `${row}${columnLetter}`;
  const baseCode = `${year}.${gardenPrefix}.${bedCode}.${position}`;

  return getAvailableProductCode(
    baseCode,
    garden?.id ? `G${garden.id}` : `B${bed.id}`,
    transaction
  );
};

export const syncParentStock = async (parentProductId, transaction = null) => {
  if (!parentProductId) return null;

  const availableCount = await Product.count({
    where: {
      parent_product_id: parentProductId,
      inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
      is_active: true,
    },
    transaction,
  });

  await Product.update(
    { stock: availableCount },
    { where: { id: parentProductId }, transaction }
  );

  return availableCount;
};

export const createTreeProductsForBed = async ({
  parentProduct,
  cells,
  bed,
  gardenId,
  userId,
  transaction = null,
}) => {
  const createdProducts = [];

  for (const cell of cells) {
    const code = await generateTreeProductCode(
      {
        name: parentProduct.name,
        garden_id: gardenId,
        bed_id: bed.id,
        birth_date: parentProduct.birth_date,
      },
      cell,
      { transaction }
    );

    const child = await Product.create(
      {
        code,
        name: parentProduct.name,
        slug: `${parentProduct.slug}-cell-${pad2(cell.number)}`,
        description: parentProduct.description,
        price: parentProduct.price,
        stock: 1,
        import_price: parentProduct.import_price,
        age: parentProduct.age,
        type: parentProduct.type,
        user_id: userId,
        require_terms_consent: parentProduct.require_terms_consent,
        images: parentProduct.images,
        category_id: parentProduct.category_id,
        garden_id: gardenId,
        bed_id: bed.id,
        cell_id: cell.id,
        status: parentProduct.status,
        approval_status: parentProduct.approval_status,
        birth_date: parentProduct.birth_date,
        camera_url: parentProduct.camera_url,
        camera_username: parentProduct.camera_username,
        camera_password: parentProduct.camera_password,
        commission_percent: parentProduct.commission_percent,
        parent_product_id: parentProduct.id,
        inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
        is_active: parentProduct.is_active,
      },
      { transaction }
    );

    createdProducts.push(child);
  }

  await syncParentStock(parentProduct.id, transaction);
  return createdProducts;
};

export const reserveTreeProducts = async ({
  sourceProductId,
  quantity,
  orderId,
  transaction = null,
}) => {
  const sourceProduct = await Product.findByPk(sourceProductId, { transaction });
  if (!sourceProduct) {
    return { success: false, message: "Không tìm thấy sản phẩm" };
  }

  const childCount = await Product.count({
    where: { parent_product_id: sourceProductId },
    transaction,
  });

  if (childCount === 0) {
    if (sourceProduct.stock < quantity) {
      return {
        success: false,
        message: `Sản phẩm ${sourceProduct.name} vượt quá tồn kho`,
      };
    }

    await sourceProduct.decrement("stock", { by: quantity, transaction });
    return {
      success: true,
      legacy: true,
      sourceProduct,
      reservedProducts: [sourceProduct],
    };
  }

  const reservedProducts = await Product.findAll({
    where: {
      parent_product_id: sourceProductId,
      inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
      is_active: true,
    },
    order: [["id", "ASC"]],
    limit: quantity,
    transaction,
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });

  if (reservedProducts.length < quantity) {
    return {
      success: false,
      message: `Sản phẩm ${sourceProduct.name} không đủ cây khả dụng`,
    };
  }

  for (const product of reservedProducts) {
    await product.update(
      {
        inventory_status: PRODUCT_INVENTORY_STATUS.RESERVED,
        reserved_order_id: orderId,
        reserved_at: new Date(),
      },
      { transaction }
    );
  }

  await syncParentStock(sourceProductId, transaction);

  return {
    success: true,
    legacy: false,
    sourceProduct,
    reservedProducts,
  };
};

export const releaseOrderProductReservations = async (orderId, transaction = null) => {
  const orderItems = await OrderItem.findAll({ where: { order_id: orderId }, transaction });

  for (const item of orderItems) {
    if (item.product_id) {
      const product = await Product.findByPk(item.product_id, { transaction });
      if (!product) continue;

      if (
        product.parent_product_id &&
        product.inventory_status === PRODUCT_INVENTORY_STATUS.RESERVED &&
        String(product.reserved_order_id) === String(orderId)
      ) {
        await product.update(
          {
            inventory_status: PRODUCT_INVENTORY_STATUS.AVAILABLE,
            reserved_order_id: null,
            reserved_at: null,
          },
          { transaction }
        );
        await syncParentStock(product.parent_product_id, transaction);
      } else if (!product.parent_product_id) {
        await product.increment("stock", { by: item.quantity, transaction });
      }
    } else if (item.processed_ginseng_product_id) {
      const processedProduct = await ProcessedGinsengProduct.findByPk(
        item.processed_ginseng_product_id,
        { transaction }
      );
      if (processedProduct) {
        await processedProduct.increment("stock", { by: item.quantity, transaction });
      }
    }
  }
};

export const finalizeOrderProductReservations = async (
  orderId,
  buyerUserId,
  transaction = null
) => {
  const orderItems = await OrderItem.findAll({
    where: { order_id: orderId, product_id: { [Op.ne]: null } },
    transaction,
  });
  const soldProductIds = [];

  for (const item of orderItems) {
    const product = await Product.findByPk(item.product_id, { transaction });
    if (
      !product ||
      !product.parent_product_id ||
      product.inventory_status !== PRODUCT_INVENTORY_STATUS.RESERVED ||
      String(product.reserved_order_id) !== String(orderId)
    ) {
      continue;
    }

    await product.update(
      {
        user_id: buyerUserId,
        inventory_status: PRODUCT_INVENTORY_STATUS.SOLD,
        sold_at: new Date(),
      },
      { transaction }
    );
    await syncParentStock(product.parent_product_id, transaction);
    soldProductIds.push(product.id);
  }

  const { applyBonusTreeRewardForPaidOrder } = await import("./BonusTreePromoService.js");
  await applyBonusTreeRewardForPaidOrder(orderId, { transaction });

  return soldProductIds;
};
