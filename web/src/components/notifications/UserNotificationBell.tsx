import React, { useState, useRef, useEffect } from "react";
import { Bell, CheckCircle, AlertCircle, Info, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";
import { useTranslation } from "react-i18next";
import { formatDistance } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { vi, enUS } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useFirebaseNotifications } from "@/hooks/useFirebaseNotifications";
import { showFirebaseToast } from "./FirebaseToast";
import NotificationCard from "./NotificationCard";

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

export default function UserNotificationBell() {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();
    const scrollRef = useRef<HTMLDivElement>(null);

    const { error } = useFirebaseNotifications();

    const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
        queryKey: ["user-notifications", user?.id],
        queryFn: async ({ pageParam = 1 }) => {
            const response = await notificationsApi.getUserNotifications({
                page: pageParam,
                limit: 50,
            });
            return response?.data;
        },
        getNextPageParam: (lastPage) => {
            if (!lastPage?.pagination) {
                return undefined;
            }
            const { currentPage, totalPages } = lastPage.pagination;
            if (currentPage < totalPages) {
                return currentPage + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        enabled: Boolean(user?.id),
    });

    const notifications = data?.pages.flatMap((page) => page?.notifications || []) || [];

    const markAsReadMutation = useMutation({
        mutationFn: async (notificationId: number) => {
            return await notificationsApi.markAsRead(notificationId);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["user-notifications"] });
        },
    });

    const markAllAsReadMutation = useMutation({
        mutationFn: async () => {
            return await notificationsApi.markAllAsRead();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["user-notifications"] });
        },
    });

    const unreadCount = Array.isArray(notifications) ? notifications.filter((n: UserNotification) => !n.is_read)?.length : 0;

    useEffect(() => {
        const scrollElement = scrollRef.current;
        if (!scrollElement) return;

        const scrollableDiv = scrollElement.querySelector("[data-radix-scroll-area-viewport]");
        if (!scrollableDiv) return;

        const handleScroll = () => {
            const isNearBottom = scrollableDiv.scrollHeight - scrollableDiv.scrollTop - scrollableDiv.clientHeight < 100;

            if (isNearBottom && hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        };

        scrollableDiv.addEventListener("scroll", handleScroll);
        return () => scrollableDiv.removeEventListener("scroll", handleScroll);
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const formatNotificationTime = (dateString: string) => {
        if (!dateString) return "";

        try {
            const notificationDate = new Date(dateString);
            const locale = i18n.language === "vi" ? vi : enUS;
            return formatDistance(notificationDate, new Date(), {
                addSuffix: true,
                locale,
            });
        } catch (error) {
            return "";
        }
    };

    const handleNotificationClick = (notification: UserNotification) => {
        if (!notification.is_read) {
            markAsReadMutation.mutate(notification.id);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="relative rounded-full w-12 h-12 flex items-center justify-center p-0 ml-2">
                    <Bell className="h-9 w-9" />
                    {unreadCount > 0 && (
                        <Badge
                            variant="destructive"
                            className="absolute opacity-1 -right-2 -top-1 h-7 w-7 rounded-full p-0 text-xs flex items-center justify-center"
                        >
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </Badge>
                    )}
                    {error && <div className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-red-500"></div>}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-96 p-0" align="end">
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{t("notification.title")}</h3>
                        {unreadCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAllAsReadMutation.mutate()}
                                disabled={markAllAsReadMutation.isPending}
                                className="text-xs"
                            >
                                {t("notification.markAllRead")}
                            </Button>
                        )}
                    </div>
                </div>

                <ScrollArea ref={scrollRef} className="h-[500px]">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-20">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                        </div>
                    ) : Array.isArray(notifications) && notifications.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground">
                            <Bell className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                            <p>{t("notification.empty")}</p>
                        </div>
                    ) : (
                        <div className="space-y-0">
                            {Array.isArray(notifications) &&
                                notifications.map((notification: UserNotification) => (
                                    <NotificationCard key={notification.id} notification={notification} onNavigate={() => setOpen(false)} />
                                ))}
                            {isFetchingNextPage && (
                                <div className="flex justify-center items-center p-4">
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                                </div>
                            )}
                        </div>
                    )}
                </ScrollArea>

            </PopoverContent>
        </Popover>
    );
}
