
import { User, Order, Product, OrderItem, Garden, Beds, ProcessedGinsengProduct, Referral } from '../models/index.js';
import { Op, fn, col } from 'sequelize';

const PAID_ORDER_STATUSES = ['completed', 'paid'];

const getDateWhere = (startDate, endDate) => {
  const createdAt = {};
  if (startDate) createdAt[Op.gte] = new Date(startDate);
  if (endDate) createdAt[Op.lte] = new Date(endDate);
  return Object.keys(createdAt).length ? { created_at: createdAt } : {};
};

const buildReferralTree = (customers, parentId) =>
  customers
    .filter((customer) => Number(customer.referred_by) === Number(parentId))
    .map((customer) => ({
      ...customer,
      children: buildReferralTree(customers, customer.id),
    }));

const getManagerDashboardData = async ({ user, startDate, endDate }) => {
  const referrals = await Referral.findAll({
    where: { referrer_id: user.id },
    attributes: ['referred_id', 'level'],
    raw: true,
  });
  const levelByUserId = new Map(
    referrals.map((referral) => [Number(referral.referred_id), Number(referral.level)])
  );
  const customerIds = [...levelByUserId.keys()];
  const customers = customerIds.length
    ? await User.findAll({
      where: { id: { [Op.in]: customerIds }, is_deleted: false },
      attributes: ['id', 'full_name', 'avatar_url', 'referred_by', 'referral_code', 'created_at', 'is_active'],
      order: [['created_at', 'DESC']],
      raw: true,
    })
    : [];
  const orderWhere = {
    user_id: { [Op.in]: customerIds.length ? customerIds : [-1] },
    ...getDateWhere(startDate, endDate),
  };
  const revenueWhere = {
    ...orderWhere,
    status: { [Op.in]: PAID_ORDER_STATUSES },
  };
  const totalOrders = await Order.count({ where: orderWhere });
  const totalRevenue = await Order.sum('total_amount', { where: revenueWhere }) || 0;
  const customerRows = customers.map((customer) => ({
    ...customer,
    level: levelByUserId.get(Number(customer.id)) || 1,
  }));

  return {
    scope: 'manager',
    totalCustomers: customerRows.length,
    directCustomers: customerRows.filter((customer) => customer.level === 1).length,
    totalOrders,
    totalRevenue,
    customers: customerRows,
    customerTree: buildReferralTree(customerRows, user.id),
  };
};

const getProviderDashboardData = async ({ user, startDate, endDate }) => {
  const productWhere = { user_id: user.id, parent_product_id: null };
  const processedProductWhere = { user_id: user.id };
  const providerProducts = await Product.findAll({
    where: { user_id: user.id },
    attributes: ['id'],
    raw: true,
  });
  const providerProcessedProducts = await ProcessedGinsengProduct.findAll({
    where: processedProductWhere,
    attributes: ['id'],
    raw: true,
  });
  const productIds = providerProducts.map((product) => product.id);
  const processedProductIds = providerProcessedProducts.map((product) => product.id);
  const itemRows = await OrderItem.findAll({
    attributes: ['order_id'],
    where: {
      [Op.or]: [
        { product_id: { [Op.in]: productIds.length ? productIds : [-1] } },
        { processed_ginseng_product_id: { [Op.in]: processedProductIds.length ? processedProductIds : [-1] } },
      ],
    },
    raw: true,
  });
  const orderIds = [...new Set(itemRows.map((item) => item.order_id))];
  const orderWhere = {
    id: { [Op.in]: orderIds.length ? orderIds : [-1] },
    ...getDateWhere(startDate, endDate),
  };
  const totalOrders = await Order.count({ where: orderWhere });
  const totalRevenue = await Order.sum('total_amount', {
    where: { ...orderWhere, status: { [Op.in]: PAID_ORDER_STATUSES } },
  }) || 0;

  return {
    scope: 'provider',
    totalProducts: await Product.count({ where: productWhere }),
    activeProducts: await Product.count({ where: { ...productWhere, is_active: true, approval_status: 'approved' } }),
    pendingProducts: await Product.count({ where: { ...productWhere, approval_status: 'pending' } }),
    totalProcessedProducts: providerProcessedProducts.length,
    totalGardens: await Garden.count({ where: { user_id: user.id } }),
    totalBeds: await Beds.count({ where: { user_id: user.id } }),
    totalOrders,
    totalRevenue,
  };
};

