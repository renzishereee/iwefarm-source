import { Banking } from "../models/index.js";

const parsePositiveInt = (value, fallback = null) => {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : fallback;
};

export const createBanking = async (req, res) => {
    try {
        const { account_name, account_number, bank_name } = req.body;
        if (!account_name || !account_number || !bank_name) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
        }
        const banking = await Banking.create({ account_name, account_number, bank_name, user_id: req.user.id });
        res.status(201).json({ success: true, message: 'Tạo thông tin ngân hàng thành công', data: banking });
    }
    catch (error) {
        console.error('Create banking error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi tạo thông tin ngân hàng' });
    }
};

export const getBankings = async (req, res) => {
    try {
        let { page = 1, limit = 10 } = req.query;
        page = parsePositiveInt(page, 1);
        limit = parsePositiveInt(limit, 10);
        limit = Math.min(limit, 100);
        const offset = (page - 1) * limit;
        const { count, rows } = await Banking.findAndCountAll({
            where: { user_id: req.user.id },
            limit,
            offset,
            order: [['id', 'DESC']]
        });
        res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(count / limit),
                totalItems: count,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get bankings error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi lấy thông tin ngân hàng' });
    }
};


export const deleteBanking = async (req, res) => {
    try {
        const bankingId = parsePositiveInt(req.params.id);
        if (!bankingId) {
            return res.status(400).json({ success: false, message: 'ID thông tin ngân hàng không hợp lệ' });
        }
        const banking = await Banking.findOne({ where: { id: bankingId, user_id: req.user.id } });
        if (!banking) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin ngân hàng' });
        }
        await Banking.destroy({ where: { id: bankingId, user_id: req.user.id } });
        res.json({ success: true, message: 'Xóa thông tin ngân hàng thành công' });
    }
    catch (error) {
        console.error('Delete banking error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi xóa thông tin ngân hàng' });
    }
};



