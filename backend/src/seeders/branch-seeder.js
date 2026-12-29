import seedBranches from './branch.seeder.js';
import seedBranchProcessedProducts from './branchProcessedProduct.seeder.js';
import seedBranchProductLogs from './branchProductLog.seeder.js';

export const runAllBranchSeeders = async () => {
  try {
    console.log('========================================');
    console.log('🚀 Running Branch Module Seeders');
    console.log('========================================\n');

    console.log('Step 1️⃣: Seeding Branches...');
    await seedBranches();
    console.log('');

    console.log('Step 2️⃣: Seeding Branch Processed Products...');
    await seedBranchProcessedProducts();
    console.log('');

    console.log('Step 3️⃣: Seeding Branch Product Logs...');
    await seedBranchProductLogs();
    console.log('');

    console.log('========================================');
    console.log('✅ All seeders completed successfully!');
    console.log('========================================\n');
  } catch (error) {
    console.error('❌ Error running seeders:', error);
    throw error;
  }
};

if (process.argv[1].includes('branch-seeder.js')) {
  runAllBranchSeeders()
    .then(() => {
      console.log('Seeding completed. Exiting...');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

export default runAllBranchSeeders;
