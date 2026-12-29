import { OrderTermsAcceptance } from "@/components/order/OrderTermsAcceptance";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { areaOrderApi, bedsApi, gardensApi, paymentMethodsApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Loader2,
    MapPin,
    Sprout,
    TreePine,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const fmt = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n || 0));
const CURRENT_YEAR = new Date().getFullYear();

export default function BuyAreaDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
}) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [gardenId, setGardenId] = useState<string>("");
    const [bedId, setBedId] = useState<string>("all");
    const [terms, setTerms] = useState(false);
    const [creating, setCreating] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [deadline, setDeadline] = useState<number | null>(null);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        if (!deadline) return;
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [deadline]);
    const remainMs = deadline ? Math.max(0, deadline - now) : null;
    const remainText =
        remainMs !== null
            ? `${String(Math.floor(remainMs / 60000)).padStart(2, "0")}:${String(Math.floor((remainMs % 60000) / 1000)).padStart(2, "0")}`
            : "";

    const { data: gardensData, isLoading: gardensLoading } = useQuery({
        queryKey: ["gardens-for-area-buy"],
        queryFn: () => gardensApi.getGardens({ page: 1, limit: 1000 }),
        enabled: open,
    });
    const gardens: any[] = gardensData?.data?.gardens || [];

    const { data: bedsData, isLoading: bedsLoading } = useQuery({
        queryKey: ["beds-for-area-buy", gardenId],
        queryFn: () => bedsApi.getBeds({ page: 1, limit: 1000, garden_id: Number(gardenId) }),
        enabled: open && !!gardenId,
    });
    const beds: any[] = (bedsData as any)?.data?.beds || [];

    const { data: paymentMethodsData, isLoading: paymentMethodsLoading } = useQuery({
        queryKey: ["payment-methods-for-area-buy"],
        queryFn: () => paymentMethodsApi.getPaymentMethods(),
        enabled: open,
    });
    const paymentMethods: any[] = paymentMethodsData?.data || [];
    const transferPaymentMethod = paymentMethods.find(
        (method) =>
            method.active !== false &&
            String(method.code || "").trim().toLowerCase() === "vnpay",
    );

    const previewParams = useMemo(
        () =>
            bedId !== "all"
                ? { bed_id: Number(bedId) }
                : gardenId
                  ? { garden_id: Number(gardenId) }
                  : null,
        [gardenId, bedId],
    );

    const {
        data: previewData,
        isFetching: previewLoading,
        error: previewError,
    } = useQuery({
        queryKey: ["area-order-preview", previewParams],
        queryFn: () => areaOrderApi.preview(previewParams!),
        enabled: open && !!previewParams && !result,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const preview = previewData?.data;
    const previewErrorMsg =
        (previewError as any)?.response?.status === 401
            ? t("buyArea.needLogin")
            : (previewError as any)?.response?.data?.message || (previewError ? t("buyArea.previewFailed") : "");

    const timeoutMinutes = bedId !== "all" ? 15 : 5;
    const gardenName = gardens.find((g) => String(g.id) === gardenId)?.name || "";
    const bedName = beds.find((b) => String(b.id) === bedId)?.name || "";
    const areaLabel =
        bedId !== "all"
            ? `${t("buyArea.bed")} ${bedName} — ${gardenName}`
            : `${t("buyArea.wholeGardenShort")} ${gardenName}`;

    const ageLabel = (year: number) => {
        const years = Math.max(1, CURRENT_YEAR - year + 1);
        return t("buyArea.ageYears", { years, year });
    };

    const submit = async () => {
        if (!previewParams || !preview || creating) return;
        if (!terms) {
            toast({ title: t("buyArea.termsRequired"), variant: "destructive" });
            return;
        }
        if (!transferPaymentMethod) {
            toast({ title: t("buyArea.paymentUnavailable"), variant: "destructive" });
            return;
        }
        setCreating(true);
        try {
            const res = await areaOrderApi.create({
                ...previewParams,
                payment_method_id: Number(transferPaymentMethod.id),
                terms_accepted: true,
            });
            if (res?.success) {
                setResult(res.data);
                setDeadline(Date.now() + (res.data?.payment_timeout_minutes || timeoutMinutes) * 60 * 1000);
            } else {
                toast({ title: res?.message || t("buyArea.createFailed"), variant: "destructive" });
            }
        } catch (e: any) {
            toast({
                title: e?.response?.data?.message || t("buyArea.createFailed"),
                variant: "destructive",
            });
        } finally {
            setCreating(false);
        }
    };

    const reset = () => {
        setResult(null);
        setTerms(false);
        setGardenId("");
        setBedId("all");
        setDeadline(null);
    };

    const expired = result && remainMs === 0;

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (creating) return;
                onOpenChange(v);
                if (!v) reset();
            }}
        >
            <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sprout className="h-5 w-5 text-emerald-600" />
                        {t("buyArea.title")}
                    </DialogTitle>
                    <DialogDescription>{t("buyArea.desc")}</DialogDescription>
                </DialogHeader>

                {result ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                            <p className="text-sm font-medium text-emerald-800">
                                {t("buyArea.created", { count: result.order_count, total: fmt(result.total_amount) })}
                            </p>
                        </div>

                        {expired ? (
                            <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
                                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                                <p className="text-sm text-red-700">{t("buyArea.expired")}</p>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200 p-3">
                                <div className="flex items-center gap-2">
                                    <Clock className="h-5 w-5 text-amber-600 shrink-0" />
                                    <p className="text-xs text-amber-800">
                                        {t("buyArea.payWithin", { minutes: result.payment_timeout_minutes })}
                                    </p>
                                </div>
                                <span className="font-mono text-lg font-bold text-amber-700 notranslate">{remainText}</span>
                            </div>
                        )}

                        {(result.order_count || 0) > 1 && (
                            <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                                {t("buyArea.multiOrderNote", { minutes: result.payment_timeout_minutes })}{" "}
                                <button
                                    type="button"
                                    className="underline font-medium"
                                    onClick={() => {
                                        onOpenChange(false);
                                        navigate("/order");
                                    }}
                                >
                                    {t("buyArea.goToMyOrders")}
                                </button>
                            </div>
                        )}

                        <div className="space-y-2">
                            {(result.orders || []).map((o: any, i: number) => (
                                <div
                                    key={o.id}
                                    className={`flex items-center justify-between rounded-lg border p-3 text-sm ${expired ? "opacity-50" : ""}`}
                                >
                                    <div>
                                        <div className="font-medium">
                                            {t("buyArea.orderN", { n: i + 1, total: result.order_count })} ·{" "}
                                            <span className="notranslate">{o.tree_count}</span> {t("buyArea.trees")}
                                        </div>
                                        <div className="text-muted-foreground text-xs notranslate">{o.order_no}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-semibold text-emerald-700 notranslate">{fmt(o.total_amount)} đ</div>
                                        <Button
                                            size="sm"
                                            className="mt-1 h-7"
                                            disabled={!!expired}
                                            onClick={() => navigate(`/orders/success/${o.id}`)}
                                        >
                                            {t("buyArea.payNow")}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {result.order_count > 1 && !expired && (
                            <p className="text-xs text-muted-foreground">{t("buyArea.payEachNote")}</p>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-xs">{t("buyArea.selectGarden")}</Label>
                            <Select
                                value={gardenId}
                                onValueChange={(v) => {
                                    setGardenId(v);
                                    setBedId("all");
                                }}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue
                                        placeholder={gardensLoading ? t("buyArea.loadingList") : t("buyArea.selectGardenPlaceholder")}
                                    />
                                </SelectTrigger>
                                <SelectContent className="max-h-64">
                                    {gardens.length === 0 && !gardensLoading && (
                                        <div className="px-3 py-2 text-sm text-muted-foreground">{t("buyArea.noGardens")}</div>
                                    )}
                                    {gardens.map((g: any) => (
                                        <SelectItem key={g.id} value={String(g.id)}>
                                            {g.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {gardenId && (
                            <div className="space-y-2">
                                <Label className="text-xs">{t("buyArea.selectBed")}</Label>
                                <Select value={bedId} onValueChange={setBedId}>
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder={bedsLoading ? t("buyArea.loadingList") : undefined} />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-64">
                                        <SelectItem value="all">🌿 {t("buyArea.wholeGarden")}</SelectItem>
                                        {beds.map((b: any) => (
                                            <SelectItem key={b.id} value={String(b.id)}>
                                                {t("buyArea.bed")} {b.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {previewLoading && (
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-2/3" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-8 w-full" />
                            </div>
                        )}

                        {!!previewErrorMsg && !previewLoading && (
                            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
                                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-sm text-red-700">{previewErrorMsg}</p>
                            </div>
                        )}

                        {preview && !previewLoading && (
                            <>
                                <div className="rounded-lg border bg-muted/40 overflow-hidden">
                                    <div className="flex items-center gap-2 bg-emerald-600/10 px-3 py-2">
                                        <MapPin className="h-4 w-4 text-emerald-700 shrink-0" />
                                        <span className="text-sm font-semibold text-emerald-900">{areaLabel}</span>
                                    </div>
                                    <div className="p-3 text-sm space-y-1">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground flex items-center gap-1">
                                                <TreePine className="h-3.5 w-3.5" /> {t("buyArea.treeCount")}
                                            </span>
                                            <span className="font-semibold notranslate">{fmt(preview.tree_count)}</span>
                                        </div>

                                        {Array.isArray(preview.age_summary) && preview.age_summary.length > 0 && (
                                            <div className="mt-1 rounded-md bg-background/70 border divide-y">
                                                {preview.age_summary.map((row: any) => (
                                                    <div key={row.year} className="flex justify-between px-2 py-1 text-xs">
                                                        <span>
                                                            {ageLabel(row.year)} · <span className="notranslate">{fmt(row.tree_count)}</span>{" "}
                                                            {t("buyArea.trees")}
                                                        </span>
                                                        <span className="notranslate text-muted-foreground">
                                                            ~{fmt(row.tree_count ? row.total / row.tree_count : 0)} {t("buyArea.perTree")}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="flex justify-between pt-1">
                                            <span className="text-muted-foreground">{t("buyArea.subtotal")}</span>
                                            <span className="notranslate">{fmt(preview.subtotal)} đ</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">VAT</span>
                                            <span className="notranslate">{fmt(preview.vat_amount)} đ</span>
                                        </div>
                                        <div className="flex justify-between border-t pt-1.5 text-base font-bold">
                                            <span>{t("buyArea.total")}</span>
                                            <span className="text-emerald-700 notranslate">{fmt(preview.total_amount)} đ</span>
                                        </div>
                                    </div>
                                </div>

                                {preview.will_split && (
                                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5">
                                        <p className="text-xs font-medium text-amber-800">
                                            {t("buyArea.willSplit", { count: preview.order_count })}
                                        </p>
                                        {preview.orders_preview?.map((o: any) => (
                                            <div key={o.index} className="flex justify-between text-xs text-amber-900">
                                                <span>
                                                    {t("buyArea.orderN", { n: o.index, total: preview.order_count })} ·{" "}
                                                    <span className="notranslate">{fmt(o.tree_count)}</span> {t("buyArea.trees")}
                                                </span>
                                                <span className="notranslate font-medium">{fmt(o.total_amount)} đ</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="space-y-1">
                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Clock className="h-3.5 w-3.5 shrink-0" />
                                        {t("buyArea.timeoutNote", { minutes: timeoutMinutes })}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{t("buyArea.priceNote")}</p>
                                </div>

                                <OrderTermsAcceptance
                                    checked={terms}
                                    disabled={creating}
                                    onCheckedChange={setTerms}
                                />
                                <Button
                                    className="w-full h-11 text-base"
                                    disabled={creating || paymentMethodsLoading || !transferPaymentMethod || !terms}
                                    onClick={submit}
                                >
                                    {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                    {creating
                                        ? t("buyArea.creating")
                                        : t("buyArea.buyButton", { total: fmt(preview.total_amount) })}
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
