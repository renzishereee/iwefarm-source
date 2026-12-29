import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { Bell, CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import InfiniteScrollList from "./infinite-scroll-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

export default function NotificationList({ queryKeyAll, queryFnAll, queryKeyUnread, queryFnUnread, onMarkRead, onDelete, onDeleteAll }) {
    const { t } = useTranslation();
    const [tab, setTab] = useState("all");

    const renderItem = (notification, idx) => (
        <Card key={notification.id} className={`flex items-start gap-4 p-4 mb-2 ${notification.read ? "opacity-60" : "bg-blue-50"}`}>
            <div>
                <Bell className="h-6 w-6 text-blue-500" />
            </div>
            <div className="flex-1">
                <div className="font-semibold">{notification.title}</div>
                <div className="text-muted-foreground text-sm">{notification.body}</div>
                <div className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                        locale: vi,
                    })}
                </div>
            </div>
            <div className="flex flex-col gap-2">
                {!notification.read && (
                    <Button size="icon" variant="ghost" title={t("notification.markRead")} onClick={() => onMarkRead(notification.id)}>
                        <CheckCircle className="h-5 w-5 text-green-500" />
                    </Button>
                )}
                <Button size="icon" variant="ghost" title={t("notification.delete")} onClick={() => onDelete(notification.id)}>
                    <XCircle className="h-5 w-5 text-red-500" />
                </Button>
            </div>
        </Card>
    );

    return (
        <Card>
            <CardHeader className="p-4">
                <CardTitle className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    {t("notification.title")}
                </CardTitle>
            </CardHeader>
            <CardContent className="p-2">
                <Tabs value={tab} onValueChange={setTab} className="w-full">
                    <div className="flex items-center justify-between mb-4 gap-2">
                        <TabsList>
                            <TabsTrigger value="all">{t("notification.all")}</TabsTrigger>
                            <TabsTrigger value="unread">{t("notification.unread")}</TabsTrigger>
                        </TabsList>
                        <Button variant="outline" size="sm" onClick={onDeleteAll}>
                            {t("notification.deleteAll")}
                        </Button>
                    </div>
                    <TabsContent value="all">
                        <InfiniteScrollList
                            queryKey={queryKeyAll}
                            queryFn={queryFnAll}
                            renderItem={renderItem}
                            getItemKey={(item) => item.id}
                            gridClassName="flex flex-col"
                            emptyStateComponent={<div className="text-center text-muted-foreground py-8">{t("notification.empty")}</div>}
                        />
                    </TabsContent>
                    <TabsContent value="unread">
                        <InfiniteScrollList
                            queryKey={queryKeyUnread}
                            queryFn={queryFnUnread}
                            renderItem={renderItem}
                            getItemKey={(item) => item.id}
                            gridClassName="flex flex-col"
                            emptyStateComponent={<div className="text-center text-muted-foreground py-8">{t("notification.emptyUnread")}</div>}
                        />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
