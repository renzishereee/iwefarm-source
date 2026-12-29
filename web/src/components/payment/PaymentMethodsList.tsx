import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CreditCard, Wallet, Coins } from "lucide-react";
import { usePayment } from "@/hooks/usePayment";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatPoint, formatPrice } from "@/utils/utils";
import { localizedName } from "@/lib/productName";
import { useEffect, useMemo } from "react";

const PaymentMethodsList = ({ totalAmount = 0, hideCod = false, allowPoints = false }) => {
    const { t } = useTranslation();
    const { paymentMethods, selectedPaymentMethodId, setSelectedPaymentMethodId, isLoading } = usePayment();
    const { isAuthenticated } = useAuth();

    const filteredMethods = useMemo(
        () => paymentMethods.filter((m: any) => (allowPoints || m.code !== 'point') && (!hideCod || m.code !== 'cod')),
        [paymentMethods, hideCod, allowPoints],
    );

    const { data: getBalance } = useQuery({
        queryKey: ["wallet-balance"],
        queryFn: async () => {
            const response = await walletApi.getBalance();
            return response.data;
        },
        enabled: !!isAuthenticated,
    });
    useEffect(() => {
        if (!filteredMethods || filteredMethods.length === 0 || !selectedPaymentMethodId) return;
        const selectedMethod = filteredMethods.find((m: any) => m.id.toString() === selectedPaymentMethodId);
        const isSelectedMethodDisabled =
            !selectedMethod || (selectedMethod.code === "point" && totalAmount > (getBalance?.balance || 0));
        if (isSelectedMethodDisabled) {
            const availableMethod = filteredMethods.find((m: any) => {
                if (m.code === "point") {
                    return totalAmount <= (getBalance?.balance || 0);
                }
                return true;
            });

            if (availableMethod) {
                setSelectedPaymentMethodId(availableMethod.id.toString());
            }
        }
    }, [totalAmount, filteredMethods, getBalance?.balance, selectedPaymentMethodId, setSelectedPaymentMethodId]);

    return (
        <RadioGroup value={selectedPaymentMethodId} onValueChange={setSelectedPaymentMethodId} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {isLoading ? (
                    <div className="text-center py-4 text-muted-foreground">{t("common.loading")}</div>
                ) : filteredMethods.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">{t("cart.noPaymentMethods")}</div>
                ) : (
                    filteredMethods.map((method: any) => {
                        const isSelected = selectedPaymentMethodId === method.id.toString();
                        const isPointMethod = method.code === "point";
                        const isDisabled = isPointMethod && totalAmount > (getBalance?.balance || 0);

                        return (
                            <div
                                key={method.id}
                                className={`flex items-center space-x-3 p-3 border rounded-lg transition-colors ${
                                    isDisabled ? "opacity-50 cursor-not-allowed bg-muted/30" : "hover:bg-muted/50 cursor-pointer"
                                } ${isSelected ? "border-primary bg-primary/5" : "border-border"}`}
                                onClick={() => !isDisabled && setSelectedPaymentMethodId(method.id.toString())}
                                tabIndex={isDisabled ? -1 : 0}
                                role="button"
                                aria-pressed={isSelected}
                                aria-disabled={isDisabled}
                            >
                                <RadioGroupItem value={method.id.toString()} id={method.id.toString()} disabled={isDisabled} />
                                <div className="flex items-center space-x-3 flex-1">
                                    {method.code === "vnpay" ? (
                                        <CreditCard className="h-5 w-5 text-blue-600" />
                                    ) : method.code === "point" ? (
                                        <Coins className="h-5 w-5 text-green-600" />
                                    ) : (
                                        <Wallet className="h-5 w-5" />
                                    )}
                                    <div className="flex-1">
                                        <Label
                                            htmlFor={method.id.toString()}
                                            className={`font-medium ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"}`}
                                        >
                                            {localizedName(method)}
                                            {method.code === "point" && (
                                                <span className={`text-xs ${isDisabled ? "text-destructive" : "text-muted-foreground"}`}>
                                                    {" "}
                                                    ({formatPoint(getBalance?.balance)})
                                                    {isDisabled && ` - ${t("cart.insufficientBalance", "Số dư không đủ")}`}
                                                </span>
                                            )}
                                        </Label>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </RadioGroup>
    );
};

export default PaymentMethodsList;
