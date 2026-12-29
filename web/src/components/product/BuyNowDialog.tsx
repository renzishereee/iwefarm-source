import { Button } from "@/components/ui/button";
import OrderTreeBreakdown from "@/components/order/OrderTreeBreakdown";
import { productName } from "@/lib/productName";
import { OrderTermsAcceptance } from "@/components/order/OrderTermsAcceptance";
import { QrPaymentPanel } from "@/components/payment/QrPaymentPanel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { QuantityField } from "@/components/ui/quantity-input";
import PaymentMethodsList from "@/components/payment/PaymentMethodsList";
import PaymentContext from "@/contexts/PaymentContext";
import { usePinVerification } from "@/hooks/usePinVerification";
import { ordersApi, productsApi, campaignsApi } from "@/lib/api";
import purify from "../../lib/sanitize";
import { Product } from "@/types/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Loader2,
  Package,
  Minus,
  Plus,
  QrCode,
} from "lucide-react";
import { useState, useContext, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { PinVerification } from "@/components/security/PinVerification";
import { sendNewOrderNotificationToAdmin } from "@/utils/adminNotifications";
import { useAuth } from "@/contexts/AuthContext";
import { formatPrice } from "@/utils/utils";
import { Input } from "@/components/ui/input";
import { FeeOptionsSelector } from "@/components/cart/FeeOptionsSelector";
import { AddressSelector } from "@/components/profile/AddressSelector";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { useSettings } from "@/contexts/SettingsContext";

interface BuyNowDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product;
  quantity?: number;
  campaignMode?: "free-tree";
}

