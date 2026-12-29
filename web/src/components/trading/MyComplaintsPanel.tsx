import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { complaintsApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, MessageSquareWarning, ShieldQuestion } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const STATUS_STYLE: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    processing: "bg-blue-100 text-blue-800",
    resolved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-red-100 text-red-700",
};

const fmt = (v?: string | null) => {
    if (!v) return "";
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

export default function MyComplaintsPanel() {
    const { t } = useTranslation();
    const { data, isLoading } = useQuery({
        queryKey: ["my-complaints"],
        queryFn: () => complaintsApi.getMine({ page: 1, limit: 50 }),
    });
    const list = data?.data || [];

    if (isLoading) {
        return (
            <div className="space-y-3">
                {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-24 w-full" />
                ))}
            </div>
        );
    }

    if (list.length === 0) {
        return (
            <div className="py-12 text-center">
                <ShieldQuestion className="mx-auto mb-3 h-14 w-14 text-muted-foreground" />
                <h3 className="mb-1 font-semibold">{t("trading.complain.emptyTitle")}</h3>
                <p className="text-sm text-muted-foreground">{t("trading.complain.emptyDesc")}</p>
            </div>
        );
    }

    return (
        <div className="max-h-[60vh] space-y-3 overflow-auto pr-2">
            {list.map((c: any) => (
                <Card key={c.id} className="border-2">
                    <CardContent className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="flex items-center gap-1 font-semibold">
                                    <MessageSquareWarning className="h-4 w-4 text-amber-600" />
                                    {t("trading.complain.title")} #{c.id}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        · {t("trading.complain.tradingNo")} #{c.trading_id}
                                    </span>
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {c.product?.code || c.product?.name}
                                    {c.price ? ` · ${formatPrice(c.price)}` : ""}
                                    {" · "}
                                    {c.role === "buyer" ? t("trading.complain.asBuyer") : t("trading.complain.asSeller")}
                                </p>
                            </div>
                            <Badge className={STATUS_STYLE[c.status] || ""}>{t(`trading.complain.status.${c.status}`)}</Badge>
                        </div>

                        <p className="text-sm">
                            <b>{t("trading.complain.reason")}:</b> {c.reason}
                        </p>

                        {c.resolution ? (
                            <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-900">
                                <CheckCircle2 className="mr-1 inline h-4 w-4" />
                                <b>{t("trading.complain.result")}:</b> {c.resolution}
                            </p>
                        ) : (
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3.5 w-3.5" />
                                {t("trading.complain.waitingResult")}
                            </p>
                        )}

                        {(c.histories || []).length > 0 && (
                            <ul className="space-y-1 border-t pt-2 text-[11px] text-muted-foreground">
                                {c.histories.map((h: any) => (
                                    <li key={h.id}>
                                        <span className="font-mono">{fmt(h.created_at)}</span> —{" "}
                                        {t(`trading.complain.action.${h.action}`, { defaultValue: h.action })}
                                        {h.note ? `: ${h.note}` : ""}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export function CreateComplainDialog({
    open,
    onOpenChange,
    tradingId,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    tradingId: number | null;
}) {
    const { t } = useTranslation();
    const qc = useQueryClient();
    const [reason, setReason] = useState("");

    const mutation = useMutation({
        mutationFn: () => complaintsApi.create({ trading_id: tradingId as number, reason: reason.trim() }),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast.success(res.message || t("trading.complain.sent"));
                qc.invalidateQueries({ queryKey: ["my-complaints"] });
                qc.invalidateQueries({ queryKey: ["trading-timeline", tradingId] });
                setReason("");
                onOpenChange(false);
            } else {
                toast.error(res?.message || t("common.error"));
            }
        },
        onError: (e: any) => toast.error(e?.response?.data?.message || t("common.error")),
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{t("trading.complain.create")}</DialogTitle>
                    <DialogDescription>{t("trading.complain.createDesc")}</DialogDescription>
                </DialogHeader>
                <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    maxLength={1000}
                    placeholder={t("trading.complain.reasonPlaceholder")}
                />
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        className="bg-amber-600 hover:bg-amber-700"
                        disabled={reason.trim().length < 10 || mutation.isPending || !tradingId}
                        onClick={() => mutation.mutate()}
                    >
                        {mutation.isPending ? t("common.sending") : t("trading.complain.submit")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
