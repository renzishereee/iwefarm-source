import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Edit, Trash2, Settings, Key, FileText, Smartphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import SettingAction from "./SettingAction";
import SiteContentEditor from "./SiteContentEditor";
import MaintenanceControl from "./MaintenanceControl";

const FORCE_UPDATE_SETTINGS = [
    {
        key: "force_update_enabled",
        value: "true",
        type: "boolean",
        description: "Bật/tắt kiểm tra bắt buộc cập nhật ứng dụng mobile",
    },
    {
        key: "android_min_build",
        value: "25",
        type: "number",
        description: "Android versionCode nhỏ hơn số này sẽ bị bắt cập nhật. Bản production 1.0.6 hiện là versionCode 25.",
    },
    {
        key: "ios_min_build",
        value: "202606100003",
        type: "number",
        description: "iOS CFBundleVersion nhỏ hơn số này sẽ bị bắt cập nhật",
    },
    {
        key: "force_update_title",
        value: "Cần cập nhật ứng dụng",
        type: "string",
        description: "Tiêu đề hiển thị trên màn hình bắt buộc cập nhật",
    },
    {
        key: "force_update_message",
        value: "Vui lòng cập nhật phiên bản mới nhất để tiếp tục sử dụng iWE FARM.",
        type: "string",
        description: "Nội dung hiển thị trên màn hình bắt buộc cập nhật",
    },
    {
        key: "android_store_url",
        value: "https://play.google.com/store/apps/details?id=com.enochtech.samngoclinh.android",
        type: "string",
        description: "Link Google Play dùng cho nút cập nhật Android",
    },
    {
        key: "ios_store_url",
        value: "https://apps.apple.com/vn/app/iwe-farm/id6753269856",
        type: "string",
        description: "Link App Store dùng cho nút cập nhật iOS",
    },
];

