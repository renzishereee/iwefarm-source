import { Badge } from "@/components/ui/badge";
import { productName } from "@/lib/productName";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion, useInView } from "framer-motion";
import { Calendar, ShoppingCart, Star, TreePine } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export const AnimatedProductCard = ({ product, isAuthenticated, handleAddToCart, formatPrice }) => {
    const cardRef = useRef(null);
    const cardInView = useInView(cardRef, { margin: "-50px" });
    const { t } = useTranslation();
    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, y: 80 }}
            animate={cardInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{ height: "100%" }}
        >
            <Card className="card-nature hover:shadow-nature-lg transition-smooth overflow-hidden">
                <Link to={`/ginseng/${product.slug}`}>
                    <div className="aspect-video bg-gradient-secondary relative overflow-hidden cursor-pointer">
                        {product.images.length > 0 ? (
                            <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover hover:scale-110 transition-smooth"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center">
                                <TreePine className="h-16 w-16 text-muted-foreground" />
                            </div>
                        )}
                        <div className="absolute top-4 right-4">
                            <Badge variant="secondary" className="bg-white/90">
                                <Star className="h-3 w-3 mr-1 fill-current text-accent" />
                                {t("home.animatedProductCard.featured")}
                            </Badge>
                        </div>
                    </div>
                </Link>
                <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-lg leading-snug line-clamp-2 min-h-[2lh]">{productName(product)}</h3>
                        {product.age && (
                            <Badge variant="outline" className="ml-2 flex-shrink-0">
                                <Calendar className="h-3 w-3 mr-1" />
                                {product.age} {t("home.animatedProductCard.years")}
                            </Badge>
                        )}
                    </div>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{product.description}</p>
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-2xl font-bold text-primary">{formatPrice(product.price)}</div>
                        <Badge variant={product.stock > 0 ? "default" : "destructive"}>
                            {product.stock > 0
                                ? t("home.animatedProductCard.stockLeft", { count: product.stock })
                                : t("home.animatedProductCard.outOfStock")}
                        </Badge>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" className="flex-1">
                            <Link to={`/products/${product.slug}`}>{t("home.animatedProductCard.viewDetail")}</Link>
                        </Button>
                        {isAuthenticated && product.stock > 0 && (
                            <Button onClick={() => handleAddToCart(product)} className="bg-gradient-primary hover:shadow-nature-lg flex items-center">
                                <ShoppingCart className="mr-2 h-4 w-4" />
                                {t("home.animatedProductCard.addToCart")}
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};
