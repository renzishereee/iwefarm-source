import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Check, X, Banknote, History } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";

interface Row {
    id: number;
    created_at: string;
    order_no: string | null;
    order_total: number | null;
    buyer: { full_name: string } | null;
    recipient: { full_name: string; phone?: string } | null;
    level: number;
    percent: number | null;
    amount: number;
    status: string;
}

const money = (v: number) => new Intl.NumberFormat("vi-VN").format(Math.round(v || 0)) + "₫";

function CommissionList({ status }: { status: "awaiting_approval" | "approved" }) {
    const { t } = useTranslation();
    const qc = useQueryClient();
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Set<number>>(new Set());

    const { data, isLoading } = useQuery({
        queryKey: ["admin-commission", status, page],
        queryFn: () => networkApi.adminListPending({ status, page, limit: 20 }),
    });
    const rows: Row[] = data?.data?.rows ?? [];
    const summary = data?.data?.summary;
    const pg = data?.data?.pagination;

    const toggle = (id: number) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
    const toggleAll = () => setSelected((s) => (s.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))));
    const ids = [...selected];
    const selectedTotal = rows.filter((r) => selected.has(r.id)).reduce((s, r) => s + r.amount, 0);

    const refresh = () => {
        setSelected(new Set());
        qc.invalidateQueries({ queryKey: ["admin-commission"] });
        qc.invalidateQueries({ queryKey: ["admin-batches"] });
    };

    const doAction = (fn: () => Promise<{ success: boolean; message?: string }>) => async () => {
        try {
            const res = await fn();
            toast({ title: res?.message || (res?.success ? "OK" : t("common.error")), variant: res?.success ? undefined : "destructive" });
            if (res?.success) refresh();
        } catch (e: unknown) {
            toast({ title: (e as { response?: { data?: { message?: string } } })?.response?.data?.message || t("common.error"), variant: "destructive" });
        }
    };

    const approve = useMutation({ mutationFn: () => networkApi.adminApprove(ids) });
    const reject = useMutation({ mutationFn: () => networkApi.adminReject(ids, window.prompt(t("commissionApproval.rejectReason")) || undefined) });
    const pay = useMutation({ mutationFn: () => networkApi.adminPayBatch(ids) });
    const busy = approve.isPending || reject.isPending || pay.isPending;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                {summary && (
                    <span className="text-sm text-muted-foreground">
                        {t("commissionApproval.totalPending")}: <b className="text-foreground">{summary.count}</b> · {money(summary.total_amount)}
                    </span>
                )}
                <div className="ml-auto flex items-center gap-2">
                    {selected.size > 0 && (
                        <span className="text-sm">{t("commissionApproval.selectedN", { n: selected.size })} · <b className="text-emerald-700">{money(selectedTotal)}</b></span>
                    )}
                    {status === "awaiting_approval" ? (
                        <>
                            <Button size="sm" disabled={!ids.length || busy} onClick={doAction(() => approve.mutateAsync())}>
                                {approve.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Check className="mr-1 h-4 w-4" />}
                                {t("commissionApproval.approve")}
                            </Button>
                            <Button size="sm" variant="outline" disabled={!ids.length || busy} onClick={doAction(() => reject.mutateAsync())}>
                                <X className="mr-1 h-4 w-4" /> {t("commissionApproval.reject")}
                            </Button>
                        </>
                    ) : (
                        <Button size="sm" disabled={!ids.length || busy} onClick={doAction(() => pay.mutateAsync())}>
                            {pay.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Banknote className="mr-1 h-4 w-4" />}
                            {t("commissionApproval.payBatch")}
                        </Button>
                    )}
                </div>
            </div>

            <Card className="overflow-x-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}</div>
                ) : rows.length === 0 ? (
                    <div className="py-16 text-center text-sm text-muted-foreground">{t("commissionApproval.empty")}</div>
                ) : (
                    <table className="w-full min-w-[760px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2 w-8"><Checkbox checked={selected.size === rows.length && rows.length > 0} onCheckedChange={toggleAll} /></th>
                                <th className="p-2">{t("network.date")}</th>
                                <th className="p-2">{t("network.orderNo")}</th>
                                <th className="p-2">{t("network.buyer")}</th>
                                <th className="p-2">{t("network.recipient")}</th>
                                <th className="p-2">{t("network.level")}</th>
                                <th className="p-2 text-right">{t("network.commissionAmount")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.id} className={`border-b last:border-0 hover:bg-muted/30 ${selected.has(r.id) ? "bg-primary/5" : ""}`}>
                                    <td className="p-2"><Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggle(r.id)} /></td>
                                    <td className="p-2 text-xs">{r.created_at ? new Date(r.created_at).toLocaleDateString("vi-VN") : ""}</td>
                                    <td className="p-2 text-xs">{r.order_no || "-"}</td>
                                    <td className="p-2">{r.buyer?.full_name || "-"}</td>
                                    <td className="p-2">{r.recipient?.full_name || "-"}</td>
                                    <td className="p-2 text-xs">{r.level === 0 ? t("network.levelDirect") : `F${r.level}`}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(r.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Card>

            {pg && pg.totalPages > 1 && (
                <div className="flex justify-center mt-4">
                  <SmartPagination
                    currentPage={page}
                    totalPages={pg.totalPages}
                    onPageChange={setPage}
                    size="sm"
                  />
                </div>
            )}
        </div>
    );
}

