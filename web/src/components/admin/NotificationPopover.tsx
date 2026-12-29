import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Bell,
    Clock,
    User,
    Users,
    CheckCircle,
    AlertCircle,
    Info,
    MoreHorizontal,
    TreePine,
    DollarSign
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDistance } from 'date-fns';
import { vi, enUS } from 'date-fns/locale';
import { Link, useNavigate } from 'react-router-dom';
import { notificationsApi } from '@/lib/api';
import { getNotificationRedirectPath } from '@/utils/notificationRedirect';

interface Notification {
    id: number;
    title: string;
    body: string;
    type: 'new_order' | 'order_status_updated' | 'user_registered' | 'system' | 'plant_transfer' | 'money_transfer' | 'other';
    recipient_type: 'user' | 'broadcast' | 'admin';
    sent_at: string;
    is_read: boolean;
    action_url?: string | null;
    data?: any;
}

const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'new_order':
            return <CheckCircle className="h-4 w-4 text-green-600" />;
        case 'order_status_updated':
            return <AlertCircle className="h-4 w-4 text-blue-600" />;
        case 'user_registered':
            return <User className="h-4 w-4 text-purple-600" />;
        case 'plant_transfer':
            return <TreePine className="h-4 w-4 text-green-500" />;
        case 'money_transfer':
            return <DollarSign className="h-4 w-4 text-yellow-600" />;
        case 'system':
            return <Info className="h-4 w-4 text-orange-600" />;
        default:
            return <Bell className="h-4 w-4 text-gray-600" />;
    }
};

interface NotificationPopoverProps {
    children: React.ReactNode;
}

export default function NotificationPopover({ children }: NotificationPopoverProps) {
    const { t, i18n } = useTranslation();
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const markAsReadMutation = useMutation({
        mutationFn: (notificationId: number) => notificationsApi.markAsRead(notificationId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notification-stats'] });
            queryClient.invalidateQueries({ queryKey: ['all-notifications'] });
        },
    });

    const { data: statsData } = useQuery({
        queryKey: ['notification-stats'],
        queryFn: () => notificationsApi.stats(),
        enabled: open,
        staleTime: 60000,
    });

    const { data: notificationsData, isLoading } = useQuery({
        queryKey: ['all-notifications'],
        queryFn: () => notificationsApi.getAll({ limit: 5 }),
        enabled: open,
        refetchInterval: open ? 30000 : false,
    });

    const notifications: Notification[] = notificationsData?.data || [];
    const unreadCount = statsData?.data?.unread || 0;

    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const locale = i18n.language === 'vi' ? vi : enUS;
        return formatDistance(date, new Date(), { addSuffix: true, locale });
    };

    const handleNotificationClick = (notification: Notification) => {
        if (!notification.is_read) {
            markAsReadMutation.mutate(notification.id);
        }

        const redirectPath = getNotificationRedirectPath(notification, 'admin');
        if (redirectPath) {
            setOpen(false);
            navigate(redirectPath);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <div className="relative">
                    {children}
                    {unreadCount > 0 && (
                        <span className="absolute -right-1 -top-1 h-3 w-3 md:h-4 md:w-4 rounded-full bg-destructive text-[10px] md:text-xs text-destructive-foreground flex items-center justify-center">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{t('admin.notifications.title')}</h4>
                            {statsData?.data?.total && (
                                <span className="text-xs text-muted-foreground">
                                    ({statsData.data.total} {t('admin.notifications.total')})
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                                {unreadCount} {t('common.new')}
                            </Badge>
                        )}
                    </div>
                </div>

                <ScrollArea className="max-h-80">
                    {isLoading ? (
                        <div className="flex justify-center py-6">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground">
                            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">{t('admin.notifications.noNotifications')}</p>
                        </div>
                    ) : (
                        <div className="p-2">
                            {notifications.map((notification, index) => (
                                <div key={notification.id}>
                                    <div
                                        className={`flex items-start space-x-3 p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors ${!notification.is_read ? 'bg-muted/30' : ''
                                            }`}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <div className="flex-shrink-0 mt-0.5">
                                            {getNotificationIcon(notification.type)}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between">
                                                <div className="min-w-0 flex-1">
                                                    <p className={`text-sm ${!notification.is_read ? 'font-semibold' : 'font-medium'} truncate`}>
                                                        {notification.title}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                                        {notification.body}
                                                    </p>
                                                    <div className="flex items-center text-xs text-muted-foreground mt-2">
                                                        <Clock className="h-3 w-3 mr-1" />
                                                        {formatTimeAgo(notification.sent_at)}
                                                    </div>
                                                </div>

                                                {!notification.is_read && (
                                                    <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0 mt-2 ml-2"></div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {index < notifications.length - 1 && <Separator className="my-1" />}
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>

                {notifications.length > 0 && (
                    <>
                        <Separator />
                        <div className="p-2">
                            <Button
                                variant="ghost"
                                className="w-full justify-center text-sm"
                                asChild
                                onClick={() => setOpen(false)}
                            >
                                <Link to="/dashboard/notifications">
                                    <MoreHorizontal className="h-4 w-4 mr-2" />
                                    {t('admin.notifications.viewAll')}
                                </Link>
                            </Button>
                        </div>
                    </>
                )}
            </PopoverContent>
        </Popover>
    );
}
