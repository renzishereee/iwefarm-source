import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from 'react-i18next';

const statusOptions = [
    { value: 'pending', labelKey: 'admin.orders.status.pending', color: 'orange' },
    { value: 'paid', labelKey: 'admin.orders.status.paid', color: 'green' },
    { value: 'processing', labelKey: 'admin.orders.status.processing', color: 'blue' },
    { value: 'completed', labelKey: 'admin.orders.status.completed', color: 'green' },
    { value: 'cancelled', labelKey: 'admin.orders.status.cancelled', color: 'red' },
    { value: 'refunded', labelKey: 'admin.orders.status.refunded', color: 'gray' },
];

const deliveryStatusOptions = [
    { value: 'preparing', label: 'Đang chuẩn bị' },
    { value: 'shipping', label: 'Đang giao' },
    { value: 'delivered', label: 'Đã giao' },
    { value: 'cancelled', label: 'Đã hủy giao' },
];

const getStatusBadge = (status: string, t: any) => {
    const statusConfig = statusOptions.find(s => s.value === status);
    return (
        <Badge variant="outline" className="flex items-center space-x-1">
            <span>{statusConfig ? t(statusConfig.labelKey) : status}</span>
        </Badge>
    );
};

const getDeliveryStatusBadge = (status?: string | null) => {
    const statusConfig = deliveryStatusOptions.find(s => s.value === status);
    return (
        <Badge variant="outline" className="flex items-center space-x-1">
            <span>{statusConfig ? statusConfig.label : '-'}</span>
        </Badge>
    );
};

const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    order: any | null;
};

