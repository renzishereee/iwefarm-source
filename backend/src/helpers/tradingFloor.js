import { User, Document, Product, Wallet, Banking, SellOrderPaymentMethod, Transaction } from "../models/index.js";
import { sequelize } from "../config/database.js";
import { Op } from "sequelize";
import Big from 'big.js';
import Common from "../helpers/Common.js";
import { sendTransactionNotification } from "./notificationTransactionHelper.js";
import { transferProductServices } from "../services/ProductOwnershipService.js";
import { getPaymentWindowMinutes } from "./tradingWindows.js";
import { nowVn, vnPlusMinutes } from "./vnTime.js";

const tradableProductWhere = {
    is_active: true,
    is_locked: false,
    is_disputed: false,
    cell_id: { [Op.not]: null },
    [Op.and]: [
        {
            [Op.or]: [
                { inventory_status: null },
                { inventory_status: { [Op.notIn]: ['sold', 'reserved', 'harvested'] } },
            ],
        },
        {
            [Op.or]: [
                { status: null },
                { status: { [Op.ne]: 'harvested' } },
            ],
        },
    ],
};

const isHarvestedProduct = (product) =>
    product?.status === 'harvested' || product?.inventory_status === 'harvested';

class TradingFloor {
    static async checkTradingPossibility(userId) {
        const document = await Document.findOne({ where: { user_id: userId, is_approved: 'approved'  } });
        if (!document) {
            return { success: false, message: 'Người dùng chưa xác thực danh tính' };
        }
        return { success: true };
    }

    static async getUserPlantQuantities(userId) {
        const groupedProducts = await Product.findAll({
            where: { user_id: userId, ...tradableProductWhere },
            attributes: [
                'name',
                'age',
                'status',
                'birth_date',
                [sequelize.fn('SUM', sequelize.col('stock')), 'total_quantity']
            ],
            group: ['name', 'age', 'status', 'birth_date']
        });
        return groupedProducts;
    }

    static async getGroupedProducts(userId) {
        const groupedProducts = await Product.findAll({
            where: { user_id: userId, ...tradableProductWhere },
            attributes: [
                'name',
                'age',
                'status',
                'birth_date',
                [sequelize.fn('SUM', sequelize.col('stock')), 'total_quantity']
            ],
            group: ['name', 'age', 'status', 'birth_date']
        });
        return groupedProducts;
    }

    static async checkSellQuantity(userId, quantity, name, age, status, birth_date) {
        const userProducts = await this.getGroupedProducts(userId);
        if (userProducts.length === 0) {
            return { success: false, message: 'Người dùng không có cây trồng đủ điều kiện giao dịch' };
        }

        const checkProduct = userProducts
            .filter(p => p.name === name && Number(p.age) === Number(age) && p.status === status && p.birth_date?.toISOString().slice(0, 19).replace('T', ' ') === birth_date)
        
        if (checkProduct.length <= 0) {
            return { success: false, message: 'Người dùng không sở hữu cây trồng với các tiêu chí đã cho' };
        }

        const totalOwned = checkProduct.reduce((sum, p) => sum + parseInt(p.get('total_quantity')), 0);
        if (quantity > totalOwned) {
            return { success: false, message: 'Số lượng bán vượt quá số lượng sở hữu' };
        }
        return { success: true };
    }

