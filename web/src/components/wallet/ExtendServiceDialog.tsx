import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, CreditCard, Coins, QrCode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { productServicesApi } from "@/lib/api";
import { PinVerification } from "@/components/security/PinVerification";
import { usePayment } from "@/hooks/usePayment";
import PaymentMethodsList from "@/components/payment/PaymentMethodsList";
import { QrPaymentPanel } from "@/components/payment/QrPaymentPanel";
import { formatDate, formatNumber } from "@/utils/utils";
import { useMutationHooks } from "@/hooks/useMutationHooks";

const getRenewalWindowStart = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const endDate = new Date(expiresAt);
    if (Number.isNaN(endDate.getTime())) return null;
    return new Date(
        endDate.getFullYear(),
        endDate.getMonth() - 2,
        endDate.getDate(),
        endDate.getHours(),
        endDate.getMinutes(),
        endDate.getSeconds(),
        endDate.getMilliseconds()
    );
};

export function ExtendServiceDialog({ isOpen, onClose, service, onSuccess }) {
    const { t } = useTranslation();
    const [selectedFeeOption, setSelectedFeeOption] = useState<string>("");
    const [showPinVerification, setShowPinVerification] = useState(false);
    const [showPayment, setShowPayment] = useState(false);
    const [extendResponse, setExtendResponse] = useState(null);

    const {
        paymentMethods,
        selectedPaymentMethodId,
        setSelectedPaymentMethodId,
        isLoading: isLoadingPaymentMethods,
        selectedPaymentMethod,
    } = usePayment();

    const { data: serviceData, isLoading: isLoadingFeeOptions } = useQuery({
        queryKey: ["service-fee-options", service?.product_id],
        queryFn: () => productServicesApi.getProductServices(service.product_id),
        enabled: isOpen && !!service?.product_id,
    });

    const extendMutation = useMutationHooks(
        async ({ serviceId, feeOptionId, paymentMethodId }: { serviceId: number; feeOptionId: number; paymentMethodId: number }) => {
            return productServicesApi.extendService(serviceId, {
                fee_option_id: feeOptionId,
                payment_method_id: paymentMethodId,
            });
        },
        {
            onSuccess: (response) => {
                setExtendResponse(response);

                if (selectedPaymentMethod?.type === "points" && response.success && !response.data?.vietqrLink) {
                    onSuccess();
                    onClose();
                    setShowPinVerification(false);
                    resetForm();
                    return;
                }
                if (response.data?.vietqrLink) {
                    setShowPayment(true);
                    return;
                }
                onSuccess();
                onClose();
                setShowPinVerification(false);
                resetForm();
            },
            onError: (error: any) => {
                setShowPinVerification(false);
            },
            showToast: true,
            invalidateQueries: ["my-plants", "plant-services", "wallet-balance"],
        }
    );

    const handleExtend = () => {
        if (!selectedFeeOption || !selectedPaymentMethodId) {
            return;
        }

        if (selectedPaymentMethod?.type === "points") {
            setShowPinVerification(true);
        } else {
            executeExtend();
        }
    };

    const executeExtend = () => {
        if (!selectedPaymentMethod) {
            return;
        }

        extendMutation.mutate({
            serviceId: service.id,
            feeOptionId: parseInt(selectedFeeOption),
            paymentMethodId: selectedPaymentMethod.id,
        });
    };

    const handlePinSuccess = () => {
        setShowPinVerification(false);
        executeExtend();
    };

    const handlePinCancel = () => {
        setShowPinVerification(false);
    };

    const resetForm = () => {
        setSelectedFeeOption("");
        setShowPayment(false);
        setExtendResponse(null);
    };

    const handleBackToExtend = () => {
        setShowPayment(false);
        setExtendResponse(null);
    };

    const handleCloseDialog = () => {
        if (extendResponse?.success) {
            onSuccess();
        }
        onClose();
        resetForm();
    };

    const allFeeOptions = serviceData?.data?.fee_options || [];
    const feeOptions = allFeeOptions.filter((option) => option.fee_type === service?.service_type);
    const selectedFeeOptionData = feeOptions.find((option) => option.id === parseInt(selectedFeeOption));
    const renewalWindowStart = getRenewalWindowStart(service?.expires_at);
    const canExtendNow = renewalWindowStart ? new Date() >= renewalWindowStart : true;

    return (
        <>
            <Dialog
                open={isOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        handleCloseDialog();
                    }
                }}
            >
                <DialogContent className={showPayment ? "max-w-3xl" : "max-w-md"}>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {showPayment ? (
                                <>
                                    <QrCode className="h-5 w-5 text-blue-600" />
                                    {t("wallet.services.extend.payment.title")}
                                </>
                            ) : (
                                <>
                                    <AlertCircle className="h-5 w-5 text-blue-600" />
                                    {t("wallet.services.extend.title")}
                                </>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    {showPayment && extendResponse?.data?.vietqrLink ? (
                        <div className="space-y-6">
                            <div className="flex items-center gap-2 justify-center pb-4">
                                <QrCode className="h-5 w-5" />
                                <b>
                                    {t("wallet.services.extend.payment.orderTitle")} #{extendResponse.data.order_id}
                                </b>
                            </div>

                            <QrPaymentPanel data={extendResponse.data} />

                            <div className="flex gap-3 pt-4 border-t">
                                <Button variant="outline" onClick={handleBackToExtend} className="flex-1">
                                    {t("common.back")}
                                </Button>
                                <Button onClick={handleCloseDialog} className="flex-1">
                                    {t("common.close")}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="bg-gray-50 rounded-lg p-4">
                                <div className="text-sm text-gray-600 mb-1">{t("wallet.services.extend.serviceInfo")}</div>
                                <div className="font-medium">{service.product_name}</div>
                                <div className="text-sm text-gray-600">
                                    {service.service_type} • {t("wallet.services.extend.expiresOn")}: {formatDate(service.expires_at)}
                                </div>
                            </div>

                            {!canExtendNow && renewalWindowStart && (
                                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                    Dịch vụ này chỉ được gia hạn trong vòng 2 tháng trước khi hết hạn. Có thể gia hạn từ {formatDate(renewalWindowStart.toISOString())}.
                                </div>
                            )}

                            <div className="space-y-3">
                                <Label className="text-sm font-medium">{t("wallet.services.extend.selectDuration")}</Label>
                                {isLoadingFeeOptions ? (
                                    <div className="flex justify-center py-4">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : feeOptions.length === 0 ? (
                                    <div className="text-center py-4 text-gray-500">{t("wallet.services.extend.noOptions")}</div>
                                ) : (
                                    <RadioGroup value={selectedFeeOption} onValueChange={setSelectedFeeOption}>
                                        <div className="space-y-2">
                                            {feeOptions.map((option) => (
                                                <div key={option.id} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50">
                                                    <RadioGroupItem value={option.id.toString()} id={`fee-${option.id}`} />
                                                    <Label htmlFor={`fee-${option.id}`} className="flex-1 cursor-pointer">
                                                        <div className="flex justify-between items-center">
                                                            <div>
                                                                <div className="font-medium">
                                                                    {t("wallet.services.extend.years", { years: option.years })} - {option.fee_type}
                                                                </div>
                                                                {option.discount_percent !== "0.00" && (
                                                                    <div className="text-sm text-green-600">Giảm {option.discount_percent}%</div>
                                                                )}
                                                            </div>
                                                            <div className="text-right">
                                                                <Badge variant="outline">{option.price.toLocaleString("vi-VN")}đ</Badge>
                                                                {option.discount_percent !== "0.00" && (
                                                                    <Badge variant="secondary" className="ml-1">
                                                                        -{option.discount_percent}%
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </Label>
                                                </div>
                                            ))}
                                        </div>
                                    </RadioGroup>
                                )}
                            </div>

                            <div className="space-y-3">
                                <Label className="text-sm font-medium">{t("wallet.services.extend.paymentMethod")}</Label>
                                {isLoadingPaymentMethods ? (
                                    <div className="flex items-center justify-center py-4">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    </div>
                                ) : (
                                    <PaymentMethodsList totalAmount={selectedFeeOptionData?.price || 0} hideCod />
                                )}
                            </div>

                            {selectedFeeOptionData && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="text-sm font-medium text-blue-900 mb-2">{t("wallet.services.extend.paymentSummary")}</div>
                                    <div className="space-y-1 text-sm">
                                        <div className="flex justify-between">
                                            <span>{t("wallet.services.extend.duration")}</span>
                                            <span className="font-medium">
                                                {t("wallet.services.extend.years", { years: selectedFeeOptionData.years })}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>{t("wallet.services.extend.amount")}</span>
                                            <span className="font-medium text-blue-700">{formatNumber(selectedFeeOptionData.price)} đ</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        onClose();
                                        resetForm();
                                    }}
                                    className="flex-1"
                                >
                                    {t("wallet.services.extend.cancel")}
                                </Button>
                                <Button
                                    onClick={handleExtend}
                                    disabled={!canExtendNow || !selectedFeeOption || !selectedPaymentMethodId || extendMutation.isPending}
                                    className="flex-1"
                                >
                                    {extendMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                    {t("wallet.services.extend.confirm")}
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
            <PinVerification
                isOpen={showPinVerification}
                onOpenChange={(open) => {
                    if (!open) handlePinCancel();
                }}
                onSuccess={handlePinSuccess}
                title={t("wallet.services.extend.pinVerification.title")}
                description={t("wallet.services.extend.pinVerification.description")}
            />
        </>
    );
}