export function BuyNowDialog({
  open,
  onOpenChange,
  product,
  quantity: initialQuantity = 1,
  campaignMode,
}: BuyNowDialogProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const { getSettingValue } = useSettings();

  const {
    selectedPaymentMethodId,
    selectedPaymentMethod,
    paymentMethods,
    setSelectedPaymentMethodId,
  } = useContext(PaymentContext);
  const {
    isVerificationOpen,
    requirePin,
    handleVerificationSuccess,
    handleVerificationCancel,
  } = usePinVerification();
  const [isProcessing, setIsProcessing] = useState(false);
  const [quantity, setQuantity] = useState(initialQuantity);

  useEffect(() => {
    if (open) setQuantity(initialQuantity);
  }, [open, initialQuantity]);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const hasSetDefaultAddress = useRef(false);
  const [paymentResponse, setPaymentResponse] = useState<any>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const isGardenPickupOrder = true;
  const gardenPickupAddress = "Nhận trực tiếp tại vườn";

  const isPlantProduct =
    product.type !== "processed_ginseng" &&
    product.type !== "processed_ginseng_product";
  const isCampaignEligibleProduct =
    isPlantProduct && Number(product.age) === 1;
  const { data: freeTreeEligibility } = useQuery({
    queryKey: ["free-tree-eligibility"],
    queryFn: campaignsApi.getFirstVerifiedFreeTreeCampaign,
    enabled:
      open &&
      !!isAuthenticated &&
      isCampaignEligibleProduct &&
      campaignMode !== "free-tree",
  });
  const isAutoFreeTreeEligible =
    freeTreeEligibility?.data?.eligible === true && isCampaignEligibleProduct;

  const [selectedCareFeeId, setSelectedCareFeeId] = useState<
    number | undefined
  >(product.fee_options?.care_fees?.find((fee: any) => fee.is_active)?.id);
  const [selectedInsuranceFeeId, setSelectedInsuranceFeeId] = useState<
    number | undefined
  >(product.fee_options?.insurance_fees?.find((fee: any) => fee.is_active)?.id);

  const isFreeTreeApplied = campaignMode === "free-tree" || isAutoFreeTreeEligible;
  const campaignDiscountAmount = isFreeTreeApplied ? product.price : 0;

  const VAT_PLANT_PERCENT = Number(getSettingValue("vat_plant_percent", "5")) || 5;
  const VAT_PROCESSED_PRODUCT_PERCENT = Number(getSettingValue("vat_service_percent", "8")) || 8;
  const VAT_CARE_PROTECTION_PERCENT = Number(getSettingValue("vat_care_protection_percent", "10")) || 10;

  const calculateVatBreakdown = () => {
    const isProcessedGinseng = product.type === "processed_ginseng" || product.type === "processed_ginseng_product";
    const baseVatPercent = isProcessedGinseng ? VAT_PROCESSED_PRODUCT_PERCENT : VAT_PLANT_PERCENT;
    const taxableBaseTotal = Math.max(0, product.price * quantity - campaignDiscountAmount);
    const plantVat = Math.round(taxableBaseTotal * (baseVatPercent / 100));

    let careVat = 0;
    if (selectedCareFeeId && product.fee_options?.care_fees) {
      const careFee = product.fee_options.care_fees.find(
        (fee) => fee.id === selectedCareFeeId,
      );
      if (careFee) careVat = Math.round(careFee.price * (VAT_CARE_PROTECTION_PERCENT / 100)) * quantity;
    }

    let insuranceVat = 0;
    if (selectedInsuranceFeeId && product.fee_options?.insurance_fees) {
      const insuranceFee = product.fee_options.insurance_fees.find(
        (fee) => fee.id === selectedInsuranceFeeId,
      );
      if (insuranceFee) insuranceVat = Math.round(insuranceFee.price * (VAT_CARE_PROTECTION_PERCENT / 100)) * quantity;
    }

    return { plantVat, careVat, insuranceVat, total: plantVat + careVat + insuranceVat };
  };

  const vatBreakdown = calculateVatBreakdown();

  const calculateTotalAmount = () => {
    let total = product.price * quantity;

    if (selectedCareFeeId && product.fee_options?.care_fees) {
      const careFee = product.fee_options.care_fees.find(
        (fee) => fee.id === selectedCareFeeId,
      );
      if (careFee) total += careFee.price * quantity;
    }

    if (selectedInsuranceFeeId && product.fee_options?.insurance_fees) {
      const insuranceFee = product.fee_options.insurance_fees.find(
        (fee) => fee.id === selectedInsuranceFeeId,
      );
      if (insuranceFee) total += insuranceFee.price * quantity;
    }

    total = Math.max(0, total - campaignDiscountAmount);

    total += vatBreakdown.total;

    return total;
  };

  const totalAmount = calculateTotalAmount();

  const createOrderMutation = useMutationHooks(
    (orderData: any) => ordersApi.createOrderFromProduct(orderData),
    {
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
              t,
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
            setIsProcessing(false);
            toast({
              title: "Thanh toán chưa thành công",
              description:
                paymentRes.message ||
                "Vui lòng chọn phương thức thanh toán khác và thử lại.",
              variant: "destructive",
            });
            return;
          }

          if (paymentRes.success && !paymentRes.data?.vietqrLink) {
            navigate(`/orders/success/${orderId}`);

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
          toast({
            title: "Thanh toán chưa thành công",
            description:
              "Vui lòng chọn phương thức thanh toán khác và thử lại.",
            variant: "destructive",
          });
        }
      },
      onError: (error: any) => {
        setIsProcessing(false);
      },
      invalidateQueries: [
        "orders",
        "products",
        "otherGinsengProducts",
        "my-plants",
        "my-plants-age-list",
        "wallet-balance",
        "campaigns",
        "free-tree-eligibility",
      ],
      showToast: true,
    },
  );

  const handleBuyNow = () => {
    if (!selectedPaymentMethodId) {
      toast({
        title: t("cart.selectPaymentMethod"),
        description: t("cart.selectPaymentMethodDesc"),
        variant: "destructive",
      });
      return;
    }

    if (!acceptTerms) {
      toast({
        title: t("cart.acceptTermsTitle"),
        description: t("cart.acceptTermsDesc"),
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
      shipping_address: gardenPickupAddress,
      customer_name: user?.full_name || selectedAddress?.name || "",
      customer_email: user?.email || "",
      customer_phone: user?.phone || selectedAddress?.phone || "",
      product_id: product.id,
      quantity: quantity,
      payment_method_id: parseInt(selectedPaymentMethodId),
      terms_accepted: acceptTerms,
    };
    if (selectedCareFeeId) orderData.care_fee_option_id = selectedCareFeeId;
    if (selectedInsuranceFeeId)
      orderData.insurance_fee_option_id = selectedInsuranceFeeId;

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
      console.error("Failed to parse addresses in BuyNowDialog:", err);
    }

    if (addresses.length > 0 && !hasSetDefaultAddress.current) {
      const defaultAddress =
        addresses.find(
          (addr: any) =>
            addr.is_default === true ||
            addr.is_default === 1 ||
            addr.is_default === "true",
        ) || addresses[0];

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
      setAcceptTerms(false);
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
                <DialogDescription>
                  <span
                    dangerouslySetInnerHTML={{
                      __html: purify(getSettingValue("text_qr_payment")),
                    }}
                  />
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto py-4">
                <QrPaymentPanel data={paymentResponse.data} />
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => handleDialogChange(false)}
                >
                  {t("common.close")}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>
                  {campaignMode === "free-tree"
                    ? "Nhận cây sâm 1 năm"
                    : t("products.buyNowTitle")}
                </DialogTitle>
                <DialogDescription>
                  {campaignMode === "free-tree"
                    ? "Ưu đãi tặng giá trị cây sâm 1 năm. Bạn chỉ cần chọn đủ gói chăm sóc và bảo vệ cây để nhận ưu đãi."
                    : t("products.buyNowDesc")}
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto space-y-4 py-4">
                <div className="flex gap-4 p-4 bg-muted rounded-lg">
                  <div className="w-20 h-20 rounded-md overflow-hidden bg-background flex-shrink-0">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold line-clamp-2">
                      {productName(product)}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {t("products.stock")}: {product.stock}
                    </p>
                    <p className="text-lg font-bold text-primary mt-1">
                      {campaignMode === "free-tree"
                        ? "Giá cây được tặng"
                        : formatPrice(product.price * quantity)}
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
                {product.fee_options && (
                  <FeeOptionsSelector
                    careFees={product.fee_options.care_fees}
                    insuranceFees={product.fee_options.insurance_fees}
                    selectedCareFeeId={selectedCareFeeId}
                    selectedInsuranceFeeId={selectedInsuranceFeeId}
                    onCareFeeChange={setSelectedCareFeeId}
                    onInsuranceFeeChange={setSelectedInsuranceFeeId}
                    compact={false}
                    disabled={isProcessing}
                  />
                )}
                <div className="space-y-1 text-sm text-muted-foreground px-1">
                  <div className="flex justify-between">
                    <span>{product.type === "processed_ginseng" || product.type === "processed_ginseng_product" ? t("buyNow.vatProduct", { percent: VAT_PROCESSED_PRODUCT_PERCENT }) : t("buyNow.vatPlant", { percent: VAT_PLANT_PERCENT })}</span>
                    <span>{formatPrice(vatBreakdown.plantVat)}</span>
                  </div>
                  {(() => {
                    const careFee = selectedCareFeeId && product.fee_options?.care_fees?.find(f => f.id === selectedCareFeeId);
                    return careFee ? (
                      <>
                        <div className="flex justify-between font-medium text-foreground">
                          <span>{getSettingValue("fee_care_label", t("buyNow.careFee"))}:</span>
                          <span>{formatPrice(careFee.price * quantity)}</span>
                        </div>
                        {vatBreakdown.careVat > 0 && (
                          <div className="flex justify-between">
                            <span className="pl-0">{getSettingValue("fee_care_vat_label", t("buyNow.careFeeVat"))} (10%):</span>
                            <span>{formatPrice(vatBreakdown.careVat)}</span>
                          </div>
                        )}
                      </>
                    ) : null;
                  })()}
                  {(() => {
                    const insuranceFee = selectedInsuranceFeeId && product.fee_options?.insurance_fees?.find(f => f.id === selectedInsuranceFeeId);
                    return insuranceFee ? (
                      <>
                        <div className="flex justify-between font-medium text-foreground">
                          <span>{getSettingValue("fee_protection_label", t("buyNow.protectionFee"))}:</span>
                          <span>{formatPrice(insuranceFee.price * quantity)}</span>
                        </div>
                        {vatBreakdown.insuranceVat > 0 && (
                          <div className="flex justify-between">
                            <span className="pl-0">{getSettingValue("fee_protection_vat_label", t("buyNow.protectionFeeVat"))} (10%):</span>
                            <span>{formatPrice(vatBreakdown.insuranceVat)}</span>
                          </div>
                        )}
                      </>
                    ) : null;
                  })()}
                </div>
                <div className="flex justify-between font-semibold text-base pt-2 border-t">
                  <span>{t("buyNow.total")}:</span>
                  <span className="text-green-600">{formatPrice(totalAmount)}</span>
                </div>

                <OrderTreeBreakdown
                  className="mt-3"
                  total={totalAmount}
                  lines={[{ age: product?.age ?? null, qty: quantity, unit_paid: Number(product?.price) || 0 }]}
                />
                {isFreeTreeApplied && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
                    <div className="mb-2 font-semibold text-emerald-900">
                      {t("buyNow.freeTreeOfferTitle")}
                    </div>
                    <div className="space-y-1 text-emerald-800">
                      <div className="flex justify-between gap-3">
                        <span>{t("buyNow.plantPrice")}</span>
                        <span>{formatPrice(product.price * quantity)}</span>
                      </div>
                      <div className="flex justify-between gap-3 font-semibold">
                        <span>{t("buyNow.plantDiscount")}</span>
                        <span>-{formatPrice(campaignDiscountAmount)}</span>
                      </div>
                    </div>
                  </div>
                )}
                {isGardenPickupOrder ? (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
                    <div className="font-semibold text-blue-900">
                      {t("buyNow.gardenPickupTitle")}
                    </div>
                    <p className="mt-1">
                      {t("buyNow.gardenPickupInfo")}
                    </p>
                  </div>
                ) : (
                  <AddressSelector
                    selectedAddress={selectedAddress}
                    onSelectAddress={(address) => {
                      setSelectedAddress(address);
                    }}
                  />
                )}
                <div className="space-y-3">
                  <Label className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    {t("cart.paymentMethod")}
                  </Label>
                  <PaymentMethodsList totalAmount={totalAmount} hideCod />
                </div>{" "}
                <OrderTermsAcceptance
                  checked={acceptTerms}
                  onCheckedChange={setAcceptTerms}
                  disabled={isProcessing}
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => handleDialogChange(false)}
                  disabled={isProcessing}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  onClick={handleBuyNow}
                  disabled={
                    !selectedPaymentMethodId ||
                    isProcessing ||
                    (!isGardenPickupOrder && !selectedAddress) ||
                    !acceptTerms
                  }
                >
                  {isProcessing ? (
                    <span>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    </span>
                  ) : campaignMode === "free-tree" ? (
                    "Nhận cây"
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
