import { FeeOptionsSelector } from "@/components/cart/FeeOptionsSelector";
import { productName, productDescription, plantStatusLabel } from "@/lib/productName";
import { PlantCareHistoryList } from "@/components/plants/PlantCareHistoryList";
import { BuyNowDialog } from "@/components/product/BuyNowDialog";
import ProductCard from "@/components/product/ProductCard";
import QrCard from "@/components/qr/QrCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QuantityField } from "@/components/ui/quantity-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { productsApi } from "@/lib/api";
import purify from "../lib/sanitize";
import { formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Clock, ListChecks, Package, Share2, ShoppingCart, TreePine } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

const ProductDetails = () => {
    const { slug } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [selectedCareFeeId, setSelectedCareFeeId] = useState(null);
    const [selectedInsuranceFeeId, setSelectedInsuranceFeeId] = useState(null);
    const [buyNowOpen, setBuyNowOpen] = useState(false);

    const renderDescription = (html: string) => {
        if (!html) return t("product.noDescription");
        return (
            <div
                className="prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: purify(html) }}
            />
        );
    };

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

    const { data, isLoading, error } = useQuery({
        queryKey: ["product", slug],
        queryFn: () => productsApi.getProduct(slug),
        enabled: !!slug,
    });

    const product = data?.data;

    const { data: otherData, isLoading: isLoadingOther } = useQuery({
        queryKey: ["otherProducts"],
        queryFn: () => productsApi.getProducts(),
    });

    useEffect(() => {
        if (product?.fee_options) {
            setSelectedCareFeeId(product.fee_options.care_fees?.[0]?.id ?? null);
            setSelectedInsuranceFeeId(product.fee_options.insurance_fees?.[0]?.id ?? null);
        }
    }, [product]);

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

        addToCart(product, quantity, "product", selectedCareFeeId, selectedInsuranceFeeId);
    };

    const handleQuantityChange = (delta: number) => {
        const newQuantity = quantity + delta;
        if (newQuantity >= 1 && newQuantity <= product.stock) {
            setQuantity(newQuantity);
        }
    };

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

    const formattedDescription = formatProductDescription(productDescription(product));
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
                                <div className="aspect-square relative">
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
                                                <p className="text-lg font-semibold">{productName(product)}</p>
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
                                        className="flex gap-3 transition-transform duration-300 ease-out py-1"
                                        style={{
                                            transform: `translateX(-${Math.max(0, Math.min(selectedImageIndex - 2, product.images.length - 5)) * 20.6
                                                }%)`,
                                        }}
                                    >
                                        {product.images.map((image, index) => (
                                            <Card
                                                key={`img-${index}`}
                                                className={`cursor-pointer transition-all overflow-hidden flex-shrink-0 ${selectedImageIndex === index
                                                        ? "ring-2 ring-primary shadow-lg scale-105"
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
                                                            className="w-full h-full object-cover"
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
                                    className="absolute -right-1 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full shadow-lg bg-white/95 backdrop-blur-sm border-2 hover:bg-white hover:scale-110 transition-all opacity-0 group-hover:opacity-100"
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
                            <h1 className="text-3xl font-bold mb-4 text-gradient">{productName(product)}</h1>

                            <div className="flex items-center space-x-3 mb-4">
                                <Badge variant={product.stock > 0 ? "default" : "destructive"} className="flex items-center space-x-1">
                                    <Package className="h-3 w-3" />
                                    <span>{product.stock > 0 ? t("product.stockRemaining", { count: product.stock }) : t("product.outOfStock")}</span>
                                </Badge>

                                {product.age && (
                                    <Badge variant="outline" className="flex items-center space-x-1">
                                        <Clock className="h-3 w-3" />
                                        <span>{t("product.age", { age: product.age })}</span>
                                    </Badge>
                                )}

                            </div>

                            {product.provider_name && (
                                <div className="flex items-center text-sm text-muted-foreground mb-4">
                                    <span className="font-medium mr-2">{t("product.providerLabel")}</span>
                                    <span className="text-sm">{product.provider_name}</span>
                                </div>
                            )}

                            <div className="text-4xl font-bold text-primary mb-6">{formatPrice(product.price)}</div>

                            {product.qr_code_base64 && <QrCard qr={product?.qr_code_base64} name={product.name} slug={product.slug} />}
                        </div>

                        {(product?.fee_options?.care_fees?.length > 0 || product?.fee_options?.insurance_fees?.length > 0) && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center">
                                        <Clock className="mr-2 h-5 w-5" />
                                        {t("product.feeOptions.title")}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <FeeOptionsSelector
                                        careFees={product.fee_options?.care_fees}
                                        insuranceFees={product.fee_options?.insurance_fees}
                                        selectedCareFeeId={selectedCareFeeId}
                                        selectedInsuranceFeeId={selectedInsuranceFeeId}
                                        onCareFeeChange={(feeId) => setSelectedCareFeeId(feeId)}
                                        onInsuranceFeeChange={(feeId) => setSelectedInsuranceFeeId(feeId)}
                                        compact={false}
                                    />
                                </CardContent>
                            </Card>
                        )}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">{t("product.addToCartTitle")}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center space-x-3">
                                    <span className="text-sm font-medium">{t("product.quantityLabel")}</span>
                                    <div className="flex items-center space-x-2">
                                        <Button variant="outline" size="sm" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1}>
                                            -
                                        </Button>
                                        <QuantityField
                                            value={quantity}
                                            max={product.stock > 0 ? product.stock : undefined}
                                            onCommit={setQuantity}
                                            className="w-16 h-9"
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleQuantityChange(1)}
                                            disabled={quantity >= product.stock}
                                        >
                                            +
                                        </Button>
                                    </div>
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
                        </Card>

                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("product.detailsTitle")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        {(product.status || product.birth_date) && (
                            <div className="space-y-3 pb-6 border-b">
                                {product.birth_date && (
                                    <div className="flex items-start gap-2">
                                        <span className="font-semibold text-muted-foreground min-w-[140px]">{t("product.birthDateLabel")}</span>
                                        <span className="text-foreground">{format(new Date(product.birth_date), "dd/MM/yyyy", { locale: vi })}</span>
                                    </div>
                                )}

                                {product.status && (
                                    <div className="flex items-start gap-2">
                                        <span className="font-semibold text-muted-foreground min-w-[140px]">{t("product.statusProductLabel")}</span>
                                        <span className="text-foreground">{plantStatusLabel(product.status)}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <h3 className="text-lg font-semibold mb-3">{t("product.descriptionTitle")}</h3>
                            <div className="text-muted-foreground leading-relaxed">
                                {renderDescription(productDescription(product))}
                            </div>
                        </div>

                    </CardContent>
                </Card>

                {product.care_histories && product.care_histories.length > 0 && (
                    <Card className="mt-8">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <ListChecks className="h-5 w-5 text-green-600" />
                                Lịch sử chăm sóc
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <PlantCareHistoryList histories={product.care_histories} />
                        </CardContent>
                    </Card>
                )}

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex-1 pt-8  bg-gradient-to-b from-green-50 to-white mt-8 px-4 py-6"
                >
                    {isLoadingOther ? (
                        <div className="text-center py-10 text-muted-foreground">{t("common.loading")}</div>
                    ) : otherData?.data?.products?.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">{t("products.noData")}</div>
                    ) : (
                        <>
                            <div className="text-center">
                                <h2 className="text-2xl font-bold mb-6 text-gradient inline-block">{t("product.otherProductsTitle")}</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 mb-8">
                                {otherData?.data?.products
                                    ?.filter((item) => item.id !== product.id)
                                    .map((product) => (
                                        <ProductCard
                                            key={product.id}
                                            product={product}
                                            onClick={() => navigate(`/products/${product.slug}`)}
                                            handleAddToCart={handleAddToCart}
                                        />
                                    ))}
                            </div>
                        </>
                    )}
                </motion.div>

                <BuyNowDialog open={buyNowOpen} onOpenChange={setBuyNowOpen} product={product} quantity={quantity} />
            </div>
        </div>
    );
};

export default ProductDetails;
