import ProductCard from "@/components/product/ProductCard";
import { productName } from "@/lib/productName";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/hooks/useCart";
import { apiClient, gardensApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Calendar, Info, Leaf, MapPin, Package, ShoppingCart, TreePine, User } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

export default function GardenDetails() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const [activeTab, setActiveTab] = useState<"info" | "products">("info");
    const { addToCart } = useCart();

    const {
        data: gardenData,
        isLoading: isGardenLoading,
        error: gardenError,
    } = useQuery({
        queryKey: ["garden", id],
        queryFn: () => gardensApi.getGarden(Number(id)),
        enabled: !!id,
    });

    const { data: productsData, isLoading: isProductsLoading } = useQuery({
        queryKey: ["garden-products", id],
        queryFn: async () => {
            const params = { garden_id: id, limit: 20 };
            const response = await apiClient.getProducts(params);
            return response;
        },
        enabled: !!id,
    });

    const handleAddToCart = (product) => {
        addToCart(product, 1, "product");
    };

    const garden = gardenData?.data;
    const products = productsData?.data?.products || [];
    const locale = i18n?.language && i18n.language.startsWith("vi") ? "vi-VN" : "en-US";

    if (isGardenLoading) {
        return (
            <div className="min-h-screen bg-gradient-subtle">
                <div className="container mx-auto px-4 py-8">
                    <div className="mb-6">
                        <Skeleton className="h-10 w-32 mb-4" />
                        <Skeleton className="h-8 w-96 mb-2" />
                        <Skeleton className="h-6 w-64" />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2">
                            <Skeleton className="h-64 w-full mb-6" />
                            <Skeleton className="h-32 w-full" />
                        </div>
                        <div>
                            <Skeleton className="h-48 w-full" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (gardenError || !garden) {
        return (
            <div className="min-h-screen bg-gradient-subtle">
                <div className="container mx-auto px-4 py-8">
                    <Button variant="outline" onClick={() => navigate("/gardens")} className="mb-6">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        {t("gardens.backToGardens")}
                    </Button>
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>{t("gardens.notFoundError")}</AlertDescription>
                    </Alert>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <Button variant="outline" onClick={() => navigate("/gardens")} className="mb-6">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t("gardens.backToGardens")}
                </Button>

                <div className="mb-8">
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <h1 className="text-3xl md:text-4xl font-bold mb-2 text-gradient">{garden.name}</h1>
                            <div className="flex items-center text-muted-foreground mb-2">
                                <MapPin className="h-5 w-5 mr-2" />
                                <span className="text-lg">{garden.location}</span>
                            </div>
                            <div className="flex items-center text-muted-foreground text-sm">
                                <Calendar className="h-4 w-4 mr-2" />
                                <span>
                                    {t("gardens.createdLabel")}: {new Date(garden.created_at).toLocaleDateString("vi-VN")}
                                </span>
                            </div>
                        </div>
                        <Badge variant="secondary" className="text-sm">
                            ID: {garden.id}
                        </Badge>
                    </div>
                </div>

                <div className="flex space-x-1 mb-8">
                    <Button variant={activeTab === "info" ? "default" : "outline"} onClick={() => setActiveTab("info")} className="flex items-center">
                        <Info className="mr-2 h-4 w-4" />
                        {t("gardens.tabInfo")}
                    </Button>
                    <Button
                        variant={activeTab === "products" ? "default" : "outline"}
                        onClick={() => setActiveTab("products")}
                        className="flex items-center"
                    >
                        <Package className="mr-2 h-4 w-4" />
                        {t("gardens.tabProducts", { count: products.length })}
                    </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        {activeTab === "info" && (
                            <div className="space-y-6">
                                <Card>
                                    <CardContent className="p-0">
                                        <div className="aspect-square bg-gradient-primary flex items-center justify-center text-primary-foreground rounded-lg">
                                            {garden.image_url ? (
                                                <img src={garden.image_url} alt={garden.name} className="w-full h-full object-cover rounded-lg" />
                                            ) : (
                                                <div className="text-center">
                                                    <TreePine className="h-24 w-24 mx-auto mb-4" />
                                                    <p className="text-xl font-semibold">{t("gardens.imagePlaceholder", { name: garden.name })}</p>
                                                    <p className="text-sm opacity-90 mt-2">{garden.location}</p>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center">
                                            <Leaf className="mr-2 h-5 w-5" />
                                            {t("gardens.descriptionTitle")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-muted-foreground leading-relaxed">{garden.description || t("gardens.noDescription")}</p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {activeTab === "products" && (
                            <div className="space-y-6">
                                {isProductsLoading ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {[...Array(4)].map((_, i) => (
                                            <Card key={i}>
                                                <CardContent className="p-4">
                                                    <Skeleton className="h-48 w-full mb-4" />
                                                    <Skeleton className="h-6 w-3/4 mb-2" />
                                                    <Skeleton className="h-4 w-1/2" />
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                ) : products.length === 0 ? (
                                    <Card className="text-center py-16">
                                        <CardContent>
                                            <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                                            <h3 className="text-xl font-semibold mb-2">{t("gardens.noProductsTitle")}</h3>
                                            <p className="text-muted-foreground">{t("gardens.noProductsDesc")}</p>
                                        </CardContent>
                                    </Card>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {products.map((product) => (
                                            <Card
                                                key={product.slug}
                                                className="hover:shadow-nature-lg transition-smooth cursor-pointer group overflow-hidden"
                                                onClick={() => navigate(`/products/${product.slug}`)}
                                            >
                                                <CardContent className="p-0">
                                                    <div className="aspect-square bg-gradient-primary flex items-center justify-center text-primary-foreground group-hover:scale-105 transition-smooth overflow-hidden">
                                                        {product.images && product.images.length > 0 ? (
                                                            <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="text-center">
                                                                <Leaf className="h-16 w-16 mx-auto mb-2" />
                                                                <p className="text-sm font-medium">{productName(product)}</p>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="p-4">
                                                        <h3 className="font-semibold text-lg mb-2 line-clamp-2 group-hover:text-primary transition-smooth">
                                                            {productName(product)}
                                                        </h3>

                                                        <div className="flex items-center justify-between mb-3">
                                                            <span className="text-2xl font-bold text-primary">
                                                                {product.price.toLocaleString("vi-VN")}
                                                                {t("gardens.currencySymbol")}
                                                            </span>
                                                            <Badge variant={product.stock > 0 ? "default" : "secondary"}>
                                                                {product.stock > 0
                                                                    ? t("gardens.stockRemaining", { count: product.stock })
                                                                    : t("gardens.outOfStock")}
                                                            </Badge>
                                                        </div>

                                                        {product.description && (
                                                            <p className="text-muted-foreground text-sm line-clamp-2 mb-3">{product.description}</p>
                                                        )}

                                                        <Button
                                                            className="w-full bg-gradient-primary"
                                                            disabled={product.stock === 0}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                navigate(`/products/${product.slug}`);
                                                            }}
                                                        >
                                                            <ShoppingCart className="mr-2 h-4 w-4" />
                                                            {product.stock > 0 ? t("gardens.viewDetail") : t("gardens.outOfStock")}
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <TreePine className="mr-2 h-5 w-5" />
                                    {t("gardens.infoTitle")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">{t("gardens.gardenIdLabel")}</span>
                                    <span className="font-semibold">#{garden.id}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">{t("gardens.locationLabel")}</span>
                                    <span className="font-semibold text-right flex-1 ml-2">{garden.location}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">{t("gardens.createdAtLabel")}</span>
                                    <span className="font-semibold">{new Date(garden.created_at).toLocaleDateString(locale)}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">{t("gardens.productsLabel")}</span>
                                    <span className="font-semibold">
                                        {products.length} {t("gardens.productsPlural")}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>{t("gardens.actionsTitle")}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button variant="outline" className="w-full" onClick={() => setActiveTab("products")}>
                                    <Package className="mr-2 h-4 w-4" />
                                    {t("gardens.viewProducts")}
                                </Button>
                                <Button variant="outline" className="w-full" onClick={() => navigate("/products")}>
                                    <ShoppingCart className="mr-2 h-4 w-4" />
                                    {t("gardens.viewAllProducts")}
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <User className="mr-2 h-5 w-5" />
                                    {t("gardens.contactTitle")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground text-sm mb-2">{t("gardens.contactDesc")}</p>
                                <Button variant="outline" size="sm" className="w-full">
                                    {t("gardens.contactNow")}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