const DashboardService = {
  async getDashboardData({ startDate, endDate, periodType = 'day', user } = {}) {
    if (user?.role === 'provider') {
      return getProviderDashboardData({ user, startDate, endDate });
    }
    if (user?.role === 'manager') {
      return getManagerDashboardData({ user, startDate, endDate });
    }

    const totalUsers = await User.count();
    const totalProducts = await ProcessedGinsengProduct.count();
    const activeProducts = await ProcessedGinsengProduct.count({ where: { is_active: true } });
    const totalOrders = await Order.count();
    const totalRevenue = await Order.sum('total_amount', { where: { status: { [Op.in]: ['completed', 'paid'] } } });
    const totalGardens = await Garden.count();

    let orderWhere = { status: { [Op.in]: ['completed', 'paid'] } };
    if (startDate) {
      orderWhere.created_at = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      if (!orderWhere.created_at) orderWhere.created_at = {};
      orderWhere.created_at[Op.lte] = new Date(endDate);
    }
    const paidOrders = await Order.findAll({ where: orderWhere, attributes: ['id', 'created_at'] });
    const orderIds = paidOrders.map(o => o.id);
    let totalSoldProduct = 0;
    let totalSoldGinseng = 0;
    let soldStatsByDate = [];
    if (orderIds.length > 0) {
      const soldProductItems = await OrderItem.findAll({
        where: {
          order_id: { [Op.in]: orderIds },
          product_id: { [Op.not]: null }
        },
        attributes: ['quantity', 'order_id'],
        raw: true
      });
      totalSoldProduct = soldProductItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
      const soldGinsengItems = await OrderItem.findAll({
        where: {
          order_id: { [Op.in]: orderIds },
          processed_ginseng_product_id: { [Op.not]: null }
        },
        attributes: ['quantity', 'order_id'],
        raw: true
      });
      totalSoldGinseng = soldGinsengItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

      const orderIdToPeriod = {};
      paidOrders.forEach(o => {
        let period = null;
        const d = o.created_at ? new Date(o.created_at) : null;
        if (d) {
          if (periodType === 'year') {
            period = d.getFullYear().toString();
          } else if (periodType === 'month') {
            period = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
          } else {
            period = d.toISOString().slice(0,10);
          }
        }
        if (period) orderIdToPeriod[o.id] = period;
      });
      const periodStats = {};
      soldProductItems.forEach(item => {
        const period = orderIdToPeriod[item.order_id];
        if (period) {
          if (!periodStats[period]) periodStats[period] = 0;
          periodStats[period] += item.quantity || 0;
        }
      });
      soldGinsengItems.forEach(item => {
        const period = orderIdToPeriod[item.order_id];
        if (period) {
          if (!periodStats[period]) periodStats[period] = 0;
          periodStats[period] += item.quantity || 0;
        }
      });
      soldStatsByDate = Object.entries(periodStats).map(([period, quantity]) => ({ period, quantity }));
      soldStatsByDate.sort((a,b) => a.period.localeCompare(b.period));
    }

    const startOfWeek = new Date();
    startOfWeek.setHours(0,0,0,0);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const usersThisWeek = await User.count({ where: { created_at: { [Op.gte]: startOfWeek } } });
    const productsThisWeek = await ProcessedGinsengProduct.count({ where: { created_at: { [Op.gte]: startOfWeek } } });
    const ordersThisWeek = await Order.count({ where: { created_at: { [Op.gte]: startOfWeek } } });

    const bestSelling = await OrderItem.findAll({
      attributes: [
        'product_id',
        [fn('SUM', col('quantity')), 'sold']
      ],
      group: ['product_id'],
      order: [[fn('SUM', col('quantity')), 'DESC']],
      limit: 5,
      raw: true
    });
    let bestSellingProducts = [];
    for (let i = 0; i < bestSelling.length; i++) {
      const prod = await Product.findByPk(bestSelling[i].product_id);
      if (prod) {
        bestSellingProducts.push({
          id: prod.id,
          name: prod.name,
          sold: bestSelling[i].sold,
          rank: i+1
        });
      }
    }

    const recentOrders = await Order.findAll({ order: [['created_at', 'DESC']], limit: 1 });
    const recentProducts = await Product.findAll({ order: [['created_at', 'DESC']], limit: 1 });
    const recentUsers = await User.findAll({ order: [['created_at', 'DESC']], limit: 1 });
    const recentActivities = [];
    if (recentOrders.length > 0) recentActivities.push({ type: 'order', message: `Đơn hàng mới #${recentOrders[0].order_no}`, time: recentOrders[0].created_at });
    if (recentProducts.length > 0) recentActivities.push({ type: 'product', message: `Sản phẩm mới được thêm`, time: recentProducts[0].created_at });
    if (recentUsers.length > 0) recentActivities.push({ type: 'user', message: `Khách hàng mới đăng ký`, time: recentUsers[0].created_at });

    return {
  totalUsers,
  totalProducts,
  activeProducts,
  totalOrders,
  totalRevenue: totalRevenue || 0,
  totalGardens,
  totalSoldProduct,
  totalSoldGinseng,
  usersThisWeek,
  productsThisWeek,
  ordersThisWeek,
  bestSellingProducts,
  recentActivities,
  soldStatsByDate
    };
  }
};

export default DashboardService;
