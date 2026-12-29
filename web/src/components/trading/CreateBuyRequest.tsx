import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePinGuard } from "@/components/security/usePinGuard";

export default function CreateBuyRequest() {
    const { t } = useTranslation();
    const { user } = useAuth();
  const { requestPin, pinDialog } = usePinGuard();
  const statusLabel: Record<string, string> = {
    active: t("wallet.trading.buyRequest.statusActive"),
    partially_matched: t("wallet.trading.buyRequest.statusPartiallyMatched"),
    matched: t("wallet.trading.buyRequest.statusMatched"),
    completed: t("wallet.trading.status.completed"),
    cancelled: t("wallet.trading.status.cancelled"),
  };
  const BUY_DURATION_OPTIONS = [1, 3, 7, 15, 30];
  const BUY_PCT_OPTIONS = [-10, -5, 0, 5, 10];
  const [form, setForm] = useState({
    plant_type: "ginseng",
    price: "",
    pct_adjust: "",
    quantity: "1",
    age: "",
    plant_status: "",
    duration_days: "7",
    payment_method: "point" as "point" | "banking",
    match_mode: "auto" as "auto" | "manual",
    note: "",
  });

  const { data: plantTypesData } = useQuery({
    queryKey: ["buy-request-plant-types"],
    queryFn: () => tradingFloorApi.getPlantTypes(),
    retry: false,
  });
  const plantTypes: any[] = plantTypesData?.data?.length
    ? plantTypesData.data
    : [{ code: "ginseng", label: "Sâm Ngọc Linh" }];

  const { data: ageInfoData } = useQuery({
    queryKey: ["age-class-price", form.age],
    queryFn: () => tradingFloorApi.getAgeClassPrice(Number(form.age)),
    enabled: !!form.age && Number(form.age) > 0,
    retry: false,
  });
  const ageInfo = ageInfoData?.data || null;
  const marketRef = ageInfo ? Number(ageInfo.listed_price) : null;
  const bandMin = ageInfo ? Number(ageInfo.min_price) : null;
  const bandMax = ageInfo ? Number(ageInfo.max_price) : null;
  const lowestAsk = ageInfo?.lowest_ask ? Number(ageInfo.lowest_ask) : null;

  const applyBuyPct = (pct: number) => {
    if (!marketRef) return;
    setForm((f) => ({
      ...f,
      pct_adjust: String(pct),
      price: String(Math.round(marketRef * (1 + pct / 100))),
    }));
  };

  useEffect(() => {
    if (!marketRef || form.pct_adjust === "") return;
    const expected = String(Math.round(marketRef * (1 + Number(form.pct_adjust) / 100)));
    if (form.price !== expected) setForm((f) => ({ ...f, price: expected }));
  }, [marketRef, form.pct_adjust]);

  const priceNum = Number(form.price) || 0;
  const outOfBand =
    ageInfo?.price_band_enabled && priceNum > 0 && bandMin != null && bandMax != null
      ? priceNum < bandMin || priceNum > bandMax
      : false;

  const { data: myBuyRequestsData, refetch } = useQuery({
    queryKey: ["my-buy-requests", user?.id],
    queryFn: () => tradingFloorApi.getMyBuyRequests({ page: 1, limit: 20 }),
  });

  const createMutation = useMutationHooks(
    (payload: any) => tradingFloorApi.createBuyRequest(payload),
    {
      onSuccess: () => {
        setForm({
          plant_type: "ginseng",
          price: "",
          pct_adjust: "",
          quantity: "1",
          age: "",
          plant_status: "",
          duration_days: "7",
          payment_method: "point",
          match_mode: "auto",
          note: "",
        });
        refetch();
      },
      invalidateQueries: ["my-buy-requests", "buy-request-matches"],
      showToast: true,
    },
  );

  const cancelMutation = useMutationHooks(
    (id: number) => tradingFloorApi.cancelBuyRequest(id),
    {
      onSuccess: () => refetch(),
      invalidateQueries: ["my-buy-requests", "buy-request-matches"],
      showToast: true,
    },
  );

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const price = Number(form.price);
    const quantity = Number(form.quantity) || 1;
    const durationDays = Number(form.duration_days) || 7;

    if (!price || price <= 0) return;
    const pin =
      form.payment_method === "point" && form.match_mode === "auto"
        ? await requestPin()
        : "";
    if (pin === null) return;

    createMutation.mutate({
      plant_type: form.plant_type,
      price,
      pct_adjust: form.pct_adjust === "" ? undefined : Number(form.pct_adjust),
      quantity,
      duration_days: durationDays,
      trading_time: durationDays * 1440,
      payment_method: form.payment_method,
      match_mode: form.match_mode,
      age: form.age ? Number(form.age) : undefined,
      plant_status: form.plant_status.trim() || undefined,
      note: form.note.trim() || undefined,
      ...(pin ? { pin } : {}),
    });
  };

  const buyRequests = myBuyRequestsData?.data || [];

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5 col-span-2">
            <Label className="text-xs">{t("wallet.trading.buyRequest.plantTypeLabel")}</Label>
            <Select value={form.plant_type} onValueChange={(v) => updateField("plant_type", v)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {plantTypes.map((pt) => (
                  <SelectItem key={pt.code} value={pt.code}>
                    {pt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 col-span-2">
            <Label className="text-xs">{t("wallet.trading.buyRequest.priceLabel")}</Label>
            {marketRef && (
              <div className="flex flex-wrap items-center gap-1.5">
                {BUY_PCT_OPTIONS.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={form.pct_adjust === String(p) ? "default" : "outline"}
                    className="h-7 px-2 text-[11px]"
                    onClick={() => applyBuyPct(p)}
                  >
                    {p === 0 ? t("wallet.trading.buyRequest.pctMarket") : `${p > 0 ? "+" : ""}${p}%`}
                  </Button>
                ))}
              </div>
            )}
            <Input
              inputMode="numeric"
              value={form.price}
              onChange={(e) => {
                updateField("pct_adjust", "");
                updateField("price", e.target.value.replace(/[^0-9]/g, ""));
              }}
              placeholder={t("wallet.trading.buyRequest.pricePlaceholder")}
            />
            {marketRef ? (
              <div className="space-y-0.5">
                <p className="text-[11px] text-muted-foreground">
                  {t("wallet.trading.buyRequest.marketRef", {
                    price: new Intl.NumberFormat("vi-VN").format(marketRef),
                  })}
                </p>
                {ageInfo?.price_band_enabled && bandMin != null && bandMax != null && (
                  <p className="text-[11px] text-muted-foreground">
                    {t("wallet.trading.buyRequest.bandHint", {
                      min: new Intl.NumberFormat("vi-VN").format(bandMin),
                      max: new Intl.NumberFormat("vi-VN").format(bandMax),
                      pct: ageInfo.band_pct,
                    })}
                  </p>
                )}
                {lowestAsk != null && (
                  <p className="text-[11px] text-muted-foreground">
                    {t("wallet.trading.buyRequest.lowestAsk", {
                      age: form.age,
                      price: new Intl.NumberFormat("vi-VN").format(lowestAsk),
                    })}
                  </p>
                )}
                {outOfBand && (
                  <p className="text-[11px] text-red-600 font-medium">
                    {t("wallet.trading.buyRequest.outOfBandWarning", {
                      min: new Intl.NumberFormat("vi-VN").format(bandMin || 0),
                      max: new Intl.NumberFormat("vi-VN").format(bandMax || 0),
                    })}
                  </p>
                )}
              </div>
            ) : (
              form.age === "" && (
                <p className="text-[11px] text-muted-foreground">
                  {t("wallet.trading.buyRequest.pickAgeFirst")}
                </p>
              )
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("wallet.trading.buyRequest.quantityLabel")}</Label>
            <Input
              inputMode="numeric"
              value={form.quantity}
              onChange={(e) =>
                updateField("quantity", e.target.value.replace(/[^0-9]/g, ""))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("wallet.trading.buyRequest.ageLabel")}</Label>
            <Select value={form.age} onValueChange={(v) => updateField("age", v)}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder={t("wallet.trading.buyRequest.agePlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((a) => (
                  <SelectItem key={a} value={String(a)}>
                    {t("wallet.trading.buyRequest.ageYearsOld", { age: a })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("wallet.trading.createOrder.durationLabel")}</Label>
            <Select value={form.duration_days} onValueChange={(v) => updateField("duration_days", v)}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BUY_DURATION_OPTIONS.map((d) => (
                  <SelectItem key={d} value={String(d)}>
                    {t("wallet.trading.createOrder.durationDays", { count: d })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("wallet.trading.buyRequest.plantStatusLabel")}</Label>
            <Select value={form.plant_status} onValueChange={(v) => updateField("plant_status", v)}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder={t("wallet.trading.buyRequest.optional")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cây Khỏe">{t("wallet.trading.buyRequest.statusHealthy")}</SelectItem>
                <SelectItem value="cây đang ra hoa">{t("wallet.trading.buyRequest.statusFlowering")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">{t("wallet.trading.buyRequest.paymentLabel")}</Label>
          <RadioGroup
            value={form.payment_method}
            onValueChange={(value) => updateField("payment_method", value)}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="point" id="buy-request-point" />
              <Label htmlFor="buy-request-point" className="cursor-pointer">
                {t("wallet.trading.buyRequest.paymentPoint")}
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="banking" id="buy-request-banking" />
              <Label htmlFor="buy-request-banking" className="cursor-pointer">
                {t("wallet.trading.buyRequest.paymentBanking")}
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">{t("wallet.trading.buyRequest.matchModeLabel")}</Label>
          <RadioGroup value={form.match_mode} onValueChange={(value) => updateField("match_mode", value)}>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="auto" id="buy-request-auto" className="mt-0.5" />
              <Label htmlFor="buy-request-auto" className="cursor-pointer font-normal leading-snug">
                {t("wallet.trading.buyRequest.matchAuto")}
                <span className="block text-[11px] text-muted-foreground">
                  {t("wallet.trading.buyRequest.matchAutoHint")}
                </span>
              </Label>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="manual" id="buy-request-manual" className="mt-0.5" />
              <Label htmlFor="buy-request-manual" className="cursor-pointer font-normal leading-snug">
                {t("wallet.trading.buyRequest.matchManual")}
                <span className="block text-[11px] text-muted-foreground">
                  {t("wallet.trading.buyRequest.matchManualHint")}
                </span>
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t("wallet.trading.buyRequest.noteLabel")}</Label>
          <Textarea
            value={form.note}
            onChange={(e) => updateField("note", e.target.value)}
            rows={3}
            placeholder={t("wallet.trading.buyRequest.notePlaceholder")}
          />
        </div>

        <Button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700"
          disabled={createMutation.isPending || !form.price || outOfBand}
        >
          {createMutation.isPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {t("wallet.trading.buyRequest.submitButton")}
        </Button>
      </form>

      <div className="space-y-2 border-t pt-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <ShoppingBag className="h-4 w-4 text-emerald-600" />
          {t("wallet.trading.buyRequest.myRequestsTitle")}
        </div>
        {buyRequests.length === 0 ? (
          <div className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
            {t("wallet.trading.buyRequest.emptyRequests")}
          </div>
        ) : (
          <div className="space-y-2 max-h-[280px] overflow-y-auto">
            {buyRequests.map((item: any) => (
              <div key={item.id} className="rounded-md border p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">
                      {formatPrice(item.price)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.age
                        ? t("wallet.trading.buyRequest.ageYearsOld", { age: item.age })
                        : t("wallet.trading.buyRequest.anyAge")}{" "}
                      • {t("wallet.trading.buyRequest.remainingOfTotal", {
                        remaining: item.remaining_quantity,
                        total: item.quantity,
                      })}
                    </div>
                  </div>
                  <Badge
                    variant={
                      item.status === "cancelled" ? "destructive" : "secondary"
                    }
                  >
                    {statusLabel[item.status] || item.status}
                  </Badge>
                </div>
                {["active", "partially_matched"].includes(item.status) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3 h-7 w-full text-xs"
                    onClick={() => cancelMutation.mutate(item.id)}
                    disabled={cancelMutation.isPending}
                  >
                    {t("wallet.trading.buyRequest.cancelButton")}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {pinDialog}
    </div>
  );
}
