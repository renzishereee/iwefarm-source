import { ShippingFee } from '../models/index.js'

export const seedShippingFees = async () => {
  try {
    console.log('🚚 Starting shipping fees seeding...')

    const shippingFees = await ShippingFee.bulkCreate([
      {
        name: 'Giao hàng tiêu chuẩn',
        duration: '3-5 ngày',
        price: 30000,
        is_active: true
      },
      {
        name: 'Giao hàng nhanh',
        duration: '1-2 ngày',
        price: 50000,
        is_active: true
      },
      {
        name: 'Giao hàng hỏa tốc',
        duration: '4-6 giờ',
        price: 80000,
        is_active: true
      },
      {
        name: 'Giao hàng nội thành',
        duration: '1 ngày',
        price: 25000,
        is_active: true
      },
      {
        name: 'Giao hàng ngoại tỉnh',
        duration: '5-7 ngày',
        price: 45000,
        is_active: true
      },
      {
        name: 'Giao hàng miễn phí',
        duration: '3-5 ngày',
        price: 0,
        is_active: true
      },
      {
        name: 'Giao hàng siêu tốc',
        duration: '2-3 giờ',
        price: 120000,
        is_active: false
      },
      {
        name: 'Giao hàng quốc tế',
        duration: '7-14 ngày',
        price: 200000,
        is_active: true
      }
    ], { ignoreDuplicates: true })

    console.log(`✅ Shipping fees seeding completed! Created ${shippingFees.length} shipping fees:`)
    console.log('   📦 Giao hàng tiêu chuẩn: 30,000 VND (3-5 ngày)')
    console.log('   ⚡ Giao hàng nhanh: 50,000 VND (1-2 ngày)')
    console.log('   🚀 Giao hàng hỏa tốc: 80,000 VND (4-6 giờ)')
    console.log('   🏙️ Giao hàng nội thành: 25,000 VND (1 ngày)')
    console.log('   🌍 Giao hàng ngoại tỉnh: 45,000 VND (5-7 ngày)')
    console.log('   🆓 Giao hàng miễn phí: 0 VND (3-5 ngày)')
    console.log('   ⚡ Giao hàng siêu tốc: 120,000 VND (2-3 giờ) - Tạm tắt')
    console.log('   🌐 Giao hàng quốc tế: 200,000 VND (7-14 ngày)')

    return shippingFees
  } catch (error) {
    console.error('❌ Shipping fees seeding failed:', error.message)
    if (error.errors) {
      error.errors.forEach(err => {
        console.error(`   - ${err.message}`)
      })
    }
    throw error
  }
}