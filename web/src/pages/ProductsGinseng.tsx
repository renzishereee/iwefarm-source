import ProductGinsengCard from "@/components/product/ProductGinsengCard";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { apiClient } from "@/lib/api";
import { Product } from "@/types/api";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import heroImage from "@/assets/hero-farm.jpg";
import { useSettings } from "@/contexts/SettingsContext";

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

    async function getGinsengProductsInfiniteQueryFn({ pageParam }) {
        const response = await apiClient.getGinsengProduct({
            search: debouncedSearch || undefined,
            page: pageParam,
            limit: 12,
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
                    <img src={heroImage} alt="IWE FARM Farm" className="w-full h-full object-cover opacity-20" />
                    <div className="absolute inset-0 bg-gradient-primary opacity-30"></div>
                </div>
                <div className="flex items-center justify-center gap-4 mb-6">
                    <img src="/iconsam-nl.png" alt="iWEFARM" className="h-16 w-16 object-contain flex-shrink-0" />
                    <h1 className="text-2xl md:text-4xl font-bold text-gradient m-0">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("ginseng_page_title") }} />
                    </h1>
                </div>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    <span dangerouslySetInnerHTML={{ __html: getSettingDescription("ginseng_page_title") }} />
                </p>
            </section>
            <div className="container px-4 mt-4 flex justify-center md:justify-end">
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="w-full md:w-80">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t("products.searchPlaceholder")}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 h-12 bg-background/80 backdrop-blur-sm"
                        />
                    </div>
                </motion.div>
            </div>
            <div className="container mx-auto px-4 pb-20 mt-8">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                    <InfiniteScrollList
                        queryKey={["ginseng", debouncedSearch]}
                        queryFn={getGinsengProductsInfiniteQueryFn}
                        renderItem={(product: Product) => (
                            <ProductGinsengCard
                                product={product}
                                onClick={() => navigate(`/ginseng/${product.slug}`)}
                                handleAddToCart={handleAddGinsengToCart}
                            />
                        )}
                        getItemKey={(product: Product) => product.id.toString()}
                        gridClassName="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-8"
                    />
                </motion.div>
            </div>
        </div>
    );
}
