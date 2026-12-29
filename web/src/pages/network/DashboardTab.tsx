import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Users, UserPlus, TrendingUp, Coins, Loader2, Store, Search, Crown } from "lucide-react";
import { networkApi, usersApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useMoney } from "./shared";

const Kpi = ({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) => (
    <Card className="p-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
            {icon} {label}
        </div>
        <div className="mt-1 text-2xl font-bold">{value}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </Card>
);

export default function DashboardTab() {
    const { t } = useTranslation();
    const money = useMoney();
    const { user } = useAuth();
    const { toast } = useToast();
    const qc = useQueryClient();
    const isAdmin = user?.role === "admin" || user?.role === "staff";

    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);

    const { data, isLoading } = useQuery({
        queryKey: ["network-dashboard"],
        queryFn: () => networkApi.getDashboard(),
    });
    const d = data?.data;

    const { data: searchUserData, isFetching: searching } = useQuery({
        queryKey: ["admin-user-search", searchQuery],
        queryFn: () => usersApi.getUsers({ search: searchQuery, limit: 10 }),
        enabled: isAdmin && searchQuery.length >= 2,
        staleTime: 10000,
    });

    const setTdlMutation = useMutation({
        mutationFn: (id: number) => networkApi.updateMemberRole(id, "tong_dai_ly"),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast({ title: "Đã set Tổng đại lý thành công" });
                qc.invalidateQueries({ queryKey: ["admin-user-search"] });
            } else {
                toast({ title: res?.message || "Lỗi", variant: "destructive" });
            }
        },
        onError: (e: any) => {
            toast({ title: e?.response?.data?.message || "Lỗi khi set TĐL", variant: "destructive" });
        },
    });

    const searchResultsData = searchUserData?.data?.users || [];

    if (isLoading) {
        return (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
            </div>
        );
    }
    if (!d) return <div className="py-16 text-center text-sm text-muted-foreground">{t("common.error")}</div>;

    const num = (n: number) => new Intl.NumberFormat("vi-VN").format(n || 0);

    return (
        <div className="space-y-6">
            <section>
                <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{t("network.people")}</h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Kpi icon={<Users className="h-3.5 w-3.5" />} label={t("network.role.dai_ly")} value={num(d.people.dai_ly)} />
                    <Kpi icon={<Users className="h-3.5 w-3.5" />} label={t("network.role.ctv")} value={num(d.people.ctv)} />
                    <Kpi icon={<Store className="h-3.5 w-3.5" />} label={t("network.customers")} value={num(d.customers.total)} />
                    <Kpi
                        icon={<UserPlus className="h-3.5 w-3.5" />}
                        label={t("network.newMembers")}
                        value={num(d.people.new_this_month)}
                        sub={t("network.todayN", { n: num(d.people.new_today) })}
                    />
                </div>
            </section>

            <section>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                    <TrendingUp className="h-4 w-4" /> {t("network.teamSales")}
                </h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                    <Kpi icon={null} label={t("network.today")} value={money(d.sales.team.today)} />
                    <Kpi icon={null} label={t("network.thisWeek")} value={money(d.sales.team.week)} />
                    <Kpi icon={null} label={t("network.thisMonth")} value={money(d.sales.team.month)} />
                    <Kpi icon={null} label={t("network.thisQuarter")} value={money(d.sales.team.quarter)} />
                    <Kpi icon={null} label={t("network.thisYear")} value={money(d.sales.team.year)} />
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                    {t("network.myPersonalSales")}: <span className="font-medium">{money(d.sales.personal.total)}</span>
                </div>
            </section>

            <section>
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                    <Coins className="h-4 w-4" /> {t("network.myCommission")}
                </h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Kpi icon={null} label={t("network.commPaid")} value={money(d.commission.by_status.paid)} />
                </div>
            </section>

            {isAdmin && (
                <section className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
                    <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                        <Crown className="h-4 w-4" /> Bổ nhiệm thành tổng đại lý
                    </h3>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Tìm user theo tên, SĐT, email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                    {searching && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" /> Đang tìm...
                        </div>
                    )}
                    {searchResultsData.length > 0 && (
                        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                            {searchResultsData.map((u: any) => (
                                <div
                                    key={u.id}
                                    className="flex items-center justify-between rounded-md border bg-white px-3 py-2"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-medium">{u.full_name || u.fullname || "—"}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {u.phone || u.email || `ID: ${u.id}`}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <Badge
                                            variant="outline"
                                            className={
                                                u.agent_role === "tong_dai_ly"
                                                    ? "border-amber-300 bg-amber-100 text-amber-800"
                                                    : ""
                                            }
                                        >
                                            {u.agent_role || "customer"}
                                        </Badge>
                                        {u.agent_role !== "tong_dai_ly" && (
                                            <Button
                                                size="sm"
                                                className="bg-amber-600 hover:bg-amber-700 text-white"
                                                disabled={setTdlMutation.isPending}
                                                onClick={() => setTdlMutation.mutate(u.id)}
                                            >
                                                <Crown className="mr-1 h-3 w-3" /> Bổ nhiệm
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {searchQuery.length >= 2 && !searching && searchResultsData.length === 0 && (
                        <div className="mt-3 text-center text-xs text-muted-foreground">
                            Không tìm thấy user nào
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