export default function OrderDetail({ open, onOpenChange, order }: Props) {
    const { t } = useTranslation();

    const subtotalValue = order
        ? (Number(order.subtotal) > 0
            ? Number(order.subtotal)
            : Number(order.total_amount || 0) - Number(order.vat_amount || 0) - Number(order.shipping_fee || 0))
        : 0;

    const getOrderItems = () => {
        if (order?.items && order.items.length > 0) {
            return order.items;
        }
        if (order?.OrderItems && order.OrderItems.length > 0) {
            return order.OrderItems;
        }
        return [];
    };

    const getGroupedItems = () => {
        const groups = new Map();
        for (const item of getOrderItems()) {
            const key = item.source_product_id || item.product_id || item.processed_ginseng_product_id || item.id;
            if (!groups.has(key)) {
                groups.set(key, { ...item, quantity: 0, total_price: 0, vat_amount: 0 });
            }
            const g = groups.get(key);
            g.quantity += Number(item.quantity) || 0;
            g.total_price += Number(item.total_price) || 0;
            g.vat_amount += Number(item.vat_amount) || 0;
        }
        return [...groups.values()];
    };

    const getProductInfo = (item: any) => {
        if (item.BranchProcessedProduct) {
            const bpp = item.BranchProcessedProduct;
            return {
                id: bpp.processed_ginseng_product_id,
                name: bpp.product?.name || `Product #${bpp.processed_ginseng_product_id}`,
                images: bpp.product?.images || [],
                unitPrice: item.unit_price || bpp.price || 0,
                branch: bpp.Branch || null,
            };
        }

        if (item.Product) {
            return {
                id: item.Product.id,
                name: item.Product.name,
                images: item.Product.images || [],
                unitPrice: item.unit_price || item.Product.price || 0,
                branch: null,
            };
        }

        if (item.ProcessedGinsengProduct) {
            return {
                id: item.ProcessedGinsengProduct.id,
                name: item.ProcessedGinsengProduct.name,
                images: item.ProcessedGinsengProduct.images || [],
                unitPrice: item.unit_price || item.ProcessedGinsengProduct.price || 0,
                branch: null,
            };
        }

        return {
            id: item.product_id,
            name: `#${item.product_id}`,
            images: [],
            unitPrice: item.unit_price || 0,
            branch: null,
        };
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{t('admin.orders.detailTitle', { orderNo: order?.order_no })}</DialogTitle>
                </DialogHeader>

                {order && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">{t('admin.orders.detail.orderInfoTitle')}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.orderNo')}</span>
                                        <span className="font-mono">{order.order_no ?? order.id}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.customer')}</span>
                                        <span className="font-medium text-right">
                                            {order.customer_name || order.User?.full_name || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <span className="text-muted-foreground">Email khách hàng</span>
                                        <span className="font-medium text-right break-all">
                                            {order.customer_email || order.User?.email || order.user_email || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">SĐT khách hàng</span>
                                        <span className="font-medium text-right">
                                            {order.customer_phone || order.User?.phone || '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.status')}</span>
                                        {getStatusBadge(order.status, t)}
                                    </div>
                                    {order.delivery_status && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Trạng thái giao hàng</span>
                                            {getDeliveryStatusBadge(order.delivery_status)}
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Tạm tính (chưa VAT)</span>
                                        <span>{formatPrice(subtotalValue)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Thuế VAT</span>
                                        <span>{formatPrice(Number(order.vat_amount) || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.shippingFee')}</span>
                                        <span>{formatPrice(order.shipping_fee || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.total')}</span>
                                        <span className="font-semibold text-green-600">{formatPrice(order.total_amount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.paymentMethod')}</span>
                                        <span>{order.payment_method?.name || order.payment_method_name || '-'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t('admin.orders.detail.createdAt')}</span>
                                        <span>{order.created_at ? new Date(order.created_at).toLocaleString() : '-'}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">{t('admin.orders.detail.shippingInfoTitle')}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-muted-foreground">{t('admin.orders.detail.address')}:</span>
                                            <p className="mt-1 whitespace-pre-wrap">{order.shipping_address || '-'}</p>
                                        </div>
                                        {order.note && (
                                            <div>
                                                <span className="text-muted-foreground">{t('admin.orders.detail.note')}:</span>
                                                <p className="mt-1">{order.note}</p>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {((order.items && order.items.length > 0) || (order.OrderItems && order.OrderItems.length > 0)) && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">{t('admin.orders.detail.itemsTitle')}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>{t('admin.orders.table.product')}</TableHead>
                                                <TableHead>{t('admin.orders.table.quantity')}</TableHead>
                                                <TableHead>{t('admin.orders.table.unitPrice')} (gồm VAT)</TableHead>
                                                <TableHead>{t('admin.orders.table.totalPrice')} (gồm VAT)</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {getGroupedItems().map((item: any, index: number) => {
                                                const productInfo = getProductInfo(item);
                                                const qty = Number(item.quantity) || 1;
                                                const lineSubtotal = item.total_price && item.total_price > 0 ? Number(item.total_price) : (productInfo.unitPrice * qty);
                                                const lineTotalWithVat = lineSubtotal + (Number(item.vat_amount) || 0);
                                                const unitPriceWithVat = Math.round(lineTotalWithVat / qty);

                                                return (
                                                    <TableRow key={item.id}>
                                                        <TableCell>
                                                            <div className="flex items-center space-x-3">
                                                                <div className="h-12 w-12 rounded overflow-hidden bg-muted flex items-center justify-center">
                                                                    {productInfo.images && productInfo.images.length > 0 ? (
                                                                        <img src={productInfo.images[0]} className="h-full w-full object-cover" alt={String(productInfo.name)} />
                                                                    ) : (
                                                                        <div className="text-muted-foreground text-xs">No Image</div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <div className="font-medium line-clamp-2">{productInfo.name}</div>
                                                                    <div className="text-xs text-muted-foreground">ID: {productInfo.id}</div>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>{item.quantity}</TableCell>
                                                        <TableCell>{formatPrice(unitPriceWithVat)}</TableCell>
                                                        <TableCell className="font-semibold">{formatPrice(lineTotalWithVat)}</TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
