import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Target, CheckCircle2, AlertTriangle, TrendingUp } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useMoney } from "./shared";

const statusMeta: Record<string, { color: string; icon: React.ReactNode; key: string }> = {
    reached: { color: "text-emerald-700 bg-emerald-100 border-emerald-300", icon: <CheckCircle2 className="h-4 w-4" />, key: "network.qStatusReached" },
    near: { color: "text-amber-700 bg-amber-100 border-amber-300", icon: <TrendingUp className="h-4 w-4" />, key: "network.qStatusNear" },
    at_risk: { color: "text-red-700 bg-red-100 border-red-300", icon: <AlertTriangle className="h-4 w-4" />, key: "network.qStatusRisk" },
    on_track: { color: "text-sky-700 bg-sky-100 border-sky-300", icon: <Target className="h-4 w-4" />, key: "network.qStatusOnTrack" },
};

export default function ProgressTab() {
    const { t } = useTranslation();
    const money = useMoney();
    const { data, isLoading } = useQuery({ queryKey: ["network-progress"], queryFn: () => networkApi.getProgress() });
    const p = data?.data;

    if (isLoading) {
        return <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}</div>;
    }
    if (!p?.has_quota) {
        return (
            <Card className="flex flex-col items-center justify-center p-10 text-center text-sm text-muted-foreground">
                <Target className="mb-2 h-8 w-8 opacity-40" />
                {t("network.noQuota")}
            </Card>
        );
    }

    const sm = statusMeta[p.status] || statusMeta.on_track;
    const pct = Math.min(100, p.percent);

    return (
        <div className="mx-auto max-w-2xl space-y-4">
            <Card className="p-6">
                <div className="mb-1 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-primary" />
                        <span className="font-semibold">{t("network.quotaTitle", { period: p.period_key })}</span>
                    </div>
                    <Badge variant="outline" className={`gap-1 ${sm.color}`}>{sm.icon}{t(sm.key)}</Badge>
                </div>
                <div className="mb-3 text-xs text-muted-foreground">{t(`network.role.${p.agent_role}`)}</div>

                <div className="mb-1 flex items-end justify-between">
                    <span className="text-2xl font-bold text-primary">{money(p.achieved)}</span>
                    <span className="text-sm text-muted-foreground">/ {money(p.target)}</span>
                </div>
                <Progress value={pct} className="h-3" />
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                    <span>{p.percent}%</span>
                    <span>{t("network.daysLeftN", { n: p.days_left })}</span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-md border p-3">
                        <div className="text-[10px] uppercase text-muted-foreground">{t("network.qAchieved")}</div>
                        <div className="text-sm font-semibold text-emerald-700">{money(p.achieved)}</div>
                    </div>
                    <div className="rounded-md border p-3">
                        <div className="text-[10px] uppercase text-muted-foreground">{t("network.qRemaining")}</div>
                        <div className="text-sm font-semibold">{money(p.remaining)}</div>
                    </div>
                    <div className="rounded-md border p-3">
                        <div className="text-[10px] uppercase text-muted-foreground">{t("network.qTarget")}</div>
                        <div className="text-sm font-semibold">{money(p.target)}</div>
                    </div>
                </div>

                {p.status === "reached" && (
                    <div className="mt-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{t("network.quotaReachedHint")}</div>
                )}
                {p.status === "at_risk" && (
                    <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">{t("network.quotaRiskHint")}</div>
                )}
            </Card>
            <p className="text-center text-xs text-muted-foreground">{t("network.quotaNote")}</p>
        </div>
    );
}
