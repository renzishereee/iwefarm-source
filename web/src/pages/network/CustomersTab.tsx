import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Search, Download, Store } from "lucide-react";
import { networkApi } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import { useMoney } from "./shared";

export default function CustomersTab() {
    const { t } = useTranslation();
    const money = useMoney();
    const [rawQ, setRawQ] = useState("");
    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const [exporting, setExporting] = useState(false);

    const onSearch = (v: string) => {
        setRawQ(v);
        window.clearTimeout((onSearch as unknown as { _t?: number })._t);
        (onSearch as unknown as { _t?: number })._t = window.setTimeout(() => { setQ(v.trim()); setPage(1); }, 350);
    };

    const { data, isLoading } = useQuery({
        queryKey: ["network-customers", q, page],
        queryFn: () => networkApi.getCustomers({ q: q || undefined, page, limit: 20 }),
    });
    const rows = data?.data?.customers ?? [];
    const pg = data?.data?.pagination;

    const onExport = async () => {
        setExporting(true);
        try {
            await networkApi.exportReport({ report: "customers" });
        } catch {
            toast({ title: t("network.exportError"), variant: "destructive" });
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-9" placeholder={t("network.searchPlaceholder")} value={rawQ} onChange={(e) => onSearch(e.target.value)} />
                </div>
                <Button variant="outline" size="sm" onClick={onExport} disabled={exporting}>
                    {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                    {t("network.exportExcel")}
                </Button>
            </div>

            {pg && <div className="text-sm text-muted-foreground">{t("network.totalCustomers")}: <b className="text-foreground">{pg.totalItems}</b></div>}

            <Card className="overflow-x-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center py-16 text-sm text-muted-foreground">
                        <Store className="mb-2 h-8 w-8 opacity-40" />
                        {t("network.noCustomers")}
                    </div>
                ) : (
                    <table className="w-full min-w-[560px] text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                <th className="p-2">{t("network.customer")}</th>
                                <th className="p-2">{t("network.phone")}</th>
                                <th className="p-2">{t("network.referrer")}</th>
                                <th className="p-2 text-right">{t("network.totalSales")}</th>
                                <th className="p-2">{t("network.joinedAt")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((c) => (
                                <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                                    <td className="p-2">{c.full_name}</td>
                                    <td className="p-2 text-xs">{c.phone || "-"}</td>
                                    <td className="p-2 text-xs">{c.referrer_name || "-"}</td>
                                    <td className="p-2 text-right font-medium text-emerald-700">{money(c.total_sales)}</td>
                                    <td className="p-2 text-xs">{c.created_at ? new Date(c.created_at).toLocaleDateString("vi-VN") : ""}</td>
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
