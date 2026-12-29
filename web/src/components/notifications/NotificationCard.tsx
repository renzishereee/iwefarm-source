import { useMutationHooks } from "@/hooks/useMutationHooks";
import { notificationsApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { getNotificationRedirectPath } from "@/utils/notificationRedirect";
import { formatNotificationTime } from "@/utils/utils";
import { AlertCircle, Bell, CheckCircle, Clock, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface UserNotification {
    id: number;
    title: string;
    body: string;
    type: string;
    is_read: boolean;
    created_at: string;
    action_url?: string | null;
    data?: any;
}

const getNotificationIcon = (type: string) => {
    switch (type) {
        case "new_order":
        case "order_status_updated":
            return <CheckCircle className="h-4 w-4 text-green-600" />;
        case "payment":
            return <AlertCircle className="h-4 w-4 text-blue-600" />;
        case "system":
            return <Info className="h-4 w-4 text-orange-600" />;
        default:
            return <Bell className="h-4 w-4 text-gray-600" />;
    }
};

const getNotificationDetails = (data: any) => {
    if (!data) return [];
    if (Array.isArray(data.details)) {
        return data.details.filter((item) => item?.label && item?.value);
    }

    const fallbackFields = [
        ['Từ', data.fromUserName || data.from_user_name],
        ['Tới', data.toUserName || data.to_user_name],
        ['Sản phẩm/Cây', data.productName || data.product_name || data.product_code],
        ['Đơn hàng', data.orderNo || data.order_no || (data.orderId ? `#${data.orderId}` : null)],
        ['Khuyến mại', data.commission || data.promotion || data.amount],
        ['Giao dịch', data.transactionId ? `#${data.transactionId}` : null],
        ['Giá trị', data.value || data.totalAmount || data.amount],
    ];

    return fallbackFields
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([label, value]) => ({ label, value: String(value) }));
};

const NotificationCard = ({ notification, onNavigate }: { notification: UserNotification; onNavigate?: () => void }) => {
    const navigate = useNavigate();
    const markAsReadMutation = useMutationHooks(
        async (notificationId: number) => {
            return await notificationsApi.markAsRead(notificationId);
        },
        {
            invalidateQueries: ["user-notifications"],
        }
    );

    const handleNotificationClick = (notification: UserNotification) => {
        if (!notification.is_read) {
            markAsReadMutation.mutate(notification.id);
        }

        const redirectPath = getNotificationRedirectPath(notification, "user");
        if (redirectPath) {
            onNavigate?.();
            navigate(redirectPath);
        }
    };

    if (!notification) {
        return null;
    }

    const details = getNotificationDetails(notification.data);

    return (
        <div
            className={cn("p-4 border-b cursor-pointer hover:bg-muted/30 transition-colors", !notification.is_read && "bg-blue-50")}
            onClick={() => handleNotificationClick(notification)}
        >
            <div className="flex gap-3">
                <div className="flex-shrink-0 mt-1">{getNotificationIcon(notification.type)}</div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className={cn("text-sm leading-tight", !notification.is_read && "font-semibold text-foreground")}>
                            {notification.title}
                        </h4>
                        {!notification.is_read && <div className="h-2 w-2 rounded-full bg-blue-600 flex-shrink-0 mt-1.5" />}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-2">{notification.body}</p>
                    {details.length > 0 && (
                        <div className="mb-2 grid grid-cols-1 gap-1 rounded-md bg-muted/40 p-2">
                            {details.slice(0, 8).map((detail, index) => (
                                <div key={`${detail.label}-${index}`} className="flex justify-between gap-3 text-[11px] leading-snug">
                                    <span className="shrink-0 text-muted-foreground">{detail.label}</span>
                                    <span className="min-w-0 truncate text-right font-medium text-foreground">{detail.value}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">{formatNotificationTime(notification.created_at)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NotificationCard;
