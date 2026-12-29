import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Save, Target } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";

interface Quota {
    id: number;
    agent_role: string;
    period_type: string;
    target_amount: number;
    warn_threshold_percent: number;
    risk_days_left: number;
    is_active: boolean;
}

export default function QuotaConfig() {
    const { t } = useTranslation();
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({ queryKey: ["admin-quotas"], queryFn: () => networkApi.adminListQuotas() });
    const [draft, setDraft] = useState<Record<number, Partial<Quota>>>({});

    const quotas: Quota[] = data?.data ?? [];
    useEffect(() => { setDraft({}); }, [data]);

    const mutation = useMutation({
        mutationFn: ({ id, patch }: { id: number; patch: Partial<Quota> }) => networkApi.adminUpdateQuota(id, patch),
        onSuccess: (res, vars) => {
            if (res?.success) {
                toast({ title: t("quotaConfig.saved") });
                setDraft((d) => { const n = { ...d }; delete n[vars.id]; return n; });
                qc.invalidateQueries({ queryKey: ["admin-quotas"] });
            } else {
                toast({ title: res?.message || t("common.error"), variant: "destructive" });
            }
        },
        onError: (e: unknown) => toast({ title: (e as { response?: { data?: { message?: string } } })?.response?.data?.message || t("common.error"), variant: "destructive" }),
    });

    const setField = (id: number, k: keyof Quota, v: number | boolean) => setDraft((d) => ({ ...d, [id]: { ...d[id], [k]: v } }));
    const val = (q: Quota, k: keyof Quota) => (draft[q.id]?.[k] ?? q[k]);

    return (
        <div className="p-4 md:p-6">
            <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold"><Target className="h-6 w-6" /> {t("quotaConfig.title")}</h1>
            <p className="mb-4 text-sm text-muted-foreground">{t("quotaConfig.subtitle")}</p>

            {isLoading ? (
                <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}</div>
            ) : (
                <div className="space-y-3">
                    {quotas.map((q) => {
                        const dirty = !!draft[q.id] && Object.keys(draft[q.id]).length > 0;
                        return (
                            <Card key={q.id} className="p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="font-semibold">{t(`network.role.${q.agent_role}`)}</span>
                                    <div className="flex items-center gap-2 text-sm">
                                        <span className="text-muted-foreground">{t("quotaConfig.active")}</span>
                                        <Switch checked={!!val(q, "is_active")} onCheckedChange={(v) => setField(q.id, "is_active", v)} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <label className="text-sm">
                                        <span className="text-xs text-muted-foreground">{t("quotaConfig.targetQuarter")}</span>
                                        <Input type="number" value={String(val(q, "target_amount"))} onChange={(e) => setField(q.id, "target_amount", Number(e.target.value))} />
                                    </label>
                                    <label className="text-sm">
                                        <span className="text-xs text-muted-foreground">{t("quotaConfig.warnPct")}</span>
                                        <Input type="number" min={0} max={100} value={String(val(q, "warn_threshold_percent"))} onChange={(e) => setField(q.id, "warn_threshold_percent", Number(e.target.value))} />
                                    </label>
                                    <label className="text-sm">
                                        <span className="text-xs text-muted-foreground">{t("quotaConfig.riskDays")}</span>
                                        <Input type="number" min={0} max={90} value={String(val(q, "risk_days_left"))} onChange={(e) => setField(q.id, "risk_days_left", Number(e.target.value))} />
                                    </label>
                                </div>
                                <div className="mt-3 flex justify-end">
                                    <Button size="sm" disabled={!dirty || mutation.isPending} onClick={() => mutation.mutate({ id: q.id, patch: draft[q.id] })}>
                                        {mutation.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                                        {t("common.save")}
                                    </Button>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
