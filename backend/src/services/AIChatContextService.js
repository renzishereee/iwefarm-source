import { Op } from 'sequelize'
import {
  Product,
  Order,
  OrderItem,
  Garden,
  Beds,
  Cell,
  Category,
  PaymentMethod,
  Setting,
  AITraining,
} from '../models/index.js'
import { sequelize } from '../config/database.js'

const parseSettingValue = (setting) => {
  if (!setting) return null
  if (setting.type === 'json') {
    try {
      return JSON.parse(setting.value)
    } catch {
      return setting.value
    }
  }
  return setting.value
}

const customerInventoryStatus = (status) => {
  switch (status) {
    case 'sold':
      return 'Đang sở hữu'
    case 'reserved':
      return 'Đang giữ chỗ'
    case 'available':
    case null:
    case undefined:
      return 'Có thể bán'
    case 'harvested':
      return 'Đã thu hoạch'
    default:
      return status
  }
}

const summarizeProduct = async (product, options = {}) => {
  const plain = product.get ? product.get({ plain: true }) : product
  const forOwner = options.forOwner === true
  const availableChildren = plain.parent_product_id
    ? null
    : await Product.count({
      where: {
        parent_product_id: plain.id,
        inventory_status: 'available',
        is_active: true,
        approval_status: 'approved',
      },
    })

  return {
    id: plain.id,
    code: plain.code,
    name: plain.name,
    price: plain.price,
    stock: plain.parent_product_id ? plain.stock : Math.max(Number(plain.stock || 0), availableChildren || 0),
    type: plain.type,
    status: forOwner ? customerInventoryStatus(plain.inventory_status) : plain.status,
    inventory_status: forOwner ? customerInventoryStatus(plain.inventory_status) : plain.inventory_status,
    customer_status: customerInventoryStatus(plain.inventory_status),
    approval_status: plain.approval_status,
    garden: plain.Garden?.name || plain.garden_name || null,
    bed: plain.Bed?.name || plain.bed_name || null,
    cell: plain.Cell?.number || plain.cell_number || null,
  }
}

const toNumber = (value) => Number(value || 0)

const extractYear = (name) => {
  const match = String(name || '').match(/\b(20\d{2})\b/)
  return match ? match[1] : null
}

const buildPublicProductSummary = async () => {
  const [rows] = await sequelize.query(`
    SELECT
      p.name,
      COUNT(DISTINCT p.id) AS product_batches,
      COALESCE(SUM(p.stock), 0) AS parent_stock,
      COALESCE(SUM(child.available_count), 0) AS available_children,
      COALESCE(SUM(child.sold_count), 0) AS sold_children,
      COALESCE(SUM(child.reserved_count), 0) AS reserved_children,
      MIN(p.price) AS min_price,
      MAX(p.price) AS max_price,
      MAX(p.updated_at) AS latest_updated_at
    FROM products p
    LEFT JOIN (
      SELECT
        parent_product_id,
        SUM(CASE WHEN inventory_status = 'available' THEN 1 ELSE 0 END) AS available_count,
        SUM(CASE WHEN inventory_status = 'sold' THEN 1 ELSE 0 END) AS sold_count,
        SUM(CASE WHEN inventory_status = 'reserved' THEN 1 ELSE 0 END) AS reserved_count
      FROM products
      WHERE
        parent_product_id IS NOT NULL
        AND is_active = 1
        AND approval_status = 'approved'
      GROUP BY parent_product_id
    ) child ON child.parent_product_id = p.id
    WHERE
      p.parent_product_id IS NULL
      AND p.is_active = 1
      AND p.approval_status = 'approved'
    GROUP BY p.name
    ORDER BY latest_updated_at DESC
  `)

  const productTypes = rows.map((row) => {
    const parentStock = toNumber(row.parent_stock)
    const availableChildren = toNumber(row.available_children)
    const availableCount = Math.max(parentStock, availableChildren)

    return {
      name: row.name,
      year: extractYear(row.name),
      product_batches: toNumber(row.product_batches),
      available_count: availableCount,
      parent_stock: parentStock,
      available_child_plants: availableChildren,
      sold_child_plants: toNumber(row.sold_children),
      reserved_child_plants: toNumber(row.reserved_children),
      min_price: toNumber(row.min_price),
      max_price: toNumber(row.max_price),
    }
  })

  return {
    distinct_product_types: productTypes.length,
    total_available_plants: productTypes.reduce((sum, item) => sum + item.available_count, 0),
    product_types: productTypes,
  }
}

