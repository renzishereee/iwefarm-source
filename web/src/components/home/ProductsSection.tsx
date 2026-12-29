import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/hooks/useCart";
import { apiClient } from "@/lib/api";
import { Product } from "@/types/api";
import { useQuery } from "@tanstack/react-query";
import { motion, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "../product/ProductCard";
import ProductSlider from "./ProductSlider";

const ProductsSection = () => {
    const { addToCart } = useCart();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const refTitle = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });

    const { data: products, isLoading } = useQuery({
        queryKey: ["products"],
        queryFn: () => apiClient.getProducts({ limit: 6 }),
    });

    const handleAddToCart = (product: Product) => {
        addToCart(product, 1, "product");
    };

    return (
        <section className="py-20 bg-muted/30">
            <div className="container mx-auto px-4">
                <motion.div
                    ref={refTitle}
                    initial={{ opacity: 0, y: 80 }}
                    animate={inViewTitle ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                >
                    <div className="text-center mb-16">
                        <Badge variant="outline" className="mb-4">
                            {t("home.productsSection.badge")}
                        </Badge>
                        <h2 className="text-3xl lg:text-4xl font-bold mb-4">{t("home.productsSection.title")}</h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{t("home.productsSection.desc")}</p>
                    </div>
                </motion.div>

                {isLoading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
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
                        items={products?.data?.products || []}
                        renderItem={(product) => (
                            <ProductCard product={product} onClick={() => navigate(`/products/${product.slug}`)} handleAddToCart={handleAddToCart} />
                        )}
                    />
                )}

                <div className="text-center mt-12">
                    <Button asChild size="lg" variant="outline">
                        <Link to="/products">
                            {t("home.productsSection.viewAll")}
                            <ArrowRight className="ml-2 h-5 w-5" />
                        </Link>
                    </Button>
                </div>
            </div>
        </section>
    );
};

export default ProductsSection;
