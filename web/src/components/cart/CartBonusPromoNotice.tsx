import { promoApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { useTranslation } from "react-i18next";

const fmt = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0));

export default function CartBonusPromoNotice({ orderTotal, treeQty }: { orderTotal: number; treeQty: number }) {
    const { t } = useTranslation();
    const { data } = useQuery({
        queryKey: ["bonus-tree-promo"],
        queryFn: () => promoApi.getBonusTreePromo(),
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
    const promo = data?.data;
    if (!promo?.enabled || !treeQty) return null;

    const tiers: { min_total: number; percent: number }[] = promo.tiers || [];
    if (!tiers.length) return null;

    const reached = [...tiers].reverse().find((tier) => orderTotal >= tier.min_total) || null;
    const next = tiers.find((tier) => orderTotal < tier.min_total) || null;
    const giftTrees = reached ? Math.floor((treeQty * reached.percent) / 100) : 0;
    const hasFraction = reached ? (treeQty * reached.percent) / 100 - giftTrees > 0 : false;

    return (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 space-y-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                <Gift className="h-4 w-4 shrink-0" />
                {t("promo.bonusTree.cartTitle")}
            </p>
            {reached ? (
                <>
                    <p className="text-sm text-emerald-800">
                        {t("promo.bonusTree.cartReached", { percent: reached.percent, trees: giftTrees })}
                    </p>
                    {hasFraction && <p className="text-[11px] text-muted-foreground">{t("promo.bonusTree.cartFraction")}</p>}
                </>
            ) : (
                <p className="text-sm text-emerald-800">
                    {t("promo.bonusTree.cartBelow", {
                        amount: fmt(tiers[0].min_total),
                        missing: fmt(tiers[0].min_total - orderTotal),
                    })}
                </p>
            )}
            {next && (
                <p className="text-[11px] text-muted-foreground">
                    {t("promo.bonusTree.cartNext", {
                        amount: fmt(next.min_total - orderTotal),
                        percent: next.percent,
                    })}
                </p>
            )}
        </div>
    );
}
