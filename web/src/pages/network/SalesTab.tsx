import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, BarChart3 } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMoney, roleBadgeClass } from "./shared";
import { AgentRole } from "@/lib/api";

type GroupBy = "member" | "product" | "period";

export default function SalesTab() {
    const { t } = useTranslation();
    const money = useMoney();
    const [groupBy, setGroupBy] = useState<GroupBy>("member");

    const { data, isLoading } = useQuery({
        queryKey: ["network-sales", groupBy],
        queryFn: () => networkApi.getSalesReport({ group_by: groupBy }),
    });
    const rows = data?.data?.rows ?? [];

    const tabs: { key: GroupBy; label: string }[] = [
        { key: "member", label: t("network.byMember") },
        { key: "product", label: t("network.byProduct") },
        { key: "period", label: t("network.byPeriod") },
    ];

    return (
        <div className="space-y-4">
            <div className="flex gap-2">
                {tabs.map((tb) => (
                    <Button key={tb.key} variant={groupBy === tb.key ? "default" : "outline"} size="sm" onClick={() => setGroupBy(tb.key)}>
                        {tb.label}
                    </Button>
                ))}
            </div>

            <Card className="overflow-x-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center py-16 text-sm text-muted-foreground">
                        <BarChart3 className="mb-2 h-8 w-8 opacity-40" />
                        {t("network.noData")}
                    </div>
                ) : groupBy === "member" ? (
                    <table className="w-full min-w-[520px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2">{t("network.member")}</th>
                                <th className="p-2">{t("network.role.label")}</th>
                                <th className="p-2 text-right">{t("network.txns")}</th>
                                <th className="p-2 text-right">{t("network.sales")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.user_id} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="p-2">{r.full_name}{r.phone ? <span className="ml-1 text-xs text-muted-foreground">· {r.phone}</span> : null}</td>
                                    <td className="p-2">
                                        <Badge variant="outline" className={`text-[10px] ${roleBadgeClass[r.agent_role as AgentRole] || ""}`}>
                                            {t(`network.role.${r.agent_role}`)}
                                        </Badge>
                                    </td>
                                    <td className="p-2 text-right text-xs">{r.txns}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(r.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : groupBy === "product" ? (
                    <table className="w-full min-w-[420px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2">{t("network.product")}</th>
                                <th className="p-2 text-right">{t("network.quantity")}</th>
                                <th className="p-2 text-right">{t("network.revenue")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={`${r.product_id}-${i}`} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="p-2">{r.name}</td>
                                    <td className="p-2 text-right text-xs">{r.quantity}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(r.revenue)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <table className="w-full min-w-[320px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2">{t("network.month")}</th>
                                <th className="p-2 text-right">{t("network.sales")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.period} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="p-2">{r.period}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(r.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>
        </div>
    );
}
