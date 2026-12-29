import { BuyNowDialog } from "@/components/product/BuyNowDialog";
import { productName } from "@/lib/productName";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { apiClient, productsApi } from "@/lib/api";
import { Product } from "@/types/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Gift, ShieldCheck, Trees } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function FreeTreeCampaign() {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { t } = useTranslation();
    const { isAuthenticated, user } = useAuth();
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [loadingProductId, setLoadingProductId] = useState<number | null>(null);

    const { data: campaignData } = useQuery({
        queryKey: ["campaigns", "first-verified-free-tree", user?.id],
        queryFn: apiClient.getFirstVerifiedFreeTreeCampaign,
        staleTime: 5 * 60 * 1000,
    });

    const { data, isLoading } = useQuery({
        queryKey: ["free-tree-campaign-products"],
        queryFn: () => apiClient.getProducts({ page: 1, limit: 24, age: [1] }),
    });

    const campaign = campaignData?.data;
    const products: Product[] = data?.data?.products || [];
    const isEligible = campaign?.eligible === true;
    const campaignEnded = campaign != null && (campaign.enabled === false || campaign.reason === "disabled");

    const getIneligibleMessage = () => {
        if (campaignEnded) {
            return t("freeTree.msgEnded");
        }
        if (campaign?.reason === "identity_not_verified") {
            return t("freeTree.msgNeedVerify");
        }
        if (campaign?.reason === "already_used") {
            return t("freeTree.msgAlreadyUsed");
        }
        if (campaign?.reason === "outside_first_100") {
            return t("freeTree.msgNotInGroup");
        }
        if (campaign?.reason === "login_required") {
            return t("freeTree.msgNeedLoginVerified");
        }
        return t("freeTree.msgNotEligibleGeneric");
    };

    const receiveTree = async (product: Product) => {
        if (!isAuthenticated) {
            toast({
                title: t("freeTree.toastLoginTitle"),
                description: t("freeTree.toastLoginDesc"),
                variant: "destructive",
            });
            navigate("/login");
            return;
        }
        if (!isEligible) {
            toast({
                title: t("freeTree.toastNotEligibleTitle"),
                description: getIneligibleMessage(),
                variant: "destructive",
            });
            if (campaign?.reason === "identity_not_verified") {
                navigate("/identity-verification");
            }
            return;
        }
        try {
            setLoadingProductId(product.id);
            const detail = product.slug ? await productsApi.getProduct(product.slug) : null;
            setSelectedProduct(detail?.data || product);
        } catch {
            toast({
                title: t("freeTree.toastErrorTitle"),
                description: t("freeTree.toastErrorDesc"),
                variant: "destructive",
            });
        } finally {
            setLoadingProductId(null);
        }
    };

    return (
        <div className="min-h-screen bg-emerald-50/50">
            <section className="bg-emerald-800 px-4 py-10 text-white">
                <div className="container mx-auto max-w-5xl">
                    <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
                        <Gift className="h-8 w-8" />
                    </div>
                    <h1 className="text-3xl font-bold md:text-5xl">{t("freeTree.title")}</h1>
                    <p className="mt-4 max-w-2xl text-base leading-7 text-emerald-50 md:text-lg">
                        {t("freeTree.subtitle")}
                    </p>
                    {campaign && !isEligible && (
                        <div className="mt-5 max-w-2xl rounded-lg border border-white/20 bg-white/12 p-4 text-sm leading-6 text-emerald-50">
                            {getIneligibleMessage()}
                        </div>
                    )}
                    <div className="mt-5 flex flex-wrap gap-3 text-sm text-emerald-50">
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-2">
                            <Trees className="h-4 w-4" /> {t("freeTree.oneYearPlant")}
                        </span>
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-2">
                            <ShieldCheck className="h-4 w-4" /> {t("freeTree.needCarePackage")}
                        </span>
                        {campaign?.remaining_count !== undefined && !campaignEnded && (
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-2">
                                {t("freeTree.remaining", { count: campaign.remaining_count })}
                            </span>
                        )}
                    </div>
                </div>
            </section>

            <main className="container mx-auto max-w-6xl px-4 py-8">
                {isLoading ? (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index} className="h-72 animate-pulse rounded-lg bg-white" />
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="rounded-lg bg-white p-8 text-center text-muted-foreground">{t("freeTree.empty")}</div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {products.map((product) => (
                            <Card key={product.id} className="overflow-hidden">
                                <div className="aspect-square bg-white">
                                    {product.images?.[0] ? (
                                        <img src={product.images[0]} alt={product.name} className="h-full w-full object-contain" />
                                    ) : (
                                        <div className="flex h-full items-center justify-center bg-emerald-100">
                                            <Trees className="h-12 w-12 text-emerald-700" />
                                        </div>
                                    )}
                                </div>
                                <CardContent className="space-y-3 p-3">
                                    <div>
                                        <h2 className="line-clamp-2 text-sm font-semibold">{productName(product)}</h2>
                                        <p className="mt-1 flex items-center gap-1 text-xs text-emerald-700">
                                            <Calendar className="h-3 w-3" /> {t("freeTree.oneYearPlant")}
                                        </p>
                                    </div>
                                    <div className="text-sm font-bold text-primary">{formatPrice(product.price)}</div>
                                    <Button
                                        className="w-full bg-emerald-700 hover:bg-emerald-800"
                                        disabled={campaignEnded || product.stock === 0 || loadingProductId === product.id}
                                        onClick={() => receiveTree(product)}
                                    >
                                        {campaignEnded
                                            ? t("freeTree.ended")
                                            : product.stock === 0
                                            ? t("freeTree.outOfStock")
                                            : loadingProductId === product.id
                                              ? t("freeTree.opening")
                                              : isEligible
                                                ? t("freeTree.receive")
                                                : campaign?.reason === "identity_not_verified"
                                                  ? t("freeTree.verifyToReceive")
                                                  : t("freeTree.notEligible")}
                                    </Button>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </main>

            {selectedProduct && (
                <BuyNowDialog
                    open={!!selectedProduct}
                    onOpenChange={(open) => !open && setSelectedProduct(null)}
                    product={selectedProduct}
                    quantity={1}
                    campaignMode={isEligible ? "free-tree" : undefined}
                />
            )}
        </div>
    );
}
