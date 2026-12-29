export const sendNewOrderNotificationToAdmin = async (
    _orderData: {
        id: number;
        orderNo?: string;
        customerEmail?: string;
        totalAmount: number;
    },
    _t?: (key: string, options?: any) => string
) => {
    return { success: true };
};