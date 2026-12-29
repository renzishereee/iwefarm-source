import { motion, useInView } from "framer-motion";
import { productName } from "@/lib/productName";
import { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Clock, ShoppingCart, TreePine, Shield, Calendar, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatPrice } from "@/utils/utils";
import { BuyNowDialog } from "./BuyNowDialog";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "../ui/use-toast";

function ProductCard({ product, onClick, handleAddToCart }) {
    const { t } = useTranslation();
    const ref = useRef(null);
    const inView = useInView(ref, { margin: "-50px" });
    const [isHovered, setIsHovered] = useState(false);
    const [buyNowOpen, setBuyNowOpen] = useState(false);
    const { isAuthenticated } = useAuth();

    const handleBuyNow = (e) => {
        e.stopPropagation();
        if (!isAuthenticated) {
            toast({
                title: t("product.loginTitle"),
                description: t("product.loginDesc"),
                variant: "destructive",
            });
            return;
        }
        setBuyNowOpen(true);
    };
    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 80 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{ height: "100%" }}
        >
            <Card
                className="product-card hover:shadow-nature-lg transition-smooth cursor-pointer group h-full flex flex-col relative"
                onClick={onClick}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{
                        opacity: isHovered && product.stock > 0 ? 1 : 0,
                        scale: isHovered && product.stock > 0 ? 1 : 0.8,
                    }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-4 right-4 z-10"
                >
                </motion.div>

                <div className="aspect-square relative overflow-hidden rounded-t-lg">
                    {product.images[0] ? (
                        <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-smooth"
                        />
                    ) : (
                        <div className="w-full h-full bg-gradient-primary flex items-center justify-center">
                            <TreePine className="h-16 w-16 text-primary-foreground" />
                        </div>
                    )}
                    {product?.type && (
                        <div className="absolute top-4 left-4">
                        </div>
                    )}
                    <Badge
                        variant="outline"
                        className="bg-green-50 text-green-800 border border-green-100 px-3 py-1 rounded-full text-xs shadow-sm capitalize"
                    >
                        <Calendar className="h-3 w-3 mr-1" />
                        {product.age} {t("home.animatedProductCard.years")}
                    </Badge>

                    {product.age && (
                        <div className="absolute top-4 left-4">
                            <Badge
                                variant="outline"
                                className="bg-green-50 text-green-800 border border-green-100 px-3 py-1 rounded-full text-xs shadow-sm capitalize"
                            >
                                <Calendar className="h-3 w-3 mr-1" />
                                {product.age} {t("home.animatedProductCard.years")}
                            </Badge>
                        </div>
                    )}
                </div>

                <div className="flex-1 flex flex-col">
                    <CardContent className="p-2">
                        <div className="flex items-start justify-between mb-2">
                            <h3 className="font-semibold text-xs group-hover:text-primary leading-snug line-clamp-2 min-h-[2lh]">{productName(product)}</h3>
                        </div>
                        <div className="flex items-center justify-between mb-2">
                            <div className="text-xs font-bold text-primary">{formatPrice(product.price)}</div>
                            <Badge variant={product.stock > 0 ? "default" : "destructive"}>
                                <p className="text-xs">
                                    {product.stock > 0 ? t("product.stockRemaining", { count: product.stock }) : t("product.outOfStock")}
                                </p>
                            </Badge>
                        </div>
                        <Button
                            className="w-full bg-gradient-primary hover:shadow-nature-md mt-auto"
                            onClick={(e) => {
                                handleBuyNow(e);
                            }}
                            disabled={product.stock === 0}
                        >
                            <ShoppingCart className="mr-2 h-4 w-4" />
                            {product.stock === 0 ? t("product.outOfStock") : t("product.buyNow")}
                        </Button>
                    </CardContent>
                </div>
            </Card>

            <BuyNowDialog open={buyNowOpen} onOpenChange={setBuyNowOpen} product={product} quantity={1} />
        </motion.div>
    );
}

export default ProductCard;
