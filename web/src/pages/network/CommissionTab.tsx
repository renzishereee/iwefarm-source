import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Download, FileSpreadsheet } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { useMoney } from "./shared";

const levelLabelKey = (lv: number) =>
    lv === 0 ? "network.levelDirect" : lv === 1 ? "network.levelF1" : lv === 2 ? "network.levelF2" : "network.levelN";

export default function CommissionTab() {
    const { t } = useTranslation();
    const money = useMoney();
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(1);
    const [exporting, setExporting] = useState(false);

    const params = { from: from || undefined, to: to || undefined, page, limit: 20 };
    const { data, isLoading } = useQuery({
        queryKey: ["network-commission", from, to, page],
        queryFn: () => networkApi.getCommissionReport(params),
    });
    const rows = data?.data?.rows ?? [];
    const summary = data?.data?.summary;
    const pg = data?.data?.pagination;

    const onExport = async () => {
        setExporting(true);
        try {
            await networkApi.exportReport({ report: "commission", from: from || undefined, to: to || undefined });
        } catch {
            toast({ title: t("network.exportError"), variant: "destructive" });
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-2">
                <div>
                    <label className="text-xs text-muted-foreground">{t("network.fromDate")}</label>
                    <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="w-40" />
                </div>
                <div>
                    <label className="text-xs text-muted-foreground">{t("network.toDate")}</label>
                    <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="w-40" />
                </div>
                {(from || to) && (
                    <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); setPage(1); }}>
                        {t("network.clearFilter")}
                    </Button>
                )}
                <div className="ml-auto">
                    <Button variant="outline" size="sm" onClick={onExport} disabled={exporting}>
                        {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        {t("network.exportExcel")}
                    </Button>
                </div>
            </div>

            {summary && (
                <div className="flex gap-4 text-sm">
                    <span className="text-muted-foreground">{t("network.totalTxns")}: <b className="text-foreground">{summary.count}</b></span>
                    <span className="text-muted-foreground">{t("network.totalCommission")}: <b className="text-emerald-700">{money(summary.total_amount)}</b></span>
                </div>
            )}

            <Card className="overflow-x-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center py-16 text-sm text-muted-foreground">
                        <FileSpreadsheet className="mb-2 h-8 w-8 opacity-40" />
                        {t("network.noCommission")}
                    </div>
                ) : (
                    <table className="w-full min-w-[720px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2">{t("network.date")}</th>
                                <th className="p-2">{t("network.orderNo")}</th>
                                <th className="p-2">{t("network.buyer")}</th>
                                <th className="p-2">{t("network.recipient")}</th>
                                <th className="p-2">{t("network.level")}</th>
                                <th className="p-2 text-right">{t("network.percent")}</th>
                                <th className="p-2 text-right">{t("network.orderValue")}</th>
                                <th className="p-2 text-right">{t("network.commissionAmount")}</th>
                                <th className="p-2">{t("network.status")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="whitespace-nowrap p-2 text-xs">{r.created_at ? new Date(r.created_at).toLocaleDateString("vi-VN") : ""}</td>
                                    <td className="p-2 text-xs">{r.order_no || "-"}</td>
                                    <td className="p-2">{r.buyer?.full_name || "-"}</td>
                                    <td className="p-2">{r.recipient?.full_name || "-"}</td>
                                    <td className="p-2 text-xs">{t(levelLabelKey(r.level), { n: r.level })}</td>
                                    <td className="p-2 text-right text-xs">{r.percent != null ? `${r.percent}%` : "-"}</td>
                                    <td className="p-2 text-right text-xs">{r.order_total != null ? money(r.order_total) : "-"}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(r.amount)}</td>
                                    <td className="p-2">
                                        <Badge variant="outline" className="text-[10px]">{t(`network.commStatus.${r.status}`)}</Badge>
                                    </td>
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
