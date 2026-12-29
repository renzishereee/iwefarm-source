import { Button } from "@/components/ui/button";
import { productName } from "@/lib/productName";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { apiClient } from "@/lib/api";
import purify from "../../lib/sanitize";
import { Product } from "@/types/api";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, TreePine } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const FeaturedProducts = () => {
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const refTitle = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const inViewTitle = useInView(refTitle, { margin: "-10px" });
    const inViewContent = useInView(contentRef, { margin: "-10px" });
    const [currentIndex, setCurrentIndex] = useState(0);
    const [direction, setDirection] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    const { data: featuredProducts, isLoading: isQueryLoading } = useQuery({
        queryKey: ["featured-products"],
        queryFn: () => apiClient.getProductFeature({ limit: 6 }),
    });

    const products = featuredProducts?.data || [];
    useEffect(() => {
        if (products.length === 0) {
            setCurrentIndex(0);
            return;
        }
        if (currentIndex >= products.length) {
            setCurrentIndex(0);
        }
    }, [products.length, currentIndex]);

    const currentProduct = products[currentIndex];

    const handleAddToCart = (product: Product) => {
        addToCart(product, 1, "processed_ginseng_product");
    };

    const renderDescription = (html: string) => {
        if (!html) return t("product.noDescription");
        return (
            <div
                className="prose prose-sm dark:prose-invert max-w-none line-clamp-3"
                dangerouslySetInnerHTML={{ __html: purify(html) }}
            />
        );
    };

    const nextSlide = useCallback(() => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % products.length);
    }, [products.length]);

    const prevSlide = () => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + products.length) % products.length);
    };

    const goToSlide = (index: number) => {
        setDirection(index > currentIndex ? 1 : -1);
        setCurrentIndex(index);
    };

    useEffect(() => {
        if (products.length === 0 || isHovered) return;
        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [products.length, nextSlide, isHovered]);
    const slideVariants = {
        enter: (direction: number) => ({
            x: direction > 0 ? 1000 : -1000,
            opacity: 0,
        }),
        center: {
            x: 0,
            opacity: 1,
        },
        exit: (direction: number) => ({
            x: direction < 0 ? 1000 : -1000,
            opacity: 0,
        }),
    };

    return (
        <>
            <section className="py-16 bg-gradient-to-br from-[#f5f1e8] via-[#faf8f3] to-[#f0ebe0] relative overflow-hidden">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-10 left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-10 right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl"></div>
                </div>

                <div className="container mx-auto px-4 relative z-10">
                    <motion.div
                        ref={refTitle}
                        initial={{ opacity: 0, y: 80 }}
                        animate={inViewTitle ? { opacity: 1, y: 0 } : { opacity: 0, y: 80 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="text-center"
                    >
                        <h2 className="text-4xl p-2 lg:text-5xl font-bold text-gradient bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
                            {t("home.featuredProducts.featured")}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">{t("home.featuredProducts.desc")}</p>
                    </motion.div>

                    {isQueryLoading ? (
                        <div className="relative bg-white rounded-2xl shadow-xl p-8 md:p-12 animate-pulse">
                            <div className="grid md:grid-cols-2 gap-12 items-center">
                                <div className="aspect-square bg-muted rounded-lg"></div>
                                <div className="space-y-4">
                                    <div className="h-8 bg-muted rounded w-3/4"></div>
                                    <div className="h-4 bg-muted rounded"></div>
                                    <div className="h-4 bg-muted rounded w-5/6"></div>
                                    <div className="h-10 bg-muted rounded w-32"></div>
                                </div>
                            </div>
                        </div>
                    ) : products.length > 0 && currentProduct ? (
                        <motion.div
                            ref={contentRef}
                            initial={{ opacity: 0, y: 30 }}
                            animate={inViewContent || products.length > 0 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className="text-center"
                        >
                            <div
                                className="relative rounded-3xl overflow-hidden border-primary/10"
                                onMouseEnter={() => setIsHovered(true)}
                                onMouseLeave={() => setIsHovered(false)}
                            >

                                <button
                                    onClick={prevSlide}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/95 hover:bg-white p-3 rounded-full shadow-xl transition-all hover:scale-110 border-2 border-primary/20"
                                    aria-label="Previous"
                                >
                                    <ChevronLeft className="h-8 w-8 text-primary" />
                                </button>
                                <button
                                    onClick={nextSlide}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/95 hover:bg-white p-3 rounded-full shadow-xl transition-all hover:scale-110 border-2 border-primary/20"
                                    aria-label="Next"
                                >
                                    <ChevronRight className="h-8 w-8 text-primary" />
                                </button>

                                <div className="grid md:grid-cols-2 gap-8 md:gap-12 p-8 md:p-12 items-center">
                                    <div className="relative aspect-square">
                                        <AnimatePresence initial={false} custom={direction}>
                                            <motion.div
                                                key={currentIndex}
                                                custom={direction}
                                                variants={slideVariants}
                                                initial="enter"
                                                animate="center"
                                                exit="exit"
                                                transition={{
                                                    x: { type: "spring", stiffness: 300, damping: 30 },
                                                    opacity: { duration: 0.2 },
                                                }}
                                                className="absolute inset-0 rounded-2xl overflow-hidden"
                                            >
                                                {currentProduct.images?.[0] ? (
                                                    <img
                                                        src={currentProduct.images[0]}
                                                        alt={currentProduct.name}
                                                        className="w-full h-full object-contain rounded-xl"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-primary flex items-center justify-center rounded-xl">
                                                        <TreePine className="h-24 w-24 text-primary-foreground" />
                                                    </div>
                                                )}
                                            </motion.div>
                                        </AnimatePresence>
                                    </div>

                                    <motion.div
                                        key={`content-${currentIndex}`}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.5, delay: 0.2 }}
                                        className="space-y-6"
                                    >
                                        <div>
                                            <h3 className="text-3xl md:text-4xl min-h-28 lg:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-primary/90 to-primary/70 mb-2">
                                                {productName(currentProduct)}
                                            </h3>
                                            <div className="h-1 w-24 bg-gradient-to-r from-primary to-primary/30 rounded-full"></div>
                                        </div>
                                        <div className="text-gray-600 text-base md:text-lg leading-relaxed">
                                            {renderDescription(currentProduct.description)}
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 md:gap-6 py-4">
                                            <div className="space-y-3 bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl border border-primary/20">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-0.5 flex-1 bg-gradient-to-r from-transparent to-primary"></div>
                                                    <span className="text-xs font-bold text-primary uppercase tracking-wider">
                                                        {t("home.featuredProducts.price")}
                                                    </span>
                                                    <div className="h-0.5 flex-1 bg-gradient-to-l from-transparent to-primary"></div>
                                                </div>
                                                <p className="text-center text-2xl font-bold text-primary">{formatPrice(currentProduct.price)}</p>
                                            </div>

                                            {currentProduct.age && (
                                                <div className="space-y-3 bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-0.5 flex-1 bg-gradient-to-r from-transparent to-green-500"></div>
                                                        <span className="text-xs font-bold text-green-700 uppercase tracking-wider">
                                                            {t("home.featuredProducts.age")}
                                                        </span>
                                                        <div className="h-0.5 flex-1 bg-gradient-to-l from-transparent to-green-500"></div>
                                                    </div>
                                                    <p className="text-center text-lg font-bold text-green-700">
                                                        {currentProduct.age} {t("home.animatedProductCard.years")}
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        <Button
                                            onClick={() => navigate(`/ginseng/${currentProduct.slug}`)}
                                            size="lg"
                                            className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white px-10 py-7 text-lg rounded-full border-2 border-primary shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 font-bold"
                                        >
                                            {t("home.featuredProducts.learnMore")}
                                            <ArrowRight className="ml-2 h-5 w-5" />
                                        </Button>
                                    </motion.div>
                                </div>

                                <div className="flex justify-center gap-3 pb-8 flex-wrap">
                                            {products.map((product, index) => (
                                        <button
                                            key={product.id}
                                            onClick={() => goToSlide(index)}
                                            className={`relative w-[100px] h-[100px] rounded-lg overflow-hidden border-2 transition-all duration-300 ${index === currentIndex
                                                    ? "border-primary shadow-xl scale-105"
                                                    : "border-gray-300 hover:border-primary/50"
                                                }`}
                                            aria-label={`Go to slide ${index + 1}`}
                                        >
                                            {product.images?.[0] ? (
                                                <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                    <TreePine className="h-8 w-8 text-gray-400" />
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    ) : null}
                </div>
            </section>
        </>
    );
};

export default FeaturedProducts;
