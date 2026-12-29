import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import usePinGuard from '@/components/security/usePinGuard';
import { useMutationHooks } from '@/hooks/useMutationHooks';
import { bankingApi, tradingFloorApi } from '@/lib/api';
import { formatPrice } from '@/utils/utils';
import { useQuery } from '@tanstack/react-query';
import { Loader2, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function BuyRequestMatches() {
    const { t } = useTranslation();
    const { requestPin, pinDialog } = usePinGuard();
    const [selectedProducts, setSelectedProducts] = useState<Record<number, string>>({});
    const [selectedBankings, setSelectedBankings] = useState<Record<number, string>>({});
    const [taxTermsAccepted, setTaxTermsAccepted] = useState<Record<number, boolean>>({});

    const { data, isLoading } = useQuery({
        queryKey: ['buy-request-matches'],
        queryFn: () => tradingFloorApi.getSellerMatchedBuyRequests({ page: 1, limit: 50 }),
    });

    const { data: bankingData } = useQuery({
        queryKey: ['bankings'],
        queryFn: () => bankingApi.getBankings(),
    });

    const acceptMutation = useMutationHooks((payload: {
        buyOrderId: number;
        product_id: number;
        banking_id?: number;
        tax_terms_accepted: true;
        pin?: string;
    }) => (
        tradingFloorApi.acceptBuyRequest(payload.buyOrderId, {
            product_id: payload.product_id,
            banking_id: payload.banking_id,
            tax_terms_accepted: payload.tax_terms_accepted,
            pin: payload.pin,
        })
    ), {
        invalidateQueries: ['buy-request-matches', 'my-buy-requests', 'sell-orders-market', 'sell-order-for-seller', 'wallet-balance', 'my-plants'],
        showToast: true,
    });

    const buyRequests = data?.data || [];
    const bankings = bankingData?.data || [];

    const handleAccept = async (item: any) => {
        const productId = Number(selectedProducts[item.id] || item.matching_products?.[0]?.id);
        const bankingId = item.payment_method === 'banking' ? Number(selectedBankings[item.id]) : undefined;
        if (!productId) return;
        if (item.payment_method === 'banking' && !bankingId) return;
        if (!taxTermsAccepted[item.id]) return;

        const pin = await requestPin();
        if (pin === null) return;
        acceptMutation.mutate({
            buyOrderId: item.id,
            product_id: productId,
            banking_id: bankingId,
            tax_terms_accepted: true,
            ...(pin ? { pin } : {}),
        });
    };

    if (isLoading) {
        return (
            <div className="space-y-2">
                {[1, 2, 3].map((item) => <Skeleton key={item} className="h-24 w-full" />)}
            </div>
        );
    }

    if (buyRequests.length === 0) {
        return (
            <div className="py-12 text-center">
                <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t("wallet.trading.matches.emptyTitle")}</h3>
                <p className="text-muted-foreground">{t("wallet.trading.matches.emptyDesc")}</p>
            </div>
        );
    }

    return (
        <div className="space-y-3 max-h-[640px] overflow-y-auto">
            {buyRequests.map((item: any) => {
                const products = item.matching_products || [];
                const selectedProductId = selectedProducts[item.id] || String(products[0]?.id || '');
                const needsBanking = item.payment_method === 'banking';
                const canAccept =
                    selectedProductId &&
                    (!needsBanking || selectedBankings[item.id]) &&
                    taxTermsAccepted[item.id] === true;

                return (
                    <div key={item.id} className="rounded-lg border bg-white p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="font-semibold">{t("wallet.trading.matches.requestNumber", { id: item.id })}</h3>
                                    <Badge variant="secondary">{item.payment_method === 'point' ? t("wallet.trading.buyRequest.paymentPoint") : t("wallet.trading.buyRequest.paymentBanking")}</Badge>
                                    {item.age && <Badge variant="outline">{t("wallet.trading.buyRequest.ageYearsOld", { age: item.age })}</Badge>}
                                </div>
                                <div className="mt-1 text-sm text-muted-foreground">
                                    {t("wallet.trading.matches.buyerLine", {
                                        name: item.User?.full_name || t("wallet.trading.matches.unknownBuyer"),
                                        remaining: item.remaining_quantity,
                                        total: item.quantity,
                                    })}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-lg font-bold text-emerald-700">{formatPrice(item.price)}</div>
                                <div className="text-xs text-muted-foreground">{t("wallet.trading.matches.tradingMinutes", { minutes: item.trading_time })}</div>
                            </div>
                        </div>

                        {item.note && <div className="rounded-md bg-muted/40 p-2 text-sm text-muted-foreground">{item.note}</div>}

                        <div className="grid gap-3 md:grid-cols-2">
                            <div className="space-y-1.5">
                                <div className="text-xs font-medium text-muted-foreground">{t("wallet.trading.matches.selectPlantLabel")}</div>
                                <Select
                                    value={selectedProductId}
                                    onValueChange={(value) => setSelectedProducts((prev) => ({ ...prev, [item.id]: value }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t("wallet.trading.matches.selectPlantPlaceholder")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {products.map((product: any) => (
                                            <SelectItem key={product.id} value={String(product.id)}>
                                                {product.code || product.name} • {t("wallet.trading.buyRequest.ageYearsOld", { age: product.age })} • {product.status || t("wallet.trading.matches.noStatus")}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {needsBanking && (
                                <div className="space-y-1.5">
                                    <div className="text-xs font-medium text-muted-foreground">{t("wallet.trading.matches.receivingAccountLabel")}</div>
                                    <Select
                                        value={selectedBankings[item.id] || ''}
                                        onValueChange={(value) => setSelectedBankings((prev) => ({ ...prev, [item.id]: value }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder={t("wallet.trading.matches.selectBankingPlaceholder")} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {bankings.map((banking: any) => (
                                                <SelectItem key={banking.id} value={String(banking.id)}>
                                                    {banking.bank_name} • {banking.account_number}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>

                        <div className="rounded-lg border border-amber-300/70 bg-amber-50/60 p-3 space-y-2">
                            <div className="flex items-start gap-2">
                                <Checkbox
                                    id={`buy-request-tax-terms-${item.id}`}
                                    checked={taxTermsAccepted[item.id] === true}
                                    onCheckedChange={(value) =>
                                        setTaxTermsAccepted((prev) => ({ ...prev, [item.id]: value === true }))
                                    }
                                    className="mt-0.5"
                                />
                                <label
                                    htmlFor={`buy-request-tax-terms-${item.id}`}
                                    className="text-xs leading-relaxed cursor-pointer"
                                >
                                    {t("wallet.trading.createOrder.taxTermsAccept")}
                                </label>
                            </div>
                            <p className="text-[11px] text-muted-foreground pl-6">
                                {t("wallet.trading.createOrder.taxTermsNote")}
                            </p>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                className="bg-emerald-600 hover:bg-emerald-700"
                                disabled={!canAccept || acceptMutation.isPending}
                                onClick={() => handleAccept(item)}
                            >
                                {acceptMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {t("wallet.trading.matches.sellButton")}
                            </Button>
                        </div>
                    </div>
                );
            })}
            {pinDialog}
        </div>
    );
}
