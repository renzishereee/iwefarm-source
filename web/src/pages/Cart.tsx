import CartBonusPromoNotice from "@/components/cart/CartBonusPromoNotice";
import OrderTreeBreakdown from "@/components/order/OrderTreeBreakdown";
import StepIndicator from "@/components/StepIndicator";
import { productName } from "@/lib/productName";
import { FeeOptionsSelector } from "@/components/cart/FeeOptionsSelector";
import { ProductSummaryItem } from "@/components/cart/ProductSummaryItem";
import PaymentMethodsList from "@/components/payment/PaymentMethodsList";
import { OrderTermsAcceptance } from "@/components/order/OrderTermsAcceptance";
import { QrPaymentPanel } from "@/components/payment/QrPaymentPanel";
import { AddressSelector } from "@/components/profile/AddressSelector";
import { PinVerification } from "@/components/security/PinVerification";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { QuantityField } from "@/components/ui/quantity-input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { VALIDATION_MESSAGES } from "@/constants/ValidateMessages";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { usePayment } from "@/hooks/usePayment";
import { usePinVerification } from "@/hooks/usePinVerification";
import { apiClient, ordersApi, productsApi } from "@/lib/api";
import { sendNewOrderNotificationToAdmin } from "@/utils/adminNotifications";
import { formatDiscountPrice, formatPrice } from "@/utils/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CreditCard, History, MapPin, Minus, Package, Plus, QrCode, ShoppingCart, Trash2, Truck, User } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

const getCartItemNormalLineTotal = (item) => {
    if (item.unit_price_with_fees !== undefined && item.unit_price_with_fees !== null) {
        return (Number(item.unit_price_with_fees) || 0) * item.quantity;
    }
    const selectedCareFee = item.care_fee_option_id ? item.care_fee_options?.find((f) => f.id === item.care_fee_option_id)?.price || 0 : 0;
    const selectedInsuranceFee = item.insurance_fee_option_id
        ? item.insurance_fee_options?.find((f) => f.id === item.insurance_fee_option_id)?.price || 0
        : 0;
    return ((item.product?.price || 0) + selectedCareFee + selectedInsuranceFee) * item.quantity;
};

const getCartItemLineTotal = (item, campaignDiscountAmount = Number(item.campaign_discount_amount || 0)) =>
    Math.max(0, getCartItemNormalLineTotal(item) - campaignDiscountAmount);

const getCampaignEligibleDiscountAmount = (item) => Number(item.campaign_eligible_discount_amount ?? item.campaign_discount_amount ?? 0);

const VAT_PLANT_PERCENT = 5;
const VAT_PROCESSED_PRODUCT_PERCENT = 8;
const VAT_CARE_PROTECTION_PERCENT = 10;

const getItemVatBreakdown = (
    item,
    campaignDiscountAmount = 0,
    vat = { plant: VAT_PLANT_PERCENT, processed: VAT_PROCESSED_PRODUCT_PERCENT, careProtection: VAT_CARE_PROTECTION_PERCENT }
) => {
    const careFee = item.care_fee_option_id ? item.care_fee_options?.find((f) => f.id === item.care_fee_option_id)?.price || 0 : 0;
    const insuranceFee = item.insurance_fee_option_id
        ? item.insurance_fee_options?.find((f) => f.id === item.insurance_fee_option_id)?.price || 0
        : 0;
    const basePrice = item.product?.price || 0;
    const qty = item.quantity || 1;
    const isProcessedGinseng = item.item_type === "processed_ginseng_product";
    const baseVatPercent = isProcessedGinseng ? vat.processed : vat.plant;
    const taxableBaseTotal = Math.max(0, basePrice * qty - Number(campaignDiscountAmount || 0));
    const plantVat = Math.round(taxableBaseTotal * (baseVatPercent / 100));
    const careVat = Math.round(careFee * (vat.careProtection / 100)) * qty;
    const insuranceVat = Math.round(insuranceFee * (vat.careProtection / 100)) * qty;
    return { plantVat, careVat, insuranceVat, totalVat: plantVat + careVat + insuranceVat };
};

