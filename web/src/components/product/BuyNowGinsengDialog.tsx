import { Button } from "@/components/ui/button";
import { productName, productTag } from "@/lib/productName";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { QuantityField } from "@/components/ui/quantity-input";
import PaymentMethodsList from "@/components/payment/PaymentMethodsList";
import PaymentContext from "@/contexts/PaymentContext";
import { usePinVerification } from "@/hooks/usePinVerification";
import { ordersApi, productsApi } from "@/lib/api";
import { Product } from "@/types/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Loader2, Package, Minus, Plus } from "lucide-react";
import { useState, useContext, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { PinVerification } from "@/components/security/PinVerification";
import { sendNewOrderNotificationToAdmin } from "@/utils/adminNotifications";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { formatDiscountPrice, formatPrice } from "@/utils/utils";
import { Input } from "@/components/ui/input";
import { AddressSelector } from "@/components/profile/AddressSelector";
import { useMutationHooks } from "@/hooks/useMutationHooks";

interface BuyNowDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: Product;
    quantity?: number;
}

export function BuyNowGinsengDialog({ open, onOpenChange, product, quantity: initialQuantity = 1 }: BuyNowDialogProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, isAuthenticated } = useAuth();
    const { getSettingValue } = useSettings();

    const { selectedPaymentMethodId, selectedPaymentMethod } = useContext(PaymentContext);
    const { isVerificationOpen, requirePin, handleVerificationSuccess, handleVerificationCancel } = usePinVerification();
    const [isProcessing, setIsProcessing] = useState(false);
    const [quantity, setQuantity] = useState(initialQuantity);

    useEffect(() => {
        if (open) setQuantity(initialQuantity);
    }, [open, initialQuantity]);
    const [selectedCareFeeId, setSelectedCareFeeId] = useState<number | undefined>(
        product.fee_options?.care_fees?.find((fee: any) => fee.is_active)?.id
    );
    const [selectedInsuranceFeeId, setSelectedInsuranceFeeId] = useState<number | undefined>(
        product.fee_options?.insurance_fees?.find((fee: any) => fee.is_active)?.id
    );
    const [selectedAddress, setSelectedAddress] = useState<any>(null);
    const hasSetDefaultAddress = useRef(false);

    const isProcessedGinseng =
        product?.type === "processed_ginseng" ||
        product?.type === "processed_ginseng_product" ||
        (product?.type !== "garden_plant" && product?.type !== "buy_home_plant");
    const baseVatPercent = isProcessedGinseng
        ? Number(getSettingValue("vat_service_percent", "8")) || 8
        : Number(getSettingValue("vat_plant_percent", "5")) || 5;
    const baseVatLabel = isProcessedGinseng ? t("buyNow.vatProduct", { percent: baseVatPercent }) : t("buyNow.vatPlant", { percent: baseVatPercent });

    const calculateVatBreakdown = () => {
        const serviceVatRate = (Number(getSettingValue("vat_care_protection_percent", "10")) || 10) / 100;
        const productVat = Math.round(product.price * quantity * (baseVatPercent / 100));

        let careVat = 0;
        if (selectedCareFeeId && product.fee_options?.care_fees) {
            const careFee = product.fee_options.care_fees.find((fee: any) => fee.id === selectedCareFeeId);
            if (careFee) careVat = Math.round(careFee.price * quantity * serviceVatRate);
        }

        let insuranceVat = 0;
        if (selectedInsuranceFeeId && product.fee_options?.insurance_fees) {
            const insuranceFee = product.fee_options.insurance_fees.find((fee: any) => fee.id === selectedInsuranceFeeId);
            if (insuranceFee) insuranceVat = Math.round(insuranceFee.price * quantity * serviceVatRate);
        }

        return { productVat, careVat, insuranceVat, total: productVat + careVat + insuranceVat };
    };

    const vatBreakdown = calculateVatBreakdown();

    const calculateTotalAmount = () => {
        let total = product.price * quantity;

        if (selectedCareFeeId && product.fee_options?.care_fees) {
            const careFee = product.fee_options.care_fees.find((fee: any) => fee.id === selectedCareFeeId);
            if (careFee) total += careFee.price * quantity;
        }

        if (selectedInsuranceFeeId && product.fee_options?.insurance_fees) {
            const insuranceFee = product.fee_options.insurance_fees.find((fee: any) => fee.id === selectedInsuranceFeeId);
            if (insuranceFee) total += insuranceFee.price * quantity;
        }

        total += vatBreakdown.total;

        return total;
    };

    const totalAmount = calculateTotalAmount();

    const createOrderMutation = useMutationHooks((orderData: any) => ordersApi.createOrderFromProductGinseng(orderData), {
        onSuccess: async (response) => {
            const orderId = response.data?.id;
            const orderData = response.data;

            if (orderData) {
                try {
                    await sendNewOrderNotificationToAdmin(
                        {
                            id: orderData.id,
                            orderNo: orderData.order_no,
                            customerEmail: orderData.User?.email || user?.email,
                            totalAmount: orderData.total_amount,
                        },
                        t
                    );
                } catch (error) {
                    console.error("Failed to send admin notification:", error);
                }
            }

            try {
                const paymentRes = await ordersApi.payOrder(orderId);
                queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });

                if (!paymentRes.success) {
                    toast({
                        title: t("cart.paymentFailed"),
                        description: paymentRes.message || t("cart.paymentFailedMessage"),
                        variant: "destructive",
                    });
                    setIsProcessing(false);
                    onOpenChange(false);
                    return;
                }

                if (paymentRes.success && !paymentRes.data?.vietqrLink) {
                    navigate(`/orders/success/${orderId}`);
                } else {
                    navigate(`/orders/${orderId}`);
                }

                toast({
                    title: t("products.buyNowSuccess"),
                    description: t("products.buyNowSuccessDesc"),
                });

                onOpenChange(false);
            } catch (error) {
                console.error("Payment error:", error);
                toast({
                    title: t("cart.paymentFailed"),
                    description: error?.response?.data?.message,
                    variant: "destructive",
                });
                setIsProcessing(false);
                onOpenChange(false);
            }
        },
        onError: (error: any) => {
            console.error("Create order error:", error);
            toast({
                title: t("products.buyNowError"),
                description: error.message || t("products.buyNowErrorDesc"),
                variant: "destructive",
            });
            setIsProcessing(false);
        },
        invalidateQueries: ["orders", "products", "my-plants", "wallet-balance"],
    });

    const handleBuyNow = () => {
        if (!selectedPaymentMethodId) {
            toast({
                title: t("cart.selectPaymentMethod"),
                description: t("cart.selectPaymentMethodDesc"),
                variant: "destructive",
            });
            return;
        }

        if (quantity < 1) {
            toast({
                title: t("products.invalidQuantity"),
                description: t("products.invalidQuantityDesc"),
                variant: "destructive",
            });
            return;
        }

        if (quantity > product.stock) {
            toast({
                title: t("products.exceedStock"),
                description: t("products.exceedStockDesc", { stock: product.stock }),
                variant: "destructive",
            });
            return;
        }

        if (!selectedAddress || !`${selectedAddress.address ?? ""}`.trim()) {
            toast({
                title: "Thiếu địa chỉ nhận hàng",
                description: "Vui lòng chọn hoặc thêm địa chỉ nhận hàng trước khi đặt hàng.",
                variant: "destructive",
            });
            return;
        }

        const orderData: any = {
            shipping_address: selectedAddress?.address || "",
            customer_name: selectedAddress?.name || "",
            customer_email: user?.email || "",
            customer_phone: selectedAddress?.phone || "",
            processed_ginseng_product_id: product.id,
            quantity: quantity,
            payment_method_id: parseInt(selectedPaymentMethodId),
        };

        if (selectedCareFeeId) orderData.care_fee_option_id = selectedCareFeeId;
        if (selectedInsuranceFeeId) orderData.insurance_fee_option_id = selectedInsuranceFeeId;

        setIsProcessing(true);

        if (selectedPaymentMethod?.code === "point") {
            requirePin(() => {
                createOrderMutation.mutate(orderData);
            });
        } else {
            createOrderMutation.mutate(orderData);
        }
    };

    const handleQuantityChange = (newQuantity: number) => {
        if (newQuantity >= 1 && newQuantity <= product.stock) {
            setQuantity(newQuantity);
        }
    };

    const incrementQuantity = () => {
        if (quantity < product.stock) {
            setQuantity(quantity + 1);
        }
    };

    const decrementQuantity = () => {
        if (quantity > 1) {
            setQuantity(quantity - 1);
        }
    };

    const { data: profileData } = useQuery({
        queryKey: ["user"],
        queryFn: () => authApi.getProfile(),
        enabled: !!isAuthenticated,
    });

    useEffect(() => {
        const profile = profileData?.data;
        let addresses: any[] = [];

        try {
            if (profile?.address && typeof profile.address === "string") {
                let raw = profile.address;
                try {
                    addresses = JSON.parse(raw);
                } catch {
                    if (raw.startsWith('"') && raw.endsWith('"')) {
                        raw = raw.slice(1, -1);
                        raw = raw.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
                        addresses = JSON.parse(raw);
                    }
                }
            } else if (Array.isArray(profile?.address)) {
                addresses = profile.address;
            }
        } catch (err) {
            addresses = [];
            console.error("Failed to parse addresses in BuyNowGinsengDialog:", err);
        }

        if (addresses.length > 0 && !hasSetDefaultAddress.current) {
            const defaultAddress =
                addresses.find((addr: any) => addr.is_default === true || addr.is_default === 1 || addr.is_default === "true") || addresses[0];

            if (defaultAddress) {
                setSelectedAddress(defaultAddress);
                hasSetDefaultAddress.current = true;
            }
        }
    }, [profileData]);

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-[700px] flex flex-col max-h-[80vh]">
                    <DialogHeader>
                        <DialogTitle>{t("products.buyNowTitle")}</DialogTitle>
                        <DialogDescription>{t("products.buyNowDesc")}</DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto space-y-4 py-4">
                        <div className="flex gap-4 p-4 bg-muted rounded-lg">
                            <div className="w-20 h-20 rounded-md overflow-hidden bg-background flex-shrink-0">
                                {product.images?.[0] ? (
                                    <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <Package className="h-8 w-8 text-muted-foreground" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-md group-hover:text-primary leading-snug line-clamp-2 min-h-[2lh]">
                                    {product.tag && (
                                        <span
                                            className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                                            style={{ backgroundColor: product?.color, borderRadius: "2px" }}
                                        >
                                            {productTag(product)}
                                        </span>
                                    )}
                                    {productName(product)}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    {t("products.stock")}: {product.stock}
                                </p>
                                <div className="flex items-baseline justify-between gap-3 mb-2">
                                    <div className="min-w-0 flex items-baseline gap-2">
                                        <div className="text-md font-bold text-primary">{formatPrice(product.price)}</div>
                                        {product.percent_discount > 0 && product.init_selling_price && (
                                            <div className="text-xs text-muted-foreground line-through truncate max-w-[5.5rem] overflow-hidden whitespace-nowrap">
                                                {formatPrice(product.init_selling_price)}
                                            </div>
                                        )}
                                    </div>
                                    {product.percent_discount > 0 && (
                                        <div className="flex-shrink-0">
                                            <div className="text-xs text-muted-foreground bg-green-100 font-semibold px-2 py-1 rounded-sm whitespace-nowrap">
                                                {formatDiscountPrice(product.percent_discount)}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <p className="text-lg font-bold text-primary mt-1">
                                    {t("products.total")}: {formatPrice(product.price * quantity)}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label>{t("products.quantity")}</Label>
                            <div className="flex items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={decrementQuantity}
                                    disabled={quantity <= 1 || isProcessing}
                                >
                                    <Minus className="h-4 w-4" />
                                </Button>
                                <QuantityField
                                    value={quantity}
                                    min={1}
                                    max={product.stock}
                                    onCommit={handleQuantityChange}
                                    disabled={isProcessing}
                                    className="w-20 text-center"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={incrementQuantity}
                                    disabled={quantity >= product.stock || isProcessing}
                                >
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        <AddressSelector
                            selectedAddress={selectedAddress}
                            onSelectAddress={(address) => {
                                setSelectedAddress(address);
                            }}
                        />

                        <div className="space-y-1 text-sm text-muted-foreground px-1">
                            <div className="flex justify-between">
                                <span>{baseVatLabel}</span>
                                <span>{formatPrice(vatBreakdown.productVat)}</span>
                            </div>
                            {(() => {
                                const careFee = selectedCareFeeId && product.fee_options?.care_fees?.find((f: any) => f.id === selectedCareFeeId);
                                return careFee ? (
                                    <>
                                        <div className="flex justify-between font-medium text-foreground">
                                            <span>{getSettingValue("fee_care_label", t("buyNow.careFee"))}:</span>
                                            <span>{formatPrice(careFee.price * quantity)}</span>
                                        </div>
                                        {vatBreakdown.careVat > 0 && (
                                            <div className="flex justify-between">
                                                <span>{getSettingValue("fee_care_vat_label", t("buyNow.careFeeVat"))} (10%):</span>
                                                <span>{formatPrice(vatBreakdown.careVat)}</span>
                                            </div>
                                        )}
                                    </>
                                ) : null;
                            })()}
                            {(() => {
                                const insuranceFee = selectedInsuranceFeeId && product.fee_options?.insurance_fees?.find((f: any) => f.id === selectedInsuranceFeeId);
                                return insuranceFee ? (
                                    <>
                                        <div className="flex justify-between font-medium text-foreground">
                                            <span>{getSettingValue("fee_protection_label", t("buyNow.protectionFee"))}:</span>
                                            <span>{formatPrice(insuranceFee.price * quantity)}</span>
                                        </div>
                                        {vatBreakdown.insuranceVat > 0 && (
                                            <div className="flex justify-between">
                                                <span>{getSettingValue("fee_protection_vat_label", t("buyNow.protectionFeeVat"))} (10%):</span>
                                                <span>{formatPrice(vatBreakdown.insuranceVat)}</span>
                                            </div>
                                        )}
                                    </>
                                ) : null;
                            })()}
                            <div className="flex justify-between items-center border-t mt-2 pt-2 text-base font-bold text-foreground">
                                <span>{t("buyNow.total")}</span>
                                <span className="text-primary">{formatPrice(totalAmount)}</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                {t("cart.paymentMethod")}
                            </Label>
                            <PaymentMethodsList totalAmount={totalAmount} hideCod allowPoints />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>
                            {t("common.cancel")}
                        </Button>
                        <Button onClick={handleBuyNow} disabled={!selectedPaymentMethodId || isProcessing}>
                            {isProcessing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t("common.loading")}
                                </>
                            ) : (
                                t("products.confirmBuyNow")
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <PinVerification
                isOpen={isVerificationOpen}
                onOpenChange={handleVerificationCancel}
                onSuccess={handleVerificationSuccess}
                title={t("security.verifyPayment")}
                description={t("security.verifyPaymentDesc")}
            />
        </>
    );
}
