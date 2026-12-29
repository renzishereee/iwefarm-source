import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { cartApi } from "@/lib/api";
import { BackendCartItem, CartItem, Product } from "@/types/api";
import { QueryClient, useQuery } from "@tanstack/react-query";
import React, { createContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

interface CartContextType {
    items: CartItem[];
    item_type?: string;
    addToCart: (product: Product, quantity?: number, item_type?: string, careFeeId?: number | null, insuranceFeeId?: number | null) => void;
    removeFromCart: (cartItemId: number) => void;
    updateQuantity: (cartItemId: number, quantity: number) => void;
    updateItemFees: (cartItemId: number, careFeeId?: number | null, insuranceFeeId?: number | null) => void;
    clearCart: () => void;
    getTotalPrice: () => number;
    getTotalItems: () => number;
    isLoading: boolean;
    refetch: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export { CartContext };

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [items, setItems] = useState<CartItem[]>([]);
    const { isAuthenticated, user } = useAuth();
    const { toast } = useToast();
    const convertBackendItems = (backendItems: BackendCartItem[]): CartItem[] => {
        return backendItems.map((item) => ({
            id: item.id,
            product: item.product,
            quantity: item.quantity,
            item_type: item.item_type,
            care_fee_option_id: item.care_fee_option_id,
            insurance_fee_option_id: item.insurance_fee_option_id,
            care_fee_option: item.care_fee_option,
            insurance_fee_option: item.insurance_fee_option,
            care_fee_options: item.care_fee_options,
            insurance_fee_options: item.insurance_fee_options,
            unit_price_with_fees: item.unit_price_with_fees,
            line_total: item.line_total,
            campaign_discount_amount: item.campaign_discount_amount,
            campaign_eligible_discount_amount: item.campaign_eligible_discount_amount,
        }));
    };

    const {
        data: cartData,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => cartApi.getCart(),
        enabled: Boolean(isAuthenticated && user),
        staleTime: 30000,
    });

    useEffect(() => {
        if (cartData?.items) {
            setItems(convertBackendItems(cartData.items));
        } else if (!isAuthenticated) {
            setItems([]);
        }
    }, [cartData, isAuthenticated]);

    const addToCartMutation = useMutationHooks(
        ({
            item_id,
            quantity,
            item_type,
            care_fee_option_id,
            insurance_fee_option_id,
        }: {
            item_id: number;
            quantity: number;
            item_type: string;
            care_fee_option_id?: number | null;
            insurance_fee_option_id?: number | null;
        }) => {
            return cartApi.addItem(item_id, quantity, item_type, care_fee_option_id, insurance_fee_option_id);
        },
        {
            invalidateQueries: ["cart"],
            showToast: true,
        }
    );

    const updateItemMutation = useMutationHooks(
        ({
            itemId,
            quantity,
            careFeeId,
            insuranceFeeId,
        }: {
            itemId: number;
            quantity: number;
            careFeeId?: number | null;
            insuranceFeeId?: number | null;
        }) => cartApi.updateItem(itemId, quantity, careFeeId, insuranceFeeId),
        {
            invalidateQueries: ["cart"],
            showToast: true,
        }
    );

    const removeItemMutation = useMutationHooks((itemId: number) => cartApi.removeItem(itemId), {
        invalidateQueries: ["cart"],
        showToast: true,
    });

    const clearCartMutation = useMutationHooks(() => cartApi.clearCart(), {
        onError: (error: unknown) => {
            const errorMessage = error instanceof Error ? error.message : "Có lỗi xảy ra khi xóa giỏ hàng";
            toast({
                title: "Lỗi",
                description: errorMessage,
                variant: "destructive",
            });
        },
        invalidateQueries: ["cart"],
        showToast: false,
    });

    const addToCart = (product: Product, quantity = 1, item_type: string, careFeeId?: number | null, insuranceFeeId?: number | null) => {
        if (!isAuthenticated) {
            toast({
                title: "Vui lòng đăng nhập",
                description: "Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng",
                variant: "destructive",
            });
            return;
        }

        addToCartMutation.mutate({
            item_id: product.id,
            quantity,
            item_type,
            care_fee_option_id: careFeeId,
            insurance_fee_option_id: insuranceFeeId,
        });
    };

    const findCartItem = (cartItemId: number) => {
        return items.find((item) => item.id === cartItemId) || items.find((item) => item.product.id === cartItemId);
    };

    const removeFromCart = (cartItemId: number) => {
        if (!isAuthenticated) return;

        const cartItem = findCartItem(cartItemId);
        if (!cartItem) {
            console.error("Cart item not found:", cartItemId);
            return;
        }

        removeItemMutation.mutate(cartItem.id);
    };

    const updateQuantity = (cartItemId: number, quantity: number) => {
        if (!isAuthenticated) return;

        if (quantity <= 0) {
            removeFromCart(cartItemId);
            return;
        }

        const cartItem = findCartItem(cartItemId);
        if (!cartItem) {
            return;
        }

        updateItemMutation.mutate({
            itemId: cartItem.id,
            quantity,
            careFeeId: cartItem.care_fee_option_id,
            insuranceFeeId: cartItem.insurance_fee_option_id,
        });
    };

    const updateItemFees = (cartItemId: number, careFeeId?: number | null, insuranceFeeId?: number | null) => {
        if (!isAuthenticated) return;

        const cartItem = items.find((item) => item.id === cartItemId);
        if (!cartItem) return;

        updateItemMutation.mutate({
            itemId: cartItemId,
            quantity: cartItem.quantity,
            careFeeId,
            insuranceFeeId,
        });
    };

    const clearCart = () => {
        if (!isAuthenticated) return;
        clearCartMutation.mutate();
    };

    const getTotalPrice = () => {
        return items.reduce((total, item) => {
            if (item.line_total !== undefined && item.line_total !== null) {
                return total + Number(item.line_total);
            }

            const selectedCareFee = item.care_fee_option?.price ?? item.care_fee_options?.find((fee) => fee.id === item.care_fee_option_id)?.price ?? 0;
            const selectedInsuranceFee =
                item.insurance_fee_option?.price ?? item.insurance_fee_options?.find((fee) => fee.id === item.insurance_fee_option_id)?.price ?? 0;
            const discount = Number(item.campaign_discount_amount || 0);

            return total + (item.product.price + selectedCareFee + selectedInsuranceFee) * item.quantity - discount;
        }, 0);
    };

    const getTotalItems = () => {
        return items.reduce((total, item) => total + item.quantity, 0);
    };

    const value: CartContextType = {
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateItemFees,
        clearCart,
        getTotalPrice,
        getTotalItems,
        isLoading,
        refetch,
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
