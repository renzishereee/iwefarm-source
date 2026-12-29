import { CartContext_v1 } from "@/contexts/CartContext_v1";
import { useContext } from "react";

export const useCart = () => {
    const context = useContext(CartContext_v1);
    if (context === undefined) {
        throw new Error("useCart must be used within a CartProvider");
    }
    return context;
};
