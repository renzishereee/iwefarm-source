import { useState, useCallback } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import InfiniteScrollList from '@/components/ui/infinite-scroll-list';
import {
    Bell,
    Clock,
    User,
    Users,
    Search,
    Filter,
    Calendar,
    CheckCircle,
    AlertCircle,
    Info,
    Loader2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDistance } from 'date-fns';
import { vi, enUS } from 'date-fns/locale';

interface Notification {
    id: number;
    title: string;
    body: string;
    type: 'new_order' | 'order_status_updated' | 'user_registered' | 'system' | 'other';
    recipient_type: 'user' | 'broadcast' | 'admin';
    recipient_id?: number;
    data?: any;
    sent_at: string;
    status: 'sent' | 'delivered' | 'failed';
    User?: {
        id: number;
        email: string;
        full_name?: string;
    };
}

const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'new_order':
            return <CheckCircle className="h-4 w-4 text-green-600" />;
        case 'order_status_updated':
            return <AlertCircle className="h-4 w-4 text-blue-600" />;
        case 'user_registered':
            return <User className="h-4 w-4 text-purple-600" />;
        case 'system':
            return <Info className="h-4 w-4 text-orange-600" />;
        default:
            return <Bell className="h-4 w-4 text-gray-600" />;
    }
};

const getStatusBadge = (status: string, t: (key: string) => string) => {
    const statusConfig = {
        sent: { variant: 'secondary' as const, label: t('admin.notifications.status.sent') },
        delivered: { variant: 'default' as const, label: t('admin.notifications.status.delivered') },
        failed: { variant: 'destructive' as const, label: t('admin.notifications.status.failed') },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.sent;
    return (
        <Badge variant={config.variant}>
            {config.label}
        </Badge>
    );
};

export default function NotificationHistoryPage() {
    const { t, i18n } = useTranslation();
    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const limit = 20;

    const { data: statsData, isLoading: isStatsLoading } = useQuery({
        queryKey: ['notification-stats'],
        queryFn: () => notificationsApi.stats(),
        staleTime: 60000,
    });

    const generateMockNotifications = (page: number): Notification[] => {
        const baseNotifications = [
            {
                title: t('admin.orders.notifications.newOrderTitle'),
                body: (orderNo: string, email: string, amount: string) =>
                    t('admin.orders.notifications.newOrderBody', { orderNo, customerEmail: email, totalAmount: amount }),
                type: 'new_order' as const,
                status: 'delivered' as const,
            },
            {
                title: t('admin.orders.notifications.statusUpdated'),
                body: (orderNo: string, status: string) =>
                    t('admin.orders.notifications.statusUpdatedBody', { orderNo, status }),
                type: 'order_status_updated' as const,
                status: 'delivered' as const,
            },
            {
                title: 'Người dùng mới đăng ký',
                body: (email: string) => `Có người dùng mới đăng ký: ${email}`,
                type: 'user_registered' as const,
                status: 'sent' as const,
            },
            {
                title: 'Thông báo hệ thống',
                body: () => 'Hệ thống đã được cập nhật thành công',
                type: 'system' as const,
                status: 'delivered' as const,
            },
        ];

        return Array.from({ length: limit }, (_, index) => {
            const globalIndex = (page - 1) * limit + index;
            const template = baseNotifications[globalIndex % baseNotifications.length];
            const orderNo = `#${12345 + globalIndex}`;
            const email = `customer${globalIndex + 1}@example.com`;
            const amount = `${(1500000 + globalIndex * 100000).toLocaleString()} VND`;
            const status = globalIndex % 3 === 0 ? 'sent' : globalIndex % 3 === 1 ? 'delivered' : 'failed';

            return {
                id: globalIndex + 1,
                title: template.title,
                body: typeof template.body === 'function'
                    ? template.body(orderNo, email, amount)
                    : template.body,
                type: template.type,
                recipient_type: template.type === 'new_order' || template.type === 'system' ? 'broadcast' as const : 'user' as const,
                recipient_id: template.type !== 'new_order' && template.type !== 'system' ? globalIndex + 1 : undefined,
                data: {
                    type: template.type,
                    orderId: template.type.includes('order') ? 12345 + globalIndex : undefined,
                    customerEmail: email,
                    totalAmount: template.type === 'new_order' ? 1500000 + globalIndex * 100000 : undefined,
                },
                sent_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
                status: status as 'sent' | 'delivered' | 'failed',
                User: {
                    id: globalIndex + 1,
                    email: email,
                    full_name: `Người dùng ${globalIndex + 1}`,
                },
            };
        });
    };

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        error,
    } = useInfiniteQuery({
        queryKey: ['admin-notifications', typeFilter, statusFilter, searchTerm],
        queryFn: async ({ pageParam = 1 }) => {
            try {
                return await notificationsApi.getHistory({
                    page: pageParam,
                    limit,
                    type: typeFilter !== 'all' ? typeFilter : undefined,
                    status: statusFilter !== 'all' ? statusFilter : undefined,
                    search: searchTerm || undefined
                });
            } catch (error) {
                console.error('Failed to fetch notification history:', error);
                await new Promise(resolve => setTimeout(resolve, 500));

                const notifications = generateMockNotifications(pageParam);
                const hasMore = pageParam < 5;

                return {
                    data: {
                        notifications,
                        pagination: {
                            page: pageParam,
                            limit,
                            total: hasMore ? 100 : (pageParam - 1) * limit + notifications.length,
                            totalPages: hasMore ? 5 : pageParam,
                            hasNextPage: hasMore,
                        }
                    }
                };
            }
        },
        getNextPageParam: (lastPage) => {
            const pagination = lastPage.data.pagination;
            return pagination.hasNextPage ? pagination.page + 1 : undefined;
        },
        initialPageParam: 1,
    });

    const allNotifications = data?.pages.flatMap(page => page.data.notifications) || [];

    const filteredNotifications = allNotifications.filter((notification) => {
        const matchesSearch = searchTerm === '' ||
            notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            notification.body.toLowerCase().includes(searchTerm.toLowerCase()) ||
            notification.User?.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesType = typeFilter === 'all' || notification.type === typeFilter;
        const matchesStatus = statusFilter === 'all' || notification.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
    });

    const handleNotificationClick = (notification: Notification) => {
        setSelectedNotification(notification);
        setIsDetailOpen(true);
    };

    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const locale = i18n.language === 'vi' ? vi : enUS;
        return formatDistance(date, new Date(), { addSuffix: true, locale });
    };

    const NotificationItem = ({ notification }: { notification: Notification }) => (
        <div
            className="flex items-start space-x-4 p-4 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors border"
            onClick={() => handleNotificationClick(notification)}
        >
            <div className="flex-shrink-0 mt-1">
                {getNotificationIcon(notification.type)}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-medium truncate">{notification.title}</h4>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                        {getStatusBadge(notification.status, t)}
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Clock className="h-3 w-3 mr-1" />
                            {formatTimeAgo(notification.sent_at)}
                        </div>
                    </div>
                </div>

                <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                    {notification.body}
                </p>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    {notification.recipient_type === 'broadcast' ? (
                        <div className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            <span>{t('admin.notifications.recipientTypes.broadcast')}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>{notification.User?.email || t('admin.notifications.recipientTypes.user')}</span>
                        </div>
                    )}

                    <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(notification.sent_at).toLocaleDateString('vi-VN')}</span>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin.notifications.title')}</h1>
                    <p className="text-muted-foreground">{t('admin.notifications.description')}</p>
                    {statsData?.data && !isStatsLoading && (
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                            <span>{t('admin.notifications.total')}: {statsData.data.total}</span>
                            {statsData.data.unread > 0 && (
                                <span className="text-orange-600">Chưa đọc: {statsData.data.unread}</span>
                            )}
                            {statsData.data.byStatus && (
                                <>
                                    <span className="text-green-600">Đã gửi: {statsData.data.byStatus.sent || 0}</span>
                                    <span className="text-blue-600">Đã nhận: {statsData.data.byStatus.delivered || 0}</span>
                                    {statsData.data.byStatus.failed > 0 && (
                                        <span className="text-red-600">Thất bại: {statsData.data.byStatus.failed}</span>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Filter className="h-5 w-5" />
                        {t('admin.notifications.filters.title')}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">{t('admin.notifications.filters.search')}</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('admin.notifications.filters.searchPlaceholder')}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">{t('admin.notifications.filters.type')}</label>
                            <Select value={typeFilter} onValueChange={setTypeFilter}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('admin.notifications.filters.allTypes')}</SelectItem>
                                    <SelectItem value="new_order">{t('admin.notifications.types.newOrder')}</SelectItem>
                                    <SelectItem value="order_status_updated">{t('admin.notifications.types.orderStatusUpdated')}</SelectItem>
                                    <SelectItem value="user_registered">{t('admin.notifications.types.userRegistered')}</SelectItem>
                                    <SelectItem value="system">{t('admin.notifications.types.system')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">{t('admin.notifications.filters.status')}</label>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('admin.notifications.filters.allStatuses')}</SelectItem>
                                    <SelectItem value="sent">{t('admin.notifications.status.sent')}</SelectItem>
                                    <SelectItem value="delivered">{t('admin.notifications.status.delivered')}</SelectItem>
                                    <SelectItem value="failed">{t('admin.notifications.status.failed')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Bell className="h-5 w-5" />
                            {t('admin.notifications.listTitle')}
                        </div>
                        <Badge variant="outline">
                            {filteredNotifications.length} {t('admin.notifications.total')}
                        </Badge>
                    </CardTitle>
                    <CardDescription>
                        {hasNextPage && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Info className="h-4 w-4" />
                                {t('admin.notifications.scrollToLoadMore')}
                            </div>
                        )}
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <ScrollArea className="h-[600px] px-6">
                        {isLoading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            </div>
                        ) : error ? (
                            <div className="text-center py-8">
                                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                                <p className="text-destructive">{t('admin.notifications.loadError')}</p>
                            </div>
                        ) : filteredNotifications.length === 0 ? (
                            <div className="text-center py-8">
                                <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                <p className="text-muted-foreground">{t('admin.notifications.noNotifications')}</p>
                            </div>
                        ) : (
                            <div className="space-y-4 pb-4">
                                {filteredNotifications.map((notification) => (
                                    <NotificationItem key={notification.id} notification={notification} />
                                ))}

                                <div className="flex justify-center py-4">
                                    {hasNextPage ? (
                                        <Button
                                            variant="outline"
                                            onClick={() => fetchNextPage()}
                                            disabled={isFetchingNextPage}
                                            className="flex items-center gap-2"
                                        >
                                            {isFetchingNextPage ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    {t('admin.notifications.loading')}
                                                </>
                                            ) : (
                                                <>
                                                    <Bell className="h-4 w-4" />
                                                    {t('admin.notifications.loadMore')}
                                                </>
                                            )}
                                        </Button>
                                    ) : filteredNotifications.length > 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            {t('admin.notifications.allLoaded')}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Bell className="h-5 w-5" />
                            {t('admin.notifications.detailTitle')}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedNotification && (
                        <ScrollArea className="max-h-[60vh]">
                            <div className="space-y-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3">
                                        {getNotificationIcon(selectedNotification.type)}
                                        <div>
                                            <h3 className="font-semibold">{selectedNotification.title}</h3>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {formatTimeAgo(selectedNotification.sent_at)}
                                            </p>
                                        </div>
                                    </div>
                                    {getStatusBadge(selectedNotification.status, t)}
                                </div>

                                <Separator />

                                <div className="space-y-3">
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">
                                            {t('admin.notifications.detail.message')}
                                        </label>
                                        <p className="mt-1">{selectedNotification.body}</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">
                                                {t('admin.notifications.detail.type')}
                                            </label>
                                            <p className="mt-1 capitalize">{selectedNotification.type.replace('_', ' ')}</p>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">
                                                {t('admin.notifications.detail.recipient')}
                                            </label>
                                            <p className="mt-1">
                                                {selectedNotification.recipient_type === 'broadcast'
                                                    ? t('admin.notifications.recipientTypes.broadcast')
                                                    : selectedNotification.User?.email || t('admin.notifications.recipientTypes.user')
                                                }
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">
                                            {t('admin.notifications.detail.sentAt')}
                                        </label>
                                        <p className="mt-1">{new Date(selectedNotification.sent_at).toLocaleString('vi-VN')}</p>
                                    </div>

                                    {selectedNotification.data && (
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">
                                                {t('admin.notifications.detail.data')}
                                            </label>
                                            <pre className="mt-1 p-3 bg-muted rounded-lg text-xs overflow-auto">
                                                {JSON.stringify(selectedNotification.data, null, 2)}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </ScrollArea>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}