function BatchHistory() {
    const { t } = useTranslation();
    const { data, isLoading } = useQuery({ queryKey: ["admin-batches"], queryFn: () => networkApi.adminListBatches({ limit: 30 }) });
    const batches = data?.data?.batches ?? [];
    return (
        <Card className="overflow-x-auto">
            {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}</div>
            ) : batches.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">{t("commissionApproval.noBatch")}</div>
            ) : (
                <table className="w-full min-w-[520px] text-sm">
                    <thead>
                        <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                            <th className="p-2">#</th>
                            <th className="p-2">{t("network.date")}</th>
                            <th className="p-2 text-right">{t("commissionApproval.items")}</th>
                            <th className="p-2 text-right">{t("network.totalCommission")}</th>
                            <th className="p-2">{t("commissionApproval.createdBy")}</th>
                            <th className="p-2">{t("network.status")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {batches.map((b: { id: number; created_at: string; item_count: number; total_amount: number; created_by_name: string | null; status: string }) => (
                            <tr key={b.id} className="border-b last:border-0 hover:bg-muted/30">
                                <td className="p-2">{b.id}</td>
                                <td className="p-2 text-xs">{b.created_at ? new Date(b.created_at).toLocaleString("vi-VN") : ""}</td>
                                <td className="p-2 text-right">{b.item_count}</td>
                                <td className="p-2 text-right font-medium text-emerald-700">{money(b.total_amount)}</td>
                                <td className="p-2 text-xs">{b.created_by_name || "-"}</td>
                                <td className="p-2"><Badge variant="outline" className="text-[10px]">{t(`network.commStatus.${b.status}`)}</Badge></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </Card>
    );
}

export default function CommissionApproval() {
    const { t } = useTranslation();
    return (
        <div className="p-4 md:p-6">
            <h1 className="mb-1 text-2xl font-bold">{t("commissionApproval.title")}</h1>
            <p className="mb-4 text-sm text-muted-foreground">{t("commissionApproval.subtitle")}</p>
            <Tabs defaultValue="awaiting">
                <TabsList className="mb-4">
                    <TabsTrigger value="awaiting" className="gap-1.5"><Check className="h-4 w-4" /> {t("commissionApproval.tabAwaiting")}</TabsTrigger>
                    <TabsTrigger value="approved" className="gap-1.5"><Banknote className="h-4 w-4" /> {t("commissionApproval.tabApproved")}</TabsTrigger>
                    <TabsTrigger value="batches" className="gap-1.5"><History className="h-4 w-4" /> {t("commissionApproval.tabBatches")}</TabsTrigger>
                </TabsList>
                <TabsContent value="awaiting"><CommissionList status="awaiting_approval" /></TabsContent>
                <TabsContent value="approved"><CommissionList status="approved" /></TabsContent>
                <TabsContent value="batches"><BatchHistory /></TabsContent>
            </Tabs>
        </div>
    );
}
