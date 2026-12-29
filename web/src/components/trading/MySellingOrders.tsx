import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { vi, enUS } from "date-fns/locale";
import { AlertTriangle, CheckCircle2, Clock, Loader2, ShoppingBag, Star, User, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import TradingTimelineDialog from "./TradingTimelineDialog";
import usePinGuard from "@/components/security/usePinGuard";

export default function MySellingOrders() {
    const { t, i18n } = useTranslation();
    const { toast } = useToast();
    const { user } = useAuth();
    const [timelineId, setTimelineId] = useState<number | null>(null);
    const { requestPin, pinDialog } = usePinGuard();

    const locale = i18n.language === "vi" ? vi : enUS;

    const { data: buyOrdersData, isLoading: loadingBuyOrders } = useQuery({
        queryKey: ["all-buy-orders"],
        queryFn: () => tradingFloorApi.getBuyOrdersForSellOrder(null, { page: 1, limit: 100 }),
    });

    const confirmMutation = useMutationHooks((data: { sell_order_id: number; trading_id: number; pin?: string }) => tradingFloorApi.confirmReceivedMoney(data), {
        onSuccess: (res: any) => {
            if (res?.success === false) {
                toast({ title: res?.message || t("wallet.trading.seller.confirmFailed"), variant: "destructive" });
                return;
            }
            toast({
                title: t("wallet.trading.seller.confirmSuccess"),
                description: t("wallet.trading.seller.confirmSuccessDesc"),
            });
        },
        onError: (err: any) => {
            toast({
                title: err?.response?.data?.message || t("wallet.trading.seller.confirmFailed"),
                variant: "destructive",
            });
        },
        invalidateQueries: ["all-buy-orders"],
        showToast: false,
    });

    const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
    const [selectedBuyOrder, setSelectedBuyOrder] = useState<any | null>(null);
    const [actionKind, setActionKind] = useState<null | "reject" | "cancel">(null);
    const [actionTarget, setActionTarget] = useState<any | null>(null);
    const [actionReason, setActionReason] = useState("");

    const sellerActionMutation = useMutationHooks(
        (data: { kind: "reject" | "cancel"; trading_id: number; reason: string }) =>
            data.kind === "reject"
                ? tradingFloorApi.rejectPaymentProof({ trading_id: data.trading_id, reason: data.reason })
                : tradingFloorApi.cancelTradingBySeller({ trading_id: data.trading_id, reason: data.reason }),
        {
            onSuccess: (res: any) => {
                if (res?.success === false) {
                    toast({ title: res?.message || t("common.error"), variant: "destructive" });
                    return;
                }
                toast({ title: res?.message || t("common.success") });
                setActionKind(null);
                setActionTarget(null);
                setActionReason("");
            },
            onError: (err: any) =>
                toast({ title: err?.response?.data?.message || t("common.error"), variant: "destructive" }),
            invalidateQueries: ["all-buy-orders"],
            showToast: false,
        },
    );

    const openSellerAction = (buyOrder: any, kind: "reject" | "cancel") => {
        setActionTarget(buyOrder);
        setActionKind(kind);
        setActionReason("");
    };

    const openConfirmDialog = (buyOrder: any) => {
        setSelectedBuyOrder(buyOrder);
        setConfirmDialogOpen(true);
    };

    const closeConfirmDialog = () => {
        setSelectedBuyOrder(null);
        setConfirmDialogOpen(false);
    };

    const handleConfirmReceived = async () => {
        if (!selectedBuyOrder) return;
        const pin = await requestPin();
        if (pin === null) return;
        confirmMutation.mutate({
            sell_order_id: selectedBuyOrder.SellOrderId,
            trading_id: selectedBuyOrder.id,
            ...(pin ? { pin } : {}),
        });
        closeConfirmDialog();
    };

    const buyOrders = buyOrdersData?.buyOrders || [];

    if (loadingBuyOrders) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                    <Card key={i}>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-12 w-12 rounded-lg" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-48" />
                                </div>
                                <Skeleton className="h-9 w-24" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        );
    }

    if (buyOrders.length === 0) {
        return (
            <div className="text-center py-12">
                <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t("wallet.trading.seller.noOrders")}</h3>
                <p className="text-muted-foreground">{t("wallet.trading.seller.noOrdersDesc")}</p>
            </div>
        );
    }

    return (
        <div>
            <div className="space-y-3 max-h-[60vh] overflow-auto pr-2">
                {buyOrders.map((buyOrder: any) => (
                    <Card key={buyOrder.id} className="border-2 hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <div className="flex items-start gap-4">
                                <div className="flex-shrink-0">
                                    <Avatar className="h-20 w-20 rounded-lg">
                                        <AvatarImage src={buyOrder.SellOrder?.Product?.images[0]} alt={buyOrder.SellOrder?.Product?.name} />
                                        <AvatarFallback>
                                            <img
                                                src={buyOrder.SellOrder?.Product?.images[0]}
                                                alt={buyOrder.SellOrder?.Product?.name}
                                                className="h-20 w-20 object-cover rounded-lg"
                                            />
                                        </AvatarFallback>
                                    </Avatar>
                                </div>

                                <div className="flex-1 space-y-2">
                                    <div>
                                        <h3 className="font-bold text-base">{buyOrder.SellOrder?.Product?.name}</h3>
                                        <p className="text-xs text-muted-foreground">
                                            {buyOrder.SellOrder?.Product?.age} {t("wallet.trading.years")} • {buyOrder.SellOrder?.Product?.status}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                                            <User className="h-4 w-4 text-emerald-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold">{buyOrder.User?.full_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                <Clock className="h-3 w-3 inline mr-1" />
                                                {formatDistanceToNow(new Date(buyOrder.transfer_date), { addSuffix: true, locale })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="text-muted-foreground">{t("wallet.trading.seller.quantity")}:</span>
                                            <span className="ml-1 font-semibold">{buyOrder.trading_quantity}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">{t("wallet.trading.seller.total")}:</span>
                                            <span className="ml-1 font-bold text-emerald-700">{formatPrice(buyOrder.SellOrder?.price)}</span>
                                        </div>
                                    </div>

                                    {buyOrder.transfer_image && (
                                        <div>
                                            <p className="text-xs text-muted-foreground mb-1">{t("wallet.trading.seller.transferProof")}:</p>
                                            <a
                                                href={buyOrder.transfer_image}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block w-20 h-20 rounded border-2 border-emerald-200 hover:border-emerald-400 transition-colors overflow-hidden"
                                            >
                                                <img src={buyOrder.transfer_image} alt="Transfer proof" className="w-full h-full object-cover" />
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <Badge variant={buyOrder.status === "trading" ? (buyOrder.transfer_image ? "default" : "outline") : "secondary"}>
                                        {buyOrder.status === "trading"
                                            ? buyOrder.transfer_image
                                                ? t("wallet.trading.seller.pending")
                                                : t("wallet.trading.seller.waitingBuyerPayment")
                                            : t("wallet.trading.seller.confirmed")}
                                    </Badge>

                                    {buyOrder.status === "trading" && !buyOrder.transfer_image ? (
                                        <>
                                            <p className="text-[11px] text-muted-foreground text-right max-w-[160px]">
                                                {t("wallet.trading.seller.buyerNotUploaded")}
                                            </p>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 border-red-300 px-2 text-xs text-red-600"
                                                onClick={() => openSellerAction(buyOrder, "cancel")}
                                            >
                                                <XCircle className="mr-1 h-3.5 w-3.5" />
                                                {t("wallet.trading.seller.cancelBySeller")}
                                            </Button>
                                        </>
                                    ) : buyOrder.status === "trading" ? (
                                        <Button
                                            size="sm"
                                            className="bg-emerald-600 hover:bg-emerald-700"
                                            onClick={() => openConfirmDialog(buyOrder)}
                                            disabled={confirmMutation.isPending}
                                        >
                                            {confirmMutation.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                                            <CheckCircle2 className="h-3 w-3 mr-1" />
                                            {t("wallet.trading.seller.confirmReceived")}
                                        </Button>
                                    ) : (
                                        <div className="flex items-center gap-1 text-xs text-green-600">
                                            <CheckCircle2 className="h-4 w-4" />
                                            <span>{t("wallet.trading.seller.confirmed")}</span>
                                        </div>
                                    )}

                                    {buyOrder.status === "trading" && buyOrder.transfer_image && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 border-amber-400 px-2 text-xs text-amber-700"
                                            onClick={() => openSellerAction(buyOrder, "reject")}
                                        >
                                            <AlertTriangle className="mr-1 h-3.5 w-3.5" />
                                            {t("wallet.trading.seller.rejectProof")}
                                        </Button>
                                    )}
                                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setTimelineId(buyOrder.id)}>
                                        {t("trading.timeline.view")}
                                    </Button>
                                    {["completed", "cancelled"].includes(buyOrder.status) && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 border-amber-400 px-2 text-xs text-amber-700"
                                            onClick={() => setTimelineId(buyOrder.id)}
                                        >
                                            <Star className="mr-1 h-3.5 w-3.5" />
                                            {t("trading.review.rateBuyer")}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <TradingTimelineDialog
                open={timelineId !== null}
                onOpenChange={(v) => !v && setTimelineId(null)}
                tradingId={timelineId}
                myUserId={user?.id}
            />

            <Dialog open={actionKind !== null} onOpenChange={(v) => !v && setActionKind(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {actionKind === "reject"
                                ? t("wallet.trading.seller.rejectProofTitle")
                                : t("wallet.trading.seller.cancelBySellerTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {actionKind === "reject"
                                ? t("wallet.trading.seller.rejectProofDesc")
                                : t("wallet.trading.seller.cancelBySellerDesc")}
                        </DialogDescription>
                    </DialogHeader>
                    <Textarea
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        placeholder={t("wallet.trading.seller.rejectProofPlaceholder")}
                        rows={3}
                        maxLength={255}
                    />
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setActionKind(null)}>
                            {t("common.cancel")}
                        </Button>
                        <Button
                            className={actionKind === "reject" ? "bg-amber-600 hover:bg-amber-700" : "bg-red-600 hover:bg-red-700"}
                            disabled={sellerActionMutation.isPending || (actionKind === "reject" && !actionReason.trim())}
                            onClick={() =>
                                actionTarget &&
                                sellerActionMutation.mutate({
                                    kind: actionKind as "reject" | "cancel",
                                    trading_id: actionTarget.id,
                                    reason: actionReason.trim(),
                                })
                            }
                        >
                            {sellerActionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t("common.confirm")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("wallet.trading.seller.confirmPromptTitle")}</DialogTitle>
                        <DialogDescription>{t("wallet.trading.seller.confirmPromptDetail")}</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <p className="text-sm text-muted-foreground">{t("wallet.trading.seller.confirmPromptNotice")}</p>
                        {selectedBuyOrder && (
                            <div className="mt-3 space-y-2">
                                <div className="flex items-start gap-3">
                                    <img src={selectedBuyOrder.SellOrder?.Product?.images[0]} className="h-12 w-12 rounded-md object-cover" />
                                    <div className="flex-1">
                                        <div className="font-semibold">{selectedBuyOrder.SellOrder?.Product?.name}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {selectedBuyOrder.User?.full_name} • {formatPrice(selectedBuyOrder.SellOrder?.price)}
                                        </div>
                                    </div>
                                </div>

                                {selectedBuyOrder.transfer_image && (
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-1">{t("wallet.trading.seller.transferProof")}:</p>
                                        <a href={selectedBuyOrder.transfer_image} target="_blank" rel="noopener noreferrer" className="inline-block">
                                            <img
                                                src={selectedBuyOrder.transfer_image}
                                                alt="Transfer proof"
                                                className="h-28 w-28 object-cover rounded border"
                                            />
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={closeConfirmDialog}>
                            {t("common.cancel")}
                        </Button>
                        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={handleConfirmReceived}>
                            {t("wallet.trading.seller.confirmReceived")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {pinDialog}
        </div>
    );
}
