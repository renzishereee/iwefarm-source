import { Op } from 'sequelize'
import { AITraining } from '../models/AITraining.js'

const parsePositiveInt = (value, fallback = null) => {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : fallback
}

const parsePagination = (query) => {
  const page = parsePositiveInt(query.page, 1)
  const limit = Math.min(parsePositiveInt(query.limit, 50), 100)
  return { page, limit }
}

export const getAITrainings = async (req, res) => {
  try {
    const { page, limit } = parsePagination(req.query)
    const offset = (page - 1) * limit
    const { search, category, is_active } = req.query
    const where = {}

    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { content: { [Op.like]: `%${search}%` } },
      ]
    }
    if (category) where.category = category
    if (is_active !== undefined) where.is_active = is_active === 'true'

    const { count, rows } = await AITraining.findAndCountAll({
      where,
      limit,
      offset,
      order: [['updated_at', 'DESC']],
    })

    res.json({
      success: true,
      data: rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit,
      },
    })
  } catch (error) {
    console.error('Get AI trainings error:', error)
    res.status(500).json({ success: false, message: 'Lỗi server khi lấy danh sách huấn luyện AI' })
  }
}

export const getAITrainingById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ success: false, message: 'ID không hợp lệ' })

    const training = await AITraining.findByPk(id)
    if (!training) return res.status(404).json({ success: false, message: 'Không tìm thấy' })

    res.json({ success: true, data: training })
  } catch (error) {
    console.error('Get AI training error:', error)
    res.status(500).json({ success: false, message: 'Lỗi server' })
  }
}

export const createAITraining = async (req, res) => {
  try {
    const { title, content, category, is_active } = req.body
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Thiếu title hoặc content' })
    }

    const training = await AITraining.create({
      title,
      content,
      category: category || null,
      is_active: is_active !== undefined ? is_active : true,
    })

    res.status(201).json({ success: true, message: 'Thêm dữ liệu huấn luyện thành công', data: training })
  } catch (error) {
    console.error('Create AI training error:', error)
    res.status(500).json({ success: false, message: 'Lỗi server khi tạo dữ liệu huấn luyện' })
  }
}

export const updateAITraining = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ success: false, message: 'ID không hợp lệ' })

    const training = await AITraining.findByPk(id)
    if (!training) return res.status(404).json({ success: false, message: 'Không tìm thấy' })

    const { title, content, category, is_active } = req.body
    await training.update({
      title: title !== undefined ? title : training.title,
      content: content !== undefined ? content : training.content,
      category: category !== undefined ? category : training.category,
      is_active: is_active !== undefined ? is_active : training.is_active,
    })

    res.json({ success: true, message: 'Cập nhật thành công', data: training })
  } catch (error) {
    console.error('Update AI training error:', error)
    res.status(500).json({ success: false, message: 'Lỗi server khi cập nhật' })
  }
}

export const deleteAITraining = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id)
    if (!id) return res.status(400).json({ success: false, message: 'ID không hợp lệ' })

    const training = await AITraining.findByPk(id)
    if (!training) return res.status(404).json({ success: false, message: 'Không tìm thấy' })

    await training.destroy()
    res.json({ success: true, message: 'Xóa thành công' })
  } catch (error) {
    console.error('Delete AI training error:', error)
    res.status(500).json({ success: false, message: 'Lỗi server khi xóa' })
  }
}
