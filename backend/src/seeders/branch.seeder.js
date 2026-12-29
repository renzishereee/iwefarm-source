import { Branch, User } from '../models/index.js';

export const seedBranches = async () => {
  try {
    console.log('🌱 Starting Branch seeder...');

    const existingBranches = await Branch.count();
    if (existingBranches > 0) {
      console.log(`✅ Branches already exist (${existingBranches} records). Skipping seeder.`);
      return;
    }

    const users = await User.findAll({ limit: 5 });

    const branchesData = [
      {
        name: 'Chi nhánh Hà Nội',
        code: 'HN001',
        description: 'Chi nhánh chính tại Hà Nội, trung tâm phân phối và kinh doanh',
        address: 'Số 123, Đường Lê Lợi, Quận Hoàn Kiếm, Hà Nội',
        phone: '024-1234-5678',
        email: 'hanoi@sam-ngoc-linh.com',
        manager_id: users[0]?.id || null
      },
      {
        name: 'Chi nhánh Hồ Chí Minh',
        code: 'HCM001',
        description: 'Chi nhánh tại TP. Hồ Chí Minh, phục vụ khu vực miền Nam',
        address: 'Số 456, Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh',
        phone: '028-1234-5678',
        email: 'hochiminh@sam-ngoc-linh.com',
        manager_id: users[1]?.id || null
      },
      {
        name: 'Chi nhánh Đà Nẵng',
        code: 'DN001',
        description: 'Chi nhánh tại Đà Nẵng, điểm trung chuyển phía Nam',
        address: 'Số 789, Đường Hạ Hàng, Quận Hải Châu, Đà Nẵng',
        phone: '0236-1234-5678',
        email: 'danang@sam-ngoc-linh.com',
        manager_id: users[2]?.id || null
      },
      {
        name: 'Chi nhánh Huế',
        code: 'HUE001',
        description: 'Chi nhánh tại Huế, phục vụ khu vực Trung Bộ',
        address: 'Số 321, Đường Nguyễn Tất Thành, Quận Thuận An, Huế',
        phone: '0234-1234-5678',
        email: 'hue@sam-ngoc-linh.com',
        manager_id: users[3]?.id || null
      },
      {
        name: 'Chi nhánh Hải Phòng',
        code: 'HP001',
        description: 'Chi nhánh tại Hải Phòng, cảng xuất khẩu',
        address: 'Số 654, Đường Trần Hưng Đạo, Quận Hải An, Hải Phòng',
        phone: '0225-1234-5678',
        email: 'haiphong@sam-ngoc-linh.com',
        manager_id: users[4]?.id || null
      },
      {
        name: 'Chi nhánh Nha Trang',
        code: 'NT001',
        description: 'Chi nhánh tại Nha Trang, phục vụ vùng duyên hải Khánh Hòa',
        address: 'Số 987, Đường Trần Phú, Thành phố Nha Trang, Khánh Hòa',
        phone: '0258-1234-5678',
        email: 'nhatrang@sam-ngoc-linh.com',
        manager_id: null
      }
    ];

    const createdBranches = await Branch.bulkCreate(branchesData);
    console.log(`✅ Created ${createdBranches.length} branches successfully`);

    return createdBranches;
  } catch (error) {
    console.error('❌ Error seeding branches:', error.message);
    throw error;
  }
};

export default seedBranches;
