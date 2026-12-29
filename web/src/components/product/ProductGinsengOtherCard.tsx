import { formatDiscountPrice, formatPrice } from "@/utils/utils";
import { productName } from "@/lib/productName";
import { motion, useInView } from "framer-motion";
import { Calendar, ShoppingCart, TreePine, MapPin, Phone, Mail, MapPinIcon } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { BuyNowGinsengDialog } from "./BuyNowGinsengDialog";

function ProductGinsengOtherCard({ product, onClick, handleAddToCart }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const ref = useRef(null);
    const inView = useInView(ref, { margin: "-50px" });
    const [isHovered, setIsHovered] = useState(false);
    const [buyNowOpen, setBuyNowOpen] = useState(false);

    const isProcessedGinseng = !!product?.product;
    const actualProduct = isProcessedGinseng ? product.product : product;
    const branch = product?.Branch;
    const stock = product?.stock || 0;
    const price = product?.price || 0;
    const soldQuantity = product?.sold_quantity || (product?.initial_stock && product?.stock ? product.initial_stock - product.stock : 0);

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
                    className="product-card hover:shadow-lg transition-smooth cursor-pointer group h-full flex flex-col relative overflow-hidden"
                    onClick={onClick}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                >
                    <div className="aspect-square relative overflow-hidden">
                        {actualProduct?.images?.[0] ? (
                            <img
                                src={actualProduct.images[0]}
                                alt={actualProduct?.name}
                                className="w-full h-full object-contain group-hover:scale-105 transition-smooth"
                            />
                        ) : (
                            <div className="w-full h-full bg-gradient-primary flex items-center justify-center">
                                <TreePine className="h-20 w-20 text-primary-foreground" />
                            </div>
                        )}
                    </div>

                    <div className="flex-1 flex flex-col p-2">
                        <div className="flex">
                            <h3 className="font-semibold text-xs group-hover:text-primary transition-colors leading-snug line-clamp-2 min-h-[2lh] mb-2">
                                {branch.tag && (
                                    <span
                                        className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                                        style={{ backgroundColor: branch?.color, borderRadius: "2px" }}
                                    >
                                        {branch.tag}
                                    </span>
                                )}
                                {productName(actualProduct)}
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
                        <div className="pt-2 flex justify-start items-center text-xs text-muted-foreground">
                            {branch && (
                                <span className="flex items-center gap-1">
                                    <MapPinIcon className="h-3 w-3" />
                                    <span>{branch.name}</span>
                                </span>
                            )}
                        </div>
                    </div>
                </Card>
            </motion.div>
            <BuyNowGinsengDialog open={buyNowOpen} onOpenChange={setBuyNowOpen} product={product} quantity={1} />
        </>
    );
}

export default ProductGinsengOtherCard;
