import BuyAreaDialog from "@/components/product/BuyAreaDialog";
import ProductCard from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { apiClient, productsApi } from "@/lib/api";
import { Product } from "@/types/api";
import { motion } from "framer-motion";
import { Search, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import heroImage from "@/assets/hero-farm.jpg";
import ProductCardSkeleton from "@/components/skeleton/ProductCardSkeleton";
import { useQuery } from "@tanstack/react-query";
import { useSettings } from "@/contexts/SettingsContext";

export default function Products() {
    const { t } = useTranslation();
    const [search, setSearch] = useState("");
    const [buyAreaOpen, setBuyAreaOpen] = useState(false);
    const debouncedSearch = useDebounce(search, 400);
    const [typeFilter, setTypeFilter] = useState<string>("all");
    const navigate = useNavigate();
    const [ageFilter, setAgeFilter] = useState<number[]>([]);
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const categoryParam = searchParams.get("category");
    const searchParam = searchParams.get("search") || "";
    const ageParam = searchParams.get("age");
    const { getSettingValue, getSettingDescription } = useSettings();

    useEffect(() => {
        if (categoryParam) {
            setTypeFilter(categoryParam);
        }
    }, [categoryParam]);

    useEffect(() => {
        setSearch(searchParam);
    }, [searchParam]);

    useEffect(() => {
        const age = Number(ageParam);
        if (Number.isInteger(age) && age > 0) {
            setAgeFilter([age]);
        }
    }, [ageParam]);

    async function getProductsInfiniteQueryFn({ pageParam }: { pageParam: number }) {
        const params: any = {
            page: pageParam,
            limit: 12,
            search: debouncedSearch || undefined,
            type: typeFilter !== "all" ? typeFilter : undefined,
        };

        if (ageFilter.length > 0) {
            if (ageFilter.includes(99)) {
                params.age_min = 6;
            } else {
                params.age = ageFilter.join(',');
            }
        }
        const response = await apiClient.getProducts(params);
        return {
            data: response.data.products,
            pagination: response.data.pagination,
        };
    }

    const handleAddToCart = (product: Product) => {
        if (!isAuthenticated) {
            toast({
                title: t("products.loginTitle"),
                description: t("products.loginDesc"),
                variant: "destructive",
            });
            navigate("/login");
            return;
        }

        addToCart(product, 1, "product");
    };

    const { data: ageList } = useQuery({
        queryKey: ["ageList"],
        queryFn: productsApi.getAgeList,
    });

    const ageData = ageList?.data || [];
    const getCountForAge = (age: number) => {
        if (!ageData || ageData.length === 0) return 0;
        if (age === 99) {
            return ageData.filter((it: any) => (it?.age || 0) >= 6).reduce((s: number, it: any) => s + (it?.product_count ?? it?.total_stock ?? 0), 0);
        }
        const item = ageData.find((it: any) => it?.age === age);
        return item?.product_count ?? item?.total_stock ?? 0;
    };

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <section className="relative py-20 px-4 overflow-hidden">
                <div className="absolute inset-0">
                    <img src={heroImage} alt="iWE FARM" className="w-full h-full object-cover opacity-20" />
                    <div className="absolute inset-0 bg-gradient-primary opacity-30"></div>
                </div>
                <div className="flex items-center justify-center gap-4 mb-6">
                    <img src="/iconsam-nl.png" alt="iWEFARM" className="h-16 w-16 object-contain flex-shrink-0" />
                    <h1 className="text-2xl md:text-4xl font-bold text-gradient m-0">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("product_page_title") }} />
                    </h1>
                </div>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    <span dangerouslySetInnerHTML={{ __html: getSettingDescription("product_page_title") }} />
                </p>
                <div className="flex justify-center mt-6 relative z-10">
                    <Button size="lg" className="gap-2" onClick={() => {
                            if (!isAuthenticated) {
                                toast({ title: t("products.loginTitle"), description: t("products.loginDesc"), variant: "destructive" });
                                navigate("/login");
                                return;
                            }
                            setBuyAreaOpen(true);
                        }}>
                        <Sprout className="h-5 w-5" />
                        {t("buyArea.openButton")}
                    </Button>
                </div>
            </section>
            <BuyAreaDialog open={buyAreaOpen} onOpenChange={setBuyAreaOpen} />
            <div className="container mx-auto px-2 xs:px-2 md:px-4 lg:px-4 xl:px-4 pb-20 mt-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        className="w-full lg:w-72 flex-shrink-0 mb-6 lg:mb-0"
                    >
                        <Card className="lg:sticky lg:top-20">
                            <CardContent className="space-y-4 p-4">
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                    className="space-y-2"
                                >
                                    <label className="text-lg font-bold">{t("products.searchTitle")}</label>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t("products.searchPlaceholder")}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            className="pl-10"
                                        />
                                    </div>
                                </motion.div>
                                <hr className="border-t border-border/80 my-3" />
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                    className="space-y-2"
                                >
                                    <label className="text-lg font-bold">{t("products.filterByAge")}</label>
                                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 items-start">
                                        {[1, 2, 3, 4, 5, 99].map((age) => (
                                            <label key={age} className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={ageFilter.includes(age)}
                                                    onChange={(e) => {
                                                        if (age === 99) {
                                                            setAgeFilter(e.target.checked ? [99] : []);
                                                        } else {
                                                            if (ageFilter.includes(99)) {
                                                                setAgeFilter([age]);
                                                            } else {
                                                                setAgeFilter(
                                                                    e.target.checked ? [...ageFilter, age] : ageFilter.filter((a) => a !== age)
                                                                );
                                                            }
                                                        }
                                                    }}
                                                    className="accent-primary h-4 w-4"
                                                />
                                                <span className="flex items-center gap-2">
                                                    <span>
                                                        {age === 99 ? t("products.ageOver5") : `${age} ${t("home.animatedProductCard.years")}`}
                                                    </span>
                                                    <span className="text-muted-foreground text-sm">({getCountForAge(age)})</span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </motion.div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex-1">
                        <InfiniteScrollList
                            queryKey={["products", debouncedSearch, typeFilter, ageFilter.join(',')]}
                            queryFn={getProductsInfiniteQueryFn}
                            renderItem={(product: Product) => (
                                <ProductCard
                                    product={product}
                                    onClick={() => navigate(`/products/${product.slug}`)}
                                    handleAddToCart={handleAddToCart}
                                />
                            )}
                            getItemKey={(product: Product) => product.id.toString()}
                            gridClassName="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8"
                            loadingComponent={
                                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
                                    {Array.from({ length: 8 }).map((_, i) => (
                                        <ProductCardSkeleton key={i} i={i} />
                                    ))}
                                </div>
                            }
                            emptyStateComponent={
                                <div className="text-center py-10 text-muted-foreground">{t("products.noData")}</div>
                            }
                        />
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
