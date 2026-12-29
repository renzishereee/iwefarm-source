import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Check, Circle, MessageSquareWarning, Star } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import ReputationBadge from "./ReputationBadge";
import UserReviewsDialog from "./UserReviewsDialog";
import ReviewTradeDialog from "./ReviewTradeDialog";

const fmtDateTime = (v?: string | null) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return null;
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

const STATUS_STYLE: Record<string, string> = {
    completed: "bg-emerald-100 text-emerald-800",
    trading: "bg-amber-100 text-amber-800",
    cancelled: "bg-red-100 text-red-700",
};

const COMPLAIN_STYLE: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    processing: "bg-blue-100 text-blue-800",
    resolved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-red-100 text-red-700",
};

export default function TradingTimelineDialog({
    open,
    onOpenChange,
    tradingId,
    myUserId,
    onComplain,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    tradingId: number | null;
    myUserId?: number;
    onComplain?: (tradingId: number) => void;
}) {
    const { t } = useTranslation();
    const [reviewOpen, setReviewOpen] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ["trading-timeline", tradingId],
        queryFn: () => tradingFloorApi.getTradingTimeline(tradingId as number),
        enabled: open && !!tradingId,
    });

    const d = data?.data;
    const trading = d?.trading;
    const isBuyer = myUserId != null && Number(d?.buyer?.id) === Number(myUserId);
    const role: "buyer" | "seller" = isBuyer ? "buyer" : "seller";
    const counterpart = isBuyer ? d?.seller : d?.buyer;
    const alreadyReviewed = (d?.reviews || []).some((r: any) => Number(r.reviewer_id) === Number(myUserId));
    const canReview = trading && ["completed", "cancelled"].includes(trading.status) && !alreadyReviewed && myUserId;

    const [reviewsOf, setReviewsOf] = useState<{ id: number; name?: string | null } | null>(null);
    const canComplain =
        isBuyer && trading?.status === "trading" && trading?.settle_method !== "point" && !d?.complain && !!trading?.transfer_image;

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {t("trading.timeline.title")} {tradingId ? `#${tradingId}` : ""}
                        </DialogTitle>
                        <DialogDescription>{t("trading.timeline.subtitle")}</DialogDescription>
                    </DialogHeader>

                    {isLoading && (
                        <div className="space-y-3">
                            {[1, 2, 3, 4].map((i) => (
                                <Skeleton key={i} className="h-10 w-full" />
                            ))}
                        </div>
                    )}

                    {!isLoading && !d && <p className="text-sm text-muted-foreground">{t("trading.timeline.notFound")}</p>}

                    {!isLoading && d && (
                        <div className="space-y-4">
                            <div className="rounded-lg border p-3 space-y-2 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold">{d.product?.code || d.product?.name || t("trading.timeline.tree")}</span>
                                    <Badge className={STATUS_STYLE[trading.status] || ""}>
                                        {t(`trading.timeline.status.${trading.status}`)}
                                    </Badge>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <span className="text-muted-foreground">{t("trading.timeline.price")}: </span>
                                        <b className="text-emerald-700">{formatPrice(trading.price)}</b>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">{t("trading.timeline.method")}: </span>
                                        <b>
                                            {trading.settle_method === "point"
                                                ? t("trading.timeline.byPoint")
                                                : t("trading.timeline.byBanking")}
                                        </b>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">{t("trading.timeline.matchType")}: </span>
                                        <b>{trading.match_type === "auto" ? t("trading.timeline.auto") : t("trading.timeline.manual")}</b>
                                    </div>
                                    {d.product?.age != null && (
                                        <div>
                                            <span className="text-muted-foreground">{t("trading.timeline.age")}: </span>
                                            <b>
                                                {d.product.age} {t("wallet.trading.years")}
                                            </b>
                                        </div>
                                    )}
                                </div>
                                {trading.transfer_content && (
                                    <div className="text-xs">
                                        <span className="text-muted-foreground">{t("trading.timeline.transferContent")}: </span>
                                        <span className="font-mono">{trading.transfer_content}</span>
                                    </div>
                                )}
                                {trading.cancel_reason && (
                                    <p className="flex items-start gap-1 text-xs text-red-600">
                                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        {trading.cancel_reason}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2 sm:grid-cols-2">
                                {[
                                    { label: t("trading.timeline.buyer"), u: d.buyer },
                                    { label: t("trading.timeline.seller"), u: d.seller },
                                ].map(({ label, u }) => (
                                    <div key={label} className="rounded-lg border p-2">
                                        <p className="text-xs text-muted-foreground">{label}</p>
                                        <p className="text-sm font-semibold">{u?.full_name || "—"}</p>
                                        <ReputationBadge
                                            rating={u?.rating_avg}
                                            count={u?.rating_count}
                                            completed={u?.completed_trades_count}
                                            successRate={null}
                                            showTrades
                                        />
                                        {Number(u?.rating_count || 0) > 0 && (
                                            <button
                                                type="button"
                                                className="mt-1 text-[11px] font-medium text-emerald-700 underline underline-offset-2"
                                                onClick={() => setReviewsOf({ id: Number(u.id), name: u?.full_name })}
                                            >
                                                {t("trading.reputation.viewAll", { count: u?.rating_count })}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div>
                                <p className="mb-2 text-sm font-semibold">{t("trading.timeline.steps")}</p>
                                <ol className="space-y-2">
                                    {(d.steps || []).map((s: any) => (
                                        <li key={s.key} className="flex items-start gap-2">
                                            <span
                                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                                                    s.done ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"
                                                }`}
                                            >
                                                {s.done ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2" />}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className={`text-sm ${s.done ? "font-medium" : "text-muted-foreground"}`}>
                                                    {s.step}. {s.label}
                                                </p>
                                                {s.at && <p className="text-xs text-muted-foreground">{fmtDateTime(s.at)}</p>}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>

                            {trading.transfer_image && (
                                <div>
                                    <p className="mb-1 text-sm font-semibold">{t("trading.timeline.proof")}</p>
                                    <a href={trading.transfer_image} target="_blank" rel="noopener noreferrer">
                                        <img
                                            src={trading.transfer_image}
                                            alt={t("trading.timeline.proof")}
                                            className="h-24 w-24 rounded border object-cover"
                                        />
                                    </a>
                                </div>
                            )}

                            <div>
                                <p className="mb-1 text-sm font-semibold">{t("trading.timeline.reviews")}</p>
                                {(d.reviews || []).length === 0 && (
                                    <p className="text-xs text-muted-foreground">
                                        {t("trading.timeline.noReviews")}
                                        {Number(d?.seller?.rating_count || 0) > 0 && (
                                            <>
                                                {" "}
                                                <button
                                                    type="button"
                                                    className="font-medium text-emerald-700 underline underline-offset-2"
                                                    onClick={() => setReviewsOf({ id: Number(d.seller.id), name: d.seller?.full_name })}
                                                >
                                                    {t("trading.reputation.viewSellerReviews")}
                                                </button>
                                            </>
                                        )}
                                    </p>
                                )}
                                <div className="space-y-2">
                                    {(d.reviews || []).map((r: any) => (
                                        <div key={r.id} className="rounded border p-2 text-sm">
                                            <div className="flex items-center gap-2">
                                                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                                                    {r.rating}
                                                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {r.direction === "buyer_to_seller"
                                                        ? t("trading.timeline.buyerRated")
                                                        : t("trading.timeline.sellerRated")}
                                                    {" · "}
                                                    {r.reviewer?.full_name}
                                                </span>
                                            </div>
                                            {r.comment && <p className="mt-1 text-xs">{r.comment}</p>}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {d.complain && (
                                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                                    <div className="mb-1 flex items-center justify-between gap-2">
                                        <p className="flex items-center gap-1 text-sm font-semibold text-amber-900">
                                            <MessageSquareWarning className="h-4 w-4" />
                                            {t("trading.complain.title")} #{d.complain.id}
                                        </p>
                                        <Badge className={COMPLAIN_STYLE[d.complain.status] || ""}>
                                            {t(`trading.complain.status.${d.complain.status}`)}
                                        </Badge>
                                    </div>
                                    <p className="text-xs">
                                        <b>{t("trading.complain.reason")}:</b> {d.complain.reason}
                                    </p>
                                    {d.complain.resolution && (
                                        <p className="mt-1 rounded bg-white/70 p-2 text-xs">
                                            <b>{t("trading.complain.result")}:</b> {d.complain.resolution}
                                        </p>
                                    )}
                                    {(d.complain.ComplainHistories || []).length > 0 && (
                                        <ul className="mt-2 space-y-1 border-t border-amber-200 pt-2 text-[11px] text-amber-900">
                                            {d.complain.ComplainHistories.map((h: any) => (
                                                <li key={h.id}>
                                                    <span className="font-mono">{fmtDateTime(h.created_at)}</span>{" "}
                                                    — {t(`trading.complain.action.${h.action}`, { defaultValue: h.action })}
                                                    {h.note ? `: ${h.note}` : ""}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {canReview && (
                                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700" onClick={() => setReviewOpen(true)}>
                                        <Star className="mr-1 h-4 w-4" />
                                        {role === "buyer" ? t("trading.review.rateSeller") : t("trading.review.rateBuyer")}
                                    </Button>
                                )}
                                {canComplain && onComplain && tradingId && (
                                    <Button size="sm" variant="outline" className="border-amber-400" onClick={() => onComplain(tradingId)}>
                                        <MessageSquareWarning className="mr-1 h-4 w-4" />
                                        {t("trading.complain.create")}
                                    </Button>
                                )}
                                {alreadyReviewed && (
                                    <span className="self-center text-xs text-muted-foreground">{t("trading.review.already")}</span>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <UserReviewsDialog
                open={!!reviewsOf}
                onOpenChange={(v) => !v && setReviewsOf(null)}
                userId={reviewsOf?.id ?? null}
                userName={reviewsOf?.name}
            />

            {tradingId && (
                <ReviewTradeDialog
                    open={reviewOpen}
                    onOpenChange={setReviewOpen}
                    tradingId={tradingId}
                    role={role}
                    counterpartName={counterpart?.full_name}
                />
            )}
        </>
    );
}
