import { Button } from "@/components/ui/button";
import { QrPaymentPanel } from "@/components/payment/QrPaymentPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CreditCard, Package, QrCode } from "lucide-react";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const OrderPaymentModal = ({ isOpen, onOpenChange, orderDetails, paymentResponse, onBackToCart, onPayment, isPaymentLoading = false }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const hasTriggeredPayment = useRef(false);

    useEffect(() => {
        if (isOpen && orderDetails && !paymentResponse && !isPaymentLoading && onPayment && !hasTriggeredPayment.current) {
            hasTriggeredPayment.current = true;
            onPayment();
        }

        if (!isOpen) {
            hasTriggeredPayment.current = false;
        }
    }, [isOpen, orderDetails, paymentResponse, isPaymentLoading, onPayment]);

    const isPointPayment = orderDetails?.payment_method?.code === "point";
    const isPaid = Boolean(isPointPayment && orderDetails?.status === "completed");

    useEffect(() => {
        if (isPaid && orderDetails?.id) {
            navigate(`/orders/success/${orderDetails.id}`);
        }
    }, [isPaid, orderDetails?.id, navigate]);

    if (!orderDetails) {
        return null;
    }

    if (isPaymentLoading) {
        return (
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5" />
                            {t("orderPayment.processing")}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">{t("orderPayment.pleaseWait")}</p>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    if (isPaid) return null;

    if (isPointPayment && orderDetails.status === "pending") {
        return (
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600">
                            <Package className="h-5 w-5" />
                            {t("orderPayment.failedTitle")}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="text-center py-6">
                            <p className="text-muted-foreground">
                                {t("orderPayment.pointFailedMessage")}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={onBackToCart} className="flex-1">
                                {t("orderPayment.back")}
                            </Button>
                            <Button onClick={() => navigate("/orders")} className="flex-1">
                                {t("orderPayment.myOrders")}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <QrCode className="h-5 w-5" />
                        {t("orderPayment.title", { id: orderDetails.id })}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {paymentResponse?.data && <QrPaymentPanel data={paymentResponse.data} />}

                </div>
            </DialogContent>
        </Dialog>
    );
};

export default OrderPaymentModal;