export default function SettingsPage() {
    const { t } = useTranslation();
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [isActionOpen, setIsActionOpen] = useState(false);
    const [editingSetting, setEditingSetting] = useState<any>(null);

    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: settingsData, isLoading } = useQuery({
        queryKey: ["settings", page, search],
        queryFn: async () => {
            return await settingsApi.getSettings({ page: 1, limit: 1000 });
        },
    });

    const deleteSettingMutation = useMutation({
        mutationFn: async (key: string) => await settingsApi.deleteSetting(key),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ["settings"] });
            const msg = res?.message || t("admin.settings.deleteSuccess");
            toast({ title: msg });
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t("admin.settings.deleteError");
            toast({ title: t("common.error"), description: errMsg, variant: "destructive" });
        },
    });

    const upsertForceUpdateMutation = useMutation({
        mutationFn: async () => {
            const existingByKey = new Map((settingsData?.data || []).map((setting: any) => [setting.key, setting]));
            await Promise.all(
                FORCE_UPDATE_SETTINGS.map((setting) => {
                    const existing = existingByKey.get(setting.key);
                    const payload = {
                        value: setting.value,
                        description: setting.description,
                        is_public: true,
                        type: setting.type,
                    };

                    if (existing) {
                        return settingsApi.updateSetting(setting.key, payload);
                    }

                    return settingsApi.createSetting({
                        key: setting.key,
                        ...payload,
                    });
                })
            );
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["settings"] });
            toast({ title: "Đã đồng bộ cấu hình Force Update" });
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || "Không thể tạo cấu hình Force Update";
            toast({ title: t("common.error"), description: errMsg, variant: "destructive" });
        },
    });

    const handleEdit = (setting: any) => {
        setEditingSetting(setting);
        setIsActionOpen(true);
    };

    const handleActionClose = () => {
        setIsActionOpen(false);
        setEditingSetting(null);
    };

    const handleCreate = () => {
        setEditingSetting(null);
        setIsActionOpen(true);
    };

    const settings = settingsData?.data || [];
    const filteredSettings = settings.filter(
        (setting: any) =>
            setting.key?.toLowerCase().includes(search.toLowerCase()) || setting.description?.toLowerCase().includes(search.toLowerCase())
    );

    const groupedSettings = filteredSettings.reduce((groups: any, setting: any) => {
        const type = setting.type || "general";
        if (!groups[type]) {
            groups[type] = [];
        }
        groups[type].push(setting);
        return groups;
    }, {});

    const getSettingIcon = (key: string) => {
        if (key?.includes("api") || key?.includes("key")) return <Key className="h-5 w-5 text-blue-500" />;
        if (key?.includes("config") || key?.includes("setting")) return <Settings className="h-5 w-5 text-green-500" />;
        return <FileText className="h-5 w-5 text-gray-500" />;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t("admin.settings.title")}</h1>
                    <p className="text-muted-foreground">{t("admin.settings.description")}</p>
                </div>
            </div>

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">{t("admin.settings.generalSettings")}</h2>
                    <Button className="bg-gradient-primary" onClick={handleCreate}>
                        <Plus className="mr-2 h-4 w-4" />
                        {t("admin.settings.add")}
                    </Button>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Smartphone className="h-5 w-5 text-primary" />
                            Force Update Mobile App
                        </CardTitle>
                        <CardDescription>
                            Đồng bộ các public settings để web admin và app iOS/Android dùng cùng một flow chặn phiên bản cũ.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="text-sm text-muted-foreground">
                            Keys: <code>force_update_enabled</code>, <code>android_min_build</code>, <code>ios_min_build</code>, store URLs.
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => upsertForceUpdateMutation.mutate()}
                            disabled={upsertForceUpdateMutation.isPending || isLoading}
                        >
                            {upsertForceUpdateMutation.isPending ? "Đang đồng bộ..." : "Đồng bộ Force Update"}
                        </Button>
                    </CardContent>
                </Card>

                <MaintenanceControl />

                <SiteContentEditor />

                <Card>
                    <CardHeader>
                        <CardTitle>{t("admin.settings.filters.title")}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t("admin.settings.filters.searchPlaceholder")}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("admin.settings.listTitle")}</CardTitle>
                        <CardDescription>{t("admin.settings.showing", { count: filteredSettings.length, total: settings.length })}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="flex justify-center py-8">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            </div>
                        ) : filteredSettings.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">{t("admin.settings.noSettings")}</div>
                        ) : (
                            <>
                                <div className="hidden md:block space-y-6">
                                    {Object.entries(groupedSettings).map(([type, typeSettings]: [string, any]) => (
                                        <div key={type}>
                                            <h3 className="text-lg font-semibold mb-3 capitalize">
                                                {type === "general"
                                                    ? t("admin.settings.types.general")
                                                    : type === "image"
                                                    ? t("admin.settings.types.image")
                                                    : type}
                                            </h3>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead className="w-[200px]">{t("admin.settings.fields.key")}</TableHead>
                                                        <TableHead>{t("admin.settings.fields.value")}</TableHead>
                                                        <TableHead>{t("admin.settings.fields.description")}</TableHead>
                                                        <TableHead className="w-[100px]">{t("common.actions")}</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {typeSettings.map((setting: any) => (
                                                        <TableRow key={setting.key}>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    {getSettingIcon(setting.key)}
                                                                    <code className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                                                                        {setting.key}
                                                                    </code>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="max-w-xs">
                                                                    {setting.type === "image" && setting.value ? (
                                                                        <div className="flex items-center gap-2">
                                                                            <img
                                                                                src={setting.value}
                                                                                alt={setting.key}
                                                                                className="w-16 h-16 object-cover rounded border"
                                                                                onError={(e) => {
                                                                                    (e.target as HTMLImageElement).style.display = "none";
                                                                                }}
                                                                            />
                                                                            <span className="text-xs text-muted-foreground">
                                                                                {setting.value.length > 30
                                                                                    ? `${setting.value.substring(0, 30)}...`
                                                                                    : setting.value}
                                                                            </span>
                                                                        </div>
                                                                    ) : setting.value ? (
                                                                        <span className="text-sm break-all">
                                                                            {setting.value.length > 50
                                                                                ? `${setting.value.substring(0, 50)}...`
                                                                                : setting.value}
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-gray-400 italic">Empty</span>
                                                                    )}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="text-sm text-muted-foreground">
                                                                    {setting.description || "No description"}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex items-center gap-2">
                                                                    <Button variant="ghost" size="sm" onClick={() => handleEdit(setting)}>
                                                                        <Edit className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    ))}
                                </div>

                                <div className="md:hidden space-y-6">
                                    {Object.entries(groupedSettings).map(([type, typeSettings]: [string, any]) => (
                                        <div key={type}>
                                            <h3 className="text-lg font-semibold mb-3 capitalize">
                                                {type === "general"
                                                    ? t("admin.settings.types.general")
                                                    : type === "image"
                                                    ? t("admin.settings.types.image")
                                                    : type}
                                            </h3>
                                            <div className="space-y-4">
                                                {typeSettings.map((setting: any) => (
                                                    <Card key={setting.key}>
                                                        <CardContent className="pt-4">
                                                            <div className="flex items-center justify-between mb-3">
                                                                <div className="flex items-center gap-3">
                                                                    {getSettingIcon(setting.key)}
                                                                    <div>
                                                                        <code className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                                                                            {setting.key}
                                                                        </code>
                                                                    </div>
                                                                </div>
                                                                <div className="flex gap-2">
                                                                    <Button variant="ghost" size="sm" onClick={() => handleEdit(setting)}>
                                                                        <Edit className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                            <div className="space-y-2 text-sm">
                                                                <div>
                                                                    <span className="text-muted-foreground">{t("admin.settings.fields.value")}:</span>
                                                                    <div className="mt-1">
                                                                        {setting.type === "image" && setting.value ? (
                                                                            <div className="flex items-center gap-2">
                                                                                <img
                                                                                    src={setting.value}
                                                                                    alt={setting.key}
                                                                                    className="w-16 h-16 object-cover rounded border"
                                                                                    onError={(e) => {
                                                                                        (e.target as HTMLImageElement).style.display = "none";
                                                                                    }}
                                                                                />
                                                                                <span className="text-xs text-muted-foreground break-all">
                                                                                    {setting.value.length > 50
                                                                                        ? `${setting.value.substring(0, 50)}...`
                                                                                        : setting.value}
                                                                                </span>
                                                                            </div>
                                                                        ) : setting.value ? (
                                                                            <span className="break-all">
                                                                                {setting.value.length > 100
                                                                                    ? `${setting.value.substring(0, 100)}...`
                                                                                    : setting.value}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-gray-400 italic">Empty</span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                {setting.description && (
                                                                    <div>
                                                                        <span className="text-muted-foreground">
                                                                            {t("admin.settings.fields.description")}:
                                                                        </span>
                                                                        <p className="mt-1">{setting.description}</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            <SettingAction
                open={isActionOpen}
                onOpenChange={handleActionClose}
                
                editingSetting={editingSetting}
                onSaved={() => {
                    queryClient.invalidateQueries({ queryKey: ["settings"] });
                    handleActionClose();
                }}
            />
        </div>
    );
}
