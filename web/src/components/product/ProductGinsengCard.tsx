import { formatDiscountPrice, formatPrice } from "@/utils/utils";
import { productName, productTag } from "@/lib/productName";
import { motion, useInView } from "framer-motion";
import { Calendar, ShoppingCart, TreePine } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { BuyNowGinsengDialog } from "./BuyNowGinsengDialog";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "../ui/use-toast";

function ProductGinsengCard({ product, onClick, handleAddToCart }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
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
        <>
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
                                <h3 className="font-semibold text-md group-hover:text-primary leading-snug line-clamp-2 min-h-[2lh]">
                                    {product.tag && (
                                        <span
                                            className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                                            style={{ backgroundColor: product?.color, borderRadius: "2px" }}
                                        >
                                            {productTag(product)}
                                        </span>
                                    )}
                                    {productName(product)}
                                </h3>
                            </div>
                            <div className="flex items-baseline justify-between gap-3 mb-2">
                                <div className="min-w-0 flex items-baseline gap-2">
                                    <div className="text-md font-bold text-primary">{formatPrice(product.price)}</div>
                                    {product.percent_discount > 0 && product.init_selling_price && (
                                        <div className="text-xs text-muted-foreground line-through truncate max-w-[5.5rem] overflow-hidden whitespace-nowrap">
                                            {formatPrice(product.init_selling_price)}
                                        </div>
                                    )}
                                </div>
                                {product.percent_discount > 0 && (
                                    <div className="flex-shrink-0">
                                        <div className="text-xs text-muted-foreground bg-green-100 font-semibold px-2 py-1 rounded-sm whitespace-nowrap">
                                            {formatDiscountPrice(product.percent_discount)}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="grid grid-cols-4 gap-2 mt-auto">
                                <Button
                                    className="w-full mt-auto col-span-1 border border-gradient-primary bg-transparent text-gradient-primary hover:bg-gradient-primary hover:text-white hover:shadow-nature-md transition-all duration-300"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddToCart(product);
                                    }}
                                    disabled={product.stock === 0}
                                >
                                    <ShoppingCart className="h-5 w-5 text-gradient-primary" />
                                </Button>

                                <Button
                                    className="w-full bg-gradient-primary hover:shadow-nature-md mt-auto col-span-3"
                                    onClick={(e) => {
                                        handleBuyNow(e);
                                    }}
                                    disabled={product.stock === 0}
                                >
                                    {product.stock === 0 ? t("product.outOfStock") : t("product.buyNow")}
                                </Button>
                            </div>
                        </CardContent>
                    </div>
                </Card>
            </motion.div>
            <BuyNowGinsengDialog open={buyNowOpen} onOpenChange={setBuyNowOpen} product={product} quantity={1} />
        </>
    );
}

export default ProductGinsengCard;
