import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import StepIndicator from "@/components/StepIndicator";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { ordersApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle, CreditCard, Home, Package, Receipt, ShoppingBag, Truck, User, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { localizedName } from "@/lib/productName";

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

const OrderSuccess = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user } = useAuth();
    const { t } = useTranslation();
    const { getSettingValue } = useSettings();

    const {
        data: orderDetail,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["order", orderId],
        queryFn: () => ordersApi.getOrder(orderId!),
        enabled: !!orderId,
        refetchInterval: (query) => {
            const data = query.state.data?.data;
            if (!data) return 5000;
            const status = data.status || data.order_status || '';
            return status === 'pending' || status === 'banking_transfering' ? 5000 : false;
        },
    });

    const [prevStatus, setPrevStatus] = useState<string>('');
    const [accessDenied, setAccessDenied] = useState(false);

    useEffect(() => {
        if (orderDetail?.data && user) {
            const elevatedRoles = ["admin", "provider", "staff", "manager"];
            const canManageOrders = elevatedRoles.includes(user.role);
            if (!canManageOrders && Number(orderDetail.data.user_id) !== Number(user.id)) {
                setAccessDenied(true);
            }
        }
    }, [orderDetail, user]);

    useEffect(() => {
        if (!orderId) {
            navigate("/");
            return;
        }

        toast({
            title: t("orderSuccess.toastTitle"),
            description: t("orderSuccess.toastDesc"),
            duration: 5000,
        });
    }, [orderId, navigate, toast, t]);

    useEffect(() => {
        const status = orderDetail?.data?.status || orderDetail?.data?.order_status || '';
        if (prevStatus && prevStatus !== status && (status === 'paid' || status === 'completed')) {
            toast({
                title: t('orderSuccess.paymentSuccessToast'),
                description: t('orderSuccess.paymentSuccessToastDesc'),
                duration: 6000,
            });
        }
        if (status) setPrevStatus(status);
    }, [orderDetail?.data?.status, orderDetail?.data?.order_status]);

    if (accessDenied) {
        return (
            <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
                <Card className="w-full max-w-md">
                    <CardContent className="text-center py-8">
                        <Package className="h-16 w-16 text-red-500 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold mb-2 text-red-600">Truy cập bị từ chối</h3>
                        <p className="text-muted-foreground mb-4">Bạn không có quyền xem đơn hàng này.</p>
                        <Button onClick={() => navigate("/orders")} className="w-full">
                            <Package className="h-4 w-4 mr-2" />
                            Đơn hàng của tôi
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
                <Card className="w-full max-w-md">
                    <CardContent className="text-center py-8">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">{t("orderSuccess.loading")}</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error || !orderDetail) {
        return (
            <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
                <Card className="w-full max-w-md">
                    <CardContent className="text-center py-8">
                        <Package className="h-16 w-16 text-red-500 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold mb-2 text-red-600">{t("orderSuccess.notFoundTitle")}</h3>
                        <p className="text-muted-foreground mb-4">{t("orderSuccess.notFoundDesc")}</p>
                        <Button onClick={() => navigate("/")} className="w-full">
                            <Home className="h-4 w-4 mr-2" />
                            {t("orderSuccess.backToHome")}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const order = orderDetail.data;
    const isCancelled = String(order.status || order.order_status || "").toLowerCase() === "cancelled";

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <StepIndicator currentStep={5} />
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-center mb-8"
                >
                    <div
                        className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${isCancelled ? "bg-red-100" : "bg-green-100"}`}
                    >
                        {isCancelled ? (
                            <XCircle className="w-12 h-12 text-red-600" />
                        ) : (
                            <CheckCircle className="w-12 h-12 text-green-600" />
                        )}
                    </div>
                    <h1
                        className={`text-3xl font-bold mb-2 ${
                            isCancelled ? "text-red-600" : order.status === "pending" ? "text-amber-600" : "text-green-600"
                        }`}
                    >
                        {isCancelled
                            ? t("orderSuccess.cancelledTitle")
                            : order.status === "pending"
                              ? t("orderSuccess.createdTitle")
                              : t("orderSuccess.successTitle")}
                    </h1>
                    <p className="text-lg text-muted-foreground">
                        {t(
                            isCancelled
                                ? "orderSuccess.cancelledDesc"
                                : order.status === "pending"
                                  ? "orderSuccess.createdDesc"
                                  : "orderSuccess.successDesc",
                            { orderId: order.order_no },
                        )}
                    </p>
                </motion.div>

                <div className="grid lg:grid-cols-2 gap-8">
                    <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Receipt className="h-5 w-5" />
                                    {t("orderSuccess.orderInfoTitle", "Order information")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">{t("orderSuccess.orderIdLabel")}</span>
                                    <Badge variant="outline" className="font-mono">
                                        #{order.order_no}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">{t("orderSuccess.orderDateLabel")}</span>
                                    <span className="font-medium">{new Date(order.created_at).toLocaleString("vi-VN")}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">{t("orderSuccess.statusLabel")}</span>
                                    {(() => {
                                        switch (order.status) {
                                            case "paid":
                                                return (
                                                    <Badge className="bg-green-500/10 text-green-700 border-green-200">
                                                        {t("orders.status.paid")}
                                                    </Badge>
                                                );
                                            case "pending":
                                                return (
                                                    <Badge className="bg-yellow-500/10 text-yellow-700 border-yellow-200">
                                                        {t("orders.status.pending")}
                                                    </Badge>
                                                );
                                            case "completed":
                                                return (
                                                    <Badge className="bg-blue-500/10 text-blue-700 border-blue-200">
                                                        {t("orders.status.completed")}
                                                    </Badge>
                                                );
                                            case "cancelled":
                                                return (
                                                    <Badge className="bg-red-500/10 text-red-700 border-red-200">
                                                        {t("orders.status.cancelled")}
                                                    </Badge>
                                                );
                                            default:
                                                return <Badge variant="outline">{order.status}</Badge>;
                                        }
                                    })()}
                                </div>
                                {order.status === "pending" && (
                                    <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                                        <span className="font-semibold">{t("orderDetails.noticeLabel")}</span>{" "}
                                        {t("orderDetails.pendingNotice")}
                                    </div>
                                )}
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-muted-foreground">{t("orderSuccess.totalLabel")}</span>
                                    <span className="text-xl font-bold text-green-600">{formatPrice(order.total_amount)}</span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <User className="h-5 w-5" />
                                    {t("orderSuccess.customerInfoTitle")}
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
                                        <p className="text-sm font-medium text-muted-foreground">{t("orderSuccess.shippingAddressLabel")}</p>
                                    </div>
                                    <div className="bg-muted/50 p-3 rounded-lg">
                                        <pre className="text-sm whitespace-pre-wrap font-sans">{order.shipping_address === 'Nhận trực tiếp tại vườn' ? t('orderSuccess.pickupAtGarden') : order.shipping_address}</pre>
                                    </div>
                                </div>
                                {order.note && (
                                    <div>
                                        <p className="text-sm text-muted-foreground">{t("orderSuccess.noteLabel")}</p>
                                        <div className="bg-muted/50 p-3 rounded-lg">
                                            <pre className="text-sm whitespace-pre-wrap font-sans">{order.note}</pre>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <CreditCard className="h-5 w-5" />
                                    {t("orderSuccess.paymentMethodTitle")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-3 p-3 border rounded-lg bg-primary/5 border-primary">
                                    <CreditCard className="h-5 w-5 text-primary" />
                                    <div>
                                        <p className="font-medium">{order.payment_method ? localizedName(order.payment_method) : ''}</p>
                                        <p className="text-sm text-muted-foreground">{t("orderSuccess.paymentMethodSelected")}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ShoppingBag className="h-5 w-5" />
                                    {t("orderSuccess.orderItemsTitle")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {Object.values(
                                        (order.OrderItems || []).reduce((acc: Record<string, any>, item: any) => {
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
                                        const itemCareFee = Number(item.care_fee || 0);
                                        const itemInsuranceFee = Number(item.insurance_fee || 0);
                                        const itemSelectedFees = itemCareFee + itemInsuranceFee;
                                        const itemProductSubtotal = Math.max(0, Number(item.total_price || 0) - itemSelectedFees);
                                        const hasSelectedFees = itemSelectedFees > 0;

                                        return (
                                            <motion.div
                                                key={item.source_product_id || item.id}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: 0.5 + index * 0.1 }}
                                                className="flex items-center gap-4 p-4 border rounded-lg"
                                            >
                                                {(() => {
                                                    const product = item.Product || item.ProcessedGinsengProduct;
                                                    const productImage = product?.images?.[0];

                                                    return productImage ? (
                                                        <img
                                                            src={productImage}
                                                            alt={product?.name || "Product"}
                                                            className="w-16 h-16 object-cover rounded border"
                                                            onError={(e) => {
                                                                e.currentTarget.src = "/placeholder.svg";
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-16 h-16 bg-muted flex items-center justify-center rounded-lg">
                                                            <Package className="h-8 w-8 text-muted-foreground" />
                                                        </div>
                                                    );
                                                })()}

                                                <div className="flex-1">
                                                    <h4 className="font-medium">
                                                        {item.Product?.name ||
                                                            item.ProcessedGinsengProduct?.name ||
                                                            t("orderSuccess.productFallback", {
                                                                id: item.product_id || item.processed_ginseng_product_id,
                                                            })}
                                                    </h4>
                                                    <div className="text-sm text-muted-foreground space-y-1">
                                                        {item.Product?.Bed?.name && (
                                                            <p className="font-medium text-foreground">
                                                                {t("orderSuccess.bedLabel")} {item.Product.Bed.name}
                                                                {item.Product?.Garden?.name ? ` · ${item.Product.Garden.name}` : ""}
                                                            </p>
                                                        )}
                                                        <p>
                                                            {t("orderSuccess.itemQuantity")} x{item.quantity}
                                                        </p>
                                                        {hasSelectedFees ? (
                                                            <>
                                                                <p>{t("orderSuccess.plantPrice")}: {formatPrice(itemProductSubtotal)}</p>
                                                                <p>{t("orderSuccess.selectedFees")}: {formatPrice(itemSelectedFees)}</p>
                                                            </>
                                                        ) : (
                                                            <p>{t("orderSuccess.itemUnitPrice")} {formatPrice(item.unit_price)}</p>
                                                        )}
                                                        {item.Product?.type && (
                                                            <Badge variant="outline" className="text-xs">
                                                                {item.Product.type === "garden_plant" ? t("orderSuccess.gardenPlantBadge") : item.Product.type}
                                                            </Badge>
                                                        )}
                                                        {item.ProcessedGinsengProduct && (
                                                            <Badge variant="outline" className="text-xs">
                                                                {t("orderSuccess.processedBadge")}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    {hasSelectedFees && <p className="text-xs text-muted-foreground">{t("orderSuccess.beforeVat")}</p>}
                                                    <p className="font-semibold text-green-600">{formatPrice(item.total_price)}</p>
                                                </div>
                                            </motion.div>
                                        );
                                    })}

                                    <Separator />
                                    {(() => {
                                        const items = order.OrderItems || order.items || [];
                                        const subtotal = Number(order?.subtotal ?? (order?.total_amount - (order.vat_amount || 0) - (order.shipping_fee || 0))) || 0;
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
                                                    <span>{t("orderSuccess.plantPrice")}</span>
                                                    <span>{formatPrice(productSubtotal)}</span>
                                                </div>
                                                {campaignDiscount > 0 && (
                                                    <div className="flex justify-between text-sm font-medium text-green-600">
                                                        <span>{t("orderSuccess.freeTreeDiscount")}</span>
                                                        <span>-{formatPrice(campaignDiscount)}</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between text-sm">
                                                    <span>{t("orderSuccess.shippingFeeLabel")}</span>
                                                    <span>{formatPrice(order.shipping_fee || 0)}</span>
                                                </div>
                                                {Number(order.vat_amount) > 0 && (
                                                    <>
                                                        {totalCareFee > 0 && (
                                                            <div className="flex justify-between text-sm text-orange-600">
                                                                <span>{getSettingValue("fee_care_label", t("buyNow.careFee"))}:</span>
                                                                <span>{formatPrice(totalCareFee)}</span>
                                                            </div>
                                                        )}
                                                        {totalCareVat > 0 && (
                                                            <div className="flex justify-between text-sm text-gray-500">
                                                                <span>{getSettingValue("fee_care_vat_label", t("buyNow.careFeeVat"))}:</span>
                                                                <span>{formatPrice(totalCareVat)}</span>
                                                            </div>
                                                        )}
                                                        {totalInsuranceFee > 0 && (
                                                            <div className="flex justify-between text-sm text-blue-600">
                                                                <span>{getSettingValue("fee_protection_label", t("buyNow.protectionFee"))}:</span>
                                                                <span>{formatPrice(totalInsuranceFee)}</span>
                                                            </div>
                                                        )}
                                                        {totalInsuranceVat > 0 && (
                                                            <div className="flex justify-between text-sm text-gray-500">
                                                                <span>{getSettingValue("fee_protection_vat_label", t("buyNow.protectionFeeVat"))}:</span>
                                                                <span>{formatPrice(totalInsuranceVat)}</span>
                                                            </div>
                                                        )}
                                                        <div className="flex justify-between text-sm text-gray-500">
                                                            <span>{t("orderSuccess.productVat")}:</span>
                                                            <span>{formatPrice(totalPlantVat)}</span>
                                                        </div>
                                                    </>
                                                )}
                                                <Separator />
                                                <div className="flex justify-between font-semibold text-xl">
                                                    <span>{t("orderSuccess.totalAmountLabel")}</span>
                                                    <span className="text-green-600">{formatPrice(order.total_amount)}</span>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-8">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex flex-col sm:flex-row gap-4">
                                <Button variant="outline" className="flex-1" onClick={() => navigate(`/orders/${order.id}`)}>
                                    <Receipt className="h-4 w-4 mr-2" />
                                    {t("orderSuccess.viewOrderDetails")}
                                </Button>
                                <Button variant="outline" className="flex-1" onClick={() => navigate("/orders")}>
                                    <Package className="h-4 w-4 mr-2" />
                                    {t("orderSuccess.myOrders")}
                                </Button>
                                <Button className="flex-1 bg-gradient-primary hover:shadow-nature-lg" onClick={() => navigate("/products")}>
                                    <ShoppingBag className="h-4 w-4 mr-2" />
                                    {t("orderSuccess.continueShopping")}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mt-6">
                    <Card className="bg-blue-50 border-blue-200">
                        <CardContent className="pt-6">
                            <h3 className="font-semibold text-blue-900 mb-3">{t("orderSuccess.nextStepsTitle")}</h3>
                            <div className="space-y-2 text-sm text-blue-800">
                                <p>• {t("orderSuccess.nextStep1")}</p>
                                <p>• {t("orderSuccess.nextStep2")}</p>
                                <p>• {t("orderSuccess.nextStep3")}</p>
                                <p>• {t("orderSuccess.nextStep4")}</p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </div>
    );
};

export default OrderSuccess;
