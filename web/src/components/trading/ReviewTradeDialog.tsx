import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { tradingFloorApi } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

export default function ReviewTradeDialog({
    open,
    onOpenChange,
    tradingId,
    role,
    counterpartName,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    tradingId: number;
    role: "buyer" | "seller";
    counterpartName?: string | null;
}) {
    const { t } = useTranslation();
    const qc = useQueryClient();
    const [rating, setRating] = useState(5);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState("");

    const mutation = useMutation({
        mutationFn: () => tradingFloorApi.createReview({ trading_id: tradingId, rating, comment: comment.trim() || undefined }),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast.success(res.message || t("trading.review.sent"));
                qc.invalidateQueries({ queryKey: ["trading-timeline", tradingId] });
                qc.invalidateQueries({ queryKey: ["pending-reviews"] });
                qc.invalidateQueries({ queryKey: ["my-trading-history"] });
                onOpenChange(false);
                setComment("");
            } else {
                toast.error(res?.message || t("common.error"));
            }
        },
        onError: (e: any) => toast.error(e?.response?.data?.message || t("common.error")),
    });

    const label = role === "buyer" ? t("trading.review.rateSeller") : t("trading.review.rateBuyer");

    const CRITERIA: Record<"buyer" | "seller", { good: string[]; bad: string[] }> = {
        buyer: { good: ["confirmFast", "goodSupport"], bad: ["confirmSlow", "changedMind", "noCoop"] },
        seller: { good: ["payFast", "easyContact"], bad: ["paySlow", "brokePromise", "hardContact", "noResponse"] },
    };
    const ALL_KEYS = [...CRITERIA.buyer.good, ...CRITERIA.buyer.bad, ...CRITERIA.seller.good, ...CRITERIA.seller.bad];
    const criteriaKeys = rating >= 4 ? CRITERIA[role].good : CRITERIA[role].bad;
    const setRatingAndClean = (n: number) => {
        setRating(n);
        const allTexts = ALL_KEYS.map((k) => t(`trading.review.criteria.${k}`));
        setComment((prev) =>
            prev.split(";").map((x) => x.trim()).filter((x) => x && !allTexts.includes(x)).join("; ")
        );
    };
    const toggleCriterion = (text: string) => {
        setComment((prev) => {
            const parts = prev.split(";").map((x) => x.trim()).filter(Boolean);
            const idx = parts.indexOf(text);
            if (idx >= 0) parts.splice(idx, 1);
            else parts.push(text);
            return parts.join("; ");
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{label}</DialogTitle>
                    <DialogDescription>
                        {counterpartName
                            ? t("trading.review.subtitleWithName", { name: counterpartName })
                            : t("trading.review.subtitle")}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center justify-center gap-1 py-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <button
                            key={n}
                            type="button"
                            aria-label={`${n} ${t("trading.review.stars")}`}
                            onMouseEnter={() => setHover(n)}
                            onMouseLeave={() => setHover(0)}
                            onClick={() => setRatingAndClean(n)}
                            className="p-1"
                        >
                            <Star
                                className={`h-8 w-8 transition-colors ${
                                    n <= (hover || rating) ? "fill-amber-500 text-amber-500" : "text-muted-foreground"
                                }`}
                            />
                        </button>
                    ))}
                </div>
                <p className="text-center text-sm font-medium">
                    {t(`trading.review.level.${hover || rating}`)}
                </p>

                <div className="flex flex-wrap gap-1.5">
                    {criteriaKeys.map((key) => {
                        const text = t(`trading.review.criteria.${key}`);
                        const picked = comment.split(";").map((x) => x.trim()).includes(text);
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => toggleCriterion(text)}
                                className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                                    picked
                                        ? "border-emerald-600 bg-emerald-50 text-emerald-700 font-medium"
                                        : "border-border text-muted-foreground hover:border-emerald-400"
                                }`}
                            >
                                {text}
                            </button>
                        );
                    })}
                </div>

                <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t("trading.review.commentPlaceholder")}
                    maxLength={500}
                    rows={3}
                />

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="bg-emerald-600 hover:bg-emerald-700">
                        {mutation.isPending ? t("common.sending") : t("trading.review.submit")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
