import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi, notificationsApi } from '@/lib/api';
import { localizedName } from '@/lib/productName';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, Eye, Package, Truck, CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import OrderDetail from './OrderDetail';
import { useToast } from '@/hooks/use-toast';
import { useRefreshOnMount } from '@/hooks/useRefreshOnMount';

const formatDateWithoutTimezone = (dateString: string): string => {
  const date = new Date(dateString);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const seconds = String(date.getUTCSeconds()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'pending':
      return <Package className="h-4 w-4" />;
    case 'paid':
      return <CheckCircle className="h-4 w-4" />;
    case 'confirmed':
      return <Truck className="h-4 w-4" />;
    case 'cancelled':
      return <XCircle className="h-4 w-4" />;
    case 'processing':
      return <Truck className="h-4 w-4" />;
    case 'refunded':
      return <XCircle className="h-4 w-4" />;
    default:
      return <Package className="h-4 w-4" />;
  }
};

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<string>('product');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [orderNoFilter, setOrderNoFilter] = useState<string>('');
  const [appliedOrderNo, setAppliedOrderNo] = useState<string>('');
  const [startDateFilter, setStartDateFilter] = useState<string>('');
  const [endDateFilter, setEndDateFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{ orderId: number; newStatus: string } | null>(null);

  useRefreshOnMount(['orders']);
  const { t } = useTranslation();

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['orders', page, statusFilter, appliedOrderNo, activeTab, startDateFilter, endDateFilter],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(statusFilter && statusFilter !== 'all' && { status: statusFilter }),
        ...(appliedOrderNo && { order_no: appliedOrderNo }),
        ...(startDateFilter && { start_date: startDateFilter }),
        ...(endDateFilter && { end_date: endDateFilter }),
        type: activeTab,
      };
      return await ordersApi.getOrders(params);
    },
  });

  const exportInvoicesMutation = useMutation({
    mutationFn: async () => {
      const params = {
        ...(statusFilter && statusFilter !== 'all' && { status: statusFilter }),
        ...(appliedOrderNo && { order_no: appliedOrderNo }),
        ...(startDateFilter && { start_date: startDateFilter }),
        ...(endDateFilter && { end_date: endDateFilter }),
        type: activeTab,
      };
      return await ordersApi.exportInvoicesPdf(params);
    },
    onSuccess: () => {
      toast({ title: t('admin.orders.exportPdfSuccess') });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.orders.exportPdfError');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return await ordersApi.updateOrder(id, { status });
    },
    onSuccess: async (res: any, { id, status }) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.orders.updateSuccess') });

      try {
        const orderResponse = await ordersApi.getOrder(id);
        const order = orderResponse?.data;

        if (order && order.user_id) {
          const statusOptions = [
            { value: 'pending', labelKey: 'admin.orders.status.pending' },
            { value: 'paid', labelKey: 'admin.orders.status.paid' },
            { value: 'processing', labelKey: 'admin.orders.status.processing' },
            { value: 'cancelled', labelKey: 'admin.orders.status.cancelled' },
            { value: 'refunded', labelKey: 'admin.orders.status.refunded' },
          ];

          const statusConfig = statusOptions.find(s => s.value === status);
          const statusText = statusConfig ? t(statusConfig.labelKey) : status;

          try {
            await notificationsApi.sendToUser({
              user_id: order.user_id,
              title: t('admin.orders.notifications.statusUpdated'),
              body: t('admin.orders.notifications.statusUpdatedBody', {
                orderNo: order.order_no || `#${id}`,
                status: statusText
              }),
              data: {
                type: 'order_status_updated',
                orderId: id,
                newStatus: status
              }
            });

            toast({
              title: t('admin.orders.notifications.notificationSent'),
              variant: 'default'
            });
          } catch (notifError) {
            console.error('Failed to send notification:', notifError);
            toast({
              title: t('admin.orders.notifications.notificationFailed'),
              variant: 'destructive'
            });
          }
        }
      } catch (orderError) {
        console.error('Failed to fetch order details for notification:', orderError);
      }
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.orders.updateError');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const updateDeliveryStatusMutation = useMutation({
    mutationFn: async ({ id, deliveryStatus }: { id: number; deliveryStatus: string }) => {
      return await ordersApi.updateOrder(id, { delivery_status: deliveryStatus });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || 'Cập nhật trạng thái giao hàng thành công' });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || 'Không thể cập nhật trạng thái giao hàng';
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const handleStatusUpdate = (orderId: number, newStatus: string) => {
    updateOrderMutation.mutate({ id: orderId, status: newStatus });
  };

  const handleDeliveryStatusUpdate = (orderId: number, deliveryStatus: string) => {
    updateDeliveryStatusMutation.mutate({ id: orderId, deliveryStatus });
  };

  const handleStatusChangeRequest = (orderId: number, newStatus: string) => {
    setPendingStatusChange({ orderId, newStatus });
    setConfirmDialogOpen(true);
  };

  const handleConfirmStatusChange = () => {
    if (pendingStatusChange) {
      handleStatusUpdate(pendingStatusChange.orderId, pendingStatusChange.newStatus);
      setConfirmDialogOpen(false);
      setPendingStatusChange(null);
    }
  };

  const handleCancelStatusChange = () => {
    setConfirmDialogOpen(false);
    setPendingStatusChange(null);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const orders = ordersData?.data?.orders || [];
  const pagination = ordersData?.data?.pagination;
  const showDeliveryStatusColumn = activeTab === 'processed_ginseng' || orders.some((order: any) => Boolean(order.delivery_status));

  const orderQuery = useQuery({
    queryKey: ['orders', 'detail', selectedOrderId],
    enabled: !!selectedOrderId,
    queryFn: async () => {
      if (!selectedOrderId) return null;
      return await ordersApi.getOrder(selectedOrderId);
    }
  });

  if (orderQuery.isError) {
    const err: any = orderQuery.error;
    toast({ title: t('common.error'), description: err?.message || t('admin.orders.loadError'), variant: 'destructive' });
  }

  const fetchedOrder = (orderQuery.data as any)?.data || null;

  const statusOptions = [
    { value: 'pending', labelKey: 'admin.orders.status.pending', color: 'orange' },
    { value: 'paid', labelKey: 'admin.orders.status.paid', color: 'green' },
    { value: 'processing', labelKey: 'admin.orders.status.processing', color: 'blue' },
    { value: 'cancelled', labelKey: 'admin.orders.status.cancelled', color: 'red' },
    { value: 'refunded', labelKey: 'admin.orders.status.refunded', color: 'gray' },
  ];

  const typeOptions = [
    { value: 'product', labelKey: 'admin.orders.type.product' },
    { value: 'processed_ginseng', labelKey: 'admin.orders.type.processedGinseng' },
  ];

  const deliveryStatusOptions = [
    { value: 'preparing', label: 'Đang chuẩn bị' },
    { value: 'shipping', label: 'Đang giao' },
    { value: 'delivered', label: 'Đã giao' },
    { value: 'cancelled', label: 'Đã hủy giao' },
  ];

  const renderStatusBadge = (status: string) => {
    const statusConfig = statusOptions.find(s => s.value === status);
    return (
      <Badge variant="outline" className="flex items-center space-x-1">
        {getStatusIcon(status)}
        <span>{statusConfig ? t(statusConfig.labelKey) : status}</span>
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.orders.title')}</h1>
          <p className="text-muted-foreground">{t('admin.orders.description')}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.orders.filters.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">

            <Input
              placeholder={t('admin.orders.filters.orderNoPlaceholder')}
              value={orderNoFilter}
              onChange={(e) => { setOrderNoFilter((e.target as HTMLInputElement).value); setPage(1); }}
              className="w-[640px]"
            />

            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder={t('admin.orders.filters.placeholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.orders.filters.allStatuses')}</SelectItem>
                {statusOptions.map(status => (
                  <SelectItem key={status.value} value={status.value}>
                    {t(status.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={startDateFilter}
              onChange={(e) => { setStartDateFilter((e.target as HTMLInputElement).value); setPage(1); }}
              className="w-[170px]"
            />
            <Input
              type="date"
              value={endDateFilter}
              onChange={(e) => { setEndDateFilter((e.target as HTMLInputElement).value); setPage(1); }}
              className="w-[170px]"
            />
            <Button
              className="bg-gradient-primary"
              variant="ghost"
              onClick={() => {
                setAppliedOrderNo(orderNoFilter.trim());
                setPage(1);
              }}
            >
              {t('common.search') || 'Filter'}
            </Button>
            <Button
              variant="outline"
              onClick={() => exportInvoicesMutation.mutate()}
              disabled={exportInvoicesMutation.isPending}
            >
              <Download className="h-4 w-4 mr-2" />
              {exportInvoicesMutation.isPending ? t('admin.orders.exportingPdf') : t('admin.orders.exportPdf')}
            </Button>

          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={(value) => {
        setActiveTab(value);
        setPage(1);
      }} className="w-full">
        <div className="flex justify-center">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="product">{t('admin.orders.type.product')}</TabsTrigger>
            <TabsTrigger value="processed_ginseng">{t('admin.orders.type.processedGinseng')}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value={activeTab} className="space-y-4 mt-6">

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.orders.listTitle')}</CardTitle>
              <CardDescription>
                {pagination && t('admin.orders.showingResults', { count: orders.length, total: pagination.totalItems })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t('admin.orders.noOrders')}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.orders.table.orderNo')}</TableHead>
                      <TableHead>{t('admin.orders.table.customer')}</TableHead>
                      <TableHead>{t('admin.orders.table.total')}</TableHead>
                      <TableHead>{t('admin.orders.table.paymentMethod')}</TableHead>
                      <TableHead>{t('admin.orders.table.status')}</TableHead>
                      {showDeliveryStatusColumn && (
                        <TableHead>{t('admin.orders.table.deliveryStatus')}</TableHead>
                      )}
                      <TableHead>{t('admin.orders.table.createdAt')}</TableHead>
                      <TableHead>{t('admin.orders.table.note')}</TableHead>
                      <TableHead>{t('admin.orders.table.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order: any) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono font-medium">
                          {order.order_no}
                        </TableCell>
                        <TableCell>{order.customer_name}</TableCell>
                        <TableCell className="font-semibold text-green-600">
                          {formatPrice(order.total_amount)}
                        </TableCell>
                        <TableCell>
                          {order.payment_method ? localizedName(order.payment_method) : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Select value={order.status} onValueChange={(v) => handleStatusChangeRequest(order.id, v)} disabled={order.status === 'paid' || order.status === 'cancelled'}>
                              <SelectTrigger className="w-[160px]" disabled={updateOrderMutation.isPending || order.status === 'paid' || order.status === 'cancelled'}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {statusOptions.map(s => (
                                  <SelectItem key={s.value} value={s.value}>{t(s.labelKey)}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                        {showDeliveryStatusColumn && (
                          <TableCell>
                            {order.delivery_status ? (
                              <Select
                                value={order.delivery_status || 'preparing'}
                                onValueChange={(v) => handleDeliveryStatusUpdate(order.id, v)}
                                disabled={order.status !== 'paid' || updateDeliveryStatusMutation.isPending}
                              >
                                <SelectTrigger className="w-[160px]" disabled={order.status !== 'paid' || updateDeliveryStatusMutation.isPending}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {deliveryStatusOptions.map(s => (
                                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : '-'}
                          </TableCell>
                        )}
                        <TableCell>
                          {formatDateWithoutTimezone(order.created_at)}
                        </TableCell>
                        <TableCell>
                          {order.note ? order.note.slice(0, 50) : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                setIsDetailsOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>

                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {pagination && pagination.totalPages > 1 && (
                <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                size="sm"
              />
            </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <OrderDetail
        open={isDetailsOpen}
        onOpenChange={(open) => {
          setIsDetailsOpen(open);
          if (!open) {
            setSelectedOrderId(null);
          }
        }}
        order={fetchedOrder}
      />

      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('admin.orders.confirmStatusChange') || 'Xác nhận thay đổi trạng thái'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('admin.orders.confirmStatusChangeMessage') || 'Bạn chắc chắn muốn thay đổi trạng thái đơn hàng này?'}
            </p>
            {pendingStatusChange && (
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm font-medium">
                  {t('admin.orders.newStatus') || 'Trạng thái mới'}: <strong>{t(`admin.orders.status.${pendingStatusChange.newStatus}`) || pendingStatusChange.newStatus}</strong>
                </p>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={handleCancelStatusChange}
                disabled={updateOrderMutation.isPending}
              >
                {t('common.cancel') || 'Hủy'}
              </Button>
              <Button
                onClick={handleConfirmStatusChange}
                disabled={updateOrderMutation.isPending}
                className="bg-gradient-primary"
              >
                {updateOrderMutation.isPending ? t('common.loading') || 'Đang xử lý...' : t('common.confirm') || 'Xác nhận'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
