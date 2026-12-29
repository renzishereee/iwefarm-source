export const PERMISSION_KEYS = [
  'dashboard.view',

  'users.view',
  'users.create',
  'users.edit',
  'users.delete',

  'products.view',
  'products.create',
  'products.edit',
  'products.delete',
  'products.approve',
  'products.manage_visibility',
  'products.manage_commission',

  'ginseng_products.view',
  'ginseng_products.manage',

  'gardens.view',
  'gardens.manage',

  'beds.view',
  'beds.manage',

  'orders.view',
  'orders.manage',

  'wallets.view',
  'wallets.manage',

  'master_wallet.view',
  'master_wallet.manage',

  'payment_methods.view',
  'payment_methods.manage',

  'transactions.view',
  'transactions.manage',

  'transfer_plant.view',

  'commissions.view',
  'commissions.manage',

  'ranks.view',
  'ranks.manage',

  'articles.view',
  'articles.manage',

  'categories.view',
  'categories.manage',

  'branches.view',
  'branches.manage',

  'trading.view',
  'trading.manage',

  'chat.view',
  'booking.view',
  'booking.manage',
  'branch_ratings.view',
  'branch_ratings.manage',
  'platform_fees.view',
  'platform_fees.manage',

  'banners.view',
  'banners.manage',

  'complaints.view',
  'complaints.manage',

  'settings.view',
  'settings.manage',

  'notifications.manage',

  'shipping_fees.view',
  'shipping_fees.manage',

  'product_fees.view',
  'product_fees.manage',

  'product_services.view',
  'product_services.manage',

  'seo.manage',
];

export const DEFAULT_PERMISSIONS = {
  admin: Object.fromEntries(PERMISSION_KEYS.map(k => [k, true])),

  provider: {
    'dashboard.view': true,
    'products.view': true,
    'products.create': true,
    'products.edit': true,
    'ginseng_products.view': true,
    'ginseng_products.manage': true,
    'gardens.view': true,
    'gardens.manage': true,
    'beds.view': true,
    'beds.manage': true,
    'orders.view': true,
    'orders.manage': true,
    'articles.view': true,
    'articles.manage': true,
    'settings.view': true,
  },

  staff: {
    'beds.view': true,
    'beds.manage': true,
    'chat.view': true,
    'booking.view': true,
    'booking.manage': true,
    'branch_ratings.view': true,
  },

  manager: {
    'dashboard.view': true,
    'orders.view': true,
    'orders.manage': true,
    'branches.view': true,
    'branches.manage': true,
    'settings.view': true,
    'chat.view': true,
    'booking.view': true,
    'booking.manage': true,
  },

  user: {
  },
};

export const PERMISSION_GROUPS = [
  {
    key: 'dashboard',
    label: 'Tổng quan',
    permissions: ['dashboard.view'],
  },
  {
    key: 'users',
    label: 'Quản lý người dùng',
    permissions: ['users.view', 'users.create', 'users.edit', 'users.delete'],
  },
  {
    key: 'products',
    label: 'Sản phẩm tại vườn',
    permissions: [
      'products.view',
      'products.create',
      'products.edit',
      'products.delete',
      'products.approve',
      'products.manage_visibility',
      'products.manage_commission',
    ],
  },
  {
    key: 'ginseng_products',
    label: 'Sản phẩm chế biến',
    permissions: ['ginseng_products.view', 'ginseng_products.manage'],
  },
  {
    key: 'gardens',
    label: 'Quản lý vườn',
    permissions: ['gardens.view', 'gardens.manage'],
  },
  {
    key: 'beds',
    label: 'Quản lý luống',
    permissions: ['beds.view', 'beds.manage'],
  },
  {
    key: 'orders',
    label: 'Quản lý đơn hàng',
    permissions: ['orders.view', 'orders.manage'],
  },
  {
    key: 'wallets',
    label: 'Quản lý ví',
    permissions: ['wallets.view', 'wallets.manage'],
  },
  {
    key: 'master_wallet',
    label: 'Ví tổng',
    permissions: ['master_wallet.view', 'master_wallet.manage'],
  },
  {
    key: 'payment_methods',
    label: 'Phương thức thanh toán',
    permissions: ['payment_methods.view', 'payment_methods.manage'],
  },
  {
    key: 'transactions',
    label: 'Quản lý giao dịch',
    permissions: ['transactions.view', 'transactions.manage'],
  },
  {
    key: 'transfer_plant',
    label: 'Chuyển cây',
    permissions: ['transfer_plant.view'],
  },
  {
    key: 'commissions',
    label: 'Hoa hồng',
    permissions: ['commissions.view', 'commissions.manage'],
  },
  {
    key: 'ranks',
    label: 'Hạng thành viên',
    permissions: ['ranks.view', 'ranks.manage'],
  },
  {
    key: 'articles',
    label: 'Bài viết',
    permissions: ['articles.view', 'articles.manage'],
  },
  {
    key: 'categories',
    label: 'Danh mục',
    permissions: ['categories.view', 'categories.manage'],
  },
  {
    key: 'branches',
    label: 'Chi nhánh',
    permissions: ['branches.view', 'branches.manage'],
  },
  {
    key: 'trading',
    label: 'Ký gửi',
    permissions: ['trading.view', 'trading.manage'],
  },
  {
    key: 'chat',
    label: 'Chat',
    permissions: ['chat.view'],
  },
  {
    key: 'banners',
    label: 'Banner',
    permissions: ['banners.view', 'banners.manage'],
  },
  {
    key: 'complaints',
    label: 'Khiếu nại',
    permissions: ['complaints.view', 'complaints.manage'],
  },
  {
    key: 'settings',
    label: 'Cài đặt',
    permissions: ['settings.view', 'settings.manage'],
  },
  {
    key: 'notifications',
    label: 'Thông báo',
    permissions: ['notifications.manage'],
  },
  {
    key: 'shipping_fees',
    label: 'Phí vận chuyển',
    permissions: ['shipping_fees.view', 'shipping_fees.manage'],
  },
  {
    key: 'product_fees',
    label: 'Phí sản phẩm',
    permissions: ['product_fees.view', 'product_fees.manage'],
  },
  {
    key: 'product_services',
    label: 'Dịch vụ sản phẩm',
    permissions: ['product_services.view', 'product_services.manage'],
  },
  {
    key: 'seo',
    label: 'SEO',
    permissions: ['seo.manage'],
  },
];

export const getEffectivePermissions = (user) => {
  if (!user) return {};
  
  if (user.role === 'admin') {
    return { ...DEFAULT_PERMISSIONS.admin };
  }

  if (user.permissions && typeof user.permissions === 'object' && Object.keys(user.permissions).length > 0) {
    const perms = {};
    for (const key of PERMISSION_KEYS) {
      perms[key] = Boolean(user.permissions[key]);
    }
    return perms;
  }

  const roleDefaults = DEFAULT_PERMISSIONS[user.role] || {};
  const perms = {};
  for (const key of PERMISSION_KEYS) {
    perms[key] = Boolean(roleDefaults[key]);
  }
  return perms;
};

export const hasPermission = (user, permKey) => {
  const perms = getEffectivePermissions(user);
  return Boolean(perms[permKey]);
};
