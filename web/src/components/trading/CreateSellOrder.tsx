import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { bankingApi, productsApi, tradingFloorApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import bankingDataset from "@/constants/datasetBanking.json";

const normalizeSearchText = (value = "") =>
    value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase()
        .trim();

export default function CreateSellOrder() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [selectedProduct, setSelectedProduct] = useState<any>(null);
    const [productSearch, setProductSearch] = useState("");
    const [pctPick, setPctPick] = useState<string>("");
    const [taxTerms, setTaxTerms] = useState(false);
    const DURATION_OPTIONS = [1, 3, 7, 15, 30];
    const [formData, setFormData] = useState({
        price: "",
        quantity: "1",
        duration_days: "7",
        payment_methods: [] as string[],
        banking_id: "",
    });

    const { data: listedData } = useQuery({
        queryKey: ["current-price", selectedProduct?.birth_date],
        queryFn: () => productsApi.getCurrentPriceByBirthDate(selectedProduct.birth_date),
        enabled: !!selectedProduct?.birth_date,
    });
    const listed = listedData?.data;

    const { data: quoteData } = useQuery({
        queryKey: ["resale-quote", selectedProduct?.id],
        queryFn: () => tradingFloorApi.getResalePriceQuote(selectedProduct.id),
        enabled: !!selectedProduct?.id,
        retry: false,
    });
    const quote = quoteData?.data;
    const hasQuote = !!(quote && Number(quote.suggested_price) > 0);
    const suggested = hasQuote
        ? Number(quote.suggested_price)
        : listed
          ? Number(listed.base_price) + Number(listed.care_fee) + Number(listed.guarantee_fee)
          : null;
    const fmtVnd = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0));
    const applyPct = (pct: number) => {
        if (!suggested) return;
        setPctPick(String(pct));
        setFormData((f) => ({ ...f, price: String(Math.round(suggested * (1 + pct / 100))) }));
    };
    const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("vi-VN") : "—");
    const svcDetail = (type: string) =>
        (quote?.services || []).find((x: any) => x.service_type === type);
    const remainClass = (days?: number) =>
        days === undefined || days === null
            ? "text-muted-foreground"
            : days <= 30
              ? "text-red-600 font-semibold"
              : days <= 90
                ? "text-amber-600 font-medium"
                : "text-emerald-700";
    const svc = (type: string) =>
        (selectedProduct?.product_services || []).find(
            (x: any) => x.service_type === type && ["active", "extended"].includes(x.status)
        );

    const { data: productsData, isLoading: loadingProducts } = useQuery({
        queryKey: ["my-plants", { page: 1, limit: 1000000 }],
        queryFn: () => productsApi.getMyPlantsList({ page: 1, limit: 1000000 }),
    });

    const { data: bankingData } = useQuery({
        queryKey: ["bankings"],
        queryFn: () => bankingApi.getBankings(),
    });

    const createMutation = useMutationHooks((data: any) => tradingFloorApi.createSellOrder(data), {
        onSuccess: () => {
            setSelectedProduct(null);
            setFormData({ price: "", quantity: "1", duration_days: "7", payment_methods: [], banking_id: "" });
            setTaxTerms(false);
        },
        showToast: true,
        invalidateQueries: ["sell-orders-market", "all-buy-orders", "my-plants"],
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProduct || !formData.price || !formData.quantity || !formData.duration_days || formData.payment_methods.length === 0) {
            toast({ title: t("wallet.trading.createOrder.missingInfo"), variant: "destructive" });
            return;
        }

        if (formData.payment_methods.includes("banking") && !formData.banking_id) {
            toast({ title: t("wallet.trading.createOrder.selectBanking"), variant: "destructive" });
            return;
        }

        if (!taxTerms) {
            toast({ title: t("wallet.trading.createOrder.taxTermsRequired"), variant: "destructive" });
            return;
        }

        const orderData = {
            product_id: selectedProduct.id,
            price: parseFloat(formData.price),
            duration_days: parseInt(formData.duration_days),
            tax_terms_accepted: true,
            trading_time: parseInt(formData.duration_days) * 1440,
            payment_methods: formData.payment_methods,
            banking_id: formData.banking_id ? parseInt(formData.banking_id) : undefined,
        };

        createMutation.mutate(orderData);
    };

    const togglePaymentMethod = (method: string) => {
        setFormData((prev) => ({
            ...prev,
            payment_methods: prev.payment_methods.includes(method)
                ? prev.payment_methods.filter((m) => m !== method)
                : [...prev.payment_methods, method],
        }));
    };

    const allProducts = productsData?.data?.products || [];
    const sellable = allProducts.filter(
        (p: any) => p?.cell_id && !p?.is_locked && !p?.is_disputed && p?.status !== "harvested" && p?.inventory_status !== "harvested"
    );
    const q = normalizeSearchText(productSearch);
    const products = q
        ? sellable.filter((p: any) =>
              normalizeSearchText(
                  [p.code, p.name, p.slug, p.garden_name, p.bed_name, p.cell_number != null ? `ô ${p.cell_number}` : "", p.status]
                      .filter(Boolean)
                      .join(" ")
              ).includes(q)
          )
        : sellable;
    const banks = bankingData?.data || [];

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label className="text-xs">{t("wallet.trading.createOrder.selectProduct")}</Label>
                <Input
                    type="search"
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder={t("wallet.trading.createOrder.searchPlaceholder")}
                    className="h-9"
                />
                <Select
                    value={selectedProduct ? selectedProduct.id.toString() : ""}
                    onValueChange={(value) => {
                        if (!value) {
                            setSelectedProduct(null);
                            return;
                        }
                        setSelectedProduct(products.find((p: any) => p.id === parseInt(value)));
                    }}
                >
                    <SelectTrigger className="h-9">
                        <SelectValue placeholder={t("wallet.trading.createOrder.selectProductPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                        {loadingProducts ? (
                            <div className="flex items-center justify-center p-4">
                                <Loader2 className="h-4 w-4 animate-spin" />
                            </div>
                        ) : products.length === 0 ? (
                            <div className="p-3 text-xs text-muted-foreground">{t("wallet.trading.createOrder.noSellablePlants")}</div>
                        ) : (
                            products.map((product: any) => (
                                <SelectItem key={product.id} value={product.id.toString()}>
                                    <div className="flex items-center gap-2">
                                        {product.images?.[0] ? (
                                            <img src={product.images[0]} alt={product.name} className="h-6 w-6 rounded-md object-cover" />
                                        ) : (
                                            <div className="h-6 w-6 rounded-md bg-muted shrink-0" />
                                        )}
                                        {product.code ? `${product.code} — ` : ""}
                                        {product.name} - {product.age} {t("wallet.trading.years")}
                                    </div>
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
            </div>

            {selectedProduct && (
                <div className="p-3 rounded-lg bg-muted/50 space-y-1 text-xs">
                    <div className="flex items-center gap-3 pb-2 mb-1 border-b border-border/40">
                        {selectedProduct.images?.[0] ? (
                            <img
                                src={selectedProduct.images[0]}
                                alt={selectedProduct.name}
                                className="h-14 w-14 rounded-md object-cover shrink-0"
                            />
                        ) : (
                            <div className="h-14 w-14 rounded-md bg-muted shrink-0" />
                        )}
                        <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">{selectedProduct.name}</p>
                            <p className="text-muted-foreground">
                                {t("wallet.trading.createOrder.treeCode")}:{" "}
                                <span className="font-medium text-foreground">
                                    {selectedProduct.code || `#${selectedProduct.id}`}
                                </span>
                            </p>
                            <p className="text-muted-foreground">
                                {t("wallet.trading.createOrder.age")}:{" "}
                                <span className="font-medium text-foreground">
                                    {selectedProduct.age} {t("wallet.trading.years")}
                                </span>
                            </p>
                        </div>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("wallet.trading.createOrder.status")}:</span>
                        <span className="font-medium">{selectedProduct.status}</span>
                    </div>
                    {selectedProduct.Cell && (
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">{t("wallet.trading.createOrder.location")}:</span>
                            <span className="font-medium">
                                {selectedProduct.Cell.Bed?.Garden?.name} - {t("wallet.trading.createOrder.cell")} {selectedProduct.Cell.number}
                            </span>
                        </div>
                    )}
                    {selectedProduct.birth_date && (
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">{t("wallet.trading.createOrder.birthDate")}:</span>
                            <span className="font-medium">
                                {fmtDate(selectedProduct.birth_date)}
                                {listed ? ` (${listed.day_age} ${t("wallet.trading.createOrder.days")})` : ""}
                            </span>
                        </div>
                    )}
                    {(["care", "insurance"] as const).map((type) => {
                        const d = svcDetail(type);
                        const legacy = svc(type);
                        if (!d && !legacy) return null;
                        const label =
                            type === "care"
                                ? t("wallet.trading.createOrder.careExpiry")
                                : t("wallet.trading.createOrder.protectExpiry");
                        return (
                            <div key={type} className="space-y-0.5">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{label}:</span>
                                    <span className="font-medium">
                                        {fmtDate(d?.end_date || legacy?.end_date)}
                                        {d?.days_remaining !== undefined && (
                                            <span className={`ml-1 ${remainClass(d.days_remaining)}`}>
                                                ({t("wallet.trading.createOrder.daysLeft", { count: d.days_remaining })})
                                            </span>
                                        )}
                                    </span>
                                </div>
                                {d?.last_paid_at && (
                                    <div className="flex justify-between text-[11px] text-muted-foreground">
                                        <span>{t("wallet.trading.createOrder.lastPaid")}:</span>
                                        <span>{fmtDate(d.last_paid_at)}</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    {suggested != null && (
                        <div className="border-t border-border/40 pt-1 mt-1 space-y-0.5">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {hasQuote
                                        ? t("wallet.trading.createOrder.resaleStandard")
                                        : t("wallet.trading.createOrder.listedToday")}
                                    :
                                </span>
                                <span className="font-semibold text-emerald-700">{fmtVnd(suggested)} đ</span>
                            </div>
                            {hasQuote && (
                                <p className="text-[10px] text-muted-foreground">
                                    {t("wallet.trading.createOrder.resaleBreakdown", {
                                        age: fmtVnd(quote.age_price),
                                        fee: fmtVnd(quote.service_fee_remaining),
                                    })}
                                </p>
                            )}
                            {hasQuote && quote.price_band_enabled && (
                                <p className="text-[10px] text-muted-foreground">
                                    {t("wallet.trading.createOrder.resaleBandHint", {
                                        min: fmtVnd(quote.min_price),
                                        max: fmtVnd(quote.max_price),
                                        pct: quote.band_pct,
                                    })}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            <Separator className="border-border/30" />

            <div className="space-y-2">
                <Label htmlFor="price" className="text-xs">
                    {t("wallet.trading.createOrder.price")}
                </Label>
                {suggested && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[-10, -5, 0, 5, 10].map((p) => (
                            <Button
                                key={p}
                                type="button"
                                size="sm"
                                variant={pctPick === String(p) ? "default" : "outline"}
                                className="h-7 px-2 text-[11px]"
                                onClick={() => applyPct(p)}
                            >
                                {p === 0 ? t("wallet.trading.createOrder.pctListed") : `${p > 0 ? "+" : ""}${p}%`}
                            </Button>
                        ))}
                    </div>
                )}
                <Input
                    id="price"
                    type="number"
                    placeholder={t("wallet.trading.createOrder.pricePlaceholder")}
                    value={formData.price}
                    onChange={(e) => { setPctPick(""); setFormData({ ...formData, price: e.target.value }); }}
                    className="h-9"
                />
                {suggested && (
                    <p className="text-[11px] text-muted-foreground">{t("wallet.trading.createOrder.pctHelp")}</p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="duration_days" className="text-xs">
                    {t("wallet.trading.createOrder.durationLabel")}
                </Label>
                <Select
                    value={formData.duration_days}
                    onValueChange={(value) => setFormData({ ...formData, duration_days: value })}
                >
                    <SelectTrigger id="duration_days" className="h-9">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {DURATION_OPTIONS.map((d) => (
                            <SelectItem key={d} value={String(d)}>
                                {t("wallet.trading.createOrder.durationDays", { count: d })}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">{t("wallet.trading.createOrder.durationHelp")}</p>
            </div>

            <Separator className="border-border/30" />

            <div className="space-y-2">
                <Label className="text-xs">{t("wallet.trading.createOrder.paymentMethods")}</Label>
                <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="payment-point"
                            checked={formData.payment_methods.includes("point")}
                            onCheckedChange={() => togglePaymentMethod("point")}
                        />
                        <label htmlFor="payment-point" className="text-sm cursor-pointer">
                            {t("wallet.trading.createOrder.paymentPoint")}
                        </label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="payment-banking"
                            checked={formData.payment_methods.includes("banking")}
                            onCheckedChange={() => togglePaymentMethod("banking")}
                        />
                        <label htmlFor="payment-banking" className="text-sm cursor-pointer">
                            {t("wallet.trading.createOrder.paymentBanking")}
                        </label>
                    </div>
                </div>
            </div>

            {formData.payment_methods.includes("banking") && (
                <div className="space-y-2">
                    <Label htmlFor="banking" className="text-xs">
                        {t("wallet.trading.createOrder.selectBankAccount")}
                    </Label>
                    {banks.length === 0 ? (
                        <p className="text-xs text-destructive">{t("wallet.trading.createOrder.noBankAccounts")}</p>
                    ) : (
                        <Select value={formData.banking_id} onValueChange={(value) => setFormData({ ...formData, banking_id: value })}>
                            <SelectTrigger className="h-9">
                                <SelectValue placeholder={t("wallet.trading.createOrder.selectBankPlaceholder")}>
                                    {formData.banking_id &&
                                        (() => {
                                            const selectedBank = banks.find((b: any) => b.id.toString() === formData.banking_id);
                                            if (!selectedBank) return null;
                                            const bankInfo = bankingDataset.find(
                                                (b) => b.shortName === selectedBank.bank_name || b.name === selectedBank.bank_name
                                            );
                                            return (
                                                <div className="flex items-center gap-2">
                                                    {bankInfo?.logo && (
                                                        <img src={bankInfo.logo} alt={selectedBank.bank_name} className="w-20 h-20 object-contain" />
                                                    )}
                                                    <span className="text-xs">
                                                        {selectedBank.bank_name} - {selectedBank.account_number}
                                                    </span>
                                                </div>
                                            );
                                        })()}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {banks.map((bank: any) => {
                                    const bankInfo = bankingDataset.find((b) => b.shortName === bank.bank_name || b.name === bank.bank_name);
                                    return (
                                        <SelectItem key={bank.id} value={bank.id.toString()}>
                                            <div className="flex items-center gap-2">
                                                {bankInfo?.logo && (
                                                    <img src={bankInfo.logo} alt={bank.bank_name} className="w-14 h-14 object-contain" />
                                                )}
                                                <span className="text-xs">
                                                    {bank.bank_name} - {bank.account_number}
                                                </span>
                                            </div>
                                        </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>
                    )}
                </div>
            )}

            <div className="rounded-lg border border-amber-300/70 bg-amber-50/60 p-3 space-y-2">
                <div className="flex items-start gap-2">
                    <Checkbox
                        id="tax-terms"
                        checked={taxTerms}
                        onCheckedChange={(v) => setTaxTerms(v === true)}
                        className="mt-0.5"
                    />
                    <label htmlFor="tax-terms" className="text-xs leading-relaxed cursor-pointer">
                        {t("wallet.trading.createOrder.taxTermsAccept")}
                    </label>
                </div>
                <p className="text-[11px] text-muted-foreground pl-6">{t("wallet.trading.createOrder.taxTermsNote")}</p>
            </div>

            <Button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-700 shadow-sm"
                disabled={createMutation.isPending || !taxTerms}
            >
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("wallet.trading.createOrder.submit")}
            </Button>
        </form>
    );
}