export const AIChatContextService = {
  async buildContext({ user = null, message = '' }) {
    const normalizedMessage = String(message || '').toLowerCase()
    const context = {
      business: {
        name: 'iWE FARM',
        domain: 'iwefarm.com.vn',
        support_note: 'Nếu chatbot không tìm thấy dữ liệu, người dùng cần liên hệ admin iWE FARM.',
      },
      payment: {},
      product_catalog_summary: {
        distinct_product_types: 0,
        total_available_plants: 0,
        product_types: [],
      },
      public_products: [],
      training_data: [],
      user: null,
    }

    const settings = await Setting.findAll({
      where: {
        key: {
          [Op.in]: ['bank_code', 'bank_account', 'bank_account_name', 'app_min_version_ios', 'app_min_version_android'],
        },
      },
      raw: true,
    })

    context.payment = settings.reduce((acc, setting) => {
      acc[setting.key] = parseSettingValue(setting)
      return acc
    }, {})

    const trainings = await AITraining.findAll({
      where: { is_active: true },
      attributes: ['title', 'content', 'category'],
      raw: true,
    })
    context.training_data = trainings.map((t) => ({
      title: t.title,
      content: t.content,
      category: t.category || 'general',
    }))

    context.product_catalog_summary = await buildPublicProductSummary()

    const publicProducts = await Product.findAll({
      where: {
        parent_product_id: null,
        is_active: true,
        approval_status: 'approved',
      },
      include: [
        { model: Garden, attributes: ['id', 'name'], required: false },
        { model: Beds, attributes: ['id', 'name'], required: false },
        { model: Cell, attributes: ['id', 'number'], required: false },
        { model: Category, attributes: ['id', 'name'], required: false },
      ],
      order: [['updated_at', 'DESC']],
      limit: normalizedMessage.includes('sản phẩm') || normalizedMessage.includes('cây') ? 10 : 5,
    })

    context.public_products = await Promise.all(publicProducts.map(summarizeProduct))

    if (user?.id) {
      const latestOrders = await Order.findAll({
        where: { user_id: user.id },
        include: [
          {
            model: OrderItem,
            required: false,
            include: [
              {
                model: Product,
                attributes: ['id', 'code', 'name', 'price', 'inventory_status', 'garden_id', 'bed_id', 'cell_id'],
                required: false,
                include: [
                  { model: Garden, attributes: ['id', 'name'], required: false },
                  { model: Beds, attributes: ['id', 'name'], required: false },
                  { model: Cell, attributes: ['id', 'number'], required: false },
                ],
              },
            ],
          },
          { model: PaymentMethod, attributes: ['id', 'name', 'code'], required: false },
        ],
        order: [['created_at', 'DESC']],
        limit: 5,
      })

      const ownedPlants = await Product.findAll({
        where: {
          user_id: user.id,
          [Op.or]: [
            { inventory_status: 'sold' },
            { parent_product_id: { [Op.ne]: null } },
          ],
        },
        include: [
          { model: Garden, attributes: ['id', 'name'], required: false },
          { model: Beds, attributes: ['id', 'name'], required: false },
          { model: Cell, attributes: ['id', 'number'], required: false },
        ],
        order: [['updated_at', 'DESC']],
        limit: 10,
      })

      context.user = {
        id: user.id,
        name: user.full_name || null,
        email: user.email || null,
        phone: user.phone || null,
        role: user.role || null,
        latest_orders: latestOrders.map((order) => {
          const plain = order.get({ plain: true })
          return {
            id: plain.id,
            order_no: plain.order_no,
            status: plain.status,
            total_amount: plain.total_amount,
            type: plain.type,
            payment_method: plain.PaymentMethod?.name || plain.PaymentMethod?.code || null,
            created_at: plain.created_at,
            items: (plain.OrderItems || []).map((item) => ({
              product_id: item.product_id,
              quantity: item.quantity,
              unit_price: item.unit_price,
              product: item.Product ? {
                id: item.Product.id,
                code: item.Product.code,
                name: item.Product.name,
                inventory_status: customerInventoryStatus(item.Product.inventory_status),
                customer_status: customerInventoryStatus(item.Product.inventory_status),
                garden: item.Product.Garden?.name || null,
                bed: item.Product.Bed?.name || null,
                cell: item.Product.Cell?.number || null,
              } : null,
            })),
          }
        }),
        owned_plants: await Promise.all(ownedPlants.map((product) => summarizeProduct(product, { forOwner: true }))),
      }
    }

    return context
  },
}
