import { promoApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { useTranslation } from "react-i18next";

export type TreeLine = { age?: number | null; qty: number; unit_paid?: number };

export default function OrderTreeBreakdown({
    total,
    lines,
    className = "",
}: {
    total: number;
    lines: TreeLine[];
    className?: string;
}) {
    const { t } = useTranslation();

    const boughtTrees = lines.reduce((s, l) => s + (Number(l.qty) || 0), 0);

    const { data } = useQuery({
        queryKey: ["promo-preview", total, JSON.stringify(lines)],
        queryFn: () => promoApi.previewBonusTree({ total, lines }),
        enabled: boughtTrees > 0 && total > 0,
        staleTime: 60 * 1000,
    });

    const d = data?.data;
    const promoOn = d?.enabled === true;
    const giftTrees = Number(d?.gift_trees || 0);
    const totalTrees = promoOn ? Number(d?.total_trees || boughtTrees) : boughtTrees;
    const pointsRefund = Number(d?.points_refund || 0);

    if (!boughtTrees) return null;

    return (
        <div className={`rounded-lg border bg-muted/40 p-3 text-sm ${className}`}>
            <div className="flex justify-between">
                <span className="text-muted-foreground">{t("order.breakdown.bought")}</span>
                <span className="font-semibold">{boughtTrees}</span>
            </div>

            {promoOn && (
                <>
                    <div className="mt-1 flex justify-between">
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                            <Gift className="h-3.5 w-3.5" />
                            {t("order.breakdown.gift")}
                            {Number(d?.tier_percent) > 0 ? ` (+${d.tier_percent}%)` : ""}
                        </span>
                        <span className="font-semibold text-emerald-700">{giftTrees}</span>
                    </div>
                    <div className="mt-1 flex justify-between">
                        <span className="text-muted-foreground">{t("order.breakdown.totalOwned")}</span>
                        <span className="font-semibold">{totalTrees}</span>
                    </div>
                    {pointsRefund > 0 && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            {t("order.breakdown.pointsRefund", { amount: formatPrice(pointsRefund) })}
                        </p>
                    )}
                </>
            )}

            <div className="mt-2 flex justify-between border-t pt-2">
                <span className="font-medium">{t("order.breakdown.totalPaid")}</span>
                <span className="font-bold text-green-600">{formatPrice(total)}</span>
            </div>
        </div>
    );
}
