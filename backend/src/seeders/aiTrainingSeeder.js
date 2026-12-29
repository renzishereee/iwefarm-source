import { AITraining } from '../models/index.js'

const defaultTrainings = [
  {
    title: 'Giới thiệu iWE FARM',
    category: 'gioi_thieu',
    content:
      'iWE FARM là hệ thống hỗ trợ bán và giao dịch cây giống, cây trồng trái cây như sầu riêng, bơ và các loại nông sản chủ lực. Khi hỗ trợ khách, cần trả lời ngắn gọn, thân thiện, tập trung hướng dẫn theo quy trình thực tế của web/app iWE FARM.',
  },
  {
    title: 'Quy trình đặt hàng',
    category: 'dat_hang',
    content:
      'Khách xem sản phẩm, nhấn Đặt hàng hoặc mua trực tuyến. Sau đó chọn thông tin giao nhận, phương thức thanh toán, gửi đơn và thanh toán đúng số tiền trên hóa đơn. Hệ thống sẽ tạo đơn và cập nhật trạng thái để khách theo dõi trong mục Đơn hàng.',
  },
  {
    title: 'Trạng thái đơn hàng',
    category: 'dat_hang',
    content:
      'Các trạng thái thường gặp gồm: chờ thanh toán, đã tiếp nhận, đang xử lý, đang vận chuyển, hoàn tất. Nếu thanh toán xong mà đơn chưa chuyển, đề nghị khách chụp lại giao dịch và gửi thông tin theo dõi trong tin nhắn hỗ trợ.',
  },
  {
    title: 'Thanh toán và chuyển khoản',
    category: 'thanh_toan',
    content:
      'Khi khách chọn thanh toán chuyển khoản, cần dùng đúng số tài khoản của iWE FARM trong phần thông tin thanh toán, điền nội dung chuyển khoản rõ (mã đơn/ số điện thoại). Sau khi chuyển xong bấm gửi xác nhận và để lại ảnh chứng từ nếu hệ thống yêu cầu.',
  },
  {
    title: 'Đơn hàng trên hệ thống',
    category: 'taikhoan',
    content:
      'Khách đã đăng nhập có thể xem tất cả đơn hàng tại mục Đơn hàng. Nếu xem thiếu đơn mới nhất, kiểm tra đúng tài khoản đang đăng nhập và số điện thoại liên kết. Có thể nhắc khách đăng xuất rồi đăng nhập lại để refresh phiên làm việc.',
  },
  {
    title: 'Đổi trả và hủy đơn',
    category: 'chinh_sach',
    content:
      'Chính sách đổi trả hoặc hủy đơn phụ thuộc tình trạng thanh toán, tình trạng vận chuyển và quy định cửa hàng. Với trường hợp cần xử lý đặc biệt, gợi ý khách tạo khiếu nại qua mục Khiếu nại hoặc chat trực tiếp với bộ phận chăm sóc để được xác nhận nội bộ.',
  },
  {
    title: 'Cây trên sàn trading',
    category: 'trao_doi',
    content:
      'Trading floor dùng cho giao dịch mua bán/sang nhượng cây giữa thành viên trong hệ thống. Mỗi listing cần ghi rõ yêu cầu giao dịch, diện tích/lô tuổi cây, giá tham khảo và thông tin liên hệ trong phạm vi cho phép. Mọi giao dịch nên đi qua cuộc chat nội bộ và xác nhận hai chiều trước khi chốt.',
  },
  {
    title: 'Liên hệ hỗ trợ',
    category: 'hotro',
    content:
      'Nếu thông tin hỏi ngoài dữ liệu đang có, trả lời đúng tâm lý: "Em chưa thấy chi tiết trên hệ thống, anh/chị vui lòng liên hệ admin iWE FARM để được hỗ trợ chính xác". Tránh tự suy diễn thông số kỹ thuật giao dịch ngoài dữ liệu hệ thống.',
  },
]

const samNgocLinhBenefitTraining = {
  title: 'Sâm Ngọc Linh là gì (phiên bản nhấn mạnh lợi ích)',
  category: 'san_pham',
  content: `Dạ em nói theo hướng thông tin tham khảo từ kinh nghiệm người dùng như sau:

- Hỗ trợ bồi bổ thể trạng, giúp cơ thể cảm thấy ổn định hơn khi bận rộn
- Giúp tinh thần thoải mái hơn, giảm cảm giác mệt mỏi theo thời gian dùng
- Nhiều khách hàng cảm nhận cải thiện giấc ngủ và mức năng lượng
- Một số người dùng mong đợi hỗ trợ sức đề kháng theo thói quen sử dụng lâu dài

Anh/chị muốn em tập trung nói thêm theo hướng nào ạ:
- Dùng bồi bổ hằng ngày
- Hay hỗ trợ phục hồi khi mệt mỏi?`,
}

const upsertTraining = async ({ title, category, content }) => {
  const existing = await AITraining.findOne({ where: { title } })

  if (!existing) {
    const created = await AITraining.create({
      title,
      category,
      content,
      is_active: true,
    })
    return { status: 'created', item: created }
  }

  if (existing.category !== category || existing.content !== content) {
    await existing.update({
      category,
      content,
      is_active: existing.is_active ?? true,
    })
    return { status: 'updated', item: existing }
  }

  return { status: 'skipped', item: existing }
}

export const seedAITrainings = async () => {
  const summary = {
    created: 0,
    skipped: 0,
    updated: 0,
  }

  for (const item of defaultTrainings) {
    const exists = await AITraining.findOne({ where: { title: item.title } })

    if (exists) {
      summary.skipped += 1
      continue
    }

    await AITraining.create({
      title: item.title,
      category: item.category,
      content: item.content,
      is_active: true,
    })

    summary.created += 1
  }

  const result = await upsertTraining(samNgocLinhBenefitTraining)

  if (result.status === 'created') summary.created += 1
  if (result.status === 'updated') summary.updated += 1
  if (result.status === 'skipped') summary.skipped += 1

  console.log(
    `✅ AI Training seeding completed. Created: ${summary.created}, updated: ${summary.updated}, skipped: ${summary.skipped}`,
  )
  return summary
}
