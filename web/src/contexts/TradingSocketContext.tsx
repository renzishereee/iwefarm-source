import React, { createContext, useContext, useEffect, useState } from "react";
import { tradingSocketService } from "@/services/TradingSocketService";

interface TradingSocketContextType {
    isConnected: boolean;
    socket: typeof tradingSocketService;
}

const TradingSocketContext = createContext<TradingSocketContextType | null>(null);

export const useTradingSocket = () => {
    const context = useContext(TradingSocketContext);
    if (!context) {
        throw new Error("useTradingSocket must be used within TradingSocketProvider");
    }
    return context;
};

export const TradingSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("auth_token");
        if (token) {
            tradingSocketService.connect();

            tradingSocketService.on("connect", () => {
                console.log("✅ Trading socket connected via Context");
                setIsConnected(true);
            });

            tradingSocketService.on("disconnect", () => {
                console.log("❌ Trading socket disconnected via Context");
                setIsConnected(false);
            });

            return () => {
                tradingSocketService.disconnect();
            };
        }
    }, []);

    const value = {
        isConnected,
        socket: tradingSocketService,
    };

    return <TradingSocketContext.Provider value={value}>{children}</TradingSocketContext.Provider>;
};
