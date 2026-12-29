import bcrypt from 'bcrypt'
import {
  User,
  Rank,
  Product,
  Garden,
  Beds,
  Wallet,
  Transaction,
  Order,
  OrderItem,
  Category,
  Article,
  CommissionRule,
  CommissionLog,
  Message,
  Banner,
  Setting,
  Seo,
  PaymentMethod,
  AuditLog,
  OTP
} from '../models/index.js'

export const seedMasterData = async () => {
  try {
    console.log('🌱 Starting master data seeding...')

    console.log('📊 Seeding ranks...')
    const ranks = await Rank.bulkCreate([
      {
        code: 'BRONZE',
        name: 'Đồng',
        level: 1,
        required_revenue: 0
      },
      {
        code: 'SILVER',
        name: 'Bạc',
        level: 2,
        required_revenue: 50000000
      },
      {
        code: 'GOLD',
        name: 'Vàng',
        level: 3,
        required_revenue: 200000000
      },
      {
        code: 'PLATINUM',
        name: 'Bạch Kim',
        level: 4,
        required_revenue: 500000000
      },
      {
        code: 'DIAMOND',
        name: 'Kim Cương',
        level: 5,
        required_revenue: 1000000000
      }
    ], { ignoreDuplicates: true })

    console.log('👥 Seeding users...')
    const hashedPassword = await bcrypt.hash('123456', 10)

    const users = await User.bulkCreate([
      {
        full_name: 'Admin System',
        email: 'admin@samngoclinh.com',
        phone: '0900000000',
        password: hashedPassword,
        role: 'admin',
        status: 'active',
        referral_code: 'ADMIN001',
        rank_id: 5
      },
      {
        full_name: 'Nguyễn Văn Provider',
        email: 'provider1@samngoclinh.com',
        phone: '0900000001',
        password: hashedPassword,
        role: 'provider',
        status: 'active',
        referral_code: 'PROVIDER001',
        rank_id: 3
      },
      {
        full_name: 'Trần Thị Provider',
        email: 'provider2@samngoclinh.com',
        phone: '0900000002',
        password: hashedPassword,
        role: 'provider',
        status: 'active',
        referral_code: 'PROVIDER002',
        rank_id: 2
      },
      {
        full_name: 'Lê Văn Customer',
        email: 'customer1@samngoclinh.com',
        phone: '0900000003',
        password: hashedPassword,
        role: 'user',
        status: 'active',
        referral_code: 'CUSTOMER001',
        referred_by: 2,
        rank_id: 1
      },
      {
        full_name: 'Phạm Thị Customer',
        email: 'customer2@samngoclinh.com',
        phone: '0900000004',
        password: hashedPassword,
        role: 'user',
        status: 'active',
        referral_code: 'CUSTOMER002',
        referred_by: 3,
        rank_id: 2
      }
    ], { ignoreDuplicates: true })

    console.log('💰 Seeding wallets...')
    await Wallet.bulkCreate([
      { user_id: 1, balance: 10000000 },
      { user_id: 2, balance: 5000000 },
      { user_id: 3, balance: 3000000 },
      { user_id: 4, balance: 1000000 },
      { user_id: 5, balance: 2000000 }
    ], { ignoreDuplicates: true })

    console.log('🌳 Seeding gardens...')
    await Garden.bulkCreate([
      {
        user_id: 2,
        name: 'Vườn Sầu Riêng Nguyễn Văn',
        location: 'Đà Lạt, Lâm Đồng',
        description: 'Vườn sầu riêng organic với hơn 200 cây'
      },
      {
        user_id: 3,
        name: 'Vườn Bơ Trần Thị',
        location: 'Đồng Nai',
        description: 'Vườn bơ đặc sản với diện tích 5 hecta'
      }
    ], { ignoreDuplicates: true })

    console.log('🛏️ Seeding beds...')
    await Beds.bulkCreate([
      {
        garden_id: 1,
        user_id: 2,
        name: 'Luống Sầu Riêng 1',
        width: 10.5,
        length: 50.0
      },
      {
        garden_id: 1,
        user_id: 2,
        name: 'Luống Sầu Riêng 2',
        width: 8.0,
        length: 45.0
      },
      {
        garden_id: 2,
        user_id: 3,
        name: 'Luống Bơ 1',
        width: 12.0,
        length: 60.0
      },
      {
        garden_id: 2,
        user_id: 3,
        name: 'Luống Bơ 2',
        width: 9.5,
        length: 55.0
      }
    ], { ignoreDuplicates: true })

    console.log('📦 Seeding products...')
    await Product.bulkCreate([
      {
        name: 'Cây Sầu Riêng Ri 6',
        slug: 'sau-rieng-ri-6',
        description: 'Cây sầu riêng Ri 6 giống tốt, năng suất cao',
        price: 1500000,
        stock: 50,
        age: 2,
        user_id: 2,
        images: ['/images/products/sau-rieng-ri6-1.jpg', '/images/products/sau-rieng-ri6-2.jpg'],
        is_active: true
      },
      {
        name: 'Cây Sầu Riêng Monthong',
        slug: 'sau-rieng-monthong',
        description: 'Cây sầu riêng Monthong Thái Lan, trái to ngọt',
        price: 2000000,
        stock: 30,
        age: 3,
        user_id: 2,
        images: ['/images/products/sau-rieng-monthong-1.jpg'],
        is_active: true
      },
      {
        name: 'Cây Bơ Booth 7',
        slug: 'bo-booth-7',
        description: 'Cây bơ Booth 7 năng suất cao, trái đẹp',
        price: 800000,
        stock: 40,
        age: 2,
        user_id: 3,
        images: ['/images/products/bo-booth7-1.jpg'],
        is_active: true
      },
      {
        name: 'Cây Bơ Hass',
        slug: 'bo-hass',
        description: 'Cây bơ Hass Mỹ, chất lượng cao cấp',
        price: 1200000,
        stock: 25,
        age: 3,
        user_id: 3,
        images: ['/images/products/bo-hass-1.jpg', '/images/products/bo-hass-2.jpg'],
        is_active: true
      }
    ], { ignoreDuplicates: true })

    console.log('📂 Seeding categories...')
    await Category.bulkCreate([
      {
        name: 'Cây Trái',
        parent_id: null
      },
      {
        name: 'Sầu Riêng',
        parent_id: 1
      },
      {
        name: 'Bơ',
        parent_id: 1
      },
      {
        name: 'Tin Tức',
        parent_id: null
      },
      {
        name: 'Hướng Dẫn',
        parent_id: null
      }
    ], { ignoreDuplicates: true })

    console.log('📰 Seeding articles...')
    await Article.bulkCreate([
      {
        title: 'Cách Chăm Sóc Cây Sầu Riêng Hiệu Quả',
        slug: 'cach-cham-soc-cay-sau-rieng-hieu-qua',
        content: 'Hướng dẫn chi tiết cách chăm sóc cây sầu riêng từ khâu trồng đến thu hoạch...',
        excerpt: 'Bài viết hướng dẫn đầy đủ quy trình chăm sóc cây sầu riêng',

        author_id: 2,
        published_at: new Date(),
        is_active: true
      },
      {
        title: 'Kinh Nghiệm Trồng Bơ Booth 7',
        slug: 'kinh-nghiem-trong-bo-booth-7',
        content: 'Chia sẻ kinh nghiệm trồng bơ Booth 7 đạt năng suất cao...',
        excerpt: 'Kinh nghiệm thực tế từ người trồng bơ chuyên nghiệp',

        author_id: 3,
        published_at: new Date(),
        is_active: true
      },
      {
        title: 'Chương Trình Hoa Hồng Referral',
        slug: 'chuong-trinh-hoa-hong-referral',
        content: 'Chi tiết chương trình hoa hồng giới thiệu bạn bè...',
        excerpt: 'Cách kiếm thêm thu nhập từ hệ thống referral',

        author_id: 1,
        published_at: new Date(),
        is_active: true
      }
    ], { ignoreDuplicates: true })

    console.log('💎 Seeding commission rules...')
    await CommissionRule.bulkCreate([
      {
        level_from: 1,
        distribute_part: {
          level1: 0.05,
          level2: 0.03,
          level3: 0.02
        },
        active: true
      },
      {
        level_from: 2,
        distribute_part: {
          level1: 0.07,
          level2: 0.04,
          level3: 0.02
        },
        active: true
      },
      {
        level_from: 3,
        distribute_part: {
          level1: 0.10,
          level2: 0.05,
          level3: 0.03
        },
        active: true
      }
    ], { ignoreDuplicates: true })

    console.log('📋 Seeding orders...')
    await Order.bulkCreate([
      {
        order_no: 'ORD001',
        user_id: 4,
        status: 'completed',
        total_amount: 3500000,
        shipping_address: '123 Đường ABC, Quận 1, TP.HCM',
        shipping_fee: 50000,
        note: 'Giao hàng trong giờ hành chính'
      },
      {
        order_no: 'ORD002',
        user_id: 5,
        status: 'paid',
        total_amount: 2000000,
        shipping_address: '456 Đường XYZ, Quận 2, TP.HCM',
        shipping_fee: 50000,
        note: 'Liên hệ trước khi giao'
      }
    ], { ignoreDuplicates: true })

    console.log('📦 Seeding order items...')
    await OrderItem.bulkCreate([
      {
        order_id: 1,
        product_id: 1,
        quantity: 2,
        unit_price: 1500000,
        total_price: 3000000
      },
      {
        order_id: 1,
        product_id: 3,
        quantity: 1,
        unit_price: 800000,
        total_price: 800000
      },
      {
        order_id: 2,
        product_id: 4,
        quantity: 1,
        unit_price: 1200000,
        total_price: 1200000
      },
      {
        order_id: 2,
        product_id: 3,
        quantity: 1,
        unit_price: 800000,
        total_price: 800000
      }
    ], { ignoreDuplicates: true })

    console.log('💸 Seeding transactions...')
    await Transaction.bulkCreate([
      {
        wallet_id: 1,
        user_id: 1,
        type: 'topup',
        amount: 10000000,
        balance_after: 10000000
      },
      {
        wallet_id: 2,
        user_id: 2,
        type: 'topup',
        amount: 5000000,
        balance_after: 5000000
      },
      {
        wallet_id: 3,
        user_id: 3,
        type: 'topup',
        amount: 3000000,
        balance_after: 3000000
      },
      {
        wallet_id: 4,
        user_id: 4,
        type: 'purchase',
        amount: 3500000,
        balance_after: -3500000
      },
      {
        wallet_id: 5,
        user_id: 5,
        type: 'purchase',
        amount: 2000000,
        balance_after: -2000000
      },
      {
        wallet_id: 2,
        user_id: 2,
        type: 'commission',
        amount: 175000,
        balance_after: 5175000
      },
      {
        wallet_id: 3,
        user_id: 3,
        type: 'commission',
        amount: 40000,
        balance_after: 3040000
      }
    ], { ignoreDuplicates: true })

    console.log('📈 Seeding commission logs...')
    await CommissionLog.bulkCreate([
      {
        order_id: 1,
        from_user_id: 4,
        to_user_id: 2,
        level: 1,
        amount: 175000,
        calculated_meta: {
          order_amount: 3500000,
          commission_rate: 0.05,
          product_id: 1
        }
      },
      {
        order_id: 1,
        from_user_id: 4,
        to_user_id: 3,
        level: 1,
        amount: 40000,
        calculated_meta: {
          order_amount: 800000,
          commission_rate: 0.05,
          product_id: 3
        }
      }
    ], { ignoreDuplicates: true })

    console.log('💬 Seeding messages...')
    await Message.bulkCreate([
      {
        from_user_id: 1,
        to_user_id: 2,
        message: 'Chào bạn, tôi muốn đặt hàng cây sầu riêng Ri 6',
        is_read: true
      },
      {
        from_user_id: 2,
        to_user_id: 1,
        message: 'Chào admin, cây sầu riêng Ri 6 còn 50 cây, bạn muốn đặt bao nhiêu?',
        is_read: true
      },
      {
        from_user_id: 4,
        to_user_id: 2,
        message: 'Tôi muốn hỏi về cách chăm sóc cây sầu riêng',
        is_read: false
      }
    ], { ignoreDuplicates: true })

    console.log('🎯 Seeding banners...')
    await Banner.bulkCreate([
      {
        title: 'Chương Trình Khuyến Mãi Mùa Đông',
        image_url: '/images/banners/winter-sale.jpg',
        link_url: '/products',
        is_active: true,
        sort_order: 1
      },
      {
        title: 'Hướng Dẫn Trồng Cây',
        image_url: '/images/banners/gardening-guide.jpg',
        link_url: '/articles',
        is_active: true,
        sort_order: 2
      }
    ], { ignoreDuplicates: true })

    console.log('⚙️ Seeding settings...')
    await Setting.bulkCreate([
      {
        key: 'site_name',
        value: 'Sam Ngoc Linh Farm',
        type: 'string'
      },
      {
        key: 'site_description',
        value: 'Nền tảng mua bán cây trái và nông sản organic',
        type: 'string'
      },
      {
        key: 'contact_email',
        value: 'contact@samngoclinh.com',
        type: 'string'
      },
      {
        key: 'commission_rate',
        value: '0.05',
        type: 'number'
      },
      {
        key: 'shipping_fee',
        value: '50000',
        type: 'number'
      }
    ], { ignoreDuplicates: true })

    console.log('🔍 Seeding SEO settings...')
    await Seo.bulkCreate([
      {
        page: 'home',
        title: 'Sam Ngoc Linh Farm - Mua Bán Cây Trái Organic',
        description: 'Nền tảng uy tín mua bán cây trái, nông sản organic chất lượng cao',
        keywords: 'cây trái, nông sản, organic, sầu riêng, bơ',
        meta_tags: {
          'og:title': 'Sam Ngoc Linh Farm',
          'og:description': 'Nền tảng mua bán cây trái organic',
          'og:image': '/images/og-image.jpg'
        }
      },
      {
        page: 'products',
        title: 'Sản Phẩm - Sam Ngoc Linh Farm',
        description: 'Danh sách cây trái và nông sản organic chất lượng',
        keywords: 'cây sầu riêng, cây bơ, nông sản organic'
      }
    ], { ignoreDuplicates: true })

    console.log('📝 Seeding audit logs...')
    await AuditLog.bulkCreate([
      {
        actor_id: 1,
        action: 'CREATE_PRODUCT',
        resource_type: 'Product',
        resource_id: 1,
        old_values: null,
        new_values: { name: 'Cây Sầu Riêng Ri 6', price: 1500000 },
        ip_address: '127.0.0.1',
        user_agent: 'Mozilla/5.0...'
      },
      {
        actor_id: 1,
        action: 'UPDATE_USER',
        resource_type: 'User',
        resource_id: 2,
        old_values: { status: 'pending' },
        new_values: { status: 'active' },
        ip_address: '127.0.0.1',
        user_agent: 'Mozilla/5.0...'
      }
    ], { ignoreDuplicates: true })

    console.log('💳 Seeding payment methods...')
    await PaymentMethod.bulkCreate([
      {
        name: 'Điểm iWeFarm',
        code: 'point',
        image_url: null,
        active: true
      },
      {
        name: 'Chuyển khoản ngân hàng',
        code: 'vnpay',
        image_url: null,
        active: true
      },
      {
        name: 'Thanh toán khi nhận hàng',
        code: 'cod',
        image_url: null,
        active: true
      },
      {
        name: 'Ví điện tử MoMo',
        code: 'momo',
        image_url: 'https://example.com/momo.png',
        active: true
      },
      {
        name: 'Ví điện tử ZaloPay',
        code: 'zalopay',
        image_url: 'https://example.com/zalopay.png',
        active: true
      }
    ], { ignoreDuplicates: true })

    console.log('🔐 Seeding OTPs...')
    await OTP.bulkCreate([
      {
        user_id: 4,
        otp_code: '123456',
        type: 'email_verification',
        expires_at: new Date(Date.now() + 10 * 60 * 1000),
        is_used: false
      }
    ], { ignoreDuplicates: true })

    console.log('✅ Master data seeding completed successfully!')
    console.log('📊 Summary:')
    console.log(`   - ${ranks.length} ranks created`)
    console.log(`   - ${users.length} users created`)
    console.log(`   - 5 wallets created`)
    console.log(`   - 2 gardens created`)
    console.log(`   - 4 beds created`)
    console.log(`   - 4 products created`)
    console.log(`   - 5 categories created`)
    console.log(`   - 3 articles created`)
    console.log(`   - 3 commission rules created`)
    console.log(`   - 2 orders created`)
    console.log(`   - 4 order items created`)
    console.log(`   - 7 transactions created`)
    console.log(`   - 2 commission logs created`)
    console.log(`   - 3 messages created`)
    console.log(`   - 2 banners created`)
    console.log(`   - 5 settings created`)
    console.log(`   - 2 SEO settings created`)
    console.log(`   - 2 audit logs created`)
    console.log(`   - 5 payment methods created`)
    console.log(`   - 1 OTP created`)

  } catch (error) {
    console.error('❌ Master data seeding failed:', error.message)
    if (error.errors) {
      error.errors.forEach(err => {
        console.error(`   - ${err.message}`)
      })
    }
    throw error
  }
}
