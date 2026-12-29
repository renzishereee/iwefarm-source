import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { apiClient } from "@/lib/api";
import { Product } from "@/types/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatedProductCard } from "./AnimatedProductCard";
import { useTranslation } from "react-i18next";
import ProductCard from "../product/ProductCard";
import { useToast } from "../ui/use-toast";
import ProductGinsengCard from "../product/ProductGinsengCard";
import ProductSlider from "./ProductSlider";

const GinsengProducts = () => {
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const refTitle = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { toast } = useToast();

    const { data: ginsengProducts, isLoading: isQueryLoading } = useQuery({
        queryKey: ["ginseng-products"],
        queryFn: () => apiClient.getGinsengProduct({ limit: 6 }),
    });

    const handleAddGinsengToCart = (product: Product) => {
        addToCart(product, 1, "processed_ginseng_product");
    };

    const handleBuyNowGinseng = (product: Product) => {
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
        navigate("/cart?checkout=true");
    };
    return (
        <>
            {
                <section className="py-20 bg-muted/30">
                    <div className="container mx-auto px-4">
                        <motion.div
                            ref={refTitle}
                            initial={{ opacity: 0, y: 80 }}
                            animate={inViewTitle ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            style={{ height: "100%" }}
                        >
                            <div className="flex flex-row items-center gap-6 mb-16 justify-between">
                                <h2 className="text-3xl lg:text-4xl font-bold mb-4">{t("home.ginsengProducts.title")}</h2>
                                <Button asChild size="lg" variant="outline">
                                    <Link to="/products?tab=ginseng">
                                        {t("home.ginsengProducts.viewAll")}
                                        <ArrowRight className="ml-2 h-5 w-5" />
                                    </Link>
                                </Button>
                            </div>
                        </motion.div>

                        {isQueryLoading ? (
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <Card key={i} className="card-nature animate-pulse">
                                        <div className="aspect-video bg-muted rounded-t-lg"></div>
                                        <CardContent className="p-6">
                                            <div className="h-4 bg-muted rounded mb-2"></div>
                                            <div className="h-3 bg-muted rounded mb-4 w-2/3"></div>
                                            <div className="h-6 bg-muted rounded mb-4"></div>
                                            <div className="h-10 bg-muted rounded"></div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <ProductSlider
                                items={ginsengProducts?.data?.products || []}
                                renderItem={(product) => (
                                    <ProductCard
                                        product={product}
                                        onClick={() => navigate(`/ginseng/${product.slug}`)}
                                        handleAddToCart={handleAddGinsengToCart}
                                    />
                                )}
                            />
                        )}

                        <div className="text-center mt-12">
                            <Button asChild size="lg" variant="outline">
                                <Link to="/ginseng">
                                    {t("home.ginsengProducts.viewAll")}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Link>
                            </Button>
                        </div>
                    </div>
                </section>
            }
        </>
    );
};

export default GinsengProducts;
