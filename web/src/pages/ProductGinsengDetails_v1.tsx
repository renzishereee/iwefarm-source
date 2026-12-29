import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart_v1";
import { apiClient, productsApi } from "@/lib/api";
import purify from "../lib/sanitize";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";

import { BuyNowGinsengDetailsDialog } from "@/components/product/BuyNowGinsengDetailsDialog";
import ProductGinsengOtherCard from "@/components/product/ProductGinsengOtherCard";
import ProductGinsengCardSkeleton from "@/components/skeleton/ProductGinsengCardSkeleton";
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Package, Share2, ShoppingCart, TreePine } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

const ProductGinsengDetails = () => {
    const { branch_id, product_id } = useParams();

    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [buyNowOpen, setBuyNowOpen] = useState(false);

    const handleShare = async () => {
        const url = window.location.href;
        try {
            await navigator.clipboard.writeText(url);
            toast({
                title: t("product.shareSuccessTitle"),
                description: t("product.shareSuccessDesc"),
                variant: "default",
            });
        } catch (err) {
            toast({
                title: t("product.shareErrorTitle"),
                description: t("product.shareErrorDesc"),
                variant: "destructive",
            });
        }
    };

    const {
        data: data2,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["productDetails", branch_id, product_id],
        queryFn: () => apiClient.getDetailsProducts(Number(branch_id), Number(product_id)),
        enabled: !!branch_id && !!product_id,
    });

    const product = data2?.data?.product;
    const productStock = data2?.data?.stock;
    const productPrice = data2?.data?.price;

    const formatProductDescription = (raw?: string) => {
        if (!raw) return "";
        const escapeHtml = (str: string) =>
            str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

        const paragraphs = raw
            .split(/\r?\n\s*\r?\n/)
            .map((p) => p.trim())
            .filter(Boolean)
            .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, "<br/>")}</p>`)
            .join("");

        return paragraphs;
    };

    const formattedDescription = formatProductDescription(product?.description);

    const { data: otherData, isLoading: isLoadingOther } = useQuery({
        queryKey: ["otherGinsengProducts"],
        queryFn: () =>
            apiClient.getAllProducts({
                branch_id: Number(branch_id),
            }),
        enabled: !!branch_id,
    });
    const handleAddToCart = () => {
        if (!isAuthenticated) {
            toast({
                title: t("product.loginTitle"),
                description: t("product.loginDesc"),
                variant: "destructive",
            });
            navigate("/login");
            return;
        }

        addToCart(data2?.data, quantity, "processed_ginseng_product");
    };

    const handleQuantityChange = (delta: number) => {
        const newQuantity = quantity + delta;
        if (newQuantity >= 1 && newQuantity <= productStock) {
            setQuantity(newQuantity);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-subtle">
                <div className="container mx-auto px-4 py-8">
                    <Skeleton className="h-10 w-32 mb-6" />
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <Skeleton className="aspect-square w-full" />
                            <div className="flex space-x-2">
                                {[...Array(4)].map((_, i) => (
                                    <Skeleton key={i} className="h-20 w-20" />
                                ))}
                            </div>
                        </div>
                        <div className="space-y-6">
                            <Skeleton className="h-8 w-3/4" />
                            <Skeleton className="h-6 w-1/2" />
                            <Skeleton className="h-32 w-full" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }
    if (error || !product) {
        return (
            <div className="min-h-screen bg-gradient-subtle">
                <div className="container mx-auto px-4 py-8">
                    <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {t("product.back")}
                    </Button>
                    <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{t("product.notFoundError")}</AlertDescription>
                    </Alert>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t("product.back")}
                </Button>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    <div className="space-y-4">
                        <Card className="overflow-hidden">
                            <CardContent className="p-0">
                                <div className="aspect-square relative flex justify-center">
                                    {product?.images?.length > 0 ? (
                                        <img
                                            src={product.images[selectedImageIndex]}
                                            alt={`${product.name} - ${selectedImageIndex + 1}`}
                                            className="w-full h-full object-contain transition-smooth hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-primary flex items-center justify-center">
                                            <div className="text-center text-primary-foreground">
                                                <TreePine className="h-24 w-24 mx-auto mb-4" />
                                                <p className="text-lg font-semibold">{product.name}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="absolute top-4 right-4 flex space-x-2">
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            className="h-8 w-8 p-0"
                                            onClick={handleShare}
                                            title={t("product.shareTitle")}
                                        >
                                            <Share2 className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    {product?.images?.length > 1 && (
                                        <div className="absolute bottom-4 right-4 bg-black/60 text-white px-3 py-1 rounded-full text-sm">
                                            {selectedImageIndex + 1} / {product.images.length}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {product?.images?.length > 1 && (
                            <div className="relative group px-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="absolute -left-1 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full shadow-lg bg-white/95 backdrop-blur-sm border-2 hover:bg-white hover:scale-110 transition-all opacity-0 group-hover:opacity-100"
                                    onClick={() => {
                                        if (selectedImageIndex > 0) {
                                            setSelectedImageIndex(selectedImageIndex - 1);
                                        }
                                    }}
                                    disabled={selectedImageIndex === 0}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>

                                <div className="overflow-hidden px-10">
                                    <div
                                        className="flex gap-3 transition-transform duration-300 ease-out py-3"
                                        style={{
                                            transform: `translateX(-${
                                                Math.max(0, Math.min(selectedImageIndex - 2, product.images.length - 5)) * 20.6
                                            }%)`,
                                        }}
                                    >
                                        {product.images.map((image, index) => (
                                            <Card
                                                key={`img-${index}`}
                                                className={`cursor-pointer transition-all overflow-hidden flex-shrink-0 ${
                                                    selectedImageIndex === index
                                                        ? "ring-2 ring-primary scale-105"
                                                        : "hover:ring-2 hover:ring-primary/50 hover:scale-105"
                                                }`}
                                                style={{ width: "calc(20% - 9.6px)" }}
                                                onClick={() => setSelectedImageIndex(index)}
                                            >
                                                <CardContent className="p-0">
                                                    <div className="aspect-square">
                                                        <img
                                                            src={image}
                                                            alt={`${product.name} ${index + 1}`}
                                                            className="w-full h-full object-contain"
                                                        />
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </div>

                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="absolute -right-1 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full shadow-lg bg-white/95 backdrop-blur-sm border-2 hover:bg-white hover:scale-105 transition-all opacity-0 group-hover:opacity-100"
                                    onClick={() => {
                                        if (selectedImageIndex < product.images.length - 1) {
                                            setSelectedImageIndex(selectedImageIndex + 1);
                                        }
                                    }}
                                    disabled={selectedImageIndex === product.images.length - 1}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-6">
                        <div>
                            <h1 className="text-3xl font-bold mb-4 text-gradient">{product.name}</h1>

                            <div className="flex items-center space-x-3 mb-4">
                                <Badge variant={productStock > 0 ? "default" : "destructive"} className="flex items-center space-x-1">
                                    <Package className="h-3 w-3" />
                                    <span>{productStock > 0 ? t("product.stockRemaining", { count: productStock }) : t("product.outOfStock")}</span>
                                </Badge>
                            </div>

                            <div className="text-4xl font-bold text-primary mb-6">{formatPrice(productPrice)}</div>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">{t("product.addToCartTitle")}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center space-x-3 justify-between">
                                    <div className="flex items-center space-x-4">
                                        <span className="text-sm font-medium">{t("product.quantityLabel")}</span>
                                        <div className="flex items-center space-x-2">
                                            <Button variant="outline" size="sm" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1}>
                                                -
                                            </Button>
                                            <span className="w-12 text-center font-medium">{quantity}</span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleQuantityChange(1)}
                                                disabled={quantity >= productStock}
                                            >
                                                +
                                            </Button>
                                        </div>
                                    </div>
                                    <Button
                                        className=" mt-auto border border-gradient-primary bg-transparent text-gradient-primary hover:bg-gradient-primary hover:text-white hover:shadow-nature-md transition-all duration-300"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleAddToCart();
                                        }}
                                        disabled={productStock === 0}
                                    >
                                        <ShoppingCart className="h-5 w-5 text-gradient-primary" />
                                        {productStock === 0 ? t("product.outOfStock") : t("product.addToCartCount", { count: quantity })}
                                    </Button>
                                </div>
                                <Button
                                    className="w-full bg-gradient-primary hover:shadow-nature-md mt-auto col-span-3"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setBuyNowOpen(true);
                                    }}
                                    disabled={productStock === 0}
                                >
                                    {productStock === 0 ? t("product.outOfStock") : t("product.buyNow")}
                                </Button>

                                <div className="text-center pt-2">
                                    <span className="text-sm text-muted-foreground">{t("product.totalPriceLabel")}</span>
                                    <span className="text-lg font-bold text-primary">{formatPrice(productPrice * quantity)}</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>{t("product.detailsTitle")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div>
                            <h3 className="text-lg font-semibold mb-3">{t("product.descriptionTitle")}</h3>

                            {formattedDescription ? (
                                <div className="text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: purify(formattedDescription) }} />
                            ) : (
                                <p className="text-muted-foreground leading-relaxed">{t("product.noDescription")}</p>
                            )}
                        </div>

                        {data2?.data?.Branch && (
                            <div className="pt-6 border-t">
                                <h3 className="text-lg font-semibold mb-4">{t("product.branchTitle")}</h3>
                                <div className="bg-gradient-to-br from-green-50 to-emerald-50/50 rounded-lg p-6 border border-green-200/50 space-y-4">
                                    <div>
                                        <p className="text-sm text-muted-foreground">{t("product.branchName")}</p>
                                        <p className="text-base font-medium text-gray-900">{data2.data.Branch.name}</p>
                                    </div>

                                    {data2.data.Branch.code && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">{t("product.branchCode")}</p>
                                            <p className="text-base font-medium text-gray-900">{data2.data.Branch.code}</p>
                                        </div>
                                    )}

                                    {data2.data.Branch.address && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">{t("product.branchAddress")}</p>
                                            <p className="text-base text-gray-900">{data2.data.Branch.address}</p>
                                        </div>
                                    )}

                                    {data2.data.Branch.phone && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">{t("product.branchPhone")}</p>
                                            <p className="text-base text-gray-900">
                                                <a href={`tel:${data2.data.Branch.phone}`} className="text-primary hover:underline font-medium">
                                                    {data2.data.Branch.phone}
                                                </a>
                                            </p>
                                        </div>
                                    )}

                                    {data2.data.Branch.email && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">{t("product.branchEmail")}</p>
                                            <p className="text-base text-gray-900">
                                                <a href={`mailto:${data2.data.Branch.email}`} className="text-primary hover:underline font-medium">
                                                    {data2.data.Branch.email}
                                                </a>
                                            </p>
                                        </div>
                                    )}

                                    {data2.data.Branch.description && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">{t("product.branchDescription")}</p>
                                            <p className="text-base text-gray-900">{data2.data.Branch.description}</p>
                                        </div>
                                    )}

                                    <div className="pt-2">
                                        <Button
                                            className="w-full bg-gradient-primary hover:shadow-nature-md"
                                            onClick={() => {
                                                if (data2.data.Branch.phone) {
                                                    window.location.href = `tel:${data2.data.Branch.phone}`;
                                                } else if (data2.data.Branch.email) {
                                                    window.location.href = `mailto:${data2.data.Branch.email}`;
                                                }
                                            }}
                                        >
                                            {t("product.contactBranch")}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex-1 pt-8  bg-gradient-to-b from-green-50 to-white mt-8 px-4 py-6"
                >
                    <div className="text-center">
                        <h2 className="text-2xl font-bold mb-6 text-gradient inline-block">{t("product.otherProductsTitle")}</h2>
                    </div>
                    {isLoadingOther ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-8">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <ProductGinsengCardSkeleton key={i} />
                            ))}
                        </div>
                    ) : otherData?.data?.products?.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">{t("products.noData")}</div>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-8">
                                {otherData?.data?.products
                                    ?.filter((item) => item.id !== product.id)
                                    .map((product) => (
                                        <ProductGinsengOtherCard
                                            key={product.id}
                                            product={product}
                                            onClick={() => navigate(`/ginseng/${product.Branch.id}/product/${product.id}`)}
                                            handleAddToCart={handleAddToCart}
                                        />
                                    ))}
                            </div>
                        </>
                    )}
                </motion.div>

                <BuyNowGinsengDetailsDialog open={buyNowOpen} onOpenChange={setBuyNowOpen} product={data2?.data} quantity={1} />

            </div>
        </div>
    );
};

export default ProductGinsengDetails;
