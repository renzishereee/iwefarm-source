type NotificationLike = {
    type?: string;
    action_url?: string | null;
    data?: Record<string, any> | string | null;
};

const normalizeData = (data: NotificationLike["data"]) => {
    if (!data) return {};
    if (typeof data === "string") {
        try {
            return JSON.parse(data);
        } catch {
            return {};
        }
    }
    return data;
};

const normalizeInternalPath = (url?: string | null) => {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed) return null;

    if (trimmed.startsWith("/")) return trimmed;

    try {
        const parsed = new URL(trimmed);
        if (parsed.origin === window.location.origin) {
            return `${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
    } catch {
        return null;
    }

    return null;
};

const getFirstValue = (data: Record<string, any>, keys: string[]) => {
    for (const key of keys) {
        const value = data[key];
        if (value !== undefined && value !== null && value !== "") return value;
    }
    return null;
};

export const getNotificationRedirectPath = (notification: NotificationLike, surface: "user" | "admin" = "user") => {
    const data = normalizeData(notification.data);
    const actionUrl = normalizeInternalPath(
        notification.action_url || data.action_url || data.actionUrl || data.url || data.redirectUrl
    );
    if (actionUrl) return actionUrl;

    const type = String(data.type || notification.type || "").toUpperCase();
    const orderId = getFirstValue(data, ["orderId", "order_id", "orderID"]);
    const transactionId = getFirstValue(data, ["transactionId", "transaction_id"]);
    const complaintId = getFirstValue(data, ["complaintId", "complaint_id", "complainId", "complain_id"]);
    const sellOrderId = getFirstValue(data, ["sellOrderId", "sell_order_id", "tradingId", "trading_id"]);
    const buyOrderId = getFirstValue(data, ["buyOrderId", "buy_order_id"]);
    const productSlug = getFirstValue(data, ["productSlug", "product_slug", "slug"]);
    const productId = getFirstValue(data, ["productId", "product_id"]);

    if (surface === "admin") {
        if (type.includes("COMMISSION") || type.includes("RANK")) return "/dashboard/commissions";
        if (orderId || ["ORDER_CREATED", "ORDER_PAID", "ORDER_CANCELLED", "QR_PAYMENT_ORDER"].includes(type)) return "/dashboard/orders";
        if (complaintId || type.includes("COMPLAINT")) return "/dashboard/complaints";
        if (sellOrderId || buyOrderId || ["HAS_NEW_BUYER", "WAITING_FOR_CONFIRMATION", "SELLER_CONFIRMED"].includes(type)) return "/dashboard/trading-floor";
        if (type.includes("TRANSFER_PLANT")) return "/dashboard/transfer-plant-history";
        if (transactionId || type.includes("WALLET") || type.includes("TRANSFER")) return "/dashboard/transactions";
        return "/dashboard/notifications";
    }

    if (type.includes("COMMISSION")) return "/wallet";
    if (orderId) return `/orders/${orderId}`;
    if (sellOrderId || buyOrderId || ["HAS_NEW_BUYER", "WAITING_FOR_CONFIRMATION", "SELLER_CONFIRMED"].includes(type)) return "/trading-floor";
    if (transactionId || type.includes("WALLET") || type.includes("TRANSFER")) return "/wallet";
    if (productSlug) return `/products/${productSlug}`;
    if (type.includes("TRANSFER_PLANT") || productId) return "/profile";
    if (type.includes("RANK") || type.includes("REFERRAL")) return "/profile?tabs=referral";

    return null;
};
