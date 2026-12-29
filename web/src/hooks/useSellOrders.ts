import { useState, useEffect, useCallback, useRef } from "react";
import { useTradingSocket } from "@/contexts/TradingSocketContext";
import { SOCKET_EVENTS } from "@/services/TradingSocketService";
import { tradingFloorApi, SellOrdersForBuyerParams } from "@/lib/api";

export type SellOrderFilters = Omit<SellOrdersForBuyerParams, "page" | "limit">;

interface SellOrder {
    id: number;
    price: number;
    quantity: number;
    remaining_quantity: number;
    trading_time: number;
    status: string;
    created_at: string;
    updated_at: string;
    Product?: any;
    User?: any;
    SellOrderPaymentMethods?: any[];
}

interface SocketPayload {
    success: boolean;
    data?: SellOrder;
    id?: number;
    event: string;
}

export const useSellOrdersForBuyer = (filters?: SellOrderFilters) => {
    const [sellOrders, setSellOrders] = useState<SellOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const { socket, isConnected } = useTradingSocket();

    const filtersRef = useRef<SellOrderFilters | undefined>(filters);
    filtersRef.current = filters;

    const loadData = useCallback(async () => {
        try {
            const response = await tradingFloorApi.getSellOrdersForBuyer({ page: 1, limit: 1000, ...filtersRef.current });
            if (response?.data) {
                setSellOrders(response.data);
            }
        } catch (error) {
            console.error("Error loading sell orders:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filtersKey = JSON.stringify(filters ?? {});
    const didMountRef = useRef(false);
    useEffect(() => {
        if (!didMountRef.current) {
            didMountRef.current = true;
            return;
        }
        loadData();
    }, [filtersKey]);

    useEffect(() => {
        if (!isConnected) {
            console.log("%c⚠️ useSellOrdersForBuyer: Socket not connected yet", "color: orange;");
            return;
        }

        console.log("%c🔌 useSellOrdersForBuyer: Registering socket listeners...", "color: #3b82f6; font-weight: bold;");

        const handleNewSellOrder = (payload: SocketPayload) => {
            console.log("%c✨ NEW_SELL_ORDER (Hook)", "color: #10b981; font-weight: bold; font-size: 12px;");
            console.table(payload);
            console.log("Full payload:", payload);

            if (payload.success && payload.data) {
                setSellOrders((prev) => {
                    const updated = [payload.data!, ...prev];
                    return updated.sort((a, b) => a.price - b.price);
                });
            }
        };

        const handleSellOrderUpdated = (payload: SocketPayload) => {
            console.log("%c🔄 SELL_ORDER_UPDATED (Hook)", "color: #f59e0b; font-weight: bold; font-size: 12px;");
            console.table(payload);
            console.log("Full payload:", payload);

            if (payload.success && payload.data) {
                setSellOrders((prev) => prev.map((order) => (order.id === payload.data!.id ? payload.data! : order)));
            }
        };

        const handleSellOrderRemoved = (payload: SocketPayload) => {
            console.log("%c❌ SELL_ORDER_REMOVED (Hook)", "color: #ef4444; font-weight: bold; font-size: 12px;");
            console.table(payload);
            console.log("Full payload:", payload);

            if (payload.success && payload.id) {
                setSellOrders((prev) => prev.filter((order) => order.id !== payload.id));
            }
        };

        const handleAnyEvent = (eventName: string, ...args: any[]) => {
            console.log(`%c📡 Socket event received: ${eventName}`, "color: purple; font-weight: bold;", args);
        };

        socket.on("newSellOrder", handleNewSellOrder);
        socket.on("sellOrderUpdated", handleSellOrderUpdated);
        socket.on("sellOrderRemoved", handleSellOrderRemoved);

        socket.getSocket()?.onAny(handleAnyEvent);

        console.log("%c✅ Socket listeners registered successfully", "color: green; font-weight: bold;");

        loadData();

        return () => {
            console.log("%c🧹 Cleaning up socket listeners (useSellOrdersForBuyer)", "color: gray;");
            socket.off("newSellOrder", handleNewSellOrder);
            socket.off("sellOrderUpdated", handleSellOrderUpdated);
            socket.off("sellOrderRemoved", handleSellOrderRemoved);
            socket.getSocket()?.offAny(handleAnyEvent);
        };
    }, [socket, isConnected, loadData]);

    return { sellOrders, loading, refetch: loadData };
};

export const useSellOrdersForSeller = () => {
    const [sellOrders, setSellOrders] = useState<SellOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const { socket, isConnected } = useTradingSocket();

    const loadData = useCallback(async () => {
        try {
            const response = await tradingFloorApi.getSellOrdersForSeller({ page: 1, limit: 1000 });
            if (response?.data) {
                setSellOrders(response.data);
            }
        } catch (error) {
            console.error("Error loading seller orders:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        if (!isConnected) {
            console.log("%c⚠️ useSellOrdersForSeller: Socket not connected yet", "color: orange;");
            return;
        }

        console.log("%c🔌 useSellOrdersForSeller: Registering socket listeners...", "color: #3b82f6; font-weight: bold;");

        const handleSellerSellOrderUpdated = (payload: SocketPayload) => {
            console.log("%c📦 SELLER_SELL_ORDER_UPDATED (Hook)", "color: #ec4899; font-weight: bold; font-size: 12px;");
            console.table(payload);
            console.log("Full payload:", payload);

            if (payload.success && payload.data) {
                setSellOrders((prev) => {
                    const existingIndex = prev.findIndex((order) => order.id === payload.data!.id);
                    if (existingIndex >= 0) {
                        const updated = [...prev];
                        updated[existingIndex] = payload.data!;
                        return sortSellOrders(updated);
                    } else {
                        return sortSellOrders([payload.data!, ...prev]);
                    }
                });
            }
        };

        const sortSellOrders = (orders: SellOrder[]) => {
            const statusPriority: Record<string, number> = {
                waiting_for_confirmation: 1,
                banking_transfering: 2,
                active: 3,
            };

            return orders.sort((a, b) => {
                const aPriority = statusPriority[a.status] || 4;
                const bPriority = statusPriority[b.status] || 4;

                if (aPriority !== bPriority) {
                    return aPriority - bPriority;
                }

                return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
            });
        };

        socket.on(SOCKET_EVENTS.SELLER_SELL_ORDER_UPDATED, handleSellerSellOrderUpdated);

        loadData();

        return () => {
            socket.off(SOCKET_EVENTS.SELLER_SELL_ORDER_UPDATED, handleSellerSellOrderUpdated);
        };
    }, [socket, isConnected, loadData]);

    return { sellOrders, loading, refetch: loadData };
};
