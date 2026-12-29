import PaymentMethodsList from "@/components/payment/PaymentMethodsList";
import { AddressSelector } from "@/components/profile/AddressSelector";
import { PinVerification } from "@/components/security/PinVerification";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import PaymentContext from "@/contexts/PaymentContext";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { usePinVerification } from "@/hooks/usePinVerification";
import { authApi, ordersApi } from "@/lib/api";
import { sendNewOrderNotificationToAdmin } from "@/utils/adminNotifications";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { Copy, CreditCard, Loader2, Minus, Package, Plus, QrCode } from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function BuyNowGinsengDetailsDialog({ open, onOpenChange, product, quantity: initialQuantity = 1 }) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const pro = product?.product;
    const { selectedPaymentMethodId, selectedPaymentMethod } = useContext(PaymentContext);
    const { isVerificationOpen, requirePin, handleVerificationSuccess, handleVerificationCancel } = usePinVerification();
    const [isProcessing, setIsProcessing] = useState(false);
    const [quantity, setQuantity] = useState(initialQuantity);
    const [selectedAddress, setSelectedAddress] = useState<any>(null);
    const hasSetDefaultAddress = useRef(false);
    const [paymentResponse, setPaymentResponse] = useState<any>(null);
    const [showPayment, setShowPayment] = useState(false);

    const vatRate = 0.08;
    const productVat = Math.round((pro?.price || 0) * vatRate) * quantity;
    const totalAmount = (pro?.price || 0) * quantity + productVat;

    const createOrderMutation = useMutationHooks((orderData: any) => ordersApi.createOrderFromProductGinseng(orderData), {
        onSuccess: async (response) => {
            const orderId = response.data?.order_id;
            const orderData = response.data;

            if (orderData) {
                try {
                    await sendNewOrderNotificationToAdmin(
                        {
                            id: orderData,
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
                setPaymentResponse(paymentRes);

                if (!paymentRes.success) {
                    setIsProcessing(false);
                    onOpenChange(false);
                    return;
                }

                if (paymentRes.success && !paymentRes.data?.vietqrLink) {
                    const orderResponse = await ordersApi.getOrder(orderId);
                    const needsCellSelection = orderResponse.data?.OrderItems?.some((item: any) => item.Product && !item.Product?.cell_id);

                    if (needsCellSelection) {
                        navigate(`/orders/${orderId}/cells`);
                    } else {
                        navigate(`/orders/success/${orderId}`);
                    }

                    toast({
                        title: t("products.buyNowSuccess"),
                        description: t("products.buyNowSuccessDesc"),
                    });

                    onOpenChange(false);
                } else {
                    setShowPayment(true);
                    setIsProcessing(false);
                }
            } catch (error) {
                setIsProcessing(false);
                onOpenChange(false);
            }
        },
        onError: (error: any) => {
            setIsProcessing(false);
        },
        invalidateQueries: ["orders", "products", "my-plants"],
        showToast: true,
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

        const orderData: any = {
            shipping_address: selectedAddress?.address || "",
            customer_name: selectedAddress?.name || "",
            customer_email: user?.email || "",
            customer_phone: selectedAddress?.phone || "",
            branch_processed_product_id: product.id,
            quantity: quantity,
            payment_method_id: parseInt(selectedPaymentMethodId),
        };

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

    const handleDialogChange = (isOpen: boolean) => {
        if (!isOpen) {
            setShowPayment(false);
            setPaymentResponse(null);
            setIsProcessing(false);
        }
        onOpenChange(isOpen);
    };

    return (
        <>
            <Dialog open={open} onOpenChange={handleDialogChange}>
                <DialogContent className="sm:max-w-[700px] flex flex-col max-h-[80vh]">
                    {showPayment && paymentResponse?.data?.vietqrLink ? (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <QrCode className="h-5 w-5" />
                                    {t("cart.payment")}
                                </DialogTitle>
                                <DialogDescription>{paymentResponse.message || t("cart.scanQRToPay")}</DialogDescription>
                            </DialogHeader>

                            <div className="flex-1 overflow-y-auto space-y-4 py-4">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <div className="text-center">
                                        <div className="bg-white p-4 rounded-lg inline-block shadow-sm border">
                                            <img src={paymentResponse.data.vietqrLink} alt={t("cart.paymentQRCode")} className="w-64 h-72 mx-auto" />
                                        </div>
                                    </div>

                                    <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                                        <h4 className="font-semibold">{t("cart.transferInfo")}</h4>

                                        <div className="grid gap-3">
                                            <div className="flex justify-between items-center">
                                                <span className="text-sm font-medium">{t("cart.bank")}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm">{paymentResponse.data.bank_code}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(paymentResponse.data.bank_code);
                                                            toast({ title: t("cart.copiedBank") });
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-sm font-medium">{t("cart.accountNumber")}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-mono">{paymentResponse.data.bank_account}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(paymentResponse.data.bank_account);
                                                            toast({ title: t("cart.copiedAccount") });
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-sm font-medium">{t("cart.accountName")}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm">{paymentResponse.data.bank_account_name}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(paymentResponse.data.bank_account_name);
                                                            toast({ title: t("cart.copiedAccountName") });
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-sm font-medium">{t("cart.amount")}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-bold text-primary">{formatPrice(paymentResponse.data.amount)}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(paymentResponse.data.amount.toString());
                                                            toast({ title: t("cart.copiedAmount") });
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-sm font-medium">{t("cart.transferContent")}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-mono bg-primary/10 px-2 py-1 rounded">
                                                        {paymentResponse.data.description}
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(paymentResponse.data.description);
                                                            toast({ title: t("cart.copiedContent") });
                                                        }}
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                                    <h5 className="font-semibold text-yellow-800 mb-2">{t("cart.importantNotes")}</h5>
                                    <ul className="text-sm text-yellow-700 space-y-1">
                                        <li>{t("cart.note1")}</li>
                                        <li>{t("cart.note2")}</li>
                                        <li>{t("cart.note3")}</li>
                                        <li>{t("cart.note4")}</li>
                                    </ul>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => handleDialogChange(false)}>
                                    {t("common.close")}
                                </Button>
                            </DialogFooter>
                        </>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle>{t("products.buyNowTitle")}</DialogTitle>
                                <DialogDescription>{t("products.buyNowDesc")}</DialogDescription>
                            </DialogHeader>

                            <div className="flex-1 overflow-y-auto space-y-4 py-4">
                                <div className="flex gap-4 p-4 bg-muted rounded-lg">
                                    <div className="w-20 h-20 rounded-md overflow-hidden bg-background flex-shrink-0">
                                        {pro.images?.[0] ? (
                                            <img src={pro.images[0]} alt={pro.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Package className="h-8 w-8 text-muted-foreground" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-semibold line-clamp-2">{pro.name}</h4>
                                        <p className="text-sm text-muted-foreground">
                                            {t("products.stock")}: {pro.stock}
                                        </p>
                                        <p className="text-lg font-bold text-primary mt-1">{formatPrice(product.price * quantity)}</p>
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
                                        <Input
                                            type="number"
                                            min={1}
                                            max={product.stock}
                                            value={quantity}
                                            onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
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

                                <div className="flex justify-between text-sm text-muted-foreground px-1">
                                    <span>VAT (8%)</span>
                                    <span>{formatPrice(productVat)}</span>
                                </div>

                                <div className="space-y-3">
                                    <Label className="flex items-center gap-2">
                                        <CreditCard className="h-4 w-4" />
                                        {t("cart.paymentMethod")}
                                    </Label>
                                    <PaymentMethodsList totalAmount={totalAmount} />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button variant="outline" onClick={() => handleDialogChange(false)} disabled={isProcessing}>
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
                        </>
                    )}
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
