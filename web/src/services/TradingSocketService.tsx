import { io } from "socket.io-client";

const SOCKET_EVENTS = {
    NEW_SELL_ORDER: "newSellOrder",
    SELL_ORDER_REMOVED: "sellOrderRemoved",
    SELL_ORDER_UPDATED: "sellOrderUpdated",
    TRADING_UPDATED: "tradingUpdated",
    BUYER_BUY_ORDER_UPDATED: "buyerBuyOrderUpdated",
    SELLER_SELL_ORDER_UPDATED: "sellerSellOrderUpdated",
};

class TradingSocketService {
    socket = null;

    connect() {
        if (this.socket) return;
        const token = localStorage.getItem("auth_token") || "";
        const wsUrl = import.meta.env.VITE_WS_URL;
        const tradingUrl = wsUrl.endsWith("/") ? `${wsUrl}trading` : `${wsUrl}/trading`;

        console.log("🔌 Connecting to trading namespace:", tradingUrl);

        this.socket = io(tradingUrl, {
            auth: {
                token: token,
            },
            transports: ["websocket"],
            withCredentials: true,
            reconnection: true,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 30000,
            reconnectionAttempts: 10,
        });
        this.socket.on("connect", () => {
            console.log("✅ Trading socket connected:", this.socket?.id);
            console.log("📍 Namespace:", this.socket?.nsp);
        });
        this.socket.on("disconnect", (reason) => {
            console.log("❌ Socket disconnected:", reason);
        });
        this.socket.on("connect_error", (err) => {
            console.error("🚨 Socket connection error:", err.message);
        });
    }

    disconnect() {
        this.socket?.disconnect();
        this.socket = null;
    }

    on(event, callback) {
        this.socket?.on(event, callback);
    }

    emit(event, ...args) {
        this.socket?.emit(event, ...args);
    }

    off(event, callback) {
        if (callback) {
            this.socket?.off(event, callback);
        } else {
            this.socket?.off(event);
        }
    }

    getSocket() {
        return this.socket;
    }

    isConnected() {
        return this.socket?.connected || false;
    }
}

const tradingSocketService = new TradingSocketService();
export { tradingSocketService, SOCKET_EVENTS };
