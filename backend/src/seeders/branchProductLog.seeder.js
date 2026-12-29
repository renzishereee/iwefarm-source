import { BranchProcessedProduct, BranchProcessedProductLog, User } from '../models/index.js';

export const seedBranchProductLogs = async () => {
  try {
    console.log('🌱 Starting BranchProcessedProductLog seeder...');

    const existingLogs = await BranchProcessedProductLog.count();
    if (existingLogs > 0) {
      console.log(`✅ BranchProcessedProductLogs already exist (${existingLogs} records). Skipping seeder.`);
      return;
    }

    const branchProducts = await BranchProcessedProduct.findAll({ limit: 10 });
    const users = await User.findAll({ limit: 5 });

    if (branchProducts.length === 0) {
      console.warn('⚠️ No branch products found. Please seed branch products first.');
      return;
    }

    if (users.length === 0) {
      console.warn('⚠️ No users found. Please seed users first.');
      return;
    }

    const logData = [];

    for (const branchProduct of branchProducts) {
      const actorUser = users[Math.floor(Math.random() * users.length)];
      const now = new Date();

      logData.push({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'create',
        actor_id: actorUser.id,
        old_values: null,
        new_values: {
          branch_id: branchProduct.branch_id,
          processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
          price: branchProduct.price,
          import_price: branchProduct.import_price,
          stock: branchProduct.stock,
          initial_stock: branchProduct.initial_stock,
          commission_percent: branchProduct.commission_percent,
          is_available: branchProduct.is_available
        },
        changed_fields: [],
        reason: 'Thêm sản phẩm mới vào chi nhánh',
        ip_address: '192.168.1.100',
        user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        created_at: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      });

      logData.push({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'update',
        actor_id: users[(users.indexOf(actorUser) + 1) % users.length].id,
        old_values: {
          price: branchProduct.price
        },
        new_values: {
          price: Math.round(branchProduct.price * 1.1)
        },
        changed_fields: ['price'],
        reason: 'Điều chỉnh giá theo thị trường',
        ip_address: '192.168.1.101',
        user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        created_at: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)
      });

      const soldQuantity = Math.floor(branchProduct.stock * 0.3);
      logData.push({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'update',
        actor_id: actorUser.id,
        old_values: {
          stock: branchProduct.stock
        },
        new_values: {
          stock: branchProduct.stock - soldQuantity
        },
        changed_fields: ['stock'],
        reason: 'Cập nhật kho sau bán hàng',
        ip_address: '192.168.1.102',
        user_agent: 'Mozilla/5.0 (X11; Linux x86_64)',
        created_at: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      });

      logData.push({
        branch_processed_product_id: branchProduct.id,
        branch_id: branchProduct.branch_id,
        processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
        action: 'update',
        actor_id: users[(users.indexOf(actorUser) + 2) % users.length].id,
        old_values: {
          commission_percent: branchProduct.commission_percent
        },
        new_values: {
          commission_percent: branchProduct.commission_percent + 2
        },
        changed_fields: ['commission_percent'],
        reason: 'Tăng khuyến khích hoa hồng',
        ip_address: '192.168.1.103',
        user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1)',
        created_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
      });

      if (Math.random() > 0.7) {
        logData.push({
          branch_processed_product_id: branchProduct.id,
          branch_id: branchProduct.branch_id,
          processed_ginseng_product_id: branchProduct.processed_ginseng_product_id,
          action: 'update',
          actor_id: actorUser.id,
          old_values: {
            is_available: true
          },
          new_values: {
            is_available: false
          },
          changed_fields: ['is_available'],
          reason: 'Sản phẩm hết hàng',
          ip_address: '192.168.1.104',
          user_agent: 'Mozilla/5.0 (Android 11; Mobile)',
          created_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
        });
      }
    }

    const createdLogs = await BranchProcessedProductLog.bulkCreate(logData);
    console.log(`✅ Created ${createdLogs.length} branch product logs successfully`);

    return createdLogs;
  } catch (error) {
    console.error('❌ Error seeding branch product logs:', error.message);
    throw error;
  }
};

export default seedBranchProductLogs;
