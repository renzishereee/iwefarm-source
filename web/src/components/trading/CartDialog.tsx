import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { tradingFloorApi } from "@/lib/api";
import { productName } from "@/lib/productName";
import { formatPrice } from "@/utils/utils";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { AlertCircle, Copy, CreditCard, Loader2, ShoppingCart, Store, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import bankingDataset from "@/constants/datasetBanking.json";
import UploadPaymentProof from "./UploadPaymentProof";
import usePinGuard from "@/components/security/usePinGuard";

interface CartDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

type ProofBankingInfo = {
    id: number;
    account_name: string;
    account_number: string;
    bank_name: string;
    user_id: number;
};

export default function CartDialog({ open, onOpenChange }: CartDialogProps) {
    const { t } = useTranslation();
    const { requestPin, pinDialog } = usePinGuard();
    const { toast } = useToast();

    const [checkoutResult, setCheckoutResult] = useState<any>(null);
    const [showProof, setShowProof] = useState(false);
    const [proofData, setProofData] = useState<{ trading_id: number; bankingInfo: ProofBankingInfo; totalAmount: number } | null>(null);

    const {
        data: cartResp,
        isLoading,
    } = useQuery({
        queryKey: ["trading-cart"],
        queryFn: tradingFloorApi.getCart,
        enabled: open,
    });
    const cart = cartResp?.data;
    const sellers: any[] = cart?.sellers ?? [];

    const errorTitle = (error: any) =>
        error?.response?.data?.error || error?.response?.data?.message || t("common.error");

    const removeMutation = useMutationHooks((sellOrderId: number) => tradingFloorApi.removeFromCart(sellOrderId), {
        invalidateQueries: ["trading-cart", "trading-cart-count"],
        showToast: false,
        onError: (error: any) => toast({ title: errorTitle(error), variant: "destructive" }),
    });

    const checkoutMutation = useMutationHooks((pin?: string) => tradingFloorApi.checkoutCart(pin), {
        invalidateQueries: ["trading-cart", "trading-cart-count"],
        showToast: false,
        onSuccess: (res: any) => {
            setCheckoutResult(res?.data ?? res);
            toast({ title: t("wallet.trading.cart.checkoutSuccess"), variant: "default" });
        },
        onError: (error: any) => toast({ title: errorTitle(error), variant: "destructive" }),
    });

    const handleCheckout = async () => {
        const pin = await requestPin();
        if (pin === null) return;
        checkoutMutation.mutate(pin || undefined);
    };

    const handleOpenChange = (v: boolean) => {
        if (!v) {
            setCheckoutResult(null);
            setShowProof(false);
            setProofData(null);
        }
        onOpenChange(v);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({ title: t("wallet.trading.payment.copied") });
    };

    const openProof = (block: any, item: any) => {
        setProofData({
            trading_id: item.trading_id,
            bankingInfo: {
                id: 0,
                user_id: block.seller?.id ?? 0,
                account_name: block.banking?.account_name,
                account_number: block.banking?.account_number,
                bank_name: block.banking?.bank_name,
            },
            totalAmount: item.price,
        });
        setShowProof(true);
    };

    const renderCartItem = (item: any) => {
        const basePrice = typeof item.base_price === "number" ? item.base_price : null;
        const salePrice = item.price;
        const pct = item.pct_adjust;
        const hasPct = typeof pct === "number" && pct !== 0;
        const pctDown = hasPct && pct < 0;
        const showBase = basePrice != null && basePrice !== salePrice;
        return (
            <div key={item.sell_order_id} className="flex items-center gap-3 rounded-md border bg-white p-2.5">
                <img
                    src={item.Product?.images?.[0]}
                    alt={item.Product?.name}
                    className="h-12 w-12 flex-shrink-0 rounded-md border-2 border-primary/20 object-cover"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="line-clamp-1 text-sm font-semibold">{productName(item.Product)}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        {item.Product?.code && <span className="font-mono">{item.Product.code}</span>}
                        {item.Product?.age != null && (
                            <span>
                                {item.Product.age} {t("wallet.trading.years")}
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex flex-col items-end gap-0.5 text-right">
                    <div className="flex items-baseline gap-1.5">
                        {showBase && <span className="text-xs text-muted-foreground line-through">{formatPrice(basePrice!)}</span>}
                        {hasPct && (
                            <span className={`text-[11px] font-semibold ${pctDown ? "text-emerald-600" : "text-red-600"}`}>
                                {pct > 0 ? "+" : ""}
                                {Math.round(pct * 100) / 100}%
                            </span>
                        )}
                    </div>
                    <p className="text-sm font-bold text-emerald-700">{formatPrice(salePrice)}</p>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 flex-shrink-0 p-0 text-muted-foreground hover:text-red-600"
                    title={t("wallet.trading.cart.remove")}
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(item.sell_order_id)}
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        );
    };

    const renderCartView = () => {
        if (isLoading) {
            return (
                <div className="space-y-3">
                    {[1, 2].map((i) => (
                        <div key={i} className="space-y-2 rounded-lg border p-3">
                            <Skeleton className="h-4 w-40" />
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-12 w-12 rounded-md" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                                <Skeleton className="h-5 w-20" />
                            </div>
                        </div>
                    ))}
                </div>
            );
        }

        if (sellers.length === 0) {
            return (
                <div className="py-12 text-center">
                    <ShoppingCart className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                    <h3 className="mb-1 text-lg font-semibold">{t("wallet.trading.cart.empty")}</h3>
                    <p className="text-muted-foreground">{t("wallet.trading.cart.emptyDesc")}</p>
                </div>
            );
        }

        return (
            <div className="space-y-4">
                {sellers.map((group: any) => (
                    <div key={group.seller?.id} className="space-y-2 rounded-lg border bg-muted/20 p-3">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                            <Store className="h-4 w-4 text-emerald-600" />
                            <span className="line-clamp-1">
                                {group.seller?.full_name || t("wallet.trading.cart.seller")}
                            </span>
                        </div>
                        <div className="space-y-2">{group.items?.map(renderCartItem)}</div>
                        <div className="flex items-center justify-between border-t pt-2 text-sm">
                            <span className="text-muted-foreground">{t("wallet.trading.cart.subtotal")}</span>
                            <span className="font-semibold text-emerald-700">{formatPrice(group.subtotal ?? 0)}</span>
                        </div>
                    </div>
                ))}

                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <span className="font-semibold">{t("wallet.trading.cart.total")}</span>
                    <span className="text-lg font-bold text-emerald-700">{formatPrice(cart?.total ?? 0)}</span>
                </div>

                <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    disabled={checkoutMutation.isPending}
                    onClick={() => handleCheckout()}
                >
                    {checkoutMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <CreditCard className="mr-2 h-4 w-4" />
                    {t("wallet.trading.cart.checkout")}
                </Button>
            </div>
        );
    };

    const renderCheckoutView = () => {
        const blocks: any[] = checkoutResult?.blocks ?? [];
        const failed: any[] = checkoutResult?.failed ?? [];
        return (
            <div className="space-y-4">
                <p className="text-sm text-muted-foreground">{t("wallet.trading.cart.paymentBlocksDesc")}</p>

                {blocks.map((block: any) => {
                    const bankInfo = bankingDataset.find(
                        (b) => b.shortName === block.banking?.bank_name || b.name === block.banking?.bank_name
                    );
                    return (
                        <div key={block.seller?.id} className="space-y-3 rounded-lg border p-3">
                            <div className="flex items-center gap-2 text-sm font-semibold">
                                <Store className="h-4 w-4 text-emerald-600" />
                                <span className="line-clamp-1">
                                    {block.seller?.full_name || t("wallet.trading.cart.seller")}
                                </span>
                            </div>

                            <div className="space-y-2 rounded-lg border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 p-3">
                                <div className="flex items-center gap-2">
                                    {bankInfo?.logo && (
                                        <img src={bankInfo.logo} alt={block.banking?.bank_name} className="h-7 w-7 object-contain" />
                                    )}
                                    <h4 className="font-bold text-emerald-900">{block.banking?.bank_name}</h4>
                                </div>
                                <div className="flex items-center justify-between rounded bg-white/60 p-2">
                                    <div className="min-w-0">
                                        <p className="text-[11px] text-emerald-700">{t("wallet.trading.payment.accountName")}</p>
                                        <p className="truncate text-sm font-semibold">{block.banking?.account_name}</p>
                                    </div>
                                    <Button type="button" variant="ghost" size="sm" className="h-6 flex-shrink-0" onClick={() => copyToClipboard(block.banking?.account_name)}>
                                        <Copy className="h-3 w-3" />
                                    </Button>
                                </div>
                                <div className="flex items-center justify-between rounded bg-white/60 p-2">
                                    <div className="min-w-0">
                                        <p className="text-[11px] text-emerald-700">{t("wallet.trading.payment.accountNumber")}</p>
                                        <p className="truncate text-sm font-bold tracking-wider">{block.banking?.account_number}</p>
                                    </div>
                                    <Button type="button" variant="ghost" size="sm" className="h-6 flex-shrink-0" onClick={() => copyToClipboard(block.banking?.account_number)}>
                                        <Copy className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {block.items?.map((item: any) => (
                                    <div key={item.trading_id} className="space-y-2 rounded-md border bg-white p-2.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="line-clamp-1 text-sm font-semibold">{item.product_name}</p>
                                                {item.product_code && (
                                                    <p className="font-mono text-xs text-muted-foreground">{item.product_code}</p>
                                                )}
                                            </div>
                                            <div className="flex-shrink-0 text-right">
                                                <p className="text-[11px] text-muted-foreground">{t("wallet.trading.cart.amount")}</p>
                                                <p className="text-sm font-bold text-emerald-700">{formatPrice(item.price)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 rounded bg-muted/50 p-2">
                                            <div className="min-w-0">
                                                <p className="text-[11px] text-muted-foreground">{t("wallet.trading.cart.transferContent")}</p>
                                                <p className="truncate font-mono text-xs font-semibold">{item.transfer_content}</p>
                                            </div>
                                            <Button type="button" variant="ghost" size="sm" className="h-6 flex-shrink-0" onClick={() => copyToClipboard(item.transfer_content)}>
                                                <Copy className="h-3 w-3" />
                                            </Button>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-8 w-full border-emerald-600 text-xs text-emerald-700 hover:bg-emerald-50"
                                            onClick={() => openProof(block, item)}
                                        >
                                            <Upload className="mr-1.5 h-3.5 w-3.5" />
                                            {t("wallet.trading.cart.uploadProof")}
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center justify-between border-t pt-2 text-sm">
                                <span className="text-muted-foreground">{t("wallet.trading.cart.subtotal")}</span>
                                <span className="font-semibold text-emerald-700">{formatPrice(block.subtotal ?? 0)}</span>
                            </div>
                        </div>
                    );
                })}

                {failed.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                            <AlertCircle className="h-4 w-4" />
                            {t("wallet.trading.cart.failed")}
                        </div>
                        <ul className="space-y-1 text-xs text-red-700">
                            {failed.map((f: any, idx: number) => (
                                <li key={`${f.sell_order_id}-${idx}`}>
                                    #{f.sell_order_id} — {f.reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {checkoutResult?.total != null && (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <span className="font-semibold">{t("wallet.trading.cart.total")}</span>
                        <span className="text-lg font-bold text-emerald-700">{formatPrice(checkoutResult.total)}</span>
                    </div>
                )}

                <Button variant="outline" className="w-full" onClick={() => handleOpenChange(false)}>
                    {t("wallet.trading.cart.close")}
                </Button>
            </div>
        );
    };

    const isCheckout = !!checkoutResult;

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {isCheckout ? (
                                <CreditCard className="h-5 w-5 text-emerald-600" />
                            ) : (
                                <ShoppingCart className="h-5 w-5 text-emerald-600" />
                            )}
                            {isCheckout ? t("wallet.trading.cart.paymentBlocksTitle") : t("wallet.trading.cart.title")}
                        </DialogTitle>
                        <DialogDescription>
                            {isCheckout ? t("wallet.trading.cart.paymentBlocksDesc") : t("wallet.trading.cart.description")}
                        </DialogDescription>
                    </DialogHeader>

                    {isCheckout ? renderCheckoutView() : renderCartView()}
                </DialogContent>
            </Dialog>

            {proofData && (
                <UploadPaymentProof
                    open={showProof}
                    onClose={() => {
                        setShowProof(false);
                        setProofData(null);
                    }}
                    trading_id={proofData.trading_id}
                    bankingInfo={proofData.bankingInfo}
                    totalAmount={proofData.totalAmount}
                />
            )}
            {pinDialog}
        </>
    );
}
