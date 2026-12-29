import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { ordersApi } from "@/lib/api";
import { Order } from "@/types/api";
import { formatDateTime, formatPrice } from "@/utils/utils";
import { motion } from "framer-motion";
import { CreditCard, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

const OrderHistoryCard = ({ order }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const cancelOrderMutation = useMutationHooks((orderId: number) => ordersApi.cancelOrder(orderId), {
        invalidateQueries: ["orders"],
        showToast: true,
    });

    const handleCancelOrder = (orderId: number) => {
        cancelOrderMutation.mutate(orderId);
    };

    const handlePayNow = (orderId: number) => {
        navigate(`/orders/${orderId}`);
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "paid":
                return <Badge className="bg-green-500/90 text-white">{t("orders.status.paid")}</Badge>;
            case "pending":
                return <Badge className="bg-yellow-400/90 text-yellow-900">{t("orders.status.pending")}</Badge>;
            case "completed":
                return <Badge className="bg-green-500/90 text-white">{t("orders.status.completed")}</Badge>;
            case "cancelled":
                return <Badge className="bg-gray-500/90 text-white">{t("orders.status.cancelled")}</Badge>;
            case "processing":
                return <Badge className="bg-blue-500/90 text-white">{t("orders.status.processing")}</Badge>;
            default:
                return <Badge variant="default">{status}</Badge>;
        }
    };

    const getCardStyle = (status: string) => {
        switch (status) {
            case "pending":
                return "border-yellow-400 bg-yellow-50/30";
            case "completed":
                return "border-green-500 bg-green-50/30";
            case "cancelled":
                return "border-gray-500 bg-gray-50/30";
            case "processing":
                return "border-blue-500 bg-blue-50/30";
            default:
                return "";
        }
    };

    return (
        <motion.div key={order.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Card className={`hover:shadow-lg transition-shadow border ${getCardStyle(order.status)}`}>
                <Link to={`/orders/${order.id}`} className="block">
                    <CardContent className="p-4">
                        <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">#{order.order_no || order.id}</span>
                                <span className="text-xs text-muted-foreground">{formatDateTime(order.created_at)}</span>
                            </div>
                            {getStatusBadge(order.status)}
                        </div>

                        {order.OrderItems && order.OrderItems.length > 0 && (
                            <div className="flex gap-3 mb-4 p-3 bg-gray-50/50 rounded-lg">
                                {(() => {
                                    const firstItem = order.OrderItems[0] as any;
                                    let product;
                                    let productImage;
                                    if (firstItem.BranchProcessedProduct) {
                                        product = firstItem.BranchProcessedProduct.product;
                                        productImage = product?.images?.[0];
                                    } else if (firstItem.Product) {
                                        product = firstItem.Product;
                                        productImage = product?.images?.[0];
                                    }

                                    return (
                                        <>
                                            <div className="w-16 h-16 flex-shrink-0">
                                                {productImage ? (
                                                    <img
                                                        src={productImage}
                                                        alt={product?.name || "Product"}
                                                        className="w-full h-full object-cover rounded-md"
                                                        onError={(e) => {
                                                            e.currentTarget.src = "/placeholder.svg";
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gray-200 rounded-md flex items-center justify-center">
                                                        <span className="text-gray-400 text-xs">No Image</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-medium text-sm truncate mb-1">{product?.name || "Unknown Product"}</h4>
                                                <div className="flex justify-between items-center">
                                                    <div className="text-sm text-gray-600">
                                                        <span>x{firstItem.quantity}</span>
                                                        {order.OrderItems.length > 1 && (
                                                            <span className="ml-2 text-gray-400">
                                                                {t("orders.moreItems", { count: order.OrderItems.length - 1 })}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-sm font-medium text-primary">{formatPrice(firstItem.unit_price)}</div>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>
                        )}

                        <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                            <span className="text-sm text-muted-foreground">{t("orders.total")}</span>
                            <div className="text-right">
                                <div className="text-lg font-bold text-orange-600">{formatPrice(order.total_amount)}</div>
                            </div>
                        </div>
                    </CardContent>
                </Link>

                {order.status === "pending" && (
                    <div className="px-4 pb-4 pt-4  border-t bg-gray-50/50">
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-auto min-h-9 w-full whitespace-normal leading-snug sm:w-auto"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleCancelOrder(order.id);
                                }}
                                disabled={cancelOrderMutation.isPending}
                            >
                                <X className="mr-2 h-4 w-4 shrink-0" />
                                {t("orders.cancelOrder")}
                            </Button>
                            <Button
                                size="sm"
                                className="h-auto min-h-9 w-full whitespace-normal bg-green-600 leading-snug hover:bg-green-700 sm:w-auto"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handlePayNow(order.id);
                                }}
                            >
                                <CreditCard className="mr-2 h-4 w-4 shrink-0" />
                                {t("orders.payNow")}
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </motion.div>
    );
};

export default OrderHistoryCard;
