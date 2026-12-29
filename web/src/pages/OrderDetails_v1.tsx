import OrderPaymentModal from "@/components/order/OrderPaymentModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { ordersApi } from "@/lib/api";
import { formatDateTime, formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, Package, Truck, User } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

const OrderDetails = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const orderId = useParams().orderId;
    const [showPayment, setShowPayment] = useState(false);
    const [paymentResponse, setPaymentResponse] = useState(null);

    const {
        data: orderDetail,
        isLoading: isLoadingOrderDetail,
        refetch,
    } = useQuery({
        queryKey: ["order", orderId],
        queryFn: () => ordersApi.getOrder(orderId!),
        enabled: !!orderId,
    });

    const cancelOrderMutation = useMutationHooks((orderId: number) => ordersApi.cancelOrder(orderId), {
        onSettled: () => {
            refetch();
        },
        invalidateQueries: ["orders", "order"],
        showToast: true,
    });

    const handleCancelOrder = (orderId: number) => {
        cancelOrderMutation.mutate(orderId);
    };

    const payOrderMutation = useMutationHooks((orderId: number) => ordersApi.payOrder(orderId), {
        onSuccess: (response) => {
            setPaymentResponse(response);
            refetch().then(() => {
                if (orderDetail?.data.payment_method?.code === "point" && response.success) {
                    navigate(`/orders/success/${orderId}`);
                } else {
                    setShowPayment(true);
                }
            });
        },
        invalidateQueries: ["orders", "order"],
        showToast: true,
    });

    const handlePayOrder = (orderId: number) => {
        payOrderMutation.mutate(orderId);
    };

    const orderCreatedAt = formatDateTime(orderDetail?.data.created_at);

    const handleClosePaymentModal = () => {
        setShowPayment(false);
        setPaymentResponse(null);
        refetch();
    };

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <div className="flex items-center gap-4 mb-8">
                    <Button variant="outline" onClick={() => navigate(-1)}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        {t("orderDetails.back")}
                    </Button>
                    <h1 className="text-3xl font-bold">{t("orderDetails.title", { id: orderDetail?.data.order_no })}</h1>
                </div>

                {isLoadingOrderDetail ? (
                    <div className="flex justify-center py-16">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {(() => {
                            const status = orderDetail?.data.status;
                            if (status === "pending") {
                                return (
                                    <Card className="border-yellow-400 bg-yellow-50">
                                        <CardHeader>
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="flex items-center gap-2 text-yellow-700">
                                                    <Package className="h-5 w-5 text-yellow-500" />
                                                    {t("orderDetails.orderLabel", { id: orderDetail?.data.order_no })}
                                                </CardTitle>
                                                <Badge className="bg-yellow-400/90 text-yellow-900">{t("orderDetails.statusPending")}</Badge>
                                            </div>
                                            <p className="text-sm text-yellow-800">
                                                {t("orderDetails.orderDateLabel")} {orderCreatedAt}
                                            </p>
                                        </CardHeader>
                                    </Card>
                                );
                            }
                            if (status === "completed") {
                                return (
                                    <Card className="border-green-500 bg-green-50">
                                        <CardHeader>
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="flex items-center gap-2 text-green-700">
                                                    <Package className="h-5 w-5 text-green-500" />
                                                    {t("orderDetails.orderLabel", { id: orderDetail?.data.id })}
                                                </CardTitle>
                                                <Badge className="bg-green-500/90 text-white">{t("orderDetails.statusCompleted")}</Badge>
                                            </div>
                                            <p className="text-sm text-green-800">
                                                {t("orderDetails.orderDateLabel")} {orderCreatedAt}
                                            </p>
                                        </CardHeader>
                                    </Card>
                                );
                            }
                            if (status === "cancelled") {
                                return (
                                    <Card className="border-gray-500 bg-gray-50">
                                        <CardHeader>
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="flex items-center gap-2 text-gray-700">
                                                    <Package className="h-5 w-5 text-gray-500" />
                                                    {t("orderDetails.orderLabel", { id: orderDetail?.data.id })}
                                                </CardTitle>
                                                <Badge className="bg-gray-500/90 text-white">{t("orderDetails.statusCancelled")}</Badge>
                                            </div>
                                            <p className="text-sm text-gray-800">
                                                {t("orderDetails.orderDateLabel")} {orderCreatedAt}
                                            </p>
                                        </CardHeader>
                                    </Card>
                                );
                            }
                            return (
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="flex items-center gap-2">
                                                <Package className="h-5 w-5" />#{orderDetail?.data.order_no}
                                            </CardTitle>
                                            <Badge variant="default">
                                                {status ? t(`orderDetails.status${status.charAt(0).toUpperCase() + status.slice(1)}`) : status}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground">{formatDateTime(orderDetail?.data.created_at)}</p>
                                    </CardHeader>
                                </Card>
                            );
                        })()}

                        <div className="grid lg:grid-cols-2 gap-6">
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <User className="h-5 w-5" />
                                            {t("orderDetails.customerInfo")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <pre className="text-sm whitespace-pre-wrap font-sans">{orderDetail?.data.customer_email}</pre>
                                            <pre className="text-sm whitespace-pre-wrap font-sans">{orderDetail?.data.customer_name}</pre>
                                            <pre className="text-sm whitespace-pre-wrap font-sans">{orderDetail?.data.customer_phone}</pre>
                                        </div>
                                        <Separator />
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <Truck className="h-4 w-4" />
                                                <p className="text-sm font-medium text-muted-foreground">{t("orderDetails.shippingInfo")}</p>
                                            </div>
                                            <div className="bg-muted/50 p-3 rounded-lg">
                                                <pre className="text-sm whitespace-pre-wrap font-sans">{orderDetail?.data.shipping_address}</pre>
                                            </div>
                                        </div>
                                        {orderDetail?.data.note && orderDetail?.data.note !== orderDetail?.data.shipping_address && (
                                            <div>
                                                <p className="text-sm text-muted-foreground">{t("orderDetails.note")}</p>
                                                <div className="bg-muted/50 p-3 rounded-lg">
                                                    <pre className="text-sm whitespace-pre-wrap font-sans">{orderDetail?.data.note}</pre>
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <CreditCard className="h-5 w-5" />
                                            {t("orderDetails.paymentMethodTitle")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex items-center justify-between p-3 border rounded-lg bg-primary/5 border-primary">
                                            <div className="flex items-center gap-3">
                                                <CreditCard className="h-5 w-5 text-primary" />
                                                <div>
                                                    <p className="font-medium">{orderDetail?.data.payment_method?.name}</p>
                                                    <p className="text-sm text-muted-foreground">{t("orderDetails.paymentMethodSelected")}</p>
                                                </div>
                                            </div>
                                            <Badge variant="default">{t("orderDetails.selectedBadge")}</Badge>
                                        </div>

                                        {orderDetail?.data.status === "pending" && (
                                            <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                                                <p className="text-sm text-yellow-800">
                                                    <strong>{t("orderDetails.noticeLabel")}</strong> {t("orderDetails.pendingNotice")}
                                                </p>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            <Card>
                                <CardHeader>
                                    <CardTitle>{t("orderDetails.itemsTitle")}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {Object.values(
                                            (orderDetail?.data.OrderItems || []).reduce((acc: Record<string, any>, item: any) => {
                                                const key = item.source_product_id || item.processed_ginseng_product_id || item.product_id || item.id;
                                                if (!acc[key]) {
                                                    acc[key] = { ...item };
                                                } else {
                                                    acc[key].quantity = (Number(acc[key].quantity) || 0) + (Number(item.quantity) || 0);
                                                    acc[key].total_price = (Number(acc[key].total_price) || 0) + (Number(item.total_price) || 0);
                                                }
                                                return acc;
                                            }, {})
                                        ).map((item: any, index: number) => {
                                            const itemData = item as any;
                                            let product;

                                            if (itemData.BranchProcessedProduct) {
                                                product = itemData.BranchProcessedProduct.product;
                                            } else if (itemData.Product) {
                                                product = itemData.Product;
                                            } else {
                                                product = {};
                                            }

                                            return (
                                                <div key={item.source_product_id || item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                                                    {product?.images && product.images.length > 0 ? (
                                                        <img
                                                            src={product.images[0]}
                                                            alt={product.name}
                                                            className="w-16 h-16 object-cover rounded border"
                                                        />
                                                    ) : (
                                                        <div className="w-16 h-16 bg-muted flex items-center justify-center rounded-lg">
                                                            <span className="text-muted-foreground text-xs">No Image</span>
                                                        </div>
                                                    )}

                                                    <div className="flex-1">
                                                        <h4 className="font-medium">
                                                            {product?.name || `Sản phẩm #${item.product_id || itemData.branch_processed_product_id}`}
                                                        </h4>
                                                        <div className="text-sm text-muted-foreground space-y-1">
                                                            <p>
                                                                {t("orderDetails.itemQuantity")} {item.quantity}
                                                            </p>
                                                            <p>
                                                                {t("orderDetails.itemUnitPrice")} {formatPrice(item.unit_price)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="font-semibold text-green-600">{formatPrice(item.total_price)}</p>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <Separator />
                                        <div className="space-y-3 pt-4">
                                            <div className="flex justify-between text-sm">
                                                <span>{t("orderDetails.subtotal")}</span>
                                                <span>
                                                    {formatPrice(orderDetail?.data.total_amount - (orderDetail?.data?.shipping_fee || 0))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span>{t("orderDetails.shippingFee")}</span>
                                                <span>{formatPrice(orderDetail?.data.shipping_fee || 0)}</span>
                                            </div>
                                            <Separator />
                                            <div className="flex justify-between font-semibold text-xl">
                                                <span>{t("orderDetails.total")}</span>
                                                <span className="text-green-600">{formatPrice(orderDetail?.data.total_amount)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {orderDetail?.data.status === "pending" && (
                            <Card>
                                <CardContent className="pt-6">
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <Button
                                            variant="outline"
                                            className="h-auto min-h-11 flex-1 whitespace-normal text-center leading-snug"
                                            size="lg"
                                            onClick={() => handleCancelOrder(orderDetail.data.id)}
                                            disabled={cancelOrderMutation.isPending || payOrderMutation.isPending}
                                        >
                                            {t("orders.cancelOrder")}
                                        </Button>
                                        <Button
                                            className="h-auto min-h-11 flex-1 whitespace-normal text-center leading-snug"
                                            size="lg"
                                            onClick={() => handlePayOrder(orderDetail.data.id)}
                                            disabled={payOrderMutation.isPending || cancelOrderMutation.isPending}
                                        >
                                            <CreditCard className="mr-2 h-4 w-4 shrink-0" />
                                            {payOrderMutation.isPending ? t("cart.processing") : t("orders.payNow")}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}
            </div>
            <OrderPaymentModal
                isOpen={showPayment}
                onOpenChange={setShowPayment}
                orderDetails={orderDetail?.data}
                paymentResponse={paymentResponse}
                onBackToCart={() => {
                    handleClosePaymentModal();
                    navigate("/orders");
                }}
                onPayment={() => {}}
                isPaymentLoading={payOrderMutation.isPending}
            />
        </div>
    );
};

export default OrderDetails;
