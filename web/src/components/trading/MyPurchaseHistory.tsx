import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { vi, enUS } from "date-fns/locale";
import { CheckCircle2, Clock, ListOrdered, MessageSquareWarning, ShoppingCart, Star, Store, Upload, XCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CreateComplainDialog } from "./MyComplaintsPanel";
import TradingTimelineDialog from "./TradingTimelineDialog";
import UploadPaymentProof from "./UploadPaymentProof";

const minutesLeft = (deadline?: string | null) => {
    if (!deadline) return null;
    const d = new Date(deadline);
    if (Number.isNaN(d.getTime())) return null;
    const nowVn = Date.now() + 7 * 3600 * 1000;
    return Math.round((d.getTime() - nowVn) / 60000);
};

export default function MyPurchaseHistory() {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();
    const locale = i18n.language === "vi" ? vi : enUS;
    const [timelineId, setTimelineId] = useState<number | null>(null);
    const [payTarget, setPayTarget] = useState<any | null>(null);
    const bankingOf = (trading: any) =>
        (trading?.SellOrder?.SellOrderPaymentMethods || [])
            .map((pm: any) => pm?.Banking)
            .find(Boolean) || null;
    const [complainId, setComplainId] = useState<number | null>(null);

    const { data: tradingsData, isLoading } = useQuery({
        queryKey: ["my-tradings"],
        queryFn: () => tradingFloorApi.getMyTradings({ page: 1, limit: 100 }),
    });

    const tradings = tradingsData?.tradings || [];

    if (isLoading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                    <Card key={i}>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-16 w-16 rounded-lg" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-48" />
                                    <Skeleton className="h-3 w-32" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                                <Skeleton className="h-6 w-20" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        );
    }

    if (tradings.length === 0) {
        return (
            <div className="text-center py-12">
                <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t("wallet.trading.buyer.noPurchases")}</h3>
                <p className="text-muted-foreground">{t("wallet.trading.buyer.noPurchasesDesc")}</p>
            </div>
        );
    }

    return (
        <div className="space-y-3 max-h-[60vh] overflow-auto pr-2">
            {tradings.map((trading: any) => (
                <Card key={trading.id} className="border-2 hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                            <img
                                src={trading.SellOrder?.Product?.images[0]}
                                alt={trading.SellOrder?.Product?.name}
                                className="h-20 w-20 rounded-lg object-cover flex-shrink-0"
                            />

                            <div className="flex-1 space-y-2">
                                <div>
                                    <h3 className="font-bold text-base">{trading.SellOrder?.Product?.name}</h3>
                                    <p className="text-xs text-muted-foreground">
                                        {trading.SellOrder?.Product?.age} {t("wallet.trading.years")} •{" "}
                                        {trading.SellOrder?.Product?.status || t("common.unknown")}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <div className="h-7 w-7 rounded-full bg-blue-100 flex items-center justify-center">
                                        <Store className="h-3.5 w-3.5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">{t("wallet.trading.buyer.seller")}:</p>
                                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Clock className="h-3 w-3 inline" />
                                            {formatDistanceToNow(new Date(trading.transfer_date), { addSuffix: true, locale })}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div>
                                        <span className="text-muted-foreground">{t("wallet.trading.seller.quantity")}:</span>
                                        <span className="ml-1 font-semibold">{trading.trading_quantity}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">{t("wallet.trading.seller.total")}:</span>
                                        <span className="ml-1 font-bold text-blue-700">{formatPrice(trading.SellOrder?.price)}</span>
                                    </div>
                                </div>

                                {trading.transfer_image && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">{t("wallet.trading.buyer.myTransferProof")}:</p>
                                        <a
                                            href={trading.transfer_image}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block w-16 h-16 rounded border-2 border-blue-200 hover:border-blue-400 transition-colors overflow-hidden"
                                        >
                                            <img src={trading.transfer_image} alt="Transfer proof" className="w-full h-full object-cover" />
                                        </a>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col items-end gap-2">
                                <Badge
                                    variant={trading.status === "completed" ? "secondary" : "default"}
                                    className={`whitespace-nowrap ${trading.status === "cancelled" ? "bg-red-100 text-red-700" : ""}`}
                                >
                                    {trading.status === "completed" ? (
                                        <>
                                            <CheckCircle2 className="h-3 w-3 mr-1" />
                                            {t("wallet.trading.buyer.completed")}
                                        </>
                                    ) : trading.status === "cancelled" ? (
                                        <>
                                            <XCircle className="h-3 w-3 mr-1" />
                                            {t("trading.timeline.status.cancelled")}
                                        </>
                                    ) : (
                                        <>
                                            <Clock className="h-3 w-3 mr-1" />
                                            {t("wallet.trading.buyer.pending")}
                                        </>
                                    )}
                                </Badge>

                                {trading.transfer_content && (
                                    <div className="text-xs text-muted-foreground text-right">
                                        <p className="font-mono text-[10px]">{trading.transfer_content}</p>
                                    </div>
                                )}

                                {trading.status === "trading" && trading.transfer_image && (
                                    <p className="text-[11px] font-semibold text-emerald-600">
                                        {t("trading.timeline.proofSentWaiting")}
                                    </p>
                                )}
                                {trading.status === "trading" && !trading.transfer_image && bankingOf(trading) && (
                                    <Button
                                        size="sm"
                                        className="h-7 bg-emerald-600 px-2 text-xs hover:bg-emerald-700"
                                        onClick={() => setPayTarget(trading)}
                                    >
                                        <Upload className="mr-1 h-3.5 w-3.5" />
                                        {t("trading.timeline.resumePayment")}
                                    </Button>
                                )}
                                {trading.status === "trading" && !trading.transfer_image && (() => {
                                    const left = minutesLeft(trading.payment_deadline);
                                    if (left === null) return null;
                                    return left > 0 ? (
                                        <p className={`text-[11px] font-semibold ${left <= 10 ? "text-red-600" : "text-amber-600"}`}>
                                            {t("trading.timeline.payWithin", { minutes: left })}
                                        </p>
                                    ) : (
                                        <p className="text-[11px] font-semibold text-red-600">{t("trading.timeline.overdue")}</p>
                                    );
                                })()}

                                <div className="flex flex-col items-end gap-1">
                                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setTimelineId(trading.id)}>
                                        <ListOrdered className="mr-1 h-3.5 w-3.5" />
                                        {t("trading.timeline.view")}
                                    </Button>
                                    {trading.status === "completed" && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 border-amber-400 px-2 text-xs text-amber-700"
                                            onClick={() => setTimelineId(trading.id)}
                                        >
                                            <Star className="mr-1 h-3.5 w-3.5" />
                                            {t("trading.review.rateSeller")}
                                        </Button>
                                    )}
                                    {trading.status === "trading" && trading.transfer_image && !trading.Complain && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 border-amber-400 px-2 text-xs text-amber-700"
                                            onClick={() => setComplainId(trading.id)}
                                        >
                                            <MessageSquareWarning className="mr-1 h-3.5 w-3.5" />
                                            {t("trading.complain.create")}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}

            {payTarget && bankingOf(payTarget) && (
                <UploadPaymentProof
                    open={!!payTarget}
                    onClose={() => setPayTarget(null)}
                    trading_id={payTarget.id}
                    bankingInfo={bankingOf(payTarget)}
                    totalAmount={Number(payTarget.SellOrder?.price || 0)}
                />
            )}

            <TradingTimelineDialog
                open={timelineId !== null}
                onOpenChange={(v) => !v && setTimelineId(null)}
                tradingId={timelineId}
                myUserId={user?.id}
                onComplain={(id) => {
                    setTimelineId(null);
                    setComplainId(id);
                }}
            />
            <CreateComplainDialog open={complainId !== null} onOpenChange={(v) => !v && setComplainId(null)} tradingId={complainId} />
        </div>
    );
}
