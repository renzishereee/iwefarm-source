import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { cartApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import React, { createContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const CartContext_v1 = createContext(undefined);

export { CartContext_v1 };

export const CartProvider_v1 = ({ children }) => {
    const [items, setItems] = useState([]);
    const { isAuthenticated, user } = useAuth();
    const { toast } = useToast();
    const convertBackendItems = (backendItems) => {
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
        }));
    };

    const {
        data: cartData,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ["cart", user?.id],
        queryFn: () => cartApi.getCart(),
        enabled: Boolean(isAuthenticated && user && user.role === "user"),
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

    const addToCart = (product, quantity = 1, item_type, careFeeId, insuranceFeeId) => {
        console.log(product);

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

    const removeFromCart = (productId: number) => {
        if (!isAuthenticated) return;

        const cartItem = items.find((item) => item.product.product.id === productId);
        if (!cartItem) {
            console.error("Cart item not found for product ID:", productId);
            return;
        }

        removeItemMutation.mutate(cartItem.id);
    };

    const updateQuantity = (productId: number, quantity: number) => {
        if (!isAuthenticated) return;

        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        const cartItem = items.find((item) => item.product.product.id === productId);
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
        return items.reduce((total, item) => total + item.product.price * item.quantity, 0);
    };

    const getTotalItems = () => {
        return items.reduce((total, item) => total + item.quantity, 0);
    };

    const value = {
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

    return <CartContext_v1.Provider value={value}>{children}</CartContext_v1.Provider>;
};
