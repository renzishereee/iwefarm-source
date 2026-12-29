import {
    SellOrder, SellOrderPaymentMethod, Banking, User, Product,
    Cell, Beds, Garden, Trading, ProductService
} from "../models/index.js";
import socketService from '../services/socketService.js'
import { Op, literal } from "sequelize";
import { sequelize } from "../config/database.js";
import TradingFloor from "../helpers/tradingFloor.js";

const createSellOrderForOneProduct = async (req, res) => {
    try {
        const { price, product_id, trading_time, payment_methods, banking_id = null } = req.body;

        if (!price || !product_id || !trading_time || !payment_methods || !Array.isArray(payment_methods)) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc, trong đó payment_methods phải là một mảng' });
        }

        if (trading_time <= 0 || price <= 0) {
            return res.status(400).json({ success: false, message: 'Thời gian giao dịch và giá phải lớn hơn 0' });
        }
        if (payment_methods.length === 0) {
            return res.status(400).json({ success: false, message: 'Cần chọn ít nhất một phương thức thanh toán' });
        }
        if (payment_methods.some(pm => !['banking', 'point'].includes(pm))) {
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ (chỉ chấp nhận banking và point)' });
        }
        if (payment_methods.find(pm => pm === 'banking')) {
            if (!banking_id) {
                return res.status(400).json({ success: false, message: 'Cần chọn banking_id cho phương thức banking' });
            }
            const banking = await Banking.findOne({ where: { id: banking_id, user_id: req.user.id } });
            if (!banking) {
                return res.status(400).json({ success: false, message: 'Thông tin ngân hàng không tồn tại hoặc không thuộc về người dùng' });
            }
        }

        const product = await Product.findOne({ where: { id: product_id, user_id: req.user.id } });
        if (!product) {
            return res.status(400).json({ success: false, message: 'Cây trồng không tồn tại hoặc không thuộc về người dùng' });
        }
        if (!product.cell_id) {
            return res.status(400).json({ success: false, message: 'Cây trồng chưa được chọn ô, không thể bán' });
        }
        if (product.is_locked) {
            return res.status(400).json({ success: false, message: 'Cây trồng đang bị khóa (cây đang được bán)' });
        }

        const sellOrder = await SellOrder.create({
            price,
            quantity: 1,
            remaining_quantity: 1,
            trading_time
        });
        product.is_locked = true;
        await product.save();
        const user = await User.findByPk(req.user.id);
        await sellOrder.setUser(user);
        await sellOrder.setProduct(product);

        let paymentMethodsInfo = [];
        for (const pm of payment_methods) {
            const sellOrderPaymentMethod = await SellOrderPaymentMethod.create({
                sell_order_id: sellOrder.id,
                payment_method: pm,
                banking_id: pm === 'banking' ? banking_id : null
            });
            paymentMethodsInfo.push(sellOrderPaymentMethod);
        }

        try {
            const createdSellOrder = await SellOrder.findByPk(sellOrder.id, {
                include: [
                    { 
                        model: SellOrderPaymentMethod, 
                        attributes: ['id', 'payment_method']
                    },
                    { 
                        model: User, 
                        attributes: ['id', 'full_name'],
                        where: { is_active: true },
                        required: true
                    },
                    {
                        model: Product,
                        attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                        include: [
                            {
                                model: Cell,
                                attributes: ['id', 'number'],
                                include: [
                                    {
                                        model: Beds,
                                        attributes: ['id', 'name'],
                                        include: [
                                            { 
                                                model: Garden, 
                                                attributes: ['id', 'name', 'location'] 
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                ]
            })

            if (createdSellOrder) {
                try {
                    socketService.io?.of('/trading')?.emit('newSellOrder', {
                        success: true,
                        data: createdSellOrder,
                        event: 'sell_order_created'
                    })
                    console.log(`Emitted newSellOrder (single-product): ID ${createdSellOrder.id}, price ${createdSellOrder.price}`)
                    
                    socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                        success: true,
                        data: createdSellOrder,
                        event: 'seller_sell_order_created'
                    })
                    console.log(`Emitted sellerSellOrderUpdated (new) to seller ${req.user.id}: ID ${createdSellOrder.id}`)
                } catch (emitErr) {
                    console.error('Emit newSellOrder error:', emitErr)
                }
            }
        } catch (fetchErr) {
            console.error('Fetch created sellOrder for emit error:', fetchErr)
        }

        return res.status(201).json({
            success: true,
            message: 'Tạo lệnh bán thành công',
            data: {
                sellOrder,
                paymentMethodsInfo
            }
        });

    }
    catch (error) {
        console.error('Create sell order error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh bán' });
    }
}


export const createSellOrder = async (req, res) => {
    try {
        const tradingCheck = await TradingFloor.checkTradingPossibility(req.user.id);
        if (!tradingCheck.success) {
            return res.status(400).json(tradingCheck);
        }

        if (req.body.product_id) {
            return await createSellOrderForOneProduct(req, res);
        }

        const { price, quantity, trading_time, payment_methods, banking_id = null } = req.body;

        if (!price || !quantity || !trading_time || !payment_methods || !Array.isArray(payment_methods)) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc, trong đó payment_methods phải là một mảng' });
        }

        if (quantity <= 0 || trading_time <= 0 || price <= 0) {
            return res.status(400).json({ success: false, message: 'Số lượng, thời gian giao dịch và giá phải lớn hơn 0' });
        }
        if (payment_methods.length === 0) {
            return res.status(400).json({ success: false, message: 'Cần chọn ít nhất một phương thức thanh toán' });
        }
        if (payment_methods.some(pm => !['banking', 'point'].includes(pm))) {
            return res.status(400).json({ success: false, message: 'Phương thức thanh toán không hợp lệ (chỉ chấp nhận banking và point)' });
        }
        if (payment_methods.find(pm => pm === 'banking' && !banking_id)) {
            return res.status(400).json({ success: false, message: 'Cần chọn banking_id cho phương thức banking' });
        }
        const banking = await Banking.findOne({ where: { id: banking_id, user_id: req.user.id } });
        if (!banking) {
            return res.status(400).json({ success: false, message: 'Thông tin ngân hàng không tồn tại hoặc không thuộc về người dùng' });
        }
        const { name, age, status, birth_date } = req.body;
        if (!name || age === undefined || status === undefined || birth_date === undefined) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin cây trồng (name, age, status, birth_date)' });
        }

        const quantityCheck = await TradingFloor.checkSellQuantity(req.user.id, quantity, name, age, status, birth_date);
        if (!quantityCheck.success) {
            return res.status(400).json(quantityCheck);
        }

        const sellOrder = await SellOrder.create({
            price,
            quantity,
            remaining_quantity: quantity,
            trading_time
        });
        const user = await User.findByPk(req.user.id);
        await sellOrder.setUser(user);

        let paymentMethodsInfo = [];
        for (const pm of payment_methods) {
            const sellOrderPaymentMethod = await SellOrderPaymentMethod.create({
                sell_order_id: sellOrder.id,
                payment_method: pm,
                banking_id: pm === 'banking' ? banking_id : null
            });
            paymentMethodsInfo.push(sellOrderPaymentMethod);
        }

        try {
            const createdSellOrder = await SellOrder.findByPk(sellOrder.id, {
                include: [
                    { 
                        model: SellOrderPaymentMethod, 
                        attributes: ['id', 'payment_method']
                    },
                    { 
                        model: User, 
                        attributes: ['id', 'full_name'],
                        where: { is_active: true },
                        required: true
                    },
                    {
                        model: Product,
                        attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                        include: [
                            {
                                model: Cell,
                                attributes: ['id', 'number'],
                                include: [
                                    {
                                        model: Beds,
                                        attributes: ['id', 'name'],
                                        include: [
                                            { 
                                                model: Garden, 
                                                attributes: ['id', 'name', 'location'] 
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                ]
            })

            if (createdSellOrder) {
                try {
                    socketService.io?.of('/trading')?.emit('newSellOrder', {
                        success: true,
                        data: createdSellOrder,
                        event: 'sell_order_created'
                    })
                    console.log(`Emitted newSellOrder (bulk): ID ${createdSellOrder.id}, price ${createdSellOrder.price}`)
                    
                    socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                        success: true,
                        data: createdSellOrder,
                        event: 'seller_sell_order_created'
                    })
                    console.log(`Emitted sellerSellOrderUpdated (new bulk) to seller ${req.user.id}: ID ${createdSellOrder.id}`)
                } catch (emitErr) {
                    console.error('Emit newSellOrder error:', emitErr)
                }
            }
        } catch (fetchErr) {
            console.error('Fetch created sellOrder for emit error:', fetchErr)
        }

        res.status(201).json({
            success: true,
            message: 'Tạo lệnh bán thành công',
            data: {
                sellOrder,
                paymentMethodsInfo
            }
        });
    }
    catch (error) {
        console.error('Create sell order error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi tạo lệnh bán' });
    }
};

export const getProductQuantity = async (req, res) => {
    const userId = req.user.id;
    try {
        const plantQuantities = await TradingFloor.getUserPlantQuantities(userId);
        res.status(200).json({ success: true, data: plantQuantities });
    } catch (error) {
        console.error('Get user plants error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi lấy thông tin cây trồng của người dùng' });
    }
};


export const getSellOrdersForBuyer = async (req, res) => {
    try {
        let { page = 1, limit = 10, } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        const offset = (page - 1) * limit;
        const where = {
            remaining_quantity: { [Op.gt]: 0 },
            user_id: { [Op.ne]: req.user.id },
            status: 'active'
        };

        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            order: [['price', 'ASC'], ['id', 'DESC']],
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: User,
                    attributes: ['id', 'full_name'],
                    required: true,
                    where: { is_active: true }
                },
                {
                    model: Product,
                    attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images', 'code'],
                    include: [
                        {
                            model: Cell,
                            attributes: ['id', 'number'],
                            include: [
                                {
                                    model: Beds,
                                    attributes: ['id', 'name'],
                                    include: [
                                        {
                                            model: Garden,
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            model: ProductService,
                            attributes: ['id', 'service_type', 'start_date', 'end_date', 'years_paid', 'status'],
                            where: { status: 'active' },
                            required: false,
                        }
                    ],
                }
            ]
        });
        const exactlyTotal = await SellOrder.count({ where });
        return res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get sell orders for buyer error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};


export const getSellOrderDetailForBuyer = async (req, res) => {
    try {
        const { id } = req.params;
        const sellOrder = await SellOrder.findOne({
            where: {
                id,
                remaining_quantity: { [Op.gt]: 0 },
                user_id: { [Op.ne]: req.user.id },
                status: 'active'
            },
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: User,
                    attributes: ['id', 'full_name', 'completed_trades_count', 'seller_verified_type', 'rating_avg', 'rating_count'],
                    required: true,
                    where: { is_active: true }
                },
                {
                    model: Product,
                    attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images', 'code'],
                    include: [
                        {
                            model: Cell,
                            attributes: ['id', 'number'],
                            include: [
                                {   
                                    model: Beds,
                                    attributes: ['id', 'name'],
                                    include: [
                                        {
                                            model: Garden,
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        },
                        {
                            model: ProductService,
                            attributes: ['id', 'service_type', 'start_date', 'end_date', 'years_paid', 'status'],
                            where: { status: 'active' },
                            required: false,
                        }
                    ],
                }
            ]
        });
        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại hoặc đã hết hàng' });
        }
        const plain = sellOrder.toJSON();
        try {
            const [statRows] = await sequelize.query(
                `SELECT SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS done,
                        SUM(CASE WHEN t.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
                   FROM tradings t
                   JOIN sell_orders s ON s.id = t.sell_order_id
                  WHERE s.user_id = :sellerId`,
                { replacements: { sellerId: Number(plain.User?.id) || 0 } },
            );
            const done = Number(statRows?.[0]?.done) || 0;
            const cancelled = Number(statRows?.[0]?.cancelled) || 0;
            const finished = done + cancelled;
            plain.seller_success_rate = finished > 0 ? Math.round((done / finished) * 100) : null;
            plain.seller_completed_trades = done || Number(plain.User?.completed_trades_count) || 0;
        } catch (e) {
            console.error('[Góp ý 07/08] tính tỷ lệ thành công người bán (chi tiết) lỗi:', e.message);
            plain.seller_success_rate = null;
            plain.seller_completed_trades = Number(plain.User?.completed_trades_count) || 0;
        }
        return res.json({ success: true, data: plain });
    } catch (error) {
        console.error('Get sell order detail for buyer error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chi tiết lệnh bán' });
    }
};

export const getSellOrderDetailForSeller = async (req, res) => {
    try {
        const { id } = req.params;
        const sellOrder = await SellOrder.findOne({
            where: {
                id,
                user_id: req.user.id
            },
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {   
                    model: Product,
                    attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                    include: [
                        {
                            model: Cell,
                            attributes: ['id', 'number'],
                            include: [
                                {
                                    model: Beds,
                                    attributes: ['id', 'name'],
                                    include: [
                                        {
                                            model: Garden,
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        }
                    ],
                },
                {
                    model: Trading
                }
            ]
        });
        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại' });
        }
        return res.json({ success: true, data: sellOrder });
    } catch (error) {   
        console.error('Get sell order detail for seller error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy chi tiết lệnh bán' });
    }
};


export const getSellOrdersForSeller = async (req, res) => {
    try {
        let { page = 1, limit = 10, status } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        const offset = (page - 1) * limit;
        const where = { user_id: req.user.id };
        if (status) {
            where.status = status;
        }
        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            order: [
                [literal("CASE WHEN `SellOrder`.`status` = 'waiting_for_confirmation' THEN 1 WHEN `SellOrder`.`status` = 'banking_transfering' THEN 2 WHEN `SellOrder`.`status` = 'active' THEN 3 ELSE 4 END"), 'ASC'],
                ['updated_at', 'DESC']
            ],
            include: [
                {
                    model: SellOrderPaymentMethod,
                    attributes: ['id', 'payment_method'],
                },
                {
                    model: Product,
                    attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                    include: [
                        {
                            model: Cell,    
                            attributes: ['id', 'number'],
                            include: [
                                {
                                    model: Beds,    
                                    attributes: ['id', 'name'],
                                    include: [
                                        {
                                            model: Garden,
                                            attributes: ['id', 'name', 'location'],
                                        }
                                    ]
                                }
                            ]
                        }
                    ],
                }
            ]
        });
        const exactlyTotal = await SellOrder.count({ where });
        return res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get sell orders for seller error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};


export const cancelSellOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const sellOrder = await SellOrder.findOne({
            where: { id, user_id: req.user.id, status: 'active' },
            include: [{ model: Product }]
        });

        if (!sellOrder) {
            return res.status(404).json({ success: false, message: 'Lệnh bán không tồn tại hoặc không ở trạng thái Đang mở bán' });
        }

        sellOrder.status = 'cancelled';
        await sellOrder.save();
        if (sellOrder.Product) {
            sellOrder.Product.is_locked = false;
            await sellOrder.Product.save();
            console.log(`Product unlocked: ${sellOrder.Product.id}`);
        }

        try {
            socketService.io?.of('/trading')?.emit('sellOrderRemoved', {
                success: true,
                id: sellOrder.id,
                event: 'sell_order_cancelled'
            });
            console.log(`Emitted sellOrderRemoved (cancelled): ID ${sellOrder.id}`);
        } catch (emitErr) {
            console.error('Emit sellOrderRemoved error:', emitErr);
        }

        try {
            const sellOrderWithRelations = await SellOrder.findByPk(sellOrder.id, {
                include: [
                    { 
                        model: SellOrderPaymentMethod, 
                        attributes: ['id', 'payment_method']
                    },
                    {
                        model: Product,
                        attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                        include: [
                            {
                                model: Cell,    
                                attributes: ['id', 'number'],
                                include: [
                                    {
                                        model: Beds,    
                                        attributes: ['id', 'name'],
                                        include: [
                                            {
                                                model: Garden,
                                                attributes: ['id', 'name', 'location'],
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    }
                ]
            });

            if (sellOrderWithRelations) {
                socketService.io?.of('/trading')?.to(`user_${req.user.id}`).emit('sellerSellOrderUpdated', {
                    success: true,
                    data: sellOrderWithRelations,
                    event: 'seller_sell_order_cancelled'
                });
                console.log(`Emitted sellerSellOrderUpdated (cancelled) to seller ${req.user.id}: ID ${sellOrder.id}`);
            }
        } catch (sellerEmitErr) {
            console.error('Emit sellerSellOrderUpdated error:', sellerEmitErr);
        }

        return res.json({ success: true, message: 'Hủy lệnh bán thành công' });
    } catch (error) {
        console.error('Cancel sell order error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi hủy lệnh bán' });
    }
};


export const getAllSellOrders = async (req, res) => {
    try {
        let { page = 1, limit = 10, status, user_id, search } = req.query;
        page = parseInt(page);
        limit = parseInt(limit);
        const offset = (page - 1) * limit;
        const where = {};
        if (status) {
            where.status = status;
        }
        if (user_id) {
            where.user_id = user_id;
        }
        if (search) {
            where[Op.or] = [
                { id: { [Op.like]: `%${search}%` } },
                { '$Product.name$': { [Op.like]: `%${search}%` } },
                { '$User.full_name$': { [Op.like]: `%${search}%` } },
                { '$User.email$': { [Op.like]: `%${search}%` } },
                { '$User.phone$': { [Op.like]: `%${search}%` } },
            ];
        }
        const includes = [
            {
                model: User,
                attributes: ['id', 'full_name', 'email', 'phone'],
            },
            {
                model: Product,
                attributes: ['id', 'name', 'age', 'status', 'birth_date', 'images'],
                include: [
                    {
                        model: Cell,
                        attributes: ['id', 'number'],
                        include: [
                            {
                                model: Beds,
                                attributes: ['id', 'name'],
                                include: [
                                    {
                                        model: Garden,
                                        attributes: ['id', 'name', 'location'],
                                    }
                                ]
                            }
                        ]
                    }
                ],
            },
            {
                model: SellOrderPaymentMethod,
                attributes: ['id', 'payment_method'],
                include: [
                    {
                        model: Banking,
                        attributes: ['id', 'account_name', 'account_number', 'bank_name'],
                    }
                ]
            },
            {
                model: Trading,
                include: [
                    {
                        model: User,
                        attributes: ['id', 'full_name', 'email', 'phone'],
                    }
                ]
            }
        ];

        const { count, rows } = await SellOrder.findAndCountAll({
            where,
            limit,
            offset,
            subQuery: false,
            order: [['created_at', 'DESC']],
            include: includes
        });

        const exactlyTotal = await SellOrder.count({ where, include: includes, distinct: true });
        return res.json({
            success: true,
            data: rows,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(exactlyTotal / limit),
                totalItems: exactlyTotal,
                itemsPerPage: limit
            }
        });
    }
    catch (error) {
        console.error('Get all sell orders error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi lấy lệnh bán' });
    }
};
