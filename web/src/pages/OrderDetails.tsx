import OrderPaymentModal from "@/components/order/OrderPaymentModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { ordersApi } from "@/lib/api";
import { formatDateTime, formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, CreditCard, Package, Truck, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

const deliveryStatusMap: Record<string, { label: string; className: string }> = {
    preparing: {
        label: "Đang chuẩn bị hàng",
        className: "border-amber-200 bg-amber-50 text-amber-700",
    },
    shipping: {
        label: "Đang giao hàng",
        className: "border-blue-200 bg-blue-50 text-blue-700",
    },
    delivered: {
        label: "Đã giao hàng",
        className: "border-green-200 bg-green-50 text-green-700",
    },
    cancelled: {
        label: "Đã hủy giao hàng",
        className: "border-slate-200 bg-slate-50 text-slate-700",
    },
};

const getDeliveryStatusBadge = (status?: string | null) => {
    const config = status ? deliveryStatusMap[status] : null;

    return (
        <Badge variant="outline" className={config?.className || "border-slate-200 bg-slate-50 text-slate-700"}>
            {config?.label || "Chưa cập nhật"}
        </Badge>
    );
};

const getOrderFeeBreakdown = (items: any[] = []) => {
    const totalCareFee = items.reduce((sum, item) => sum + Number(item.care_fee || 0), 0);
    const totalInsuranceFee = items.reduce((sum, item) => sum + Number(item.insurance_fee || 0), 0);
    const totalPlantVat = items.reduce((sum, item) => sum + Number(item.plant_vat || 0), 0);
    const totalCareVat = items.reduce((sum, item) => sum + Number(item.care_vat || 0), 0);
    const totalInsuranceVat = items.reduce((sum, item) => sum + Number(item.insurance_vat || 0), 0);
    const totalGross = items.reduce((sum, item) => sum + Number(item.unit_price || 0) * Number(item.quantity || 1), 0);
    const totalNet = items.reduce((sum, item) => sum + Number(item.total_price || 0), 0);
    const campaignDiscount = Math.max(0, totalGross - totalNet);
    const grossPlantBase = Math.max(0, totalGross - totalCareFee - totalInsuranceFee);

    return { totalCareFee, totalInsuranceFee, totalPlantVat, totalCareVat, totalInsuranceVat, campaignDiscount, grossPlantBase };
};

const OrderDetails = () => {
    const { t } = useTranslation();
    const { getSettingValue } = useSettings();
    const navigate = useNavigate();
    const { user } = useAuth();
    const orderId = useParams().orderId;
    const [showPayment, setShowPayment] = useState(false);
    const [paymentResponse, setPaymentResponse] = useState(null);
    const [accessDenied, setAccessDenied] = useState(false);
    const mountedRef = useRef(true);
    useEffect(() => { return () => { mountedRef.current = false; }; }, []);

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
                if (!mountedRef.current) return;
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

    useEffect(() => {
        if (orderDetail?.data && user) {
            const elevatedRoles = ["admin", "provider", "staff", "manager"];
            const canManageOrders = elevatedRoles.includes(user.role);
            if (!canManageOrders && Number(orderDetail.data.user_id) !== Number(user.id)) {
                setAccessDenied(true);
            }
        }
    }, [orderDetail, user]);

    const handlePayOrder = (orderId: number) => {
        payOrderMutation.mutate(orderId);
    };

    const order = orderDetail?.data;
    const shouldShowDeliveryStatus = order?.type === "processed_ginseng" || Boolean(order?.delivery_status);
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

                {accessDenied ? (
                    <div className="flex justify-center py-16">
                        <div className="text-center">
                            <Package className="h-16 w-16 text-red-500 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold mb-2 text-red-600">Truy cập bị từ chối</h3>
                            <p className="text-muted-foreground mb-4">Bạn không có quyền xem đơn hàng này.</p>
                            <Button onClick={() => navigate("/orders")}>
                                Quay lại đơn hàng
                            </Button>
                        </div>
                    </div>
                ) : isLoadingOrderDetail ? (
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
                                            {shouldShowDeliveryStatus && (
                                                <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
                                                    <span className="text-sm text-muted-foreground">Trạng thái giao hàng</span>
                                                    {getDeliveryStatusBadge(order?.delivery_status)}
                                                </div>
                                            )}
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
                                                    acc[key].care_fee = (Number(acc[key].care_fee) || 0) + (Number(item.care_fee) || 0);
                                                    acc[key].insurance_fee = (Number(acc[key].insurance_fee) || 0) + (Number(item.insurance_fee) || 0);
                                                    acc[key].vat_amount = (Number(acc[key].vat_amount) || 0) + (Number(item.vat_amount) || 0);
                                                }
                                                return acc;
                                            }, {})
                                        ).map((item: any, index: number) => {
                                            const product = item.Product || item.ProcessedGinsengProduct || {};
                                            const itemCareFee = Number(item.care_fee || 0);
                                            const itemInsuranceFee = Number(item.insurance_fee || 0);
                                            const itemSelectedFees = itemCareFee + itemInsuranceFee;
                                            const itemProductSubtotal = Math.max(0, Number(item.total_price || 0) - itemSelectedFees);
                                            const hasSelectedFees = itemSelectedFees > 0;
                                            return (
                                                <div key={item.source_product_id || item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                                                    {product.images && product.images.length > 0 ? (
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
                                                            {product.name || `Sản phẩm #${item.product_id || item.processed_ginseng_product_id}`}
                                                        </h4>
                                                        <div className="text-sm text-muted-foreground space-y-1">
                                                            {item.Product?.Bed?.name && (
                                                                <p className="font-medium text-foreground">
                                                                    {t("orderSuccess.bedLabel")} {item.Product.Bed.name}
                                                                    {item.Product?.Garden?.name ? ` · ${item.Product.Garden.name}` : ""}
                                                                </p>
                                                            )}
                                                            <p>
                                                                {t("orderDetails.itemQuantity")} x{item.quantity}
                                                            </p>
                                                            {hasSelectedFees ? (
                                                                <>
                                                                    <p>Giá cây: {formatPrice(itemProductSubtotal)}</p>
                                                                    <p>Phí đã chọn: {formatPrice(itemSelectedFees)}</p>
                                                                </>
                                                            ) : (
                                                                <p>{t("orderDetails.itemUnitPrice")} {formatPrice(item.unit_price)}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        {hasSelectedFees && <p className="text-xs text-muted-foreground">Trước VAT</p>}
                                                        <p className="font-semibold text-green-600">{formatPrice(item.total_price)}</p>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <Separator />
                                        {(() => {
                                            const items = orderDetail?.data?.OrderItems || [];
                                            const subtotal = Number(orderDetail?.data.subtotal ?? (orderDetail?.data.total_amount - (orderDetail?.data?.vat_amount || 0) - (orderDetail?.data?.shipping_fee || 0))) || 0;
                                            const {
                                                totalCareFee,
                                                totalInsuranceFee,
                                                totalPlantVat,
                                                totalCareVat,
                                                totalInsuranceVat,
                                                campaignDiscount,
                                                grossPlantBase,
                                            } = getOrderFeeBreakdown(items);
                                            const productSubtotal = campaignDiscount > 0
                                                ? grossPlantBase
                                                : Math.max(0, subtotal - totalCareFee - totalInsuranceFee);
                                            return (
                                                <div className="space-y-3 pt-4">
                                                    <div className="flex justify-between text-sm">
                                                        <span>Giá cây</span>
                                                        <span>{formatPrice(productSubtotal)}</span>
                                                    </div>
                                                    {Number(orderDetail?.data?.vat_amount) > 0 && (
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between text-sm text-muted-foreground">
                                                                <span>VAT sản phẩm</span>
                                                                <span>{formatPrice(totalPlantVat)}</span>
                                                            </div>
                                                            {totalCareFee > 0 && (
                                                                <div className="flex justify-between text-sm font-medium text-foreground">
                                                                    <span>{getSettingValue("fee_care_label", "Phí chăm sóc")}:</span>
                                                                    <span>{formatPrice(totalCareFee)}</span>
                                                                </div>
                                                            )}
                                                            {totalCareVat > 0 && (
                                                                <div className="flex justify-between text-sm text-muted-foreground">
                                                                    <span>{getSettingValue("fee_care_vat_label", "VAT chăm sóc")}:</span>
                                                                    <span>{formatPrice(totalCareVat)}</span>
                                                                </div>
                                                            )}
                                                            {totalInsuranceFee > 0 && (
                                                                <div className="flex justify-between text-sm font-medium text-foreground">
                                                                    <span>{getSettingValue("fee_protection_label", "Phí bảo vệ cây")}:</span>
                                                                    <span>{formatPrice(totalInsuranceFee)}</span>
                                                                </div>
                                                            )}
                                                            {totalInsuranceVat > 0 && (
                                                                <div className="flex justify-between text-sm text-muted-foreground">
                                                                    <span>{getSettingValue("fee_protection_vat_label", "VAT bảo vệ")}:</span>
                                                                    <span>{formatPrice(totalInsuranceVat)}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {campaignDiscount > 0 && (
                                                        <div className="flex justify-between text-sm font-medium text-green-600">
                                                            <span>Ưu đãi tặng cây</span>
                                                            <span>-{formatPrice(campaignDiscount)}</span>
                                                        </div>
                                                    )}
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
                                            );
                                        })()}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {orderDetail?.data.status === "pending" && (
                            <Card>
                                <CardContent className="pt-6">
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    className="h-auto min-h-11 flex-1 whitespace-normal text-center leading-snug"
                                                    size="lg"
                                                    disabled={cancelOrderMutation.isPending || payOrderMutation.isPending}
                                                >
                                                    {t("orders.cancelOrder")}
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{t("orders.cancelConfirmTitle")}</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        {t("orders.cancelConfirmDesc")}
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>{t("orders.cancelConfirmNo")}</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        className="bg-red-600 text-white hover:bg-red-700"
                                                        onClick={() => handleCancelOrder(orderDetail.data.id)}
                                                    >
                                                        {t("orders.cancelConfirmYes")}
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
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
