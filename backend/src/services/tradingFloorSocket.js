import { authenticateToken, authorize } from '../middlewares/auth.js';
import {
    User, Document, Product, Wallet, Banking, SellOrderPaymentMethod, Transaction, SellOrder,
    Cell, Beds, Garden
} from '../models/index.js';
import { Op, literal } from "sequelize";

const tradingFloorSocket = (io) => {
    const trading = io.of('/trading')
    trading.use(authenticateToken);

    trading.on('connection', async (socket) => {
        const user = socket.data?.user || socket.request?.user || socket.user
        console.log(`User connected: ${user?.id}`);

        if (user?.id) {
            socket.join(`user_${user.id}`);
            console.log(`User ${user.id} joined room: user_${user.id}`);
        }

        socket.on('buyerGetSellOrder', async (pagination) => {
            console.log(`User ${user.id} send:`, pagination);
            let { page = 1, limit = 10 } = pagination;
            page = parseInt(page);
            limit = parseInt(limit);
            const offset = (page - 1) * limit;
            const where = {
                remaining_quantity: { [Op.gt]: 0 },
                user_id: { [Op.ne]: user.id },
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
            socket.emit('newSellOrder', {
                success: true,
                data: rows,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(exactlyTotal / limit),
                    totalItems: exactlyTotal,
                    itemsPerPage: limit
                }
            });
        });
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${user?.id}`);
        });
    });
}

export default tradingFloorSocket;
