import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { promoApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Gift, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const fmt = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0));
const DISMISS_KEY = "bonus_tree_promo_dismissed_at";
const DISMISS_TTL = 12 * 60 * 60 * 1000;

export default function BonusTreePromoPopup() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const { data } = useQuery({
        queryKey: ["bonus-tree-promo"],
        queryFn: () => promoApi.getBonusTreePromo(),
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
    const promo = data?.data;

    useEffect(() => {
        if (!promo?.enabled) return;
        try {
            const last = Number(localStorage.getItem(DISMISS_KEY) || 0);
            if (last && Date.now() - last < DISMISS_TTL) return;
        } catch {
            return;
        }
        const timer = setTimeout(() => setOpen(true), 1200);
        return () => clearTimeout(timer);
    }, [promo?.enabled]);

    const dismiss = () => {
        try {
            localStorage.setItem(DISMISS_KEY, String(Date.now()));
        } catch {
        }
        setOpen(false);
    };

    if (!promo?.enabled) return null;

    const endDate = promo.end_at ? new Date(promo.end_at) : null;
    const endText =
        endDate && !Number.isNaN(endDate.getTime())
            ? new Intl.DateTimeFormat("vi-VN").format(endDate)
            : null;
    const posterUrl: string | null = promo.image_url || null;

    if (posterUrl) {
        return (
            <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : dismiss())}>
                <DialogContent className="w-[min(96vw,720px)] max-w-none p-0 overflow-hidden max-h-[97vh] overflow-y-auto">
                    <DialogHeader className="sr-only">
                        <DialogTitle>{t("promo.bonusTree.title")}</DialogTitle>
                        <DialogDescription>
                            {endText
                                ? t("promo.bonusTree.subtitleWithDate", { date: endText })
                                : t("promo.bonusTree.subtitle")}
                        </DialogDescription>
                    </DialogHeader>
                    <button
                        type="button"
                        className="block w-full"
                        onClick={() => {
                            dismiss();
                            navigate("/products");
                        }}
                        aria-label={t("promo.bonusTree.buyNow")}
                    >
                        <img
                            src={posterUrl}
                            alt={t("promo.bonusTree.title")}
                            className="mx-auto block h-auto w-auto max-h-[92vh] max-w-full"
                            loading="eager"
                        />
                    </button>
                    <div className="flex gap-2 p-3">
                        <Button variant="outline" className="flex-1" onClick={dismiss}>
                            {t("promo.bonusTree.later")}
                        </Button>
                        <Button
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => {
                                dismiss();
                                navigate("/products");
                            }}
                        >
                            {t("promo.bonusTree.buyNow")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : dismiss())}>
            <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-emerald-700">
                        <Gift className="h-5 w-5 shrink-0" />
                        {t("promo.bonusTree.title")}
                    </DialogTitle>
                    <DialogDescription>
                        {endText
                            ? t("promo.bonusTree.subtitleWithDate", { date: endText })
                            : t("promo.bonusTree.subtitle")}
                    </DialogDescription>
                </DialogHeader>

                <div className="rounded-lg border border-emerald-200 overflow-hidden">
                    <div className="grid grid-cols-2 bg-emerald-600 text-white text-xs font-semibold">
                        <div className="px-3 py-2">{t("promo.bonusTree.colOrder")}</div>
                        <div className="px-3 py-2 text-right">{t("promo.bonusTree.colGift")}</div>
                    </div>
                    {(promo.tiers || []).map((tier: any, i: number) => (
                        <div
                            key={tier.min_total}
                            className={`grid grid-cols-2 text-sm ${i % 2 ? "bg-emerald-50/60" : "bg-white"}`}
                        >
                            <div className="px-3 py-2">{t("promo.bonusTree.fromAmount", { amount: fmt(tier.min_total) })}</div>
                            <div className="px-3 py-2 text-right font-bold text-red-600">
                                +{tier.percent}% <span className="font-medium text-foreground">{t("promo.bonusTree.treeQty")}</span>
                            </div>
                        </div>
                    ))}
                </div>

                <ul className="space-y-1.5 text-xs text-muted-foreground">
                    <li className="flex gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600" />
                        {promo.note_gift}
                    </li>
                    <li className="flex gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600" />
                        {promo.note_remainder}
                    </li>
                </ul>

                <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={dismiss}>
                        {t("promo.bonusTree.later")}
                    </Button>
                    <Button
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => {
                            dismiss();
                            navigate("/products");
                        }}
                    >
                        {t("promo.bonusTree.buyNow")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