    static async payBuyOrderByPoint(wallet, sellOrder, trading) {
        let dbTransaction;
        try {
            if (trading.status !== 'trading') {
                return { success: false, message: 'Lệnh mua không ở trạng thái chờ thanh toán' };
            }

            dbTransaction = await sequelize.transaction();
            const rollbackResult = async (message) => {
                await dbTransaction.rollback();
                return { success: false, message };
            };

            await wallet.reload({ transaction: dbTransaction, lock: dbTransaction.LOCK.UPDATE });
            await sellOrder.reload({ transaction: dbTransaction, lock: dbTransaction.LOCK.UPDATE });
            await trading.reload({ transaction: dbTransaction, lock: dbTransaction.LOCK.UPDATE });

            if (trading.status !== 'trading') {
                return await rollbackResult('Lệnh mua không ở trạng thái chờ thanh toán');
            }
            if (sellOrder.status !== 'active' || Number(sellOrder.remaining_quantity) <= 0) {
                return await rollbackResult('Lệnh bán không còn hiệu lực');
            }

            let bigBalance = new Big(wallet.balance.toString());
            let bigPrice = new Big(sellOrder.price.toString());

            if (bigBalance.lt(bigPrice)) {
                return await rollbackResult('Số dư trong ví không đủ để thanh toán');
            }
            const productToTransfer = await Product.findByPk(sellOrder.product_id, {
                transaction: dbTransaction,
                lock: dbTransaction.LOCK.UPDATE,
            });
            if (!productToTransfer || isHarvestedProduct(productToTransfer)) {
                return await rollbackResult('Cây đã thu hoạch hoặc không còn đủ điều kiện giao dịch');
            }
            if (Number(productToTransfer.user_id) !== Number(sellOrder.user_id)) {
                return await rollbackResult('Cây không còn thuộc người bán');
            }

            let result = bigBalance.minus(bigPrice);
            wallet.balance = result.toFixed(2);
            await wallet.save({ transaction: dbTransaction });

            const purchaseTransaction = await Transaction.create({
                wallet_id: wallet.id,
                user_id: wallet.user_id,
                type: 'purchase',
                fluctuation_type: 'decrease',
                amount: bigPrice.toFixed(2),
                balance_after: wallet.balance,
                status: 'completed',
                note: `Thanh toán lệnh mua cây #${productToTransfer.name} qua điểm`,
            }, { transaction: dbTransaction });

            const settledAt = nowVn();
            trading.status = 'completed';
            trading.settle_method = 'point';
            trading.match_type = trading.match_type || 'manual';
            trading.paid_at = settledAt;
            trading.confirmed_at = settledAt;
            trading.completed_at = settledAt;
            await trading.save({ transaction: dbTransaction });

            const seller = await User.findByPk(sellOrder.user_id, {
                include: [{ model: Wallet, as: 'wallet' }],
                transaction: dbTransaction,
            });
            if (!seller || !seller.wallet) {
                return await rollbackResult('Người bán không tồn tại hoặc không có ví');
            }
            await seller.wallet.reload({ transaction: dbTransaction, lock: dbTransaction.LOCK.UPDATE });
            let sellerBalance = new Big(seller.wallet.balance.toString());
            sellerBalance = sellerBalance.plus(bigPrice);
            seller.wallet.balance = sellerBalance.toFixed(2);
            await seller.wallet.save({ transaction: dbTransaction });
            await Transaction.create({
                wallet_id: seller.wallet.id,
                user_id: seller.id,
                type: 'transfer_in',
                fluctuation_type: 'increase',
                amount: bigPrice.toFixed(2),
                balance_after: seller.wallet.balance,
                status: 'completed',
                note: `Bán cây #${productToTransfer.name} qua Mua bán cây`,
            }, { transaction: dbTransaction });

            productToTransfer.user_id = wallet.user_id;
            productToTransfer.is_locked = false;
            await productToTransfer.save({ transaction: dbTransaction });
            await transferProductServices({
                productId: productToTransfer.id,
                fromUserId: sellOrder.user_id,
                toUserId: wallet.user_id,
                transaction: dbTransaction,
            });

            sellOrder.status = 'completed';
            sellOrder.remaining_quantity -= 1;
            await sellOrder.save({ transaction: dbTransaction });

            const buyer = await User.findByPk(wallet.user_id, { transaction: dbTransaction });
            if (!buyer) {
                return await rollbackResult('Người mua không tồn tại');
            }

            await User.increment('completed_trades_count', {
                by: 1,
                where: { id: [buyer.id, seller.id] },
                transaction: dbTransaction,
            });

            await dbTransaction.commit();

            sendTransactionNotification(seller.id, purchaseTransaction, {
                fromUserFullName: buyer.full_name,
                toUserFullName: seller.full_name,
                productName: productToTransfer.name,
                fromUserId: buyer.id,
                toUserId: seller.id
            }, true);
            
            sendTransactionNotification(buyer.id, purchaseTransaction, {
                fromUserFullName: buyer.full_name,
                toUserFullName: seller.full_name,
                productName: productToTransfer.name,
                fromUserId: buyer.id,
                toUserId: seller.id
            });

            return { success: true, message: 'Thanh toán lệnh mua thành công, bạn đã sở hữu sản phẩm', trading_id: trading.id };
        } catch (error) {
            if (dbTransaction && !dbTransaction.finished) {
                await dbTransaction.rollback();
            }
            console.error('Pay buy order by point error:', error);
            return { success: false, message: `Lỗi khi thanh toán lệnh mua: ${error.message}` };
        }
    }

    static async payBuyOrderByBanking(sellOrder, trading) {
        const productToTransfer = await Product.findByPk(sellOrder.product_id);
        if (!productToTransfer || isHarvestedProduct(productToTransfer)) {
            return { success: false, message: 'Cây đã thu hoạch hoặc không còn đủ điều kiện giao dịch' };
        }
        if (Number(productToTransfer.user_id) !== Number(sellOrder.user_id)) {
            return { success: false, message: 'Cây không còn thuộc người bán' };
        }
        const sellOrderPaymentMethods = await SellOrderPaymentMethod.findOne({
            where: {
                sell_order_id: sellOrder.id,
                payment_method: 'banking',
                banking_id: { [Op.ne]: null }
            },
            include: [{ model: Banking }]
        });
        if (!sellOrderPaymentMethods?.Banking) {
            return { success: false, message: 'Không tìm thấy thông tin ngân hàng của người bán' };
        }

        sellOrder.status = 'banking_transfering';
        await sellOrder.save();

        const transferContent = Common.generateRandomNumberString(20);
        trading.transfer_content = transferContent;
        const paymentMinutes = await getPaymentWindowMinutes();
        trading.payment_deadline = vnPlusMinutes(paymentMinutes);
        trading.settle_method = 'banking';
        await trading.save();

        sellOrderPaymentMethods.Banking.transfer_content = transferContent;

        return { 
            success: true, 
            bankingInfo: sellOrderPaymentMethods.Banking,
            trading_id: trading.id, 
            trading,
            payment_deadline: trading.payment_deadline,
            payment_minutes: paymentMinutes,
        };
    }


}

export default TradingFloor;
