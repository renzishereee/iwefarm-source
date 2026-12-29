import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { productName } from "@/lib/productName";
import { tradingFloorApi } from "@/lib/api";
import { formatPrice } from "@/utils/utils";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Heart, Star, Store } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function FavoritesView() {
    const { t } = useTranslation();
    const { toast } = useToast();

    const { data: productsRes, isLoading: loadingProducts } = useQuery({
        queryKey: ["trading-favorites", "product"],
        queryFn: () => tradingFloorApi.getFavorites("product"),
    });
    const { data: sellersRes, isLoading: loadingSellers } = useQuery({
        queryKey: ["trading-favorites", "seller"],
        queryFn: () => tradingFloorApi.getFavorites("seller"),
    });

    const products: any[] = Array.isArray(productsRes?.data) ? productsRes.data : [];
    const sellers: any[] = Array.isArray(sellersRes?.data) ? sellersRes.data : [];

    const removeFavorite = useMutationHooks(
        ({ type, id }: { type: "product" | "seller"; id: number }) => tradingFloorApi.toggleFavorite(type, id),
        {
            showToast: false,
            invalidateQueries: ["trading-favorites", "trading-favorite-ids"],
            onError: () => toast({ title: t("common.error"), variant: "destructive" }),
        }
    );

    const activePrice = (p: any): number | null => {
        const active = p?.SellOrders?.find((o: any) => o.status === "active");
        return typeof active?.price === "number" ? active.price : null;
    };

    return (
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
            <section className="space-y-2">
                <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    <h3 className="text-sm font-semibold">{t("wallet.trading.social.favoritedProducts")}</h3>
                    {products.length > 0 && (
                        <Badge variant="secondary" className="text-xs">
                            {products.length}
                        </Badge>
                    )}
                </div>

                {loadingProducts ? (
                    <div className="space-y-2">
                        {[1, 2].map((i) => (
                            <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                                <Skeleton className="h-14 w-14 rounded-md" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">{t("wallet.trading.social.noFavorites")}</p>
                ) : (
                    <div className="space-y-2">
                        {products.map((p) => {
                            const price = activePrice(p);
                            return (
                                <div
                                    key={p.id}
                                    className="flex items-center gap-3 rounded-lg border bg-white p-3 transition-colors hover:bg-emerald-50/60"
                                >
                                    <img
                                        src={p.images?.[0]}
                                        alt={p.name}
                                        className="h-14 w-14 flex-shrink-0 rounded-md border-2 border-primary/20 object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-1 text-sm font-semibold">{productName(p)}</p>
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                            {p.code && <span className="font-mono">{p.code}</span>}
                                            {p.age != null && (
                                                <span>
                                                    {p.age} {t("wallet.trading.years")}
                                                </span>
                                            )}
                                        </div>
                                        {price != null ? (
                                            <p className="text-sm font-bold text-emerald-700">{formatPrice(price)}</p>
                                        ) : (
                                            <p className="text-xs text-muted-foreground">{t("wallet.trading.market.soldOut")}</p>
                                        )}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 flex-shrink-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                                        title={t("wallet.trading.social.unfavorite")}
                                        aria-label={t("wallet.trading.social.unfavorite")}
                                        disabled={removeFavorite.isPending}
                                        onClick={() => removeFavorite.mutate({ type: "product", id: p.id })}
                                    >
                                        <Heart className="h-4 w-4 fill-red-500" />
                                    </Button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="space-y-2">
                <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-blue-500" />
                    <h3 className="text-sm font-semibold">{t("wallet.trading.social.followedSellers")}</h3>
                    {sellers.length > 0 && (
                        <Badge variant="secondary" className="text-xs">
                            {sellers.length}
                        </Badge>
                    )}
                </div>

                {loadingSellers ? (
                    <div className="space-y-2">
                        {[1, 2].map((i) => (
                            <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-20" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : sellers.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">{t("wallet.trading.social.noFollowedSellers")}</p>
                ) : (
                    <div className="space-y-2">
                        {sellers.map((s) => (
                            <div
                                key={s.id}
                                className="flex items-center gap-3 rounded-lg border bg-white p-3 transition-colors hover:bg-blue-50/60"
                            >
                                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                                    <Store className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <p className="line-clamp-1 text-sm font-semibold">{s.full_name}</p>
                                        {s.seller_verified_type && (
                                            <Badge className="gap-1 border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] text-emerald-700">
                                                <BadgeCheck className="h-3 w-3" />
                                                {t("wallet.trading.social.verified")}
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                            {Number(s.rating_avg || 0).toFixed(1)}
                                            {s.rating_count != null && <span>({s.rating_count})</span>}
                                        </span>
                                        <span>{t("wallet.trading.social.trades", { count: s.completed_trades_count || 0 })}</span>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 flex-shrink-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                                    title={t("wallet.trading.social.unfavorite")}
                                    aria-label={t("wallet.trading.social.unfavorite")}
                                    disabled={removeFavorite.isPending}
                                    onClick={() => removeFavorite.mutate({ type: "seller", id: s.id })}
                                >
                                    <Heart className="h-4 w-4 fill-red-500" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
