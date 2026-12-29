import { paymentsApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { createContext, ReactNode, useState, useEffect, useMemo } from "react";

const PaymentContext = createContext(undefined);
export default PaymentContext;

export const PaymentProvider = ({ children }: { children: ReactNode }) => {
    const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState("1");
    const { data, isLoading, error } = useQuery({
        queryKey: ["payment-methods"],
        queryFn: () => paymentsApi.getPaymentMethods(),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    const paymentMethods = useMemo(() => data?.data || [], [data]);

    const selectedPaymentMethod = paymentMethods.find((method) => method.id.toString() === selectedPaymentMethodId);

    useEffect(() => {
        if (!selectedPaymentMethodId && paymentMethods.length > 0) {
            setSelectedPaymentMethodId(paymentMethods[0].id.toString());
        }
    }, [paymentMethods, selectedPaymentMethodId]);

    const contextValue = {
        paymentMethods,
        selectedPaymentMethodId,
        setSelectedPaymentMethodId,
        selectedPaymentMethod,
        isLoading,
        error,
    };

    return <PaymentContext.Provider value={contextValue}>{children}</PaymentContext.Provider>;
};
