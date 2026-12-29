import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import SmartPagination from "@/components/ui/smart-pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ShoppingCart, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import ReputationBadge from "./ReputationBadge";
import usePinGuard from "@/components/security/usePinGuard";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { toast } from "@/hooks/use-toast";
import bankingDataset from "@/constants/datasetBanking.json";
import UploadPaymentProof from "./UploadPaymentProof";
import UserReviewsDialog from "./UserReviewsDialog";

export default function MarketOrders() {
    const { t } = useTranslation();
    const { requestPin, pinDialog } = usePinGuard();
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [buyQuantity, setBuyQuantity] = useState(1);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
    const [showPaymentProof, setShowPaymentProof] = useState(false);
    const [paymentData, setPaymentData] = useState<any>(null);
    const [reviewsOf, setReviewsOf] = useState<{ id: number; name?: string | null } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const pageLimit = 5;
    const [filters, setFilters] = useState({
        age: "all",
        payment_method: "all",
        price_min: "",
        price_max: "",
        sort: "price_asc",
    });
    const [groupByPrice, setGroupByPrice] = useState(true);
    const AGE_OPTIONS = [1, 2, 3, 4, 5, 6];
    const SORT_OPTIONS = ["price_asc", "price_desc", "newest", "discount"];
    const setFilter = (key: string, value: string) => {
        setCurrentPage(1);
        setFilters((f) => ({ ...f, [key]: value }));
    };
    const resetFilters = () => {
        setCurrentPage(1);
        setFilters({ age: "all", payment_method: "all", price_min: "", price_max: "", sort: "price_asc" });
    };
    const hasActiveFilter =
        filters.age !== "all" ||
        filters.payment_method !== "all" ||
        !!filters.price_min ||
        !!filters.price_max ||
        filters.sort !== "price_asc";

    const {
        data: ordersData,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ["sell-orders-market", currentPage, filters, groupByPrice],
        queryFn: () =>
            tradingFloorApi.getSellOrdersForBuyer({
                page: currentPage,
                limit: pageLimit,
                sort: filters.sort as any,
                age: filters.age !== "all" ? Number(filters.age) : undefined,
                payment_method: filters.payment_method !== "all" ? filters.payment_method : undefined,
                price_min: filters.price_min ? Number(filters.price_min) : undefined,
                price_max: filters.price_max ? Number(filters.price_max) : undefined,
                group_by_price: groupByPrice ? 1 : undefined,
            }),
        refetchInterval: 30000,
    });

    const buyMutation = useMutationHooks((data: { sell_order_id: number; payment_method: string }) => tradingFloorApi.buyFromSellOrder(data), {
        onSuccess: (response: any) => {
            if (selectedPaymentMethod === "banking" && response.bankingInfo) {
                const trading_id = response.trading_id || response.data?.trading_id || response.data?.id || response.id;

                setPaymentData({
                    trading_id: trading_id,
                    bankingInfo: response.bankingInfo,
                    totalAmount: selectedOrder.price,
                });
                setSelectedOrder(null);
                setShowPaymentProof(true);
            } else {
                setSelectedOrder(null);
                toast({
                    title: t("wallet.trading.market.buySuccess"),
                    description: t("wallet.trading.market.buySuccessDesc"),
                });
            }
        },
        invalidateQueries: ["sell-orders-market", "wallet-balance", "my-plants"],
        showToast: selectedPaymentMethod === "point",
    });

    const handleBuyClick = (order: any) => {
        setSelectedOrder(order);
        setBuyQuantity(1);
        const firstPaymentMethod = order.SellOrderPaymentMethods?.[0]?.payment_method;
        setSelectedPaymentMethod(firstPaymentMethod || "");
    };

    const handleBuySubmit = async () => {
        if (!selectedOrder || !selectedPaymentMethod) return;
        const pin = await requestPin();
        if (pin === null) return;
        await buyMutation.mutate({
            sell_order_id: selectedOrder.id,
            payment_method: selectedPaymentMethod,
            ...(pin ? { pin } : {}),
        });
    };

    const orders = ordersData?.data || [];

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-5 w-16" />
                </div>

                <div className="grid grid-cols-12 gap-2 px-2 pb-2 border-b">
                    <Skeleton className="h-4 w-20 col-span-4" />
                    <Skeleton className="h-4 w-16 col-span-3" />
                    <Skeleton className="h-4 w-24 col-span-3" />
                    <Skeleton className="h-4 w-16 col-span-2" />
                </div>

                {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg border">
                        <div className="col-span-4 flex items-center gap-2">
                            <Skeleton className="h-12 w-12 rounded-md" />
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-3 w-24" />
                            </div>
                        </div>
                        <Skeleton className="h-5 w-20 col-span-3 ml-auto" />
                        <Skeleton className="h-6 w-16 col-span-3 mx-auto" />
                        <Skeleton className="h-8 w-16 col-span-2 mx-auto" />
                    </div>
                ))}
            </div>
        );
    }

    const filterBar = (
        <div className="flex flex-wrap items-end gap-2 p-3 rounded-lg bg-muted/40 border">
            <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t("wallet.trading.market.filterAge")}</Label>
                <Select value={filters.age} onValueChange={(v) => setFilter("age", v)}>
                    <SelectTrigger className="h-8 w-[110px] text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("wallet.trading.market.filterAll")}</SelectItem>
                        {AGE_OPTIONS.map((a) => (
                            <SelectItem key={a} value={String(a)}>
                                {a} {t("wallet.trading.years")}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t("wallet.trading.market.filterPayment")}</Label>
                <Select value={filters.payment_method} onValueChange={(v) => setFilter("payment_method", v)}>
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("wallet.trading.market.filterAll")}</SelectItem>
                        <SelectItem value="point">{t("wallet.trading.market.point")}</SelectItem>
                        <SelectItem value="banking">{t("wallet.trading.market.banking")}</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t("wallet.trading.market.filterPrice")}</Label>
                <div className="flex items-center gap-1">
                    <Input
                        inputMode="numeric"
                        placeholder={t("wallet.trading.market.filterFrom")}
                        value={filters.price_min}
                        onChange={(e) => setFilter("price_min", e.target.value.replace(/[^0-9]/g, ""))}
                        className="h-8 w-[100px] text-xs"
                    />
                    <span className="text-muted-foreground text-xs">–</span>
                    <Input
                        inputMode="numeric"
                        placeholder={t("wallet.trading.market.filterTo")}
                        value={filters.price_max}
                        onChange={(e) => setFilter("price_max", e.target.value.replace(/[^0-9]/g, ""))}
                        className="h-8 w-[100px] text-xs"
                    />
                </div>
            </div>
            <div className="space-y-1">
                <Label className="text-[11px] text-muted-foreground">{t("wallet.trading.market.sortLabel")}</Label>
                <Select value={filters.sort} onValueChange={(v) => setFilter("sort", v)}>
                    <SelectTrigger className="h-8 w-[150px] text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {SORT_OPTIONS.map((o) => (
                            <SelectItem key={o} value={o}>
                                {t(`wallet.trading.market.sort_${o}`)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <Button
                type="button"
                variant={groupByPrice ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                    setCurrentPage(1);
                    setGroupByPrice((v) => !v);
                }}
            >
                {t("wallet.trading.market.groupSamePrice")}
            </Button>
            {hasActiveFilter && (
                <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={resetFilters}>
                    {t("wallet.trading.market.clearFilters")}
                </Button>
            )}
        </div>
    );

    if (orders.length === 0) {
        return (
            <div className="space-y-4">
                {filterBar}
                <div className="py-12 text-center">
                    <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">{t("wallet.trading.market.empty")}</h3>
                    <p className="text-muted-foreground">
                        {hasActiveFilter ? t("wallet.trading.market.emptyFiltered") : t("wallet.trading.market.emptyDesc")}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
                <h3 className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    {t("wallet.trading.market.orderBook")}
                </h3>
                <Badge variant="secondary" className="text-xs">
                    {orders.length} {t("wallet.trading.market.orders")}
                </Badge>
            </div>

            {filterBar}

            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-muted-foreground px-2 pb-2 border-b">
                <div className="col-span-4">{t("wallet.trading.market.product")}</div>
                <div className="col-span-3 text-right">{t("wallet.trading.market.price")}</div>
                <div className="col-span-3 text-center">{t("wallet.trading.market.payment")}</div>
                <div className="col-span-2 text-center">{t("wallet.trading.market.action")}</div>
            </div>

            <div className="space-y-1 max-h-[600px] overflow-y-auto">
                {orders.map((order: any) => (
                    <div
                        key={order.id}
                        className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg transition-colors border border-transparent hover:bg-emerald-50/60 hover:border-emerald-200"
                    >
                        <div className="col-span-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <img src={order.Product?.images[0]} alt={order.Product?.name} className="h-12 w-12 rounded-md" />
                                    <div>
                                        <p className="font-semibold text-sm line-clamp-1">{order.Product?.name}</p>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <span>
                                                {order.Product?.age} {t("wallet.trading.years")}
                                            </span>
                                            <span>•</span>
                                            <span className="line-clamp-1">{order.Product?.status}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-span-3 text-right">
                            <p className="font-bold text-emerald-700 text-sm">{formatPrice(order.price)}</p>
                            {(order.group_tree_count ?? 0) > 1 ? (
                                <p className="text-xs font-medium text-emerald-700">
                                    × {order.group_tree_count} {t("wallet.trading.market.treesUnit")}
                                </p>
                            ) : (
                                <p className="text-xs text-muted-foreground">{t("wallet.trading.market.perUnit")}</p>
                            )}
                        </div>

                        <div className="col-span-3 flex justify-center gap-1">
                            {order.SellOrderPaymentMethods?.map((pm: any) => (
                                <Badge key={pm.id} variant="outline" className="text-xs px-1.5 py-0 bg-white/60">
                                    {pm.payment_method === "point" ? t("wallet.trading.market.point") : t("wallet.trading.market.banking")}
                                </Badge>
                            ))}
                        </div>

                        <div className="col-span-2 flex justify-center">
                            <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700 text-xs h-8 px-3 shadow-sm"
                                disabled={order.remaining_quantity === 0}
                                onClick={() => handleBuyClick(order)}
                            >
                                {order.remaining_quantity === 0 ? t("wallet.trading.market.soldOut") : t("wallet.trading.market.buy")}
                            </Button>
                        </div>

                    </div>
                ))}
            </div>

            {ordersData && (ordersData.pagination?.totalPages || 0) > 1 && (
                <div className="pt-4 border-t">
                    <SmartPagination
                        currentPage={currentPage}
                        totalPages={ordersData.pagination.totalPages}
                        onPageChange={(page) => !isLoading && setCurrentPage(page)}
                        size="sm"
                    />
                </div>
            )}

            <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ShoppingCart className="h-5 w-5 text-emerald-600" />
                            {t("wallet.trading.market.buyOrder")}
                        </DialogTitle>
                        <DialogDescription>{t("wallet.trading.market.buyOrderDesc")}</DialogDescription>
                    </DialogHeader>

                    {selectedOrder && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                <img src={selectedOrder.Product?.images?.[0]} alt={selectedOrder.Product?.name} className="h-16 w-16 rounded-md object-cover" />
                                <div className="flex-1">
                                    <p className="font-semibold">{selectedOrder.Product?.name}</p>
                                    <p className="text-sm font-bold text-emerald-700">
                                        {formatPrice(selectedOrder.price)}/{t("wallet.trading.market.unit")}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2 text-sm border rounded-lg p-3 bg-white">
                                {selectedOrder.Product?.code && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t("wallet.trading.market.plantCode")}:</span>
                                        <span className="font-mono font-medium">{selectedOrder.Product.code}</span>
                                    </div>
                                )}

                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t("wallet.trading.market.age")}:</span>
                                    <span className="font-medium">
                                        {selectedOrder.Product?.age} {t("wallet.trading.years")}
                                        {selectedOrder.Product?.birth_date && (
                                            <> · {t("wallet.trading.market.birthDate")}: {new Date(selectedOrder.Product.birth_date).toLocaleDateString("vi-VN")}</>
                                        )}
                                    </span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t("wallet.trading.market.status")}:</span>
                                    <span className="font-medium">{selectedOrder.Product?.status}</span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t("wallet.trading.market.location")}:</span>
                                    <span className="font-medium text-right">
                                        {selectedOrder.Product?.Cell ? (
                                            <>
                                                {selectedOrder.Product.Cell.Bed?.Garden?.name} → {selectedOrder.Product.Cell.Bed?.name} → {t("wallet.trading.market.cell")} {selectedOrder.Product.Cell.number}
                                            </>
                                        ) : (
                                            t("wallet.trading.createOrder.notAssigned") || "Chưa gán"
                                        )}
                                    </span>
                                </div>

                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t("wallet.trading.market.seller")}:</span>
                                    <div className="text-right">
                                        <span className="font-medium">{selectedOrder.User?.full_name}</span>
                                        <ReputationBadge
                                            rating={selectedOrder.User?.rating_avg}
                                            count={selectedOrder.User?.rating_count}
                                            successRate={selectedOrder.seller_success_rate}
                                            completed={selectedOrder.seller_completed_trades ?? selectedOrder.User?.completed_trades_count}
                                        />
                                        {Number(selectedOrder.User?.rating_count || 0) > 0 && selectedOrder.User?.id && (
                                            <button
                                                type="button"
                                                className="block ml-auto text-[11px] font-medium text-amber-600 underline hover:text-amber-700"
                                                onClick={() =>
                                                    setReviewsOf({ id: Number(selectedOrder.User.id), name: selectedOrder.User?.full_name })
                                                }
                                            >
                                                {t("trading.reputation.viewAll", { count: Number(selectedOrder.User?.rating_count || 0) })}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {(() => {
                                    const care =
                                        selectedOrder.Product?.care_service ||
                                        selectedOrder.Product?.ProductServices?.find((s: any) => s.service_type === "care");
                                    return (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{t("wallet.trading.market.carePackage")}:</span>
                                            <span className="font-medium text-right">
                                                {care ? (
                                                    <>
                                                        {t("wallet.trading.market.expiresOn")} {new Date(care.end_date).toLocaleDateString("vi-VN")} ({t("wallet.trading.market.yearsPaid", { count: care.years_paid })})
                                                    </>
                                                ) : (
                                                    t("wallet.trading.market.noPackage")
                                                )}
                                            </span>
                                        </div>
                                    );
                                })()}

                                {(() => {
                                    const ins =
                                        selectedOrder.Product?.insurance_service ||
                                        selectedOrder.Product?.ProductServices?.find((s: any) => s.service_type === "insurance");
                                    return (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{t("wallet.trading.market.insurancePackage")}:</span>
                                            <span className="font-medium text-right">
                                                {ins ? (
                                                    <>
                                                        {t("wallet.trading.market.expiresOn")} {new Date(ins.end_date).toLocaleDateString("vi-VN")} ({t("wallet.trading.market.yearsPaid", { count: ins.years_paid })})
                                                    </>
                                                ) : (
                                                    t("wallet.trading.market.noPackage")
                                                )}
                                            </span>
                                        </div>
                                    );
                                })()}
                            </div>

                            <div className="space-y-2">
                                <Label>{t("wallet.trading.market.paymentMethod")}</Label>
                                <RadioGroup value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                                    {selectedOrder.SellOrderPaymentMethods?.map((pm: any) => {
                                        const bankInfo =
                                            pm.payment_method === "banking" && pm.Banking
                                                ? bankingDataset.find((b) => b.shortName === pm.Banking.bank_name || b.name === pm.Banking.bank_name)
                                                : null;

                                        return (
                                            <div key={pm.id} className="flex items-center space-x-2">
                                                <RadioGroupItem value={pm.payment_method} id={`payment-${pm.id}`} />
                                                <Label htmlFor={`payment-${pm.id}`} className="flex items-center gap-2 cursor-pointer">
                                                    <Badge variant="outline" className="text-xs">
                                                        {pm.payment_method === "point"
                                                            ? t("wallet.trading.market.point")
                                                            : t("wallet.trading.market.banking")}
                                                    </Badge>
                                                    {pm.payment_method === "banking" && pm.Banking && (
                                                        <div className="flex items-center gap-2">
                                                            {bankInfo?.logo && (
                                                                <img
                                                                    src={bankInfo.logo}
                                                                    alt={pm.Banking.bank_name}
                                                                    className="w-5 h-5 object-contain"
                                                                />
                                                            )}
                                                            <span className="text-xs text-muted-foreground">
                                                                {pm.Banking.bank_name} - {pm.Banking.account_number.replace(/\d(?=\d{4})/g, "*")}
                                                            </span>
                                                        </div>
                                                    )}
                                                </Label>
                                            </div>
                                        );
                                    })}
                                </RadioGroup>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                                <span className="font-semibold">{t("wallet.trading.market.total")}</span>
                                <span className="text-lg font-bold text-emerald-700">{formatPrice(selectedOrder.price * buyQuantity)}</span>
                            </div>

                            <div className="flex gap-2">
                                <Button variant="outline" onClick={() => setSelectedOrder(null)} className="flex-1" disabled={buyMutation.isPending}>
                                    {t("wallet.trading.market.cancel")}
                                </Button>
                                <Button
                                    onClick={handleBuySubmit}
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                                    disabled={buyMutation.isPending || !selectedPaymentMethod}
                                >
                                    {buyMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    {t("wallet.trading.market.confirmBuy")}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {paymentData && (
                <UploadPaymentProof
                    open={showPaymentProof}
                    onClose={() => {
                        setShowPaymentProof(false);
                        setPaymentData(null);
                    }}
                    trading_id={paymentData.trading_id}
                    bankingInfo={paymentData.bankingInfo}
                    totalAmount={paymentData.totalAmount}
                />
            )}
            <UserReviewsDialog
                open={!!reviewsOf}
                onOpenChange={(v) => !v && setReviewsOf(null)}
                userId={reviewsOf?.id ?? null}
                userName={reviewsOf?.name}
            />
            {pinDialog}
        </div>
    );
}