const Cart = () => {
    const { t } = useTranslation();
    const { items, updateQuantity, removeFromCart, clearCart, getTotalPrice, updateItemFees } = useCart();
    const { isVerificationOpen, requirePin, handleVerificationSuccess, handleVerificationCancel } = usePinVerification();
    const { selectedPaymentMethodId, selectedPaymentMethod } = usePayment();
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const { user, isAuthenticated } = useAuth();
    const { getSettingValue } = useSettings();
    const vatPlantPercent = Number(getSettingValue("vat_plant_percent", "5")) || VAT_PLANT_PERCENT;
    const vatProcessedPercent = Number(getSettingValue("vat_service_percent", "8")) || VAT_PROCESSED_PRODUCT_PERCENT;
    const vatCareProtectionPercent = Number(getSettingValue("vat_care_protection_percent", "10")) || VAT_CARE_PROTECTION_PERCENT;
    const vatPercents = useMemo(
        () => ({ plant: vatPlantPercent, processed: vatProcessedPercent, careProtection: vatCareProtectionPercent }),
        [vatPlantPercent, vatProcessedPercent, vatCareProtectionPercent]
    );

    const { toast } = useToast();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const queryClient = useQueryClient();
    const [shippingAddress, setShippingAddress] = useState(user?.address || "");
    const [note, setNote] = useState("");
    const [shippingMethod, setShippingMethod] = useState("1");
    const [showCheckout, setShowCheckout] = useState(false);
    const [selectedAddress, setSelectedAddress] = useState<any>(null);
    const [showPayment, setShowPayment] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [pendingOrderId, setPendingOrderId] = useState<number | null>(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [paymentResponse, setPaymentResponse] = useState(null);

    const debouncedNote = useDebounce(note, 400);
    const [selectedItems, setSelectedItems] = useState(new Set());

    const pendingBuyNowProductId = useRef<number | null>(null);
    const hasProcessedCheckout = useRef(false);
    const hasSetDefaultAddress = useRef(false);

    useEffect(() => {
        const checkoutParam = searchParams.get("checkout");
        const buyNowProductId = searchParams.get("productId");

        if (checkoutParam === "true" && buyNowProductId && !hasProcessedCheckout.current) {
            pendingBuyNowProductId.current = parseInt(buyNowProductId);
            searchParams.delete("checkout");
            searchParams.delete("productId");
            setSearchParams(searchParams);
            hasProcessedCheckout.current = true;
        }
    }, [searchParams, setSearchParams]);

    useEffect(() => {
        if (pendingBuyNowProductId.current !== null && items.length > 0) {
            const cartItem = items.find((item) => item.product.id === pendingBuyNowProductId.current);
            if (cartItem) {
                setSelectedItems(new Set([cartItem.id]));
                setShowCheckout(true);
                setCurrentStep(2);
                pendingBuyNowProductId.current = null;
                hasProcessedCheckout.current = false;
            }
        }
    }, [items]);

    useEffect(() => {
        if (orderDetails && pendingOrderId !== null && pendingOrderId !== undefined && !showPayment) {
            if (orderDetails.payment_method?.code === "point" && orderDetails.status === "completed") {
                navigate(`/orders/success/${orderDetails.id}`);
                return;
            }
            setShowPayment(true);
        }
    }, [orderDetails, pendingOrderId, showPayment, navigate]);

    useEffect(() => {
        if (paymentResponse && orderDetails) {
            if (!paymentResponse.data?.vietqrLink && paymentResponse.success) {
                navigate(`/orders/success/${orderDetails.id}`);
                return;
            }
        }
    }, [paymentResponse, orderDetails, navigate]);

    useEffect(() => {
        if (user && !hasSetDefaultAddress.current) {
            let addresses: any[] = [];
            try {
                if (Array.isArray(user.address)) {
                    addresses = user.address;
                } else if (user.address && typeof user.address === "string") {
                    let raw = user.address;
                    try {
                        addresses = JSON.parse(raw);
                    } catch {
                        if (raw.startsWith('"') && raw.endsWith('"')) {
                            raw = raw.slice(1, -1);
                            raw = raw.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
                            addresses = JSON.parse(raw);
                        }
                    }
                }
            } catch (error) {
                console.error("Failed to parse addresses:", error);
                addresses = [];
            }

            const defaultAddress = addresses.find((addr) => addr.is_default) || addresses[0];

            if (defaultAddress) {
                setSelectedAddress(defaultAddress);

                let fullAddress = "";
                if (defaultAddress.detail_address && defaultAddress.ward_name && defaultAddress.province_name) {
                    fullAddress = `${defaultAddress.detail_address}, ${defaultAddress.ward_name}, ${defaultAddress.province_name}`;
                } else if (defaultAddress.address) {
                    fullAddress = defaultAddress.address;
                } else {
                    fullAddress = "";
                }

                setShippingAddress(fullAddress);
                hasSetDefaultAddress.current = true;
            }
        }
    }, [user]);

    useEffect(() => {
        if (items.length > 0) {
            setSelectedItems((prev) => {
                const newSet = new Set(prev);
                let changed = false;

                prev.forEach((itemId) => {
                    const item = items.find((i) => i.id === itemId);
                    if (item?.product?.stock === 0) {
                        newSet.delete(itemId);
                        changed = true;
                    }
                });

                return changed ? newSet : prev;
            });
        }
    }, [items]);

    const { data: shippingFeesData } = useQuery({
        queryKey: ["shipping-fees"],
        queryFn: apiClient.getShippingFees,
    });

    const shippingFee = shippingFeesData?.data?.find((fee) => fee.id === parseInt(shippingMethod))?.price
        ? parseFloat(shippingFeesData.data.find((fee) => fee.id === parseInt(shippingMethod)).price)
        : shippingFeesData?.data?.[0]
        ? parseFloat(shippingFeesData.data[0].price)
        : 0;

    const selectedCartItems = useMemo(() => items.filter((item) => selectedItems.has(item.id)), [items, selectedItems]);

    const selectedCampaignDiscounts = useMemo(() => {
        const discounts = new Map<number, number>();
        for (const item of selectedCartItems) {
            if (item.product?.stock === 0) continue;
            const discount = getCampaignEligibleDiscountAmount(item);
            if (discount > 0) {
                discounts.set(item.id, discount);
                break;
            }
        }
        return discounts;
    }, [selectedCartItems]);

    const totals = useMemo(() => {
        let itemsTotal = 0;
        let totalVat = 0;
        let totalPlantVat = 0;
        let totalCareVat = 0;
        let totalInsuranceVat = 0;
        let totalCareFees = 0;
        let totalInsuranceFees = 0;
        selectedCartItems.forEach((item) => {
            if (item.product?.stock === 0) return;
            const campaignDiscount = selectedCampaignDiscounts.get(item.id) || 0;
            itemsTotal += getCartItemLineTotal(item, campaignDiscount);
            const breakdown = getItemVatBreakdown(item, campaignDiscount, vatPercents);
            totalVat += breakdown.totalVat;
            totalPlantVat += breakdown.plantVat;
            totalCareVat += breakdown.careVat;
            totalInsuranceVat += breakdown.insuranceVat;
            const careFeePrice = item.care_fee_option_id
                ? item.care_fee_options?.find((f) => f.id === item.care_fee_option_id)?.price || 0
                : 0;
            const insuranceFeePrice = item.insurance_fee_option_id
                ? item.insurance_fee_options?.find((f) => f.id === item.insurance_fee_option_id)?.price || 0
                : 0;
            totalCareFees += careFeePrice * item.quantity;
            totalInsuranceFees += insuranceFeePrice * item.quantity;
        });
        const finalTotal = selectedItems.size > 0 ? itemsTotal + totalVat + shippingFee : 0;

        return {
            itemsTotal,
            vatAmount: totalVat,
            plantVat: totalPlantVat,
            careVat: totalCareVat,
            insuranceVat: totalInsuranceVat,
            totalCareFees,
            totalInsuranceFees,
            shippingFee: selectedItems.size > 0 ? shippingFee : 0,
            finalTotal,
        };
    }, [selectedCartItems, selectedCampaignDiscounts, selectedItems.size, shippingFee, vatPercents]);

    const selectedCartItemIds = useMemo(() => selectedCartItems.map((item) => item.id), [selectedCartItems]);

    const isOrderValid = useMemo(() => {
        const hasValidAddress =
            selectedAddress &&
            ((selectedAddress.detail_address && selectedAddress.detail_address.trim()) ||
                (selectedAddress.address && selectedAddress.address.trim()));

        return isAuthenticated && user && selectedItems.size > 0 && hasValidAddress && selectedPaymentMethodId;
    }, [isAuthenticated, user, selectedItems.size, selectedAddress, selectedPaymentMethodId]);

    const validateOrder = useCallback(() => {
        if (!isAuthenticated || !user) {
            toast({ ...VALIDATION_MESSAGES.LOGIN_REQUIRED, variant: "destructive" });
            navigate("/login");
            return false;
        }

        if (!user.id) {
            toast({ ...VALIDATION_MESSAGES.LOGIN_REQUIRED, variant: "destructive" });
            navigate("/login");
            return false;
        }

        if (items.length === 0) {
            toast({ ...VALIDATION_MESSAGES.EMPTY_CART, variant: "destructive" });
            return false;
        }

        if (selectedItems.size === 0) {
            toast({ ...VALIDATION_MESSAGES.NO_ITEMS_SELECTED, variant: "destructive" });
            return false;
        }

        if (!acceptTerms) {
            toast({
                title: t("cart.acceptTermsTitle"),
                description: t("cart.acceptTermsDesc"),
                variant: "destructive",
            });
            return;
        }
        const hasValidAddress =
            selectedAddress &&
            ((selectedAddress.detail_address && selectedAddress.detail_address.trim()) ||
                (selectedAddress.address && selectedAddress.address.trim()));

        if (!hasValidAddress) {
            toast({
                title: "Thiếu địa chỉ giao hàng",
                description: "Vui lòng chọn hoặc thêm địa chỉ giao hàng",
                variant: "destructive",
            });
            return false;
        }

        return true;
    }, [isAuthenticated, user, items.length, selectedItems.size, selectedAddress, acceptTerms, toast, navigate]);

    const handleDialogChange = (isOpen: boolean) => {
        if (!isOpen) {
            setShowPayment(false);
            setPaymentResponse(null);
            setAcceptTerms(false);
        }
    };

    const handleSelectItem = useCallback(
        (itemId: number) => {
            setSelectedItems((prev) => {
                const newSet = new Set(prev);
                if (newSet.has(itemId)) {
                    newSet.delete(itemId);
                } else {
                    const item = items.find((i) => i.id === itemId);
                    if (item?.product?.stock !== 0) {
                        newSet.add(itemId);
                    }
                }
                return newSet;
            });
        },
        [items]
    );

    const handleSelectAll = useCallback(() => {
        const availableItems = items.filter((item) => item?.product?.stock !== 0);
        if (selectedItems.size === availableItems.length) {
            setSelectedItems(new Set());
        } else {
            setSelectedItems(new Set(availableItems.map((item) => item?.id)));
        }
    }, [selectedItems.size, items]);

    const handleCheckout = () => {
        if (!isAuthenticated || !user) {
            toast({
                title: t("product.loginTitle"),
                description: t("product.loginDesc"),
                variant: "destructive",
            });
            navigate("/login");
            return;
        }

        if (selectedItems.size === 0) {
            toast({
                title: t("cart.selectItemsTitle"),
                description: t("cart.selectItemsDesc"),
                variant: "destructive",
            });
            return;
        }

        setShowCheckout(true);
        setCurrentStep(2);
    };

    const createOrderMutation = useMutationHooks((orderData) => ordersApi.createOrderFromCart(orderData), {
        onSuccess: async (response) => {
            const orderId = response.data?.order?.id;
            const orderData = response.data?.order;
            setSelectedItems(new Set());
            setPendingOrderId(orderId);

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
                setPaymentResponse(paymentRes);
                queryClient.invalidateQueries({ queryKey: ["wallet-balance"] });

                if (!paymentRes.success) {
                    toast({
                        title: t("cart.paymentFailed"),
                        description: paymentRes?.data?.message || t("cart.paymentFailedMessage"),
                        variant: "destructive",
                    });
                    setShowPayment(false);
                    setShowCheckout(true);
                    return;
                }

                if (paymentRes.success && !paymentRes.data?.vietqrLink) {
                    const orderResponse = await ordersApi.getOrder(orderId);
                    setOrderDetails(orderResponse.data);
                    setShowCheckout(false);
                    setShowPayment(false);

                    setCurrentStep(5);
                    navigate(`/orders/success/${orderId}`);
                    return;
                }

                const orderResponse = await ordersApi.getOrder(orderId);
                setOrderDetails(orderResponse.data);
                setShowCheckout(false);
                setCurrentStep(3);
            } catch (error) {
                console.error("Payment error:", error);
                toast({
                    title: t("cart.paymentFailed"),
                    description: error?.response?.data?.message,
                    variant: "destructive",
                });
                setShowPayment(false);
                setShowCheckout(true);
            }
        },
        invalidateQueries: ["cart", "orders", "summary", "products", "my-plants", "wallet-balance", "campaigns", "free-tree-eligibility"],
        showToast: true,
    });

    const handleBackToCart = useCallback(() => {
        setShowCheckout(false);
        setShowPayment(false);
        setCurrentStep(1);
        setPendingOrderId(null);
        setOrderDetails(null);
        setPaymentResponse(null);
        setSelectedItems(new Set());
        pendingBuyNowProductId.current = null;
        hasProcessedCheckout.current = false;
    }, []);

    const handleCreateOrder = useCallback(() => {
        if (!validateOrder()) return;

        const orderData = {
            cart_item_ids: selectedCartItemIds,
            shipping_address: selectedAddress?.address || "",
            shipping_fee: parseInt(shippingMethod),
            customer_name: selectedAddress?.name || "",
            customer_email: user?.email || "",
            customer_phone: selectedAddress?.phone || "",
            note: debouncedNote.trim() || undefined,
            payment_method_id: parseInt(selectedPaymentMethodId || "1"),
            terms_accepted: acceptTerms,
        };

        if (selectedPaymentMethod?.code === "point") {
            requirePin(() => {
                createOrderMutation.mutate(orderData);
            });
        } else {
            createOrderMutation.mutate(orderData);
        }
    }, [
        validateOrder,
        selectedCartItemIds,
        selectedAddress,
        user?.email,
        debouncedNote,
        selectedPaymentMethodId,
        selectedPaymentMethod,
        shippingMethod,
        acceptTerms,
        createOrderMutation,
        requirePin,
    ]);

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <StepIndicator currentStep={currentStep} />
                </motion.div>

                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <ShoppingCart className="h-8 w-8" />
                        {showPayment ? t("cart.payment") : showCheckout ? t("cart.checkout") : t("cart.title")}
                    </h1>
                    <Button variant="outline" onClick={() => navigate("/orders")}>
                        <History className="h-4 w-4 mr-2" />
                        {t("cart.orderHistory")}
                    </Button>
                </div>

                {showPayment ? (
                    currentStep === 5 ? (
                        <div className="text-center py-16">
                            <div className="bg-green-50 border border-green-200 p-6 rounded-lg inline-block">
                                <h4 className="font-semibold text-green-800 mb-2">{t("cart.paymentSuccess")}</h4>
                                <p className="text-green-700">{t("cart.paymentSuccessMessage", { orderId: orderDetails?.id })}</p>
                                <Button onClick={() => navigate(`/orders/success/${orderDetails?.id}`)} className="mt-4">
                                    {t("cart.viewOrderDetails")}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 justify-center pb-8">
                                <QrCode className="h-5 w-5" />
                                <b>{t("cart.paymentOrder", { orderId: orderDetails.order_no })}</b>
                            </div>
                            <div className="space-y-6">
                                {paymentResponse?.data?.vietqrLink && <QrPaymentPanel data={paymentResponse.data} />}

                                {paymentResponse?.success && !paymentResponse?.data?.vietqrLink && (
                                    <div className="text-center py-8">
                                        <div className="bg-green-50 border border-green-200 p-6 rounded-lg">
                                            <h4 className="font-semibold text-green-800 mb-2">Thanh toán thành công!</h4>
                                            <p className="text-green-700">Đơn hàng #{orderDetails?.id} đã được thanh toán bằng điểm.</p>

                                            <Button onClick={() => navigate(`/orders/success/${orderDetails?.id}`)} className="mt-4">
                                                Xem chi tiết đơn hàng
                                            </Button>
                                        </div>
                                    </div>
                                )}

                            </div>
                        </>
                    )
                ) : items.length == 0 ? (
                    <Card className="text-center py-16">
                        <CardContent>
                            <ShoppingCart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-xl font-semibold mb-2">{t("cart.emptyCart")}</h3>
                            <p className="text-muted-foreground mb-4">{t("cart.emptyCartMessage")}</p>
                            <Button onClick={() => navigate("/products")}>{t("cart.exploreProducts")}</Button>
                        </CardContent>
                    </Card>
                ) : showCheckout ? (
                    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="mx-auto">
                        <div className="grid lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Package className="h-5 w-5" />
                                            {t("cart.selectedProducts", { count: selectedItems.size })}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        {selectedCartItems.map((item) => (
                                            <>
                                                <div className="border-t pt-8">
                                                    <ProductSummaryItem key={item.id} item={item} />
                                                    {(item.care_fee_options?.length > 0 || item.insurance_fee_options?.length > 0) && (
                                                        <FeeOptionsSelector
                                                            careFees={item.care_fee_options}
                                                            insuranceFees={item.insurance_fee_options}
                                                            selectedCareFeeId={item.care_fee_option_id}
                                                            selectedInsuranceFeeId={item.insurance_fee_option_id}
                                                            onCareFeeChange={(feeId) => updateItemFees(item.id, feeId, item.insurance_fee_option_id)}
                                                            onInsuranceFeeChange={(feeId) => updateItemFees(item.id, item.care_fee_option_id, feeId)}
                                                            compact={false}
                                                            disabled={true}
                                                        />
                                                    )}
                                                </div>
                                            </>
                                        ))}
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <MapPin className="h-5 w-5" />
                                            {t("cart.shippingAddress")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <AddressSelector
                                                selectedAddress={selectedAddress}
                                                onSelectAddress={(address) => {
                                                    setSelectedAddress(address);

                                                    let fullAddress = "";
                                                    if (address.detail_address && address.ward_name && address.province_name) {
                                                        fullAddress = `${address.detail_address}, ${address.ward_name}, ${address.province_name}`;
                                                    } else if (address.address) {
                                                        fullAddress = address.address;
                                                    }

                                                    setShippingAddress(fullAddress);
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium">{t("cart.note")}</label>
                                            <Textarea
                                                placeholder={t("cart.notePlaceholder")}
                                                value={note}
                                                onChange={(e) => setNote(e.target.value)}
                                                rows={2}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Truck className="h-5 w-5" />
                                            {t("cart.shippingMethod")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <RadioGroup value={shippingMethod} onValueChange={setShippingMethod} className="space-y-3">
                                            <div className="grid grid-cols-1 gap-4">
                                                {shippingFeesData?.data?.map((method) => (
                                                    <div
                                                        key={method.id}
                                                        className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                                                    >
                                                        <RadioGroupItem value={method.id.toString()} id={`shipping-${method.id}`} />
                                                        <div className="flex items-center justify-between w-full">
                                                            <div className="flex items-center space-x-3 flex-1">
                                                                <Truck className="h-5 w-5" />
                                                                <div>
                                                                    <Label htmlFor={`shipping-${method.id}`} className="font-medium cursor-pointer">
                                                                        {method.name}
                                                                    </Label>
                                                                    <p className="text-xs text-muted-foreground">{method.duration}</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="font-semibold text-green-600">
                                                                    {formatPrice(parseFloat(method.price))}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </RadioGroup>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <CreditCard className="h-5 w-5" />
                                            {t("cart.paymentMethod")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <PaymentMethodsList
                                            totalAmount={totals.finalTotal}
                                            hideCod
                                            allowPoints={
                                                selectedCartItems.length > 0 &&
                                                selectedCartItems.every((item) => item.item_type === "processed_ginseng_product")
                                            }
                                        />
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="space-y-6">
                                <Card className="sticky top-20">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <CreditCard className="h-5 w-5" />
                                            {t("cart.orderSummary")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <CartBonusPromoNotice
                                            orderTotal={totals.finalTotal}
                                            treeQty={selectedCartItems.reduce((sum, it: any) => sum + (Number(it.quantity) || 0), 0)}
                                        />
                                        <OrderTreeBreakdown
                                            total={totals.finalTotal}
                                            lines={Object.values(
                                                selectedCartItems.reduce((acc: any, it: any) => {
                                                    const age = it?.product?.age ?? it?.Product?.age ?? null;
                                                    const key = String(age ?? "na");
                                                    acc[key] = acc[key] || { age, qty: 0, unit_paid: Number(it?.product?.price ?? it?.Product?.price) || 0 };
                                                    acc[key].qty += Number(it.quantity) || 0;
                                                    return acc;
                                                }, {}),
                                            )}
                                        />
                                        <div className="flex justify-between text-sm">
                                            <span>{t("cart.subtotal", { count: selectedItems.size })}</span>
                                            <span>{formatPrice(totals.itemsTotal)}</span>
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-sm text-muted-foreground">
                                                <span>VAT sản phẩm</span>
                                                <span>{formatPrice(totals.plantVat)}</span>
                                            </div>
                                            {totals.totalCareFees > 0 && (
                                                <div className="flex justify-between text-sm font-medium text-foreground">
                                                    <span>{getSettingValue("fee_care_label", "Phí chăm sóc")}:</span>
                                                    <span>{formatPrice(totals.totalCareFees)}</span>
                                                </div>
                                            )}
                                            {totals.careVat > 0 && (
                                                <div className="flex justify-between text-sm text-muted-foreground">
                                                    <span>{getSettingValue("fee_care_vat_label", "VAT chăm sóc")} (10%):</span>
                                                    <span>{formatPrice(totals.careVat)}</span>
                                                </div>
                                            )}
                                            {totals.totalInsuranceFees > 0 && (
                                                <div className="flex justify-between text-sm font-medium text-foreground">
                                                    <span>{getSettingValue("fee_protection_label", "Phí bảo vệ cây")}:</span>
                                                    <span>{formatPrice(totals.totalInsuranceFees)}</span>
                                                </div>
                                            )}
                                            {totals.insuranceVat > 0 && (
                                                <div className="flex justify-between text-sm text-muted-foreground">
                                                    <span>{getSettingValue("fee_protection_vat_label", "VAT bảo vệ")} (10%):</span>
                                                    <span>{formatPrice(totals.insuranceVat)}</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="flex items-center gap-2">
                                                <Truck className="h-4 w-4" />
                                                {t("cart.shippingFee")}
                                            </span>
                                            <span>{formatPrice(shippingFee)}</span>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between text-lg font-semibold">
                                            <span>{t("cart.total")}</span>
                                            <span className="text-green-600">{formatPrice(totals.finalTotal)}</span>
                                        </div>
                                        <OrderTermsAcceptance checked={acceptTerms} onCheckedChange={setAcceptTerms} disabled={isProcessing} />
                                        <div className="space-y-3">
                                            <Button variant="outline" onClick={handleBackToCart} className="w-full">
                                                {t("cart.backToCart")}
                                            </Button>

                                            <Button
                                                className="w-full bg-gradient-primary hover:shadow-nature-lg"
                                                onClick={handleCreateOrder}
                                                disabled={createOrderMutation.isPending || !isOrderValid || !acceptTerms}
                                            >
                                                {createOrderMutation.isPending ? (
                                                    <>
                                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                        {t("cart.processing")}
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShoppingCart className="h-4 w-4 mr-2" />
                                                        {t("cart.placeOrder")}
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <div className="grid lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-4">
                            <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle>{t("cart.productsInCart", { count: items.length })}</CardTitle>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox
                                                    id="select-all"
                                                    checked={(() => {
                                                        const availableItems = items.filter((item) => item?.product?.stock !== 0);
                                                        return selectedItems.size === availableItems.length && availableItems.length > 0;
                                                    })()}
                                                    onCheckedChange={handleSelectAll}
                                                />
                                                <label htmlFor="select-all" className="text-sm font-medium">
                                                    {t("cart.selectAll")}
                                                </label>
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        {items?.map((item) => (
                                            <motion.div
                                                key={item.id}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                className={`border rounded-lg p-3 md:p-4 space-y-3 md:space-y-4 ${
                                                    item?.product?.stock === 0 ? "opacity-50" : ""
                                                }`}
                                            >
                                                <div className="block md:hidden space-y-3">
                                                    <div className="flex items-start gap-3">
                                                        <Checkbox
                                                            checked={selectedItems.has(item.id)}
                                                            onCheckedChange={() => handleSelectItem(item.id)}
                                                            className="mt-1"
                                                            disabled={item?.product?.stock === 0}
                                                        />
                                                        <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                                                            {item?.product?.images?.length > 0 ? (
                                                                <Link
                                                                    to={
                                                                        item.item_type === "processed_ginseng_product"
                                                                            ? `/ginseng/${item.product.slug}`
                                                                            : `/products/${item.product.slug}`
                                                                    }
                                                                >
                                                                    <img
                                                                        src={item.product.images[0]}
                                                                        alt={item.product.name}
                                                                        className="w-full h-full object-contain rounded-lg border"
                                                                    />
                                                                </Link>
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center">
                                                                    <Package className="h-6 w-6 text-gray-400" />
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <h4 className="font-medium text-sm leading-tight line-clamp-2">
                                                                {item?.product?.tag && (
                                                                    <span
                                                                        className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                                                                        style={{ backgroundColor: item?.product?.color, borderRadius: "2px" }}
                                                                    >
                                                                        {item?.product?.tag}
                                                                    </span>
                                                                )}
                                                                {productName(item?.product)}
                                                            </h4>
                                                            <div className="flex items-baseline justify-between gap-3 mb-2">
                                                                <div className="min-w-0 flex items-baseline gap-2">
                                                                    <div className="text-md font-bold text-primary">
                                                                        {formatPrice(item.product.price)}
                                                                    </div>
                                                                    {item.product.percent_discount > 0 && item.product.init_selling_price && (
                                                                        <div className="text-xs text-muted-foreground line-through truncate max-w-[5.5rem] overflow-hidden whitespace-nowrap">
                                                                            {formatPrice(item.product.init_selling_price)}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                {item.product.percent_discount > 0 && (
                                                                    <div className="flex-shrink-0">
                                                                        <div className="text-xs text-muted-foreground bg-green-100 font-semibold px-2 py-1 rounded-sm whitespace-nowrap">
                                                                            {formatDiscountPrice(item.product.percent_discount)}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {item?.product?.age && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {t("home.animatedProductCard.age", { age: item.product.age })}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => removeFromCart(item.id)}
                                                            className="text-red-500 hover:text-red-700 p-1 h-8 w-8"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>

                                                    <div className="flex items-center justify-between">
                                                        {item?.product?.stock === 0 ? (
                                                            <div className="px-3 py-1 bg-red-100 text-red-600 text-xs font-medium rounded-full">
                                                                Đã hết hàng
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => updateQuantity(item.id, item?.quantity - 1)}
                                                                    disabled={item?.quantity <= 1}
                                                                    className="h-8 w-8 p-0"
                                                                >
                                                                    <Minus className="h-3 w-3" />
                                                                </Button>
                                                                <QuantityField
                                                                    value={item?.quantity}
                                                                    max={item?.product?.stock > 0 ? item.product.stock : undefined}
                                                                    onCommit={(q) => updateQuantity(item.id, q)}
                                                                    className="w-12 h-8 text-sm"
                                                                />
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => updateQuantity(item.id, item?.quantity + 1)}
                                                                    className="h-8 w-8 p-0"
                                                                >
                                                                    <Plus className="h-3 w-3" />
                                                                </Button>
                                                            </div>
                                                        )}

                                                        {item?.product?.stock !== 0 && (
                                                            <div className="text-right">
                                                                <p className="font-semibold text-sm">
                                                                    {formatPrice(getCartItemLineTotal(item, selectedCampaignDiscounts.get(item.id) || 0))}
                                                                </p>
                                                                {Number(selectedCampaignDiscounts.get(item.id) || 0) > 0 && (
                                                                    <p className="text-xs font-medium text-emerald-700">
                                                                        Ưu đãi: -{formatPrice(Number(selectedCampaignDiscounts.get(item.id) || 0))}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="hidden md:flex items-center gap-4">
                                                    <Checkbox
                                                        checked={selectedItems.has(item.id)}
                                                        onCheckedChange={() => handleSelectItem(item.id)}
                                                        disabled={item?.product?.stock === 0}
                                                    />
                                                    <div className="w-20 h-20 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                                                        {item?.product?.images?.length > 0 ? (
                                                            <Link
                                                                to={
                                                                    item.item_type === "processed_ginseng_product"
                                                                        ? `/ginseng/${item.product.slug}`
                                                                        : `/products/${item.product.slug}`
                                                                }
                                                            >
                                                                <img
                                                                    src={item.product.images[0]}
                                                                    alt={item.product.name}
                                                                    className="w-full h-full object-contain rounded-lg border"
                                                                />
                                                            </Link>
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center">
                                                                <Package className="h-8 w-8 text-gray-400" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <h4 className="font-medium  line-clamp-2">
                                                            {item?.product?.tag && (
                                                                <span
                                                                    className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                                                                    style={{ backgroundColor: item?.product?.color, borderRadius: "2px" }}
                                                                >
                                                                    {item?.product?.tag}
                                                                </span>
                                                            )}
                                                            {productName(item?.product)}
                                                        </h4>
                                                        <div className="flex items-baseline justify-between gap-3 mb-2">
                                                            <div className="min-w-0 flex items-baseline gap-2">
                                                                <div className="text-md font-bold text-primary">
                                                                    {formatPrice(item.product.price)}
                                                                </div>
                                                                {item.product.percent_discount > 0 && item.product.init_selling_price && (
                                                                    <div className="text-xs text-muted-foreground line-through truncate max-w-[5.5rem] overflow-hidden whitespace-nowrap">
                                                                        {formatPrice(item.product.init_selling_price)}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {item.product.percent_discount > 0 && (
                                                                <div className="flex-shrink-0">
                                                                    <div className="text-xs text-muted-foreground bg-green-100 font-semibold px-2 py-1 rounded-sm whitespace-nowrap">
                                                                        {formatDiscountPrice(item.product.percent_discount)}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        {item?.product?.age && (
                                                            <p className="text-xs text-muted-foreground">
                                                                {t("home.animatedProductCard.age", { age: item.product.age })}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {item?.product?.stock === 0 ? (
                                                        <div className="px-4 py-2 bg-red-100 text-red-600 text-sm font-medium rounded-full">
                                                            Đã hết hàng
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => updateQuantity(item.id, item?.quantity - 1)}
                                                                disabled={item?.quantity <= 1}
                                                            >
                                                                <Minus className="h-4 w-4" />
                                                            </Button>
                                                            <QuantityField
                                                            value={item?.quantity}
                                                            max={item?.product?.stock > 0 ? item.product.stock : undefined}
                                                            onCommit={(q) => updateQuantity(item.id, q)}
                                                            className="w-14 h-9"
                                                        />
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => updateQuantity(item.id, item?.quantity + 1)}
                                                            >
                                                                <Plus className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    )}

                                                    <div className="text-right">
                                                        {item?.product?.stock !== 0 && (
                                                            <>
                                                                <p className="font-semibold">
                                                                    {formatPrice(getCartItemLineTotal(item, selectedCampaignDiscounts.get(item.id) || 0))}
                                                                </p>
                                                                {Number(selectedCampaignDiscounts.get(item.id) || 0) > 0 && (
                                                                    <p className="text-xs font-medium text-emerald-700">
                                                                        Ưu đãi: -{formatPrice(Number(selectedCampaignDiscounts.get(item.id) || 0))}
                                                                    </p>
                                                                )}
                                                            </>
                                                        )}
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => removeFromCart(item.id)}
                                                            className="text-red-500 hover:text-red-700 mt-1"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>

                                                {(item.care_fee_options?.length > 0 || item.insurance_fee_options?.length > 0) && (
                                                    <div className="border-t pt-3">
                                                        <FeeOptionsSelector
                                                            careFees={item.care_fee_options}
                                                            insuranceFees={item.insurance_fee_options}
                                                            selectedCareFeeId={item.care_fee_option_id}
                                                            selectedInsuranceFeeId={item.insurance_fee_option_id}
                                                            onCareFeeChange={(feeId) => updateItemFees(item.id, feeId, item.insurance_fee_option_id)}
                                                            onInsuranceFeeChange={(feeId) => updateItemFees(item.id, item.care_fee_option_id, feeId)}
                                                            compact={false}
                                                        />
                                                    </div>
                                                )}
                                            </motion.div>
                                        ))}
                                    </CardContent>
                                </Card>
                            </motion.div>
                        </div>

                        <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                            <div className="space-y-6 sticky top-20">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <CreditCard className="h-5 w-5" />
                                            {t("cart.orderSummary")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <CartBonusPromoNotice
                                            orderTotal={totals.finalTotal}
                                            treeQty={selectedCartItems.reduce((sum, it: any) => sum + (Number(it.quantity) || 0), 0)}
                                        />
                                        <OrderTreeBreakdown
                                            total={totals.finalTotal}
                                            lines={Object.values(
                                                selectedCartItems.reduce((acc: any, it: any) => {
                                                    const age = it?.product?.age ?? it?.Product?.age ?? null;
                                                    const key = String(age ?? "na");
                                                    acc[key] = acc[key] || { age, qty: 0, unit_paid: Number(it?.product?.price ?? it?.Product?.price) || 0 };
                                                    acc[key].qty += Number(it.quantity) || 0;
                                                    return acc;
                                                }, {}),
                                            )}
                                        />
                                        <div className="flex justify-between">
                                            <span>{t("cart.subtotal", { count: selectedItems.size })}</span>
                                            <span>{formatPrice(totals.itemsTotal)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="flex items-center gap-2">
                                                <Truck className="h-4 w-4" />
                                                {t("cart.shippingFee")}
                                            </span>
                                            <span>{formatPrice(totals.shippingFee)}</span>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between text-lg font-semibold">
                                            <span>{t("cart.total")}</span>
                                            <span className="text-green-600">{formatPrice(totals.finalTotal)}</span>
                                        </div>

                                        {!showCheckout && (
                                            <Button
                                                className="w-full bg-gradient-primary hover:shadow-nature-lg"
                                                onClick={handleCheckout}
                                                disabled={!isAuthenticated || !user || selectedItems.size === 0}
                                            >
                                                <ShoppingCart className="h-4 w-4 mr-2" />
                                                {t("cart.checkout")}
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        </motion.div>
                    </div>
                )}

                <PinVerification
                    isOpen={isVerificationOpen}
                    onOpenChange={handleVerificationCancel}
                    onSuccess={handleVerificationSuccess}
                    title="Xác thực thanh toán"
                    description="Vui lòng nhập mã PIN để xác nhận thanh toán bằng điểm tích lũy"
                />
            </div>
        </div>
    );
};

export default Cart;
