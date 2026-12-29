import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Activity, BookOpen } from "lucide-react";
import { Card } from "@/components/ui/card";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";

const AGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function MarketInsights() {
  const { t } = useTranslation();
  const [age, setAge] = useState(1);

  const { data: obData } = useQuery({
    queryKey: ["orderbook", age],
    queryFn: () => tradingFloorApi.getOrderbook(age),
    refetchInterval: 20000,
  });
  const { data: histData } = useQuery({
    queryKey: ["trading-history", age],
    queryFn: () => tradingFloorApi.getTradingHistory({ age, limit: 12 }),
    refetchInterval: 30000,
  });

  const ob = obData?.data;
  const asks = (ob?.asks || []).slice(0, 8);
  const bids = (ob?.bids || []).slice(0, 8);
  const history = histData?.data || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground">{t("wallet.trading.marketData.age")}:</span>
        {AGES.map((a) => (
          <button
            key={a}
            onClick={() => setAge(a)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${
              age === a ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-foreground hover:bg-emerald-50"
            }`}
          >
            {a}
          </button>
        ))}
        {ob?.base_price ? (
          <span className="ml-auto text-xs text-muted-foreground">
            {t("wallet.trading.marketData.listedPrice")}: <span className="font-semibold text-foreground">{formatPrice(ob.base_price)}</span>
          </span>
        ) : null}
      </div>

      {(bids.length > 0 || asks.length > 0) && (
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold">{t("wallet.trading.marketData.orderbook")}</span>
          </div>
          {ob?.spread != null ? (
            <span className="text-xs text-muted-foreground">{t("wallet.trading.marketData.spread")}: {formatPrice(ob.spread)}</span>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-medium text-emerald-600 mb-1 flex justify-between">
              <span>{t("wallet.trading.marketData.bids")}</span><span>{t("wallet.trading.marketData.qty")}</span>
            </div>
            {bids.length ? bids.map((b: any, i: number) => (
              <div key={i} className="flex justify-between text-xs py-0.5 tabular-nums">
                <span className="text-emerald-600">{formatPrice(b.price)}</span>
                <span className="text-muted-foreground">{b.quantity}</span>
              </div>
            )) : <div className="text-xs text-muted-foreground">{t("wallet.trading.marketData.noData")}</div>}
          </div>
          <div>
            <div className="text-xs font-medium text-red-600 mb-1 flex justify-between">
              <span>{t("wallet.trading.marketData.asks")}</span><span>{t("wallet.trading.marketData.qty")}</span>
            </div>
            {asks.length ? asks.map((a: any, i: number) => (
              <div key={i} className="flex justify-between text-xs py-0.5 tabular-nums">
                <span className="text-red-600">{formatPrice(a.price)}</span>
                <span className="text-muted-foreground">{a.quantity}</span>
              </div>
            )) : <div className="text-xs text-muted-foreground">{t("wallet.trading.marketData.noData")}</div>}
          </div>
        </div>
      </Card>
      )}

      {history.length > 0 && (
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Activity className="h-4 w-4 text-emerald-600" />
          <span className="text-sm font-semibold">{t("wallet.trading.marketData.history")}</span>
        </div>
        {history.length ? (
          <div className="space-y-1 max-h-[220px] overflow-y-auto">
            <div className="flex justify-between text-xs text-muted-foreground border-b pb-1">
              <span>{t("wallet.trading.marketData.price")}</span>
              <span>{t("wallet.trading.marketData.qty")}</span>
              <span>{t("wallet.trading.marketData.time")}</span>
            </div>
            {history.map((h: any) => (
              <div key={h.id} className="flex justify-between text-xs py-0.5 tabular-nums">
                <span className="font-medium">{formatPrice(h.price)}</span>
                <span className="text-muted-foreground">{h.quantity}</span>
                <span className="text-muted-foreground">{h.traded_at ? new Date(h.traded_at).toLocaleDateString("vi-VN") : "—"}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Card>
      )}
    </div>
  );
}
