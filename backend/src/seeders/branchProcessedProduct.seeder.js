import { Branch, ProcessedGinsengProduct, BranchProcessedProduct } from '../models/index.js';

export const seedBranchProcessedProducts = async () => {
  try {
    console.log('🌱 Starting BranchProcessedProduct seeder...');

    const existingProducts = await BranchProcessedProduct.count();
    if (existingProducts > 0) {
      console.log(`✅ BranchProcessedProducts already exist (${existingProducts} records). Skipping seeder.`);
      return;
    }

    const branches = await Branch.findAll();
    const products = await ProcessedGinsengProduct.findAll();

    if (branches.length === 0) {
      console.warn('⚠️ No branches found. Please seed branches first.');
      return;
    }

    if (products.length === 0) {
      console.warn('⚠️ No processed ginseng products found. Please seed products first.');
      return;
    }

    const branchProductData = [];

    const productPricing = [
      {
        price: 250000,
        import_price: 150000,
        commission_percent: 15.0,
        stock_per_branch: 50
      },
      {
        price: 350000,
        import_price: 200000,
        commission_percent: 12.5,
        stock_per_branch: 30
      },
      {
        price: 500000,
        import_price: 300000,
        commission_percent: 10.0,
        stock_per_branch: 20
      },
      {
        price: 150000,
        import_price: 80000,
        commission_percent: 18.0,
        stock_per_branch: 100
      },
      {
        price: 400000,
        import_price: 220000,
        commission_percent: 14.0,
        stock_per_branch: 25
      }
    ];

    for (const branch of branches) {
      for (let i = 0; i < products.length && i < productPricing.length; i++) {
        const product = products[i];
        const pricing = productPricing[i];

        const shouldInclude = Math.random() > 0.2;
        
        if (shouldInclude) {
          branchProductData.push({
            branch_id: branch.id,
            processed_ginseng_product_id: product.id,
            price: pricing.price,
            import_price: pricing.import_price,
            stock: pricing.stock_per_branch,
            initial_stock: pricing.stock_per_branch,
            commission_percent: pricing.commission_percent,
            is_available: true
          });
        }
      }
    }

    const createdBranchProducts = await BranchProcessedProduct.bulkCreate(branchProductData);
    console.log(`✅ Created ${createdBranchProducts.length} branch-product associations successfully`);

    return createdBranchProducts;
  } catch (error) {
    console.error('❌ Error seeding branch products:', error.message);
    throw error;
  }
};

export default seedBranchProcessedProducts;
