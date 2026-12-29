import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { tradingFloorApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function UserReviewsDialog({
    open,
    onOpenChange,
    userId,
    userName,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    userId: number | null;
    userName?: string | null;
}) {
    const { t } = useTranslation();

    const { data, isLoading } = useQuery({
        queryKey: ["user-reviews", userId],
        queryFn: () => tradingFloorApi.getSellerReviews(userId as number),
        enabled: open && !!userId,
    });

    const d = data?.data;
    const reviews: any[] = d?.reviews || [];
    const rating = d?.rating || {};
    const trades = d?.trades || {};

    const fmtDate = (v?: string) => {
        if (!v) return "";
        const dt = new Date(v);
        if (Number.isNaN(dt.getTime())) return "";
        const p = (n: number) => String(n).padStart(2, "0");
        return `${p(dt.getUTCDate())}/${p(dt.getUTCMonth() + 1)}/${dt.getUTCFullYear()}`;
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{t("trading.reputation.reviewsOf", { name: userName || "" })}</DialogTitle>
                    <DialogDescription>
                        {rating.rating_count > 0
                            ? t("trading.reputation.summaryLine", {
                                  avg: Number(rating.rating_avg || 0).toFixed(1),
                                  count: rating.rating_count,
                                  completed: trades.completed ?? 0,
                              })
                            : t("trading.reputation.noRating")}
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : reviews.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">{t("trading.reputation.noReviewYet")}</p>
                ) : (
                    <div className="space-y-2">
                        {reviews.map((r: any) => (
                            <div key={r.id} className="rounded-lg border p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                                        {r.rating}
                                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">{fmtDate(r.created_at)}</span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                    {r.direction === "buyer_to_seller"
                                        ? t("trading.reputation.asSeller")
                                        : t("trading.reputation.asBuyer")}
                                    {r.reviewer?.full_name ? ` · ${r.reviewer.full_name}` : ""}
                                </p>
                                {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                            </div>
                        ))}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
