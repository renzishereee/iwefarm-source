import heroImage from "@/assets/hero-farm.jpg";
import ProductGinsengCard from "@/components/product/ProductGinsengCard";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart_v1";
import { apiClient } from "@/lib/api";
import { Product } from "@/types/api";
import { motion } from "framer-motion";
import { MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";

export default function ProductsGinseng() {
    const { t } = useTranslation();
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 400);
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const searchParam = searchParams.get("search") || "";
    const { getSettingValue, getSettingDescription } = useSettings();
    const [selectedBranchId, setSelectedBranchId] = useState(null);
    const [showAllBranches, setShowAllBranches] = useState(false);

    useEffect(() => {
        setSearch(searchParam);
    }, [searchParam]);

    useEffect(() => {
        setSearch(searchParam);
    }, [searchParam]);

    const handleAddGinsengToCart = (product: Product) => {
        if (!isAuthenticated) {
            toast({
                title: t("products.loginTitle"),
                description: t("products.loginDesc"),
                variant: "destructive",
            });
            navigate("/login");
            return;
        }

        addToCart(product, 1, "processed_ginseng_product");
    };

    const { data: branchesData } = useQuery({
        queryKey: ["branches"],
        queryFn: () => apiClient.getBranches({ limit: 100 }),
    });

    const branches = branchesData?.data?.branches || [];

    async function getGinsengProductsInfiniteQueryFn({ pageParam }) {
        const response = await apiClient.getAllProducts({
            search: debouncedSearch || undefined,
            page: pageParam,
            limit: 10,
            branch_id: selectedBranchId || undefined,
        });
        return {
            data: response.data.products,
            pagination: response.data.pagination,
        };
    }
    return (
        <div className="min-h-screen bg-gradient-subtle">
            <section className="relative py-20 px-4 overflow-hidden">
                <div className="absolute inset-0">
                    <img src={heroImage} alt="iWE FARM" className="w-full h-full object-cover opacity-20" />
                    <div className="absolute inset-0 bg-gradient-primary opacity-30"></div>
                </div>
                <div className="flex items-center justify-center gap-4 mb-6">
                    <div className="p-4 bg-gradient-primary rounded-full">
                        <MapPin className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h1 className="text-2xl md:text-4xl font-bold text-gradient m-0">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("ginseng_page_title") }} />
                    </h1>
                </div>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    <span dangerouslySetInnerHTML={{ __html: getSettingValue("ginseng_page_title") }} />
                </p>
            </section>

            <div className="container mx-auto px-2 xs:px-2 md:px-4 lg:px-4 xl:px-4 pb-20 mt-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        className="w-full lg:w-72 flex-shrink-0 lg:mb-0"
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
                                    transition={{ delay: 0.3 }}
                                    className="space-y-2"
                                >
                                    <label className="text-lg font-bold">{t("products.filterByBranch") || "Lọc theo Chi nhánh"}</label>
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-muted/50 transition-colors">
                                            <input
                                                type="radio"
                                                name="branch"
                                                checked={selectedBranchId === null}
                                                onChange={() => setSelectedBranchId(null)}
                                                className="accent-primary h-4 w-4"
                                            />
                                            <span className="font-medium">{t("products.allBranches") || "Tất cả chi nhánh"}</span>
                                        </label>
                                        {branches.slice(0, showAllBranches ? branches.length : 4).map((branch: any) => (
                                            <label
                                                key={branch.id}
                                                className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-muted/50 transition-colors"
                                            >
                                                <input
                                                    type="radio"
                                                    name="branch"
                                                    checked={selectedBranchId === branch.id}
                                                    onChange={() => setSelectedBranchId(branch.id)}
                                                    className="accent-primary h-4 w-4"
                                                />
                                                <div className="flex-1">
                                                    <span className="font-medium">{branch.name}</span>
                                                </div>
                                            </label>
                                        ))}
                                        {branches.length > 4 && (
                                            <button
                                                onClick={() => setShowAllBranches(!showAllBranches)}
                                                className="w-full mt-2 flex items-center justify-center gap-2 text-primary hover:bg-primary/10 p-2 rounded transition-colors font-medium text-sm"
                                            >
                                                {showAllBranches ? (
                                                    <>
                                                        <span>Rút gọn</span>
                                                        <ChevronDown className="h-4 w-4 rotate-180" />
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>Xem thêm ({branches.length - 4})</span>
                                                        <ChevronDown className="h-4 w-4" />
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </motion.div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex-1">
                        <InfiniteScrollList
                            queryKey={["ginseng", debouncedSearch, selectedBranchId]}
                            queryFn={getGinsengProductsInfiniteQueryFn}
                            renderItem={(product: any) => (
                                <ProductGinsengCard
                                    product={product}
                                    onClick={() => navigate(`/ginseng/${product.Branch.id}/product/${product.id}`)}
                                    handleAddToCart={handleAddGinsengToCart}
                                />
                            )}
                            getItemKey={(product: Product) => product.id.toString()}
                            gridClassName="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8"
                        />
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
