import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { bankingApi, productsApi, tradingFloorApi } from "@/lib/api";
import { productName } from "@/lib/productName";
import { formatPrice } from "@/utils/utils";

const QUICK_PCTS = [-20, -5, 5, 10, 25];
const norm = (s = "") => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
const isSellable = (p: any) =>
  p?.cell_id && !p?.is_locked && !p?.is_disputed && p?.status !== "harvested" && p?.inventory_status !== "harvested";

export default function CreateBulkListing() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [pct, setPct] = useState("0");
  const [bankingId, setBankingId] = useState("");
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [zalo, setZalo] = useState("");
  const [telegram, setTelegram] = useState("");
  const [contactTime, setContactTime] = useState("");
  const [taxTerms, setTaxTerms] = useState(false);

  const { data: productsData, isLoading: loadingProducts } = useQuery({
    queryKey: ["my-plants", { page: 1, limit: 1000000 }],
    queryFn: () => productsApi.getMyPlantsList({ page: 1, limit: 1000000 }),
  });
  const { data: bankingData } = useQuery({ queryKey: ["bankings"], queryFn: () => bankingApi.getBankings() });

  const banks = bankingData?.data || [];
  const sellable = useMemo(
    () => (productsData?.data?.products || []).filter(isSellable),
    [productsData?.data?.products],
  );
  const filtered = useMemo(() => {
    if (!norm(search)) return sellable;
    return sellable.filter((p: any) => norm([p.name, p.slug, p.garden_name, p.bed_name, p.status].filter(Boolean).join(" ")).includes(norm(search)));
  }, [sellable, search]);

  const pctNum = Number(pct) || 0;
  const pctValid = Math.abs(pctNum) >= 0.1 && pctNum >= -50 && pctNum <= 50;
  const allChosen = filtered.length > 0 && filtered.every((p: any) => selected.has(p.id));

  const toggle = (id: number) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const toggleAll = () => setSelected((prev) => {
    if (filtered.every((p: any) => prev.has(p.id))) { const n = new Set(prev); filtered.forEach((p: any) => n.delete(p.id)); return n; }
    const n = new Set(prev); filtered.forEach((p: any) => n.add(p.id)); return n;
  });

  const reset = () => {
    setSelected(new Set());
    setPct("0");
    setNote("");
    setPhone("");
    setZalo("");
    setTelegram("");
    setContactTime("");
    setTaxTerms(false);
  };

  const createMutation = useMutationHooks((data: any) => tradingFloorApi.createBulkListing(data), {
    onSuccess: (res: any) => {
      const c = res?.data?.created?.length ?? 0;
      const s = res?.data?.skipped?.length ?? 0;
      toast({ title: t("wallet.trading.bulkListing.done", { created: c, skipped: s }) });
      reset();
    },
    showToast: false,
    invalidateQueries: ["sell-orders-market", "my-plants", "sell-orders-seller"],
  });

  const submit = () => {
    if (selected.size === 0) { toast({ title: t("wallet.trading.bulkListing.pickAtLeastOne"), variant: "destructive" }); return; }
    if (!pctValid) { toast({ title: t("wallet.trading.bulkListing.pctRange"), variant: "destructive" }); return; }
    if (!bankingId) { toast({ title: t("wallet.trading.createOrder.selectBanking"), variant: "destructive" }); return; }
    if (!taxTerms) {
      toast({ title: t("wallet.trading.createOrder.taxTermsRequired"), variant: "destructive" });
      return;
    }
    createMutation.mutate({
      product_ids: Array.from(selected),
      pct_adjust: pctNum,
      banking_id: Number(bankingId),
      note: note.trim() || undefined,
      contact_phone: phone.trim() || undefined,
      contact_zalo: zalo.trim() || undefined,
      contact_telegram: telegram.trim() || undefined,
      contact_time: contactTime.trim() || undefined,
      tax_terms_accepted: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <PackagePlus className="h-4 w-4 text-red-600" />
        {t("wallet.trading.bulkListing.title")}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">{t("wallet.trading.bulkListing.selectPlants")}</Label>
          <button type="button" onClick={toggleAll} className="text-xs text-emerald-600 hover:underline">
            {allChosen ? t("wallet.trading.bulkListing.clearAll") : t("wallet.trading.bulkListing.selectAll")}
          </button>
        </div>
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("wallet.trading.createOrder.searchPlaceholder")} className="h-9" />
        <div className="max-h-[260px] overflow-y-auto rounded-md border divide-y">
          {loadingProducts ? (
            <div className="flex justify-center p-4"><Loader2 className="h-4 w-4 animate-spin" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-3 text-center text-xs text-muted-foreground">{t("wallet.trading.bulkListing.noSellable")}</div>
          ) : filtered.map((p: any) => (
            <label key={p.id} className="flex items-center gap-2 p-2 cursor-pointer hover:bg-muted/40">
              <Checkbox checked={selected.has(p.id)} onCheckedChange={() => toggle(p.id)} />
              {p.images?.[0] && <img src={p.images[0]} alt="" className="h-8 w-8 rounded object-cover" />}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate">{productName(p)}</div>
                <div className="text-[11px] text-muted-foreground">
                  {p.age} {t("wallet.trading.years")}{p.price ? ` • ${formatPrice(p.price)}` : ""}
                </div>
              </div>
            </label>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{t("wallet.trading.bulkListing.chosenCount", { count: selected.size })}</p>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">{t("wallet.trading.bulkListing.pctLabel")}</Label>
        <div className="flex flex-wrap gap-1">
          {QUICK_PCTS.map((q) => (
            <button key={q} type="button" onClick={() => setPct(String(q))}
              className={`px-2 py-1 rounded text-xs border ${pctNum === q ? "bg-red-600 text-white border-red-600" : "hover:bg-red-50"}`}>
              {q > 0 ? `+${q}` : q}%
            </button>
          ))}
        </div>
        <Input type="text" inputMode="text" value={pct} onChange={(e) => setPct(e.target.value.replace(/[^0-9.-]/g, ""))} placeholder="0" className="h-9" />
        <p className="text-[11px] text-muted-foreground">{t("wallet.trading.bulkListing.pctHint")}</p>
        {!pctValid && pct !== "0" && <p className="text-[11px] text-red-600">{t("wallet.trading.bulkListing.pctRange")}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">{t("wallet.trading.createOrder.selectBankAccount")}</Label>
        {banks.length === 0 ? (
          <p className="text-xs text-destructive">{t("wallet.trading.createOrder.noBankAccounts")}</p>
        ) : (
          <Select value={bankingId} onValueChange={setBankingId}>
            <SelectTrigger className="h-9"><SelectValue placeholder={t("wallet.trading.createOrder.selectBankPlaceholder")} /></SelectTrigger>
            <SelectContent>
              {banks.map((b: any) => (
                <SelectItem key={b.id} value={b.id.toString()}>{b.bank_name} - {b.account_number}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("wallet.trading.bulkListing.phone")} className="h-9" />
        <Input value={zalo} onChange={(e) => setZalo(e.target.value)} placeholder="Zalo" className="h-9" />
        <Input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="Telegram" className="h-9" />
        <Input value={contactTime} onChange={(e) => setContactTime(e.target.value)} placeholder={t("wallet.trading.bulkListing.contactTime")} className="h-9" />
      </div>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={t("wallet.trading.bulkListing.note")} />

      <div className="rounded-md border border-amber-300 bg-amber-50 p-3">
        <label className="flex cursor-pointer items-start gap-2 text-xs text-amber-950">
          <Checkbox
            checked={taxTerms}
            onCheckedChange={(checked) => setTaxTerms(checked === true)}
            className="mt-0.5"
          />
          <span>{t("wallet.trading.createOrder.taxTermsAccept")}</span>
        </label>
        <p className="pl-6 pt-1 text-[11px] text-muted-foreground">
          {t("wallet.trading.createOrder.taxTermsNote")}
        </p>
      </div>

      <Button onClick={submit} disabled={createMutation.isPending || selected.size === 0 || !pctValid || !bankingId || !taxTerms}
        className="w-full bg-red-600 hover:bg-red-700">
        {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t("wallet.trading.bulkListing.submit", { count: selected.size })}
      </Button>
    </div>
  );
}